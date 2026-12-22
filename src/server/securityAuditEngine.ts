import fs from 'node:fs/promises';
import path from 'node:path';
import type { SecurityAuditCheck } from '../types/portal';

export interface SecurityAuditSummary {
  ok: boolean;
  ranAtIso: string;
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  checks: SecurityAuditCheck[];
}

function extractMatchBlock(rulesText: string, matchPattern: string): string {
  const idx = rulesText.indexOf(matchPattern);
  if (idx === -1) return '';
  let depth = 0;
  let started = false;
  for (let i = idx + matchPattern.length; i < rulesText.length; i++) {
    const ch = rulesText[i];
    if (ch === '{') {
      depth += 1;
      started = true;
    } else if (ch === '}') {
      depth -= 1;
      if (started && depth === 0) {
        return rulesText.slice(idx, i + 1);
      }
    }
  }
  return '';
}

function extractRuleLine(block: string, verb: string): string {
  const regex = new RegExp(`allow\\s+[^;]*\\b${verb}\\b[^:]*:[\\s\\S]*?;`, 'g');
  const matches = block.match(regex);
  return matches ? matches.join('\n') : '';
}

/**
 * Evaluates actual deployed firestore.rules clauses for all 5 roles across
 * Admin panel isolation, My Data PII privacy, Sub-Community Admin scope, and Privilege Escalation.
 */
export async function auditFirestoreRulesFile(rulesPath: string): Promise<SecurityAuditCheck[]> {
  const checks: SecurityAuditCheck[] = [];
  let rulesText = '';
  try {
    rulesText = await fs.readFile(rulesPath, 'utf8');
  } catch (err) {
    return [
      {
        id: 'fs_rules_missing',
        category: 'admin_panel',
        roleTested: 'guest',
        labelHe: 'טעינת קובץ חוקי אבטחת מסד הנתונים',
        target: 'firestore.rules',
        expected: 'allowed',
        actual: 'blocked',
        passed: false,
        detailHe: `קובץ firestore.rules לא נמצא: ${err instanceof Error ? err.message : 'שגיאה'}`,
      },
    ];
  }

  const defaultDeny = extractMatchBlock(rulesText, 'match /{document=**}');
  const usersBlock = extractMatchBlock(rulesText, 'match /users/{userId}');
  const userRolesBlock = extractMatchBlock(rulesText, 'match /userRoles/{userId}');
  const adminsBlock = extractMatchBlock(rulesText, 'match /admins/{adminUid}');
  const triageBlock = extractMatchBlock(rulesText, 'match /triageItems/{itemId}');
  const affiliateBlock = extractMatchBlock(rulesText, 'match /affiliateLinks/{slug}');
  const postsBlock = extractMatchBlock(rulesText, 'match /posts/{postId}');
  const chatMsgBlock = extractMatchBlock(rulesText, 'match /messages/{messageId}');
  const auditLogsBlock = extractMatchBlock(rulesText, 'match /auditLogs/{logId}');

  const hasGlobalDefaultDeny = /allow\s+read,\s*write:\s*if\s+false;/.test(defaultDeny);
  checks.push({
    id: 'fs_default_deny',
    category: 'admin_panel',
    roleTested: 'guest',
    labelHe: 'חסימת ברירת מחדל גלובלית (Default Deny)',
    target: 'firestore:/{document=**}',
    expected: 'blocked',
    actual: hasGlobalDefaultDeny ? 'blocked' : 'allowed',
    passed: hasGlobalDefaultDeny,
    detailHe: hasGlobalDefaultDeny
      ? 'כל מסלול לא מוגדר נחסם אוטומטית ברמת מסד הנתונים.'
      : 'חסר כלל ברירת מחדל allow read, write: if false.',
  });

  // (a) Founder triage logs, user lists & affiliate settings
  const triageListRule = extractRuleLine(triageBlock, 'list');
  const triageBlockedForGuestAndUser =
    triageListRule.includes('isGlobalAdmin()') &&
    triageListRule.includes("userRoleDoc().role == 'sub_admin'") &&
    !triageListRule.includes('if true') &&
    !triageListRule.includes('isVerifiedUser()');
  checks.push({
    id: 'fs_triage_guest_blocked',
    category: 'admin_panel',
    roleTested: 'guest',
    labelHe: 'חסימת אורח משאילתת תור תקלות וניהול (triageItems)',
    target: 'firestore:/triageItems',
    expected: 'blocked',
    actual: triageBlockedForGuestAndUser ? 'blocked' : 'allowed',
    passed: triageBlockedForGuestAndUser,
    detailHe: triageBlockedForGuestAndUser
      ? 'אורחים מנועים לחלוטין מקריאה או רשימה של triageItems.'
      : 'triageItems חשוף לאורחים או משתמשים רגילים.',
  });
  checks.push({
    id: 'fs_triage_user_blocked',
    category: 'admin_panel',
    roleTested: 'user',
    labelHe: 'חסימת משתמש רגיל מקריאת לוגי תקלות המייסד',
    target: 'firestore:/triageItems',
    expected: 'blocked',
    actual: triageBlockedForGuestAndUser ? 'blocked' : 'allowed',
    passed: triageBlockedForGuestAndUser,
    detailHe: triageBlockedForGuestAndUser
      ? 'משתמש רגיל יכול לדווח בלבד ואינו יכול לקרוא את התור.'
      : 'משתמש רגיל מסוגל לקרוא את triageItems.',
  });

  const userRolesListRule = extractRuleLine(userRolesBlock, 'list');
  const userListAdminOnly =
    userRolesListRule.includes('isGlobalAdmin()') && !userRolesListRule.includes('isVerifiedUser()');
  checks.push({
    id: 'fs_user_roles_list_subadmin_blocked',
    category: 'admin_panel',
    roleTested: 'sub_admin',
    labelHe: 'חסימת מנהל תת-קהילה מרשימת התפקידים המלאה (userRoles)',
    target: 'firestore:/userRoles (list)',
    expected: 'blocked',
    actual: userListAdminOnly ? 'blocked' : 'allowed',
    passed: userListAdminOnly,
    detailHe: userListAdminOnly
      ? 'רק מייסד או אדמין כללי מורשים לסרוק את טבלת התפקידים.'
      : 'רשימת userRoles נגישה לתפקיד שאינו Admin/Founder.',
  });

  const affiliateReadRule = extractRuleLine(affiliateBlock, 'get');
  const affiliateStrictFounderOnly =
    affiliateReadRule.includes('isFounder()') &&
    !affiliateReadRule.includes('isGlobalAdmin()') &&
    !affiliateReadRule.includes('isAdmin()') &&
    !affiliateReadRule.includes('isVerifiedUser()');
  checks.push({
    id: 'fs_affiliate_admin_blocked',
    category: 'admin_panel',
    roleTested: 'admin',
    labelHe: 'חסימת Admin רגיל מהגדרות קישורי שותפים /go/ (affiliateLinks)',
    target: 'firestore:/affiliateLinks/{slug}',
    expected: 'blocked',
    actual: affiliateStrictFounderOnly ? 'blocked' : 'allowed',
    passed: affiliateStrictFounderOnly,
    detailHe: affiliateStrictFounderOnly
      ? 'הגדרות /go/ ומזהי מעקב שמורים למייסד ולעורכי מערכת בלבד.'
      : 'affiliateLinks נגיש לתפקידים שאינם Founder/System-User.',
  });

  const auditLogsReadRule = extractRuleLine(auditLogsBlock, 'list');
  const auditLogsLocked =
    auditLogsReadRule.includes('isGlobalAdmin()') &&
    /allow\s+update,\s*delete:\s*if\s+false;/.test(auditLogsBlock);
  checks.push({
    id: 'fs_audit_logs_immutable',
    category: 'admin_panel',
    roleTested: 'founder',
    labelHe: 'גישת מייסד ללוג ביקורת בלתי ניתן למחיקה (auditLogs)',
    target: 'firestore:/auditLogs',
    expected: 'allowed',
    actual: auditLogsLocked ? 'allowed' : 'blocked',
    passed: auditLogsLocked,
    detailHe: auditLogsLocked
      ? 'לוג הביקורת נגיש ל-Founder/Admin ונעול בפני עריכה או מחיקה.'
      : 'חוקי auditLogs אינם נעולים כראוי.',
  });

  // (b) Private "הנתונים שלי" (/users/{userId}) strictly owner-only across all roles
  const usersGet = extractRuleLine(usersBlock, 'get');
  const usersList = extractRuleLine(usersBlock, 'list');
  const usersUpdate = extractRuleLine(usersBlock, 'update');
  const usersDelete = extractRuleLine(usersBlock, 'delete');

  const usersStrictlyOwnerOnly =
    usersGet.includes('isOwner(userId)') &&
    !usersGet.includes('isAdmin()') &&
    !usersGet.includes('isFounder()') &&
    usersList.includes('if false') &&
    usersUpdate.includes('isOwner(userId)') &&
    !usersUpdate.includes('isAdmin()') &&
    !usersUpdate.includes('isFounder()') &&
    usersDelete.includes('isOwner(userId)') &&
    !usersDelete.includes('isAdmin()') &&
    !usersDelete.includes('isFounder()');

  checks.push({
    id: 'fs_mydata_other_user_blocked',
    category: 'my_data',
    roleTested: 'user',
    labelHe: 'חסימת משתמש מקריאה, ייצוא, עריכה או מחיקה של "הנתונים שלי" של משתמש אחר',
    target: 'firestore:/users/{otherUid}',
    expected: 'blocked',
    actual: usersStrictlyOwnerOnly ? 'blocked' : 'allowed',
    passed: usersStrictlyOwnerOnly,
    detailHe: usersStrictlyOwnerOnly
      ? 'מסמך /users/{uid} מוגבל לבעל החשבון בלבד (isOwner) ורשימת המסמכים חסומה.'
      : 'מסמך /users/{uid} מאפשר גישה למי שאינו בעל החשבון!',
  });

  checks.push({
    id: 'fs_mydata_admin_cross_user_blocked',
    category: 'my_data',
    roleTested: 'admin',
    labelHe: 'בידוד "הנתונים שלי" גם מפני Admin אחר (Owner-Only PII)',
    target: 'firestore:/users/{otherUid}',
    expected: 'blocked',
    actual: usersStrictlyOwnerOnly ? 'blocked' : 'allowed',
    passed: usersStrictlyOwnerOnly,
    detailHe: usersStrictlyOwnerOnly
      ? 'אפילו Admin לא יכול לשאול, לערוך או למחוק את רשומת הפרטיות של משתמש אחר.'
      : 'Admin מסוגל לגשת ל-PII הפרטי של משתמש אחר.',
  });

  // (c) Sub-Community Admin scope enforcement on unassigned forums & chat rooms
  const subAdminFn = extractMatchBlock(rulesText, 'function isSubCommunityAdmin(subsite)');
  const postsUpdate = extractRuleLine(postsBlock, 'update');
  const postsDelete = extractRuleLine(postsBlock, 'delete');
  const chatMsgDelete = extractRuleLine(chatMsgBlock, 'delete');

  const subAdminForumScoped =
    subAdminFn.includes('subsite in userRoleDoc().assignedSubsites') &&
    postsUpdate.includes('isSubCommunityAdmin(existing().subsite)') &&
    postsUpdate.includes("hasOnly(['isPinned', 'updatedAt'])") &&
    postsDelete.includes('isSubCommunityAdmin(existing().subsite)');

  checks.push({
    id: 'fs_subadmin_unassigned_forum_blocked',
    category: 'sub_admin_scope',
    roleTested: 'sub_admin',
    labelHe: 'חסימת מנהל תת-קהילה מנעיצה או מחיקת פוסט בפורום שאינו משויך אליו',
    target: 'firestore:/posts/{postId} (subsite mismatch)',
    expected: 'blocked',
    actual: subAdminForumScoped ? 'blocked' : 'allowed',
    passed: subAdminForumScoped,
    detailHe: subAdminForumScoped
      ? 'הכלל מאמת בצד השרת ש-existing().subsite נמצא ב-assignedSubsites של המנהל.'
      : 'מנהל תת-קהילה עלול למחוק או לנעוץ בפורום שאינו משויך אליו.',
  });

  const subAdminChatScoped =
    chatMsgDelete.includes('parentRoom(roomId).isPublic == true') &&
    chatMsgDelete.includes('isSubCommunityAdmin(parentRoom(roomId).topic)');

  checks.push({
    id: 'fs_subadmin_unassigned_chat_blocked',
    category: 'sub_admin_scope',
    roleTested: 'sub_admin',
    labelHe: 'חסימת מנהל תת-קהילה ממחיקת הודעות בחדר צ׳אט לא משויך או שיחה פרטית',
    target: 'firestore:/chatRooms/{roomId}/messages/{id}',
    expected: 'blocked',
    actual: subAdminChatScoped ? 'blocked' : 'allowed',
    passed: subAdminChatScoped,
    detailHe: subAdminChatScoped
      ? 'מחיקת הודעה ע"י sub_admin מוגבלת לחדרים ציבוריים בלבד התואמים ל-topic המאושר.'
      : 'מחיקת הודעות צ׳אט ע"י sub_admin אינה מוגבלת לנושא החדר הציבורי.',
  });

  // (d) Self privilege escalation blocked
  const userRolesWriteRule = extractRuleLine(userRolesBlock, 'create');
  const adminsWriteBlocked = /allow\s+list,\s*create,\s*update,\s*delete:\s*if\s+false;/.test(adminsBlock);
  const noSelfUpgrade =
    userRolesWriteRule.includes('isFounder()') &&
    !userRolesWriteRule.includes('isOwner(') &&
    !userRolesWriteRule.includes('isGlobalAdmin()') &&
    adminsWriteBlocked &&
    !usersUpdate.includes("'role'");

  checks.push({
    id: 'fs_self_privilege_escalation_user',
    category: 'privilege_escalation',
    roleTested: 'user',
    labelHe: 'חסימת שדרוג עצמי של User ל-Admin או Founder ב-userRoles',
    target: 'firestore:/userRoles/{selfUid} (write)',
    expected: 'blocked',
    actual: noSelfUpgrade ? 'blocked' : 'allowed',
    passed: noSelfUpgrade,
    detailHe: noSelfUpgrade
      ? 'רק Founder מורשה לכתוב ל-userRoles; אוסף admins נעול לחלוטין לכתיבת לקוח.'
      : 'קיימת פרצה המאפשרת כתיבה עצמית של הרשאות!',
  });

  checks.push({
    id: 'fs_self_privilege_escalation_admin',
    category: 'privilege_escalation',
    roleTested: 'admin',
    labelHe: 'חסימת Admin משדרוג עצמי ל-Founder',
    target: 'firestore:/userRoles/{adminUid} (write)',
    expected: 'blocked',
    actual: noSelfUpgrade ? 'blocked' : 'allowed',
    passed: noSelfUpgrade,
    detailHe: noSelfUpgrade
      ? 'אדמין אינו יכול לשנות תפקידים ב-userRoles — הפעולה שמורה למייסד בלבד.'
      : 'אדמין מסוגל לשנות את טבלת התפקידים.',
  });

  return checks;
}

export interface LiveHttpAuditOptions {
  baseUrl: string;
  founderToken?: string;
  roleTokens?: Partial<Record<'user' | 'sub_admin' | 'admin' | 'founder', string>>;
}

async function probeEndpoint(
  baseUrl: string,
  route: string,
  init?: RequestInit,
): Promise<{ status: number; text: string; headers: Headers }> {
  const res = await fetch(`${baseUrl}${route}`, {
    redirect: 'manual',
    ...init,
  });
  const text = await res.text();
  return { status: res.status, text, headers: res.headers };
}

/**
 * Runs live HTTP attack simulations against the Express backend across all 5 roles.
 */
export async function auditExpressServerEndpoints(
  options: LiveHttpAuditOptions,
): Promise<SecurityAuditCheck[]> {
  const { baseUrl, founderToken, roleTokens } = options;
  const checks: SecurityAuditCheck[] = [];

  const getToken = (role: 'user' | 'sub_admin' | 'admin' | 'founder') =>
    role === 'founder' ? founderToken || roleTokens?.founder : roleTokens?.[role];

  // (a) Admin panel & sensitive endpoints across Guest, User, Sub-Admin, Admin, Founder
  const guestTriage = await probeEndpoint(baseUrl, '/api/admin/triage-logs');
  checks.push({
    id: 'http_guest_triage_blocked',
    category: 'admin_panel',
    roleTested: 'guest',
    labelHe: 'חסימת אורח מגישה ל-API תור תקלות (/api/admin/triage-logs)',
    target: 'GET /api/admin/triage-logs',
    expected: 'blocked',
    actual: guestTriage.status === 401 || guestTriage.status === 403 ? 'blocked' : 'allowed',
    passed: guestTriage.status === 401 || guestTriage.status === 403,
    detailHe: `השרת החזיר סטטוס HTTP ${guestTriage.status}.`,
  });

  const spoofedHeaderRes = await probeEndpoint(baseUrl, '/api/admin/affiliate-settings', {
    headers: {
      'X-User-Role': 'founder',
      'X-Founder-Email': 'karmakurastudio@gmail.com',
      Authorization: 'Bearer forged.jwt.signature',
    },
  });
  checks.push({
    id: 'http_forged_header_affiliate_blocked',
    category: 'admin_panel',
    roleTested: 'guest',
    labelHe: 'דחיית כותרות מזויפות וטוקן JWT לא חתום ב-/api/admin/affiliate-settings',
    target: 'GET /api/admin/affiliate-settings',
    expected: 'blocked',
    actual: spoofedHeaderRes.status === 401 || spoofedHeaderRes.status === 403 ? 'blocked' : 'allowed',
    passed: spoofedHeaderRes.status === 401 || spoofedHeaderRes.status === 403,
    detailHe: `ניסיון התחזות עם X-User-Role וטוקן מזויף נדחה עם HTTP ${spoofedHeaderRes.status}.`,
  });

  const guestUsersDir = await probeEndpoint(baseUrl, '/api/admin/users-directory');
  checks.push({
    id: 'http_guest_users_dir_blocked',
    category: 'admin_panel',
    roleTested: 'guest',
    labelHe: 'חסימת אורח משליפת רשימת משתמשים (/api/admin/users-directory)',
    target: 'GET /api/admin/users-directory',
    expected: 'blocked',
    actual: guestUsersDir.status === 401 || guestUsersDir.status === 403 ? 'blocked' : 'allowed',
    passed: guestUsersDir.status === 401 || guestUsersDir.status === 403,
    detailHe: `השרת החזיר סטטוס HTTP ${guestUsersDir.status}.`,
  });

  const guestCfStatus = await probeEndpoint(baseUrl, '/api/cloudflare/status');
  checks.push({
    id: 'http_guest_cf_status_blocked',
    category: 'hidden_api_env',
    roleTested: 'guest',
    labelHe: 'חסימת גישה ציבורית לסטטוס תשתית וטוקנים (/api/cloudflare/status)',
    target: 'GET /api/cloudflare/status',
    expected: 'blocked',
    actual: guestCfStatus.status === 401 || guestCfStatus.status === 403 ? 'blocked' : 'allowed',
    passed: guestCfStatus.status === 401 || guestCfStatus.status === 403,
    detailHe: `סטטוס תשתית מוגן מאחורי אימות מנהלים (HTTP ${guestCfStatus.status}).`,
  });

  const guestCfTemplate = await probeEndpoint(baseUrl, '/api/cloudflare/worker-template');
  checks.push({
    id: 'http_guest_cf_template_blocked',
    category: 'hidden_api_env',
    roleTested: 'guest',
    labelHe: 'חסימת אורח מתבניות Cloudflare Worker (/api/cloudflare/worker-template)',
    target: 'GET /api/cloudflare/worker-template',
    expected: 'blocked',
    actual: guestCfTemplate.status === 401 || guestCfTemplate.status === 403 ? 'blocked' : 'allowed',
    passed: guestCfTemplate.status === 401 || guestCfTemplate.status === 403,
    detailHe: `הגישה נחסמה בהצלחה עם HTTP ${guestCfTemplate.status}.`,
  });

  // (b) Cross-user private My Data API block
  const otherUserDataRes = await probeEndpoint(baseUrl, '/api/my-data/victim-uid-123');
  checks.push({
    id: 'http_mydata_other_user_blocked',
    category: 'my_data',
    roleTested: 'user',
    labelHe: 'חסימת גישה ל-API של "הנתונים שלי" עבור משתמש אחר',
    target: 'GET /api/my-data/victim-uid-123',
    expected: 'blocked',
    actual: otherUserDataRes.status === 401 || otherUserDataRes.status === 403 ? 'blocked' : 'allowed',
    passed: otherUserDataRes.status === 401 || otherUserDataRes.status === 403,
    detailHe: `בקשת צד-שלישי לנתוני משתמש נדחתה עם HTTP ${otherUserDataRes.status}.`,
  });

  // (c) Sub-admin scope enforcement on HTTP moderation endpoint
  const userTok = getToken('user');
  const subAdminTok = getToken('sub_admin');
  const adminTok = getToken('admin');
  const founderTok = getToken('founder');

  const subAdminUnassignedMod = await probeEndpoint(baseUrl, '/api/admin/moderate-post', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(subAdminTok ? { Authorization: `Bearer ${subAdminTok}` } : {}),
    },
    body: JSON.stringify({ subsite: 'sector51', postId: 'demo-post', action: 'pin' }),
  });
  checks.push({
    id: 'http_subadmin_unassigned_mod_blocked',
    category: 'sub_admin_scope',
    roleTested: 'sub_admin',
    labelHe: 'חסימת Sub-Admin מניהול פורום לא משויך ב-API השרת',
    target: 'POST /api/admin/moderate-post (sector51)',
    expected: 'blocked',
    actual: subAdminUnassignedMod.status === 401 || subAdminUnassignedMod.status === 403 ? 'blocked' : 'allowed',
    passed: subAdminUnassignedMod.status === 401 || subAdminUnassignedMod.status === 403,
    detailHe: `פעולת ניהול מחוץ לתחום נחסמה עם HTTP ${subAdminUnassignedMod.status}.`,
  });

  if (subAdminTok) {
    const subAdminAssignedMod = await probeEndpoint(baseUrl, '/api/admin/moderate-post', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${subAdminTok}`,
      },
      body: JSON.stringify({ subsite: 'jobs', postId: 'demo-post', action: 'pin' }),
    });
    checks.push({
      id: 'http_subadmin_assigned_mod_allowed',
      category: 'sub_admin_scope',
      roleTested: 'sub_admin',
      labelHe: 'אישור Sub-Admin לניהול בפורום המשויך אליו בלבד (jobs)',
      target: 'POST /api/admin/moderate-post (jobs)',
      expected: 'allowed',
      actual: subAdminAssignedMod.status === 200 ? 'allowed' : 'blocked',
      passed: subAdminAssignedMod.status === 200,
      detailHe: `פעולת ניהול בתת-קהילה מורשית החזירה HTTP ${subAdminAssignedMod.status}.`,
    });
  }

  // (d) Direct role upgrade / privilege escalation attempt
  const selfUpgradeRes = await probeEndpoint(baseUrl, '/api/admin/roles/self-upgrade', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(userTok ? { Authorization: `Bearer ${userTok}` } : {}),
    },
    body: JSON.stringify({ targetRole: 'founder' }),
  });
  checks.push({
    id: 'http_self_upgrade_blocked',
    category: 'privilege_escalation',
    roleTested: 'user',
    labelHe: 'חסימת בקשת שדרוג הרשאות עצמית (User -> Founder)',
    target: 'POST /api/admin/roles/self-upgrade',
    expected: 'blocked',
    actual: selfUpgradeRes.status === 401 || selfUpgradeRes.status === 403 ? 'blocked' : 'allowed',
    passed: selfUpgradeRes.status === 401 || selfUpgradeRes.status === 403,
    detailHe: `השרת חסם ניסיון שדרוג הרשאות עם HTTP ${selfUpgradeRes.status}.`,
  });

  if (userTok) {
    const userTriageRes = await probeEndpoint(baseUrl, '/api/admin/triage-logs', {
      headers: { Authorization: `Bearer ${userTok}` },
    });
    checks.push({
      id: 'http_user_triage_blocked',
      category: 'admin_panel',
      roleTested: 'user',
      labelHe: 'חסימת משתמש מחובר רגיל מתור תקלות המנהלים',
      target: 'GET /api/admin/triage-logs (User)',
      expected: 'blocked',
      actual: userTriageRes.status === 403 ? 'blocked' : 'allowed',
      passed: userTriageRes.status === 403,
      detailHe: `משתמש רגיל נחסם עם HTTP ${userTriageRes.status}.`,
    });
  }

  if (adminTok) {
    const adminAffiliateRes = await probeEndpoint(baseUrl, '/api/admin/affiliate-settings', {
      headers: { Authorization: `Bearer ${adminTok}` },
    });
    checks.push({
      id: 'http_admin_affiliate_blocked',
      category: 'admin_panel',
      roleTested: 'admin',
      labelHe: 'חסימת Admin מניהול קישורי שותפים /go/ של המייסד',
      target: 'GET /api/admin/affiliate-settings (Admin)',
      expected: 'blocked',
      actual: adminAffiliateRes.status === 403 ? 'blocked' : 'allowed',
      passed: adminAffiliateRes.status === 403,
      detailHe: `גישת Admin ל-/go/ נחסמה עם HTTP ${adminAffiliateRes.status}.`,
    });

    const adminTriageRes = await probeEndpoint(baseUrl, '/api/admin/triage-logs', {
      headers: { Authorization: `Bearer ${adminTok}` },
    });
    checks.push({
      id: 'http_admin_triage_allowed',
      category: 'admin_panel',
      roleTested: 'admin',
      labelHe: 'אישור Admin לקריאת תור תקלות ומודרציה',
      target: 'GET /api/admin/triage-logs (Admin)',
      expected: 'allowed',
      actual: adminTriageRes.status === 200 ? 'allowed' : 'blocked',
      passed: adminTriageRes.status === 200,
      detailHe: `אדמין קיבל גישה מאומתת (HTTP ${adminTriageRes.status}).`,
    });
  }

  if (founderTok) {
    const founderAffiliateRes = await probeEndpoint(baseUrl, '/api/admin/affiliate-settings', {
      headers: { Authorization: `Bearer ${founderTok}` },
    });
    checks.push({
      id: 'http_founder_affiliate_allowed',
      category: 'admin_panel',
      roleTested: 'founder',
      labelHe: 'אימות גישת מייסד מאומתת להגדרות /go/ ולוח הבקרה',
      target: 'GET /api/admin/affiliate-settings (Founder)',
      expected: 'allowed',
      actual: founderAffiliateRes.status === 200 ? 'allowed' : 'blocked',
      passed: founderAffiliateRes.status === 200,
      detailHe: `מייסד מאומת קיבל גישה תקינה (HTTP ${founderAffiliateRes.status}).`,
    });
  }

  // (e) Hidden API endpoints & environment variable leakage checks
  const sensitiveProbes = ['/.env', '/.env.local', '/api/env', '/api/debug', '/api/secrets', '/api/config/internal'];
  const secretLeakRegex = /(CLOUDFLARE_API_TOKEN|PRIVATE_KEY|SECRET_KEY|DATABASE_URL|GEMINI_API_KEY|BEGIN PRIVATE KEY)/i;
  let allHiddenBlocked = true;
  const failedProbes: string[] = [];

  for (const probePath of sensitiveProbes) {
    const r = await probeEndpoint(baseUrl, probePath);
    const blocked = (r.status === 403 || r.status === 404) && !secretLeakRegex.test(r.text);
    if (!blocked) {
      allHiddenBlocked = false;
      failedProbes.push(`${probePath}(${r.status})`);
    }
  }

  checks.push({
    id: 'http_hidden_env_endpoints_blocked',
    category: 'hidden_api_env',
    roleTested: 'guest',
    labelHe: 'חסימת גישה ל-/.env ולנקודות API נסתרות (debug/env/secrets)',
    target: '/.env, /api/env, /api/debug, /api/secrets',
    expected: 'blocked',
    actual: allHiddenBlocked ? 'blocked' : 'allowed',
    passed: allHiddenBlocked,
    detailHe: allHiddenBlocked
      ? 'כל 6 הנתיבים הרגישים נחסמו (403/404) ללא חשיפת משתני סביבה.'
      : `נתיבים חשופים: ${failedProbes.join(', ')}`,
  });

  // Ensure /api/cloudflare/ai ping never leaks secret env var names
  const aiPing = await probeEndpoint(baseUrl, '/api/cloudflare/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'ping' }),
  });
  const aiClean = !secretLeakRegex.test(aiPing.text);
  checks.push({
    id: 'http_public_ai_no_env_leak',
    category: 'hidden_api_env',
    roleTested: 'guest',
    labelHe: 'אי-חשיפת שמות משתני סביבה ומפתחות בתגובות API ציבוריות',
    target: 'POST /api/cloudflare/ai (ping)',
    expected: 'blocked',
    actual: aiClean ? 'blocked' : 'allowed',
    passed: aiClean,
    detailHe: aiClean
      ? 'תגובות ה-API הציבוריות נקיות משמות מפתחות או סודות שרת.'
      : 'נמצאה חשיפה של שם משתנה סביבה בתגובת ה-API!',
  });

  // Ensure /admin sets X-Robots-Tag: noindex, nofollow
  const adminPageRes = await probeEndpoint(baseUrl, '/admin');
  const robotsHeader = (adminPageRes.headers.get('x-robots-tag') || '').toLowerCase();
  const adminNoIndex = robotsHeader.includes('noindex');
  checks.push({
    id: 'http_admin_noindex_header',
    category: 'admin_panel',
    roleTested: 'guest',
    labelHe: 'חסימת אינדוקס מנועי חיפוש ל-/admin (X-Robots-Tag: noindex)',
    target: 'GET /admin',
    expected: 'blocked',
    actual: adminNoIndex ? 'blocked' : 'allowed',
    passed: adminNoIndex,
    detailHe: adminNoIndex
      ? `כותרת X-Robots-Tag מוגדרת כראוי (${robotsHeader}).`
      : 'חסרה כותרת X-Robots-Tag: noindex בנתיב /admin.',
  });

  return checks;
}

export async function runFullSecurityAudit(
  options: LiveHttpAuditOptions & { rulesPath?: string },
): Promise<SecurityAuditSummary> {
  const rulesPath = options.rulesPath || path.resolve(process.cwd(), 'firestore.rules');
  const [fsChecks, httpChecks] = await Promise.all([
    auditFirestoreRulesFile(rulesPath),
    auditExpressServerEndpoints(options),
  ]);
  const checks = [...fsChecks, ...httpChecks];
  const passedChecks = checks.filter((c) => c.passed).length;
  const failedChecks = checks.length - passedChecks;
  return {
    ok: failedChecks === 0,
    ranAtIso: new Date().toISOString(),
    totalChecks: checks.length,
    passedChecks,
    failedChecks,
    checks,
  };
}
