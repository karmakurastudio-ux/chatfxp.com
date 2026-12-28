import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Check,
  CheckCircle2,
  Crown,
  Eye,
  FileCheck2,
  Globe,
  Megaphone,
  Music2,
  Newspaper,
  Plus,
  ScrollText,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  UserCog,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  addDoc,
  collection,
  doc,
  serverTimestamp,
  writeBatch,
  type WriteBatch,
} from 'firebase/firestore';
import { db, getAuthRuntimeConfig, handleFirestoreError, OperationType } from '../firebase';
import {
  ENRICHED_AVATARS,
  SUBSITES,
  type AbExperiment,
  type AffiliateLink,
  type AuditLogEntry,
  type ChatRoom,
  type ContextMediaSetting,
  type EditorialArticle,
  type GlobalPortalConfig,
  type ModeratorApplication,
  type PublicProfile,
  type SubsiteId,
  type SystemPersona,
  type TriageItem,
  type UserRoleAssignment,
  type UserRoleTier,
} from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { UserAvatar } from './PortalLogo';
import { FounderTriageBoard, LiveSecurityAuditPanel } from './FounderTriageAndSecurityPanel';
import { FounderAbExperimentsPanel, FounderEditorialAndAffiliatePanel } from './FounderEditorialAndGrowthPanel';
import { FounderGrowthMetricsCard } from './FounderGrowthMetricsCard';
import { ContextMediaManagerPanel } from './ContextMediaManagerPanel';
import { AdminSimulationOrchestratorPanel } from './AdminSimulationOrchestratorPanel';
import { AdminAiTaskPlannerPanel } from './AdminAiTaskPlannerPanel';
import type {
  ScheduledSimAction,
  SimulatedDirectMessage,
  SimulationOrchestratorState,
  SubsystemHealthCheck,
} from '../data/systemProfiles50';

export interface RolePreviewState {
  role: UserRoleTier;
  subsite: SubsiteId;
}

interface GovernanceConsoleModalProps {
  open: boolean;
  onClose: () => void;
  currentUid: string;
  currentEmail: string;
  currentDisplayName: string;
  currentRole: UserRoleTier;
  isFounder: boolean;
  rolePreview: RolePreviewState | null;
  onChangeRolePreview: (next: RolePreviewState | null) => void;
  members: PublicProfile[];
  roleAssignments: Record<string, UserRoleAssignment>;
  applications: ModeratorApplication[];
  systemPersonas: SystemPersona[];
  auditLogs: AuditLogEntry[];
  triageItems: TriageItem[];
  affiliateLinks: AffiliateLink[];
  editorialArticles: EditorialArticle[];
  abExperiments: AbExperiment[];
  globalConfig: GlobalPortalConfig;
  contextMediaSettings?: ContextMediaSetting[];
  publicRooms?: ChatRoom[];
  assignedSubsites?: string[];
  initialTab?:
    | 'ai_planner'
    | 'triage'
    | 'simulation'
    | 'roles'
    | 'applications'
    | 'editorial'
    | 'personas'
    | 'media'
    | 'platform'
    | 'security'
    | 'audit';
  simulationState?: SimulationOrchestratorState;
  onChangeSimulationState?: (next: SimulationOrchestratorState) => void;
  scheduledSimActions?: ScheduledSimAction[];
  executedSimActions?: ScheduledSimAction[];
  onExecuteNextSimAction?: () => void;
  onRunFullSimMatrix?: () => void;
  simMatrixResult?: {
    messages: SimulatedDirectMessage[];
    statsByUid: Record<string, { sent: number; received: number }>;
    totalMessages: number;
    allUsersValidated: boolean;
  };
  simHealthChecks?: SubsystemHealthCheck[];
  onStartDirectChatWithMember?: (member: PublicProfile) => void;
}

const ROLE_LABELS: Record<UserRoleTier, { label: string; summary: string }> = {
  founder: {
    label: 'Founder · מייסד',
    summary: 'שליטה מלאה: תפקידים, מונטיזציה, דמויות מערכת ויומן ביקורת',
  },
  admin: {
    label: 'Admin · מנהל ראשי',
    summary: 'ניהול קהילה גלובלי, הודעות מערכת וטיפול בבקשות ניהול',
  },
  sub_admin: {
    label: 'Sub-Community Admin · מנהל תת-קהילה',
    summary: 'הרשאות מחיקה ונעיצה מוגבלות אך ורק לקהילות המוקצות',
  },
  system_user: {
    label: 'System / Editorial · עורך מערכת',
    summary: 'פרסום עדכונים וכתבות רשמיות באמצעות דמויות מערכת מאומתות',
  },
  user: {
    label: 'User · חבר קהילה',
    summary: 'גישה רגילה לפורומים, צ׳אט, וידאו ומוזיקה',
  },
};

const MODERATABLE_SUBSITES: { id: SubsiteId; label: string }[] = SUBSITES.map((s) => ({
  id: s.id,
  label: s.titleHe || s.shortLabelHe,
}));

export function GovernanceConsoleModal({
  open,
  onClose,
  currentUid,
  currentEmail,
  currentDisplayName,
  currentRole,
  isFounder,
  rolePreview,
  onChangeRolePreview,
  members,
  roleAssignments,
  applications,
  systemPersonas,
  auditLogs,
  triageItems,
  affiliateLinks,
  editorialArticles,
  abExperiments,
  globalConfig,
  contextMediaSettings = [],
  publicRooms = [],
  assignedSubsites = [],
  initialTab = 'triage',
  simulationState,
  onChangeSimulationState,
  scheduledSimActions = [],
  executedSimActions = [],
  onExecuteNextSimAction,
  onRunFullSimMatrix,
  simMatrixResult,
  simHealthChecks = [],
  onStartDirectChatWithMember,
}: GovernanceConsoleModalProps) {
  const [tab, setTab] = useState<
    | 'ai_planner'
    | 'triage'
    | 'simulation'
    | 'roles'
    | 'applications'
    | 'editorial'
    | 'personas'
    | 'media'
    | 'platform'
    | 'security'
    | 'audit'
  >(initialTab);

  useEffect(() => {
    if (open && initialTab) {
      setTab(initialTab);
    }
  }, [open, initialTab]);
  const [searchMember, setSearchMember] = useState('');
  const [selectedUid, setSelectedUid] = useState<string>('');
  const [draftRole, setDraftRole] = useState<UserRoleTier>('user');
  const [draftSubsites, setDraftSubsites] = useState<string[]>([]);
  const [draftNote, setDraftNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>('');

  // Persona form state (Founder only)
  const [personaName, setPersonaName] = useState('');
  const [personaHandle, setPersonaHandle] = useState('');
  const [personaBadge, setPersonaBadge] = useState('מערכת רשמית');
  const [personaBio, setPersonaBio] = useState('');
  const [personaAvatar, setPersonaAvatar] = useState<string>(ENRICHED_AVATARS[0]?.url || '');

  // Platform config draft state
  const [monetizationEnabled, setMonetizationEnabled] = useState(globalConfig.monetizationEnabled);
  const [adsEnabled, setAdsEnabled] = useState(globalConfig.adsEnabled);
  const [affiliateCardsEnabled, setAffiliateCardsEnabled] = useState(globalConfig.affiliateCardsEnabled);
  const [slotForumFeedEnabled, setSlotForumFeedEnabled] = useState(globalConfig.slotForumFeedEnabled ?? true);
  const [slotChatLobbyEnabled, setSlotChatLobbyEnabled] = useState(globalConfig.slotChatLobbyEnabled ?? true);
  const [slotNewsEnabled, setSlotNewsEnabled] = useState(globalConfig.slotNewsEnabled ?? true);
  const [slotMediaEnabled, setSlotMediaEnabled] = useState(globalConfig.slotMediaEnabled ?? true);
  const [announcementText, setAnnouncementText] = useState(globalConfig.globalAnnouncementText);
  const [announcementActive, setAnnouncementActive] = useState(globalConfig.globalAnnouncementActive);

  // Live auth config from server /api/auth/config
  const [serverAuthConfig, setServerAuthConfig] = useState<{
    liveDomain: string;
    authDomain: string;
    callbackUrl: string;
    scopes: string[];
  } | null>(null);

  useEffect(() => {
    setMonetizationEnabled(globalConfig.monetizationEnabled);
    setAdsEnabled(globalConfig.adsEnabled);
    setAffiliateCardsEnabled(globalConfig.affiliateCardsEnabled);
    setSlotForumFeedEnabled(globalConfig.slotForumFeedEnabled ?? true);
    setSlotChatLobbyEnabled(globalConfig.slotChatLobbyEnabled ?? true);
    setSlotNewsEnabled(globalConfig.slotNewsEnabled ?? true);
    setSlotMediaEnabled(globalConfig.slotMediaEnabled ?? true);
    setAnnouncementText(globalConfig.globalAnnouncementText);
    setAnnouncementActive(globalConfig.globalAnnouncementActive);
  }, [globalConfig]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch('/api/auth/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.ok) return;
        setServerAuthConfig({
          liveDomain: data.liveDomain,
          authDomain: data.authDomain,
          callbackUrl: data.callbackUrl,
          scopes: Array.isArray(data.scopes) ? data.scopes : ['openid', 'email', 'profile'],
        });
      })
      .catch(() => {
        const fallback = getAuthRuntimeConfig();
        if (active) {
          setServerAuthConfig({
            liveDomain: fallback.liveDomain,
            authDomain: fallback.authDomain,
            callbackUrl: fallback.callbackUrl,
            scopes: [...fallback.scopes],
          });
        }
      });
    return () => {
      active = false;
    };
  }, [open]);

  const pendingAppsCount = useMemo(
    () => applications.filter((a) => a.status === 'pending').length,
    [applications]
  );

  const filteredMembers = useMemo(() => {
    const q = searchMember.trim().toLowerCase();
    return members
      .filter((m) => {
        if (!q) return true;
        return (
          m.displayName.toLowerCase().includes(q) ||
          m.handle.toLowerCase().includes(q) ||
          m.uid.toLowerCase().includes(q)
        );
      })
      .slice(0, 40);
  }, [members, searchMember]);

  if (!open) return null;

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const appendAuditLogToBatch = (
    batch: WriteBatch,
    action: string,
    targetType: string,
    targetId: string,
    details: string
  ) => {
    const logRef = doc(collection(db, 'auditLogs'));
    batch.set(logRef, {
      actorUid: currentUid,
      actorName: currentDisplayName.slice(0, 80),
      actorRole: currentRole,
      action: action.slice(0, 80),
      targetType: targetType.slice(0, 40),
      targetId: targetId.slice(0, 128),
      details: details.slice(0, 400),
      createdAt: serverTimestamp(),
    });
  };

  const writeAuditLog = async (
    action: string,
    targetType: string,
    targetId: string,
    details: string
  ) => {
    try {
      await addDoc(collection(db, 'auditLogs'), {
        actorUid: currentUid,
        actorName: currentDisplayName.slice(0, 80),
        actorRole: currentRole,
        action: action.slice(0, 80),
        targetType: targetType.slice(0, 40),
        targetId: targetId.slice(0, 128),
        details: details.slice(0, 400),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'auditLogs');
    }
  };

  const handleSelectMember = (member: PublicProfile) => {
    setSelectedUid(member.uid);
    const existing = roleAssignments[member.uid];
    setDraftRole(existing?.role || 'user');
    setDraftSubsites(existing?.assignedSubsites || []);
    setDraftNote(existing?.note || '');
  };

  const toggleSubsiteSelection = (subId: string) => {
    setDraftSubsites((prev) =>
      prev.includes(subId) ? prev.filter((id) => id !== subId) : [...prev, subId].slice(0, 20)
    );
  };

  const handleSaveRole = async () => {
    if (!isFounder || !selectedUid) return;
    setBusyId(`role-${selectedUid}`);
    try {
      const assigned = draftRole === 'sub_admin' ? draftSubsites : [];
      const batch = writeBatch(db);
      batch.set(doc(db, 'userRoles', selectedUid), {
        uid: selectedUid,
        role: draftRole,
        assignedSubsites: assigned,
        assignedBy: currentUid,
        assignedByEmail: currentEmail.slice(0, 160),
        note: draftNote.trim().slice(0, 240),
        updatedAt: serverTimestamp(),
      });
      appendAuditLogToBatch(
        batch,
        'assign_role',
        'userRole',
        selectedUid,
        `הוגדר תפקיד ${draftRole}${assigned.length ? ` לקהילות: ${assigned.join(', ')}` : ''}`
      );
      await batch.commit();
      showToast('הרשאות התפקיד נשמרו ונאכפות כעת בשרת.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `userRoles/${selectedUid}`);
      showToast('שגיאה בעדכון התפקיד (ודא שיש לך הרשאת Founder).');
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewApplication = async (
    app: ModeratorApplication,
    decision: 'approved' | 'rejected'
  ) => {
    setBusyId(`app-${app.id}`);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'moderatorApplications', app.id), {
        status: decision,
        reviewedBy: currentUid,
        reviewNote: decision === 'approved' ? 'אושר ע״י ההנהלה' : 'נדחה ע״י ההנהלה',
        updatedAt: serverTimestamp(),
      });

      // If Founder approves, automatically grant sub_admin for that subsite in the same atomic batch
      if (decision === 'approved' && isFounder) {
        const currentAssignment = roleAssignments[app.applicantUid];
        const nextSubsites = Array.from(
          new Set([...(currentAssignment?.assignedSubsites || []), app.subsite])
        ).slice(0, 20);
        const nextRole: UserRoleTier =
          currentAssignment?.role === 'founder' || currentAssignment?.role === 'admin'
            ? currentAssignment.role
            : 'sub_admin';
        batch.set(doc(db, 'userRoles', app.applicantUid), {
          uid: app.applicantUid,
          role: nextRole,
          assignedSubsites: nextSubsites,
          assignedBy: currentUid,
          assignedByEmail: currentEmail.slice(0, 160),
          note: `אושר מבקשת ניהול ל-${app.subsite}`,
          updatedAt: serverTimestamp(),
        });
      }

      appendAuditLogToBatch(
        batch,
        decision === 'approved' ? 'approve_mod_application' : 'reject_mod_application',
        'moderatorApplication',
        app.id,
        `${decision === 'approved' ? 'אושרה' : 'נדחתה'} בקשת ניהול של ${app.applicantName} עבור ${app.subsite}`
      );
      await batch.commit();
      showToast(
        decision === 'approved'
          ? isFounder
            ? `הבקשה אושרה והמשתמש קיבל הרשאת מנהל עבור ${app.subsite}.`
            : 'הבקשה סומנה כמאושרת — המייסד יכול להפעיל את ההרשאה בטאב התפקידים.'
          : 'הבקשה נדחתה ונרשמה ביומן הביקורת.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `moderatorApplications/${app.id}`);
      showToast('לא ניתן היה לעדכן את הבקשה.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreatePersona = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFounder) return;
    const cleanName = personaName.trim();
    const cleanHandle = personaHandle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '');
    if (cleanName.length < 2 || cleanHandle.length < 2) {
      showToast('יש להזין שם תצוגה וכינוי באנגלית (לפחות 2 תווים).');
      return;
    }
    const personaId = `ed_${cleanHandle}_${Date.now().toString(36).slice(-4)}`;
    setBusyId('create-persona');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'systemPersonas', personaId), {
        id: personaId,
        displayName: cleanName.slice(0, 60),
        handle: cleanHandle.slice(0, 36),
        avatarUrl: personaAvatar.slice(0, 500),
        badgeLabel: personaBadge.trim().slice(0, 36) || 'מערכת רשמית',
        bio: personaBio.trim().slice(0, 240) || 'חשבון עריכה רשמי של chatfxp.com',
        isActive: true,
        createdBy: currentUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      appendAuditLogToBatch(
        batch,
        'create_editorial_persona',
        'systemPersona',
        personaId,
        `נוצרה דמות מערכת רשמית: ${cleanName} (@${cleanHandle})`
      );
      await batch.commit();
      setPersonaName('');
      setPersonaHandle('');
      setPersonaBio('');
      showToast(`דמות המערכת "${cleanName}" נוצרה וזמינה כעת בתיבת פרסום הפוסטים.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `systemPersonas/${personaId}`);
      showToast('שגיאה ביצירת דמות המערכת.');
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePersonaActive = async (persona: SystemPersona) => {
    if (!isFounder) return;
    setBusyId(`persona-${persona.id}`);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'systemPersonas', persona.id), {
        isActive: !persona.isActive,
        updatedAt: serverTimestamp(),
      });
      appendAuditLogToBatch(
        batch,
        'toggle_editorial_persona',
        'systemPersona',
        persona.id,
        `סטטוס דמות "${persona.displayName}" שונה ל-${!persona.isActive ? 'פעיל' : 'מושהה'}`
      );
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `systemPersonas/${persona.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePersona = async (persona: SystemPersona) => {
    if (!isFounder) return;
    setBusyId(`persona-del-${persona.id}`);
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'systemPersonas', persona.id));
      appendAuditLogToBatch(
        batch,
        'delete_editorial_persona',
        'systemPersona',
        persona.id,
        `נמחקה דמות מערכת: ${persona.displayName}`
      );
      await batch.commit();
      showToast('דמות המערכת הוסרה.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `systemPersonas/${persona.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePlatformConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('save-platform');
    try {
      const ref = doc(db, 'globalConfig', 'portal');
      const batch = writeBatch(db);
      if (isFounder) {
        batch.set(ref, {
          monetizationEnabled,
          adsEnabled,
          affiliateCardsEnabled,
          slotForumFeedEnabled,
          slotChatLobbyEnabled,
          slotNewsEnabled,
          slotMediaEnabled,
          globalAnnouncementText: announcementText.trim().slice(0, 240),
          globalAnnouncementActive: announcementActive,
          updatedBy: currentUid,
          updatedAt: serverTimestamp(),
        });
      } else {
        // Admin is strictly scoped by Firestore rules to announcements only
        batch.update(ref, {
          globalAnnouncementText: announcementText.trim().slice(0, 240),
          globalAnnouncementActive: announcementActive,
          updatedBy: currentUid,
          updatedAt: serverTimestamp(),
        });
      }
      appendAuditLogToBatch(
        batch,
        'update_global_config',
        'globalConfig',
        'portal',
        isFounder
          ? `מונטיזציה: ${monetizationEnabled ? 'פעיל' : 'כבוי'} · הודעה גלובלית: ${announcementActive ? 'פעילה' : 'כבויה'}`
          : `עדכון הודעה גלובלית: ${announcementActive ? 'פעילה' : 'כבויה'}`
      );
      await batch.commit();
      showToast('הגדרות הפלטפורמה עודכנו ונרשמו ביומן הביקורת.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'globalConfig/portal');
      showToast('לא ניתן היה לשמור את הגדרות הפלטפורמה.');
    } finally {
      setBusyId(null);
    }
  };

  const selectedMember = members.find((m) => m.uid === selectedUid) || null;

  const openTriageCount = triageItems.filter((t) => t.status !== 'resolved').length;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 backdrop-blur-md bg-black/45 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="לוח ממשל, תפקידים ובקרת מערכת"
    >
      <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-white/10 ring-1 ring-black/[0.04] dark:ring-white/[0.06] rounded-3xl max-w-5xl w-[94vw] max-h-[88vh] flex flex-col shadow-[0_24px_70px_-16px_rgba(15,23,42,0.28),0_4px_16px_-4px_rgba(15,23,42,0.08)] dark:shadow-[0_28px_80px_-16px_rgba(0,0,0,0.65)]">
        {/* Sticky Top Header + Role-View Switcher ("תצוגה בתור") + One-Click Security Audit Button */}
        <div className="sticky top-0 z-20 shrink-0 rounded-t-3xl bg-white/95 dark:bg-[#111827]/95 backdrop-blur-sm">
          <div className="px-6 pt-5 pb-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[#0f172a] dark:bg-slate-100 text-white dark:text-[#0f172a] flex items-center justify-center shrink-0 shadow-sm">
                {isFounder ? <Crown className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <h2 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.015em] text-[#0f172a] dark:text-slate-50 leading-tight truncate">
                  לוח הבקרה למייסד ומנהלים · chatfxp.com
                </h2>
                <p className="text-[13.5px] sm:text-[14px] font-normal text-[#64748b] dark:text-slate-400 leading-[1.45] truncate mt-0.5">
                  {ROLE_LABELS[currentRole].label} · הגנת שרת ומסד נתונים מלאה
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isFounder && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700">
                  <Eye className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="text-[13px] font-semibold text-[#0f172a] dark:text-slate-200 whitespace-nowrap">
                    תצוגה בתור:
                  </span>
                  <select
                    aria-label="תצוגה בתור"
                    value={rolePreview?.role || 'founder'}
                    onChange={(e) => {
                      const nextRole = e.target.value as UserRoleTier;
                      if (nextRole === 'founder') {
                        onChangeRolePreview(null);
                      } else {
                        onChangeRolePreview({
                          role: nextRole,
                          subsite: rolePreview?.subsite || 'forum',
                        });
                      }
                    }}
                    className="bg-transparent text-[13px] font-semibold text-[#0f172a] dark:text-white focus:outline-none cursor-pointer"
                  >
                    <option value="founder" className="text-[#0f172a]">Founder · מייסד</option>
                    <option value="admin" className="text-[#0f172a]">Admin · מנהל ראשי</option>
                    <option value="sub_admin" className="text-[#0f172a]">Sub-Community Admin</option>
                    <option value="system_user" className="text-[#0f172a]">System / Alter-User</option>
                    <option value="user" className="text-[#0f172a]">User · משתמש רגיל</option>
                  </select>
                  {rolePreview?.role === 'sub_admin' && (
                    <select
                      aria-label="בחר תת-קהילה לתצוגה"
                      value={rolePreview.subsite}
                      onChange={(e) =>
                        onChangeRolePreview({
                          role: 'sub_admin',
                          subsite: e.target.value as SubsiteId,
                        })
                      }
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-0.5 text-[12px] font-mono text-slate-800 dark:text-slate-200"
                    >
                      {MODERATABLE_SUBSITES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.id}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {isFounder && (
                <button
                  type="button"
                  onClick={() => setTab('security')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] sm:text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors shadow-xs"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  בדיקת אבטחה והרשאות
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="סגור"
                className="p-2 rounded-xl text-[#64748b] hover:text-[#0f172a] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Non-Clipped RTL Tab Strip */}
          <nav
            aria-label="לשוניות לוח הבקרה"
            className="px-6 py-3 border-b border-slate-200/75 dark:border-slate-800/80 bg-slate-50/75 dark:bg-slate-900/55 flex items-center gap-2 overflow-x-auto scrollbar-none sm:flex-wrap sm:overflow-visible"
          >
            <button
              type="button"
              onClick={() => setTab('ai_planner')}
              className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-semibold leading-snug inline-flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'ai_planner'
                  ? 'bg-[#0f5e43] text-white shadow-xs'
                  : 'text-[#0f5e43] dark:text-emerald-300 bg-emerald-50/85 dark:bg-emerald-950/35 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>מתכנן AI · <span className="tabular-nums">50</span> עורכים</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('triage')}
              className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-semibold leading-snug inline-flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'triage'
                  ? 'bg-[#0f172a] dark:bg-white text-white dark:text-[#0f172a] shadow-xs'
                  : 'text-[#475569] dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-slate-800'
              }`}
            >
              <Activity className="w-3.5 h-3.5 shrink-0" />
              <span>תור תקלות וניהול</span>
              <span className="tabular-nums opacity-80">({openTriageCount})</span>
            </button>

            {simulationState && onChangeSimulationState && simMatrixResult && (
              <button
                type="button"
                onClick={() => setTab('simulation')}
                className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-semibold leading-snug inline-flex items-center justify-center gap-1.5 transition-colors ${
                  tab === 'simulation'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-emerald-700 dark:text-emerald-300 bg-emerald-50/85 dark:bg-emerald-950/35 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span><span className="tabular-nums">50</span> פרופילים</span>
                <span className="tabular-nums opacity-85">({simulationState.activeProfileIds.length}/50)</span>
              </button>
            )}

            {isFounder && (
              <button
                type="button"
                onClick={() => setTab('editorial')}
                className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-semibold leading-snug inline-flex items-center justify-center gap-1.5 transition-colors ${
                  tab === 'editorial'
                    ? 'bg-[#0f172a] dark:bg-white text-white dark:text-[#0f172a] shadow-xs'
                    : 'text-[#475569] dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-slate-800'
                }`}
              >
                <Newspaper className="w-3.5 h-3.5 shrink-0" />
                <span>מערכת חדשות ו-/go/</span>
              </button>
            )}

            {isFounder && (
              <button
                type="button"
                onClick={() => setTab('roles')}
                className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-semibold leading-snug inline-flex items-center justify-center gap-1.5 transition-colors ${
                  tab === 'roles'
                    ? 'bg-[#0f172a] dark:bg-white text-white dark:text-[#0f172a] shadow-xs'
                    : 'text-[#475569] dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-slate-800'
                }`}
              >
                <UserCog className="w-3.5 h-3.5 shrink-0" />
                <span><span className="tabular-nums">5</span> דרגות הרשאה</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setTab('applications')}
              className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-semibold leading-snug inline-flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'applications'
                  ? 'bg-[#0f172a] dark:bg-white text-white dark:text-[#0f172a] shadow-xs'
                  : 'text-[#475569] dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-slate-800'
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
              <span>בקשות ניהול</span>
              {pendingAppsCount > 0 ? (
                <span className="px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[11px] font-semibold tabular-nums leading-none">
                  {pendingAppsCount}
                </span>
              ) : (
                <span className="tabular-nums opacity-75">(0)</span>
              )}
            </button>

            {isFounder && (
              <button
                type="button"
                onClick={() => setTab('personas')}
                className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-semibold leading-snug inline-flex items-center justify-center gap-1.5 transition-colors ${
                  tab === 'personas'
                    ? 'bg-[#0f172a] dark:bg-white text-white dark:text-[#0f172a] shadow-xs'
                    : 'text-[#475569] dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-slate-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>דמויות מערכת</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setTab('media')}
              className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-semibold leading-snug inline-flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'media'
                  ? 'bg-[#0f172a] dark:bg-white text-white dark:text-[#0f172a] shadow-xs'
                  : 'text-[#475569] dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-slate-800'
              }`}
            >
              <Music2 className="w-3.5 h-3.5 shrink-0" />
              <span>מדיה לפי הקשר</span>
              <span className="tabular-nums opacity-80">({contextMediaSettings.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('platform')}
              className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-semibold leading-snug inline-flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'platform'
                  ? 'bg-[#0f172a] dark:bg-white text-white dark:text-[#0f172a] shadow-xs'
                  : 'text-[#475569] dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-slate-800'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5 shrink-0" />
              <span>{isFounder ? 'מונטיזציה, A/B והודעות' : 'הודעות מערכת'}</span>
            </button>

            {isFounder && (
              <button
                type="button"
                onClick={() => setTab('security')}
                className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-semibold leading-snug inline-flex items-center justify-center gap-1.5 transition-colors ${
                  tab === 'security'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>בדיקת אבטחה והרשאות</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setTab('audit')}
              className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-[13px] sm:text-[13.5px] font-semibold leading-snug inline-flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'audit'
                  ? 'bg-[#0f172a] dark:bg-white text-white dark:text-[#0f172a] shadow-xs'
                  : 'text-[#475569] dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-slate-800'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5 shrink-0" />
              <span>יומן ביקורת</span>
              <span className="tabular-nums opacity-80">({auditLogs.length})</span>
            </button>
          </nav>

          {feedback && (
            <div className="px-6 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-900/50 text-[13.5px] font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-5 rounded-b-3xl">
          {/* TAB: 50-USER ADMIN AI TASK PLANNER & SSE GENERATOR (Cloudflare Free Tier) */}
          {tab === 'ai_planner' && (
            <AdminAiTaskPlannerPanel
              currentEmail={currentEmail}
              currentDisplayName={currentDisplayName}
            />
          )}

          {/* TAB 0: TRIAGE QUEUE & WAITING ON FOUNDER INBOX */}
          {tab === 'triage' && (
            <FounderTriageBoard
              triageItems={triageItems}
              applications={applications}
              currentUid={currentUid}
              isFounder={isFounder}
              onWriteAuditLog={writeAuditLog}
              onToast={showToast}
              onJumpToApps={() => setTab('applications')}
            />
          )}

          {/* TAB: EDITORIAL & AFFILIATE /go/ STUDIO */}
          {tab === 'editorial' && isFounder && (
            <div className="space-y-6">
              <FounderGrowthMetricsCard />
              <FounderEditorialAndAffiliatePanel
                currentUid={currentUid}
                isFounder={isFounder}
                systemPersonas={systemPersonas}
                editorialArticles={editorialArticles}
                affiliateLinks={affiliateLinks}
                onWriteAuditLog={writeAuditLog}
                onToast={showToast}
              />
            </div>
          )}

          {/* TAB: CONTEXT MEDIA PER SECTION & ROOM (ZERO-API EMBEDS) */}
          {tab === 'media' && (
            <ContextMediaManagerPanel
              currentUid={currentUid}
              isGlobalAdmin={currentRole === 'founder' || currentRole === 'admin'}
              assignedSubsites={assignedSubsites}
              dbSettings={contextMediaSettings}
              publicRooms={publicRooms}
              onSaved={(msg) => showToast(msg)}
            />
          )}

          {/* TAB: ONE-CLICK LIVE SECURITY AUDIT */}
          {tab === 'security' && isFounder && (
            <LiveSecurityAuditPanel isFounder={isFounder} onWriteAuditLog={writeAuditLog} />
          )}

          {/* TAB 1: 5-TIER ROLE MANAGER (FOUNDER ONLY) */}
          {tab === 'roles' && isFounder && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Members List */}
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] sm:text-[15px] font-semibold text-[#0f172a] dark:text-slate-100 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#64748b]" />
                    <span>חברי הקהילה</span>
                    <span className="tabular-nums text-[#64748b] dark:text-slate-400">({members.length})</span>
                  </h3>
                </div>
                <input
                  type="text"
                  value={searchMember}
                  onChange={(e) => setSearchMember(e.target.value)}
                  placeholder="חפש לפי שם, @כינוי או UID..."
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[13.5px] text-[#0f172a] dark:text-slate-100 placeholder:text-[#64748b]"
                />
                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 max-h-[380px] overflow-y-auto">
                  {filteredMembers.map((member) => {
                    const roleDoc = roleAssignments[member.uid];
                    const tier: UserRoleTier = roleDoc?.role || 'user';
                    const isSelected = selectedUid === member.uid;
                    return (
                      <button
                        key={member.uid}
                        type="button"
                        onClick={() => handleSelectMember(member)}
                        className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-right transition-colors ${
                          isSelected
                            ? 'bg-blue-50 dark:bg-blue-950/35'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-900/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <UserAvatar src={member.avatarUrl} name={member.displayName} size="xs" />
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-[#0f172a] dark:text-slate-100 truncate">
                              {member.displayName}
                            </div>
                            <div className="text-[12px] font-mono text-[#64748b] dark:text-slate-400 truncate">
                              @{member.handle}
                            </div>
                          </div>
                        </div>
                        <span className="text-[12px] font-mono text-slate-600 dark:text-slate-300 shrink-0">
                          {tier}
                        </span>
                      </button>
                    );
                  })}
                  {filteredMembers.length === 0 && (
                    <div className="p-6 text-center text-[13.5px] text-[#64748b] dark:text-slate-400 leading-[1.45]">
                      לא נמצאו משתמשים תואמים.
                    </div>
                  )}
                </div>
              </div>

              {/* Role Assignment Editor */}
              <div className="lg:col-span-7">
                {selectedMember ? (
                  <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-4">
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar
                          src={selectedMember.avatarUrl}
                          name={selectedMember.displayName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-[15px] font-semibold text-[#0f172a] dark:text-white truncate">
                            {selectedMember.displayName}
                          </div>
                          <div className="text-[12.5px] font-mono text-[#64748b] dark:text-slate-400 truncate">
                            @{selectedMember.handle} · {selectedMember.uid.slice(0, 12)}...
                          </div>
                        </div>
                      </div>
                      <span className="text-[13px] font-mono text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                        {selectedMember.postsCount} פוסטים
                      </span>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-[14px] font-semibold text-[#0f172a] dark:text-slate-200">
                        בחר רמת הרשאה (5 דרגות):
                      </label>
                      <div className="grid grid-cols-1 gap-2">
                        {(
                          ['founder', 'admin', 'sub_admin', 'system_user', 'user'] as UserRoleTier[]
                        ).map((tier) => (
                          <label
                            key={tier}
                            className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                              draftRole === tier
                                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                            }`}
                          >
                            <input
                              type="radio"
                              name="role-tier"
                              checked={draftRole === tier}
                              onChange={() => setDraftRole(tier)}
                              className="mt-1 text-blue-600"
                            />
                            <div className="min-w-0">
                              <div className="text-[14px] font-semibold text-[#0f172a] dark:text-slate-100">
                                {ROLE_LABELS[tier].label}
                              </div>
                              <div className="text-[13px] font-normal text-[#64748b] dark:text-slate-400 leading-[1.45]">
                                {ROLE_LABELS[tier].summary}
                              </div>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>

                    {draftRole === 'sub_admin' && (
                      <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                        <div className="text-[14px] font-semibold text-[#0f172a] dark:text-slate-200">
                          קהילות מוקצות לניהול (מוגבל אך ורק אליהן ב-Firestore Rules):
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {MODERATABLE_SUBSITES.map((sub) => {
                            const active = draftSubsites.includes(sub.id);
                            return (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() => toggleSubsiteSelection(sub.id)}
                                className={`px-3 py-1.5 rounded-xl border text-right text-[13px] font-semibold transition-colors flex items-center justify-between gap-1 ${
                                  active
                                    ? 'border-blue-600 bg-blue-600 text-white'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                <span className="truncate">{sub.id}</span>
                                {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-[14px] font-semibold text-[#0f172a] dark:text-slate-200 mb-1.5">
                        הערת ביקורת פנימית (אופציונלי)
                      </label>
                      <input
                        type="text"
                        maxLength={240}
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        placeholder="לדוגמה: מונה לניהול פורום טכנולוגיה ע״י המייסד"
                        className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[13.5px] text-[#0f172a] dark:text-slate-100 placeholder:text-[#64748b]"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={busyId === `role-${selectedMember.uid}`}
                        onClick={() => void handleSaveRole()}
                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <UserCheck className="w-4 h-4" />
                        {busyId === `role-${selectedMember.uid}` ? 'שומר הרשאה...' : 'שמור הרשאה בשרת'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="h-full min-h-[260px] rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center p-6 text-center text-[13.5px] text-[#64748b] dark:text-slate-400 leading-[1.45] gap-2">
                    <Shield className="w-6 h-6 text-slate-400" />
                    <p>בחר חבר קהילה מהרשימה כדי להקצות או לשלול תפקיד בהיררכיית 5 הדרגות.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SELF-SERVE MODERATOR APPLICATIONS QUEUE */}
          {tab === 'applications' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-[#0f172a] dark:text-white">
                  תור בקשות לניהול תת-קהילות{' '}
                  <span className="tabular-nums text-[#64748b] dark:text-slate-400">({applications.length})</span>
                </h3>
                <span className="text-[13.5px] font-normal text-[#64748b] dark:text-slate-400 leading-[1.45]">
                  {isFounder
                    ? 'אישור בקשה מקצה אוטומטית הרשאת Sub-Community Admin לקהילה המבוקשת'
                    : 'מנהל ראשי יכול לאשר/לדחות מועמדות לתיעוד ביומן הביקורת'}
                </span>
              </div>

              {applications.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-[13.5px] text-[#64748b] dark:text-slate-400 leading-[1.45]">
                  אין כרגע בקשות ניהול בתור. משתמשים מחוברים יכולים להגיש מועמדות מתוך כל תת-קהילה.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="p-4 bg-white dark:bg-slate-900/50 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <UserAvatar src={app.applicantAvatar} name={app.applicantName} size="sm" />
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-[13.5px]">
                            <span className="font-semibold text-[#0f172a] dark:text-white">
                              {app.applicantName}
                            </span>
                            <span className="font-mono text-[#64748b]">@{app.applicantHandle}</span>
                            <span className="text-slate-300 dark:text-slate-700">|</span>
                            <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                              {app.subsite}.chatfxp.com
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-[#64748b] dark:text-slate-400 tabular-nums">
                            <span>ותק חשבון: {app.accountAgeDays} ימים</span>
                            <span>פוסטים שפורסמו: {app.postsCount}</span>
                            <span>
                              הוגש {formatHebrewTimeAgo(app.createdAtMs ? new Date(app.createdAtMs) : undefined)}
                            </span>
                          </div>
                          <p className="text-[13.5px] font-normal text-slate-700 dark:text-slate-300 leading-[1.45] pt-1">
                            {app.reason}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {app.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              disabled={busyId === `app-${app.id}`}
                              onClick={() => void handleReviewApplication(app, 'approved')}
                              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              אשר ניהול
                            </button>
                            <button
                              type="button"
                              disabled={busyId === `app-${app.id}`}
                              onClick={() => void handleReviewApplication(app, 'rejected')}
                              className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-slate-700 dark:text-slate-300 hover:text-rose-600 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              דחה
                            </button>
                          </>
                        ) : (
                          <span
                            className={`text-[13.5px] font-semibold ${
                              app.status === 'approved'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {app.status === 'approved' ? 'אושר' : 'נדחה'}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: OFFICIAL VERIFIED EDITORIAL PERSONAS (FOUNDER ONLY) */}
          {tab === 'personas' && isFounder && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <form
                onSubmit={handleCreatePersona}
                className="lg:col-span-5 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-3.5"
              >
                <div className="space-y-1">
                  <h3 className="text-[15px] font-semibold text-[#0f172a] dark:text-white">
                    יצירת דמות מערכת / עריכה (Alter-User)
                  </h3>
                  <p className="text-[13.5px] font-normal text-[#64748b] dark:text-slate-400 leading-[1.45]">
                    מאפשר לפרסם חדשות, עדכוני פלטפורמה וכתבות מערכת רשמיות בלי לחשוף את פרופיל ה-Founder האישי שלך.
                  </p>
                </div>

                <div>
                  <label className="block text-[14px] font-semibold text-[#0f172a] dark:text-slate-200 mb-1.5">
                    שם הדמות המאומתת
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={personaName}
                    onChange={(e) => setPersonaName(e.target.value)}
                    placeholder="לדוגמה: דסק החדשות של chatfxp"
                    className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[13.5px] text-[#0f172a] dark:text-slate-100 placeholder:text-[#64748b]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[14px] font-semibold text-[#0f172a] dark:text-slate-200 mb-1.5">
                      כינוי (@handle)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      required
                      maxLength={32}
                      value={personaHandle}
                      onChange={(e) => setPersonaHandle(e.target.value)}
                      placeholder="chatfxp_desk"
                      className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[13.5px] font-mono text-[#0f172a] dark:text-slate-100 placeholder:text-[#64748b]"
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-semibold text-[#0f172a] dark:text-slate-200 mb-1.5">
                      תווית מאומתת
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={32}
                      value={personaBadge}
                      onChange={(e) => setPersonaBadge(e.target.value)}
                      placeholder="מערכת רשמית"
                      className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[13.5px] text-[#0f172a] dark:text-slate-100 placeholder:text-[#64748b]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[14px] font-semibold text-[#0f172a] dark:text-slate-200 mb-1.5">
                    תיאור תפקיד הדמות
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={personaBio}
                    onChange={(e) => setPersonaBio(e.target.value)}
                    placeholder="עדכוני מערכת, שיתופי פעולה והודעות קהילה"
                    className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[13.5px] text-[#0f172a] dark:text-slate-100 placeholder:text-[#64748b]"
                  />
                </div>

                <div className="space-y-2">
                  <div className="text-[14px] font-semibold text-[#0f172a] dark:text-slate-200">
                    אווטאר לדמות:
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {ENRICHED_AVATARS.slice(0, 6).map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setPersonaAvatar(av.url)}
                        className={`p-1 rounded-xl border transition-colors ${
                          personaAvatar === av.url
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/30'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <UserAvatar src={av.url} name={av.label} size="xs" />
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busyId === 'create-persona'}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  {busyId === 'create-persona' ? 'יוצר דמות...' : 'צור דמות מערכת מאומתת'}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <h3 className="text-[15px] font-semibold text-[#0f172a] dark:text-slate-100">
                  דמויות מערכת פעילות{' '}
                  <span className="tabular-nums text-[#64748b] dark:text-slate-400">({systemPersonas.length})</span>
                </h3>
                {systemPersonas.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-[13.5px] text-[#64748b] dark:text-slate-400 leading-[1.45]">
                    עדיין לא נוצרו דמויות מערכת. צור דמות ראשונה כדי לפרסם עדכונים רשמיים בלי לחשוף את חשבון המייסד.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                    {systemPersonas.map((p) => (
                      <div
                        key={p.id}
                        className="p-4 bg-white dark:bg-slate-900/50 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <UserAvatar src={p.avatarUrl} name={p.displayName} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[14px] font-semibold text-[#0f172a] dark:text-white truncate">
                                {p.displayName}
                              </span>
                              <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                              <span className="text-[12.5px] text-blue-600 dark:text-blue-400 font-semibold">
                                {p.badgeLabel}
                              </span>
                            </div>
                            <div className="text-[13px] text-[#64748b] dark:text-slate-400 truncate leading-[1.45]">
                              @{p.handle} · {p.bio}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busyId === `persona-${p.id}`}
                            onClick={() => void handleTogglePersonaActive(p)}
                            className={`px-3 py-1.5 rounded-xl text-[13px] font-semibold border transition-colors ${
                              p.isActive
                                ? 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                                : 'border-slate-300 dark:border-slate-700 text-[#64748b]'
                            }`}
                          >
                            {p.isActive ? 'פעיל' : 'מושהה'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === `persona-del-${p.id}`}
                            onClick={() => void handleDeletePersona(p)}
                            aria-label="מחק דמות"
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: PLATFORM MONETIZATION, ANNOUNCEMENTS & LIVE OAUTH CONFIG */}
          {tab === 'platform' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <form
                onSubmit={handleSavePlatformConfig}
                className="lg:col-span-7 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4"
              >
                <h3 className="text-[15px] font-semibold text-[#0f172a] dark:text-white">
                  הודעה גלובלית והגדרות מונטיזציה
                </h3>

                <div className="space-y-2.5 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <div className="text-[14px] font-semibold text-[#0f172a] dark:text-white">
                        הצג באנר הודעה גלובלית בראש הפורטל
                      </div>
                      <div className="text-[13px] font-normal text-[#64748b] dark:text-slate-400 leading-[1.45]">
                        גלוי לכל המשתמשים בכל תת-הדומיינים בזמן אמת
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={announcementActive}
                      onChange={(e) => setAnnouncementActive(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600"
                    />
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={announcementText}
                    onChange={(e) => setAnnouncementText(e.target.value)}
                    placeholder="הודעה גלובלית רשמית לקהילה..."
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[13.5px] text-[#0f172a] dark:text-slate-100 placeholder:text-[#64748b]"
                  />
                </div>

                {isFounder && (
                  <div className="space-y-3">
                    <div className="text-[14px] font-semibold text-[#0f172a] dark:text-slate-200">
                      בקרת מונטיזציה (Founder בלבד — נאכף ב-Firestore Rules)
                    </div>
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <span className="text-[13.5px] text-slate-700 dark:text-slate-300">
                        הפעל מודול מונטיזציה חכם
                      </span>
                      <input
                        type="checkbox"
                        checked={monetizationEnabled}
                        onChange={(e) => setMonetizationEnabled(e.target.checked)}
                        className="w-4 h-4 rounded text-blue-600"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <span className="text-[13.5px] text-slate-700 dark:text-slate-300">
                        הצג שטחי פרסום משולבים
                      </span>
                      <input
                        type="checkbox"
                        checked={adsEnabled}
                        onChange={(e) => setAdsEnabled(e.target.checked)}
                        className="w-4 h-4 rounded text-blue-600"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <span className="text-[13.5px] text-slate-700 dark:text-slate-300">
                        הצג כרטיסי שותפים טבעיים (עמיד לחוסמי פרסומות)
                      </span>
                      <input
                        type="checkbox"
                        checked={affiliateCardsEnabled}
                        onChange={(e) => setAffiliateCardsEnabled(e.target.checked)}
                        className="w-4 h-4 rounded text-blue-600"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                      <label className="flex items-center justify-between gap-2 text-[13.5px] text-[#64748b] dark:text-slate-300 cursor-pointer">
                        <span>פיד פורומים</span>
                        <input
                          type="checkbox"
                          checked={slotForumFeedEnabled}
                          onChange={(e) => setSlotForumFeedEnabled(e.target.checked)}
                          className="w-4 h-4 rounded text-blue-600"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 text-[13.5px] text-[#64748b] dark:text-slate-300 cursor-pointer">
                        <span>לובי צ׳אט</span>
                        <input
                          type="checkbox"
                          checked={slotChatLobbyEnabled}
                          onChange={(e) => setSlotChatLobbyEnabled(e.target.checked)}
                          className="w-4 h-4 rounded text-blue-600"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 text-[13.5px] text-[#64748b] dark:text-slate-300 cursor-pointer">
                        <span>חדשות וכתבות</span>
                        <input
                          type="checkbox"
                          checked={slotNewsEnabled}
                          onChange={(e) => setSlotNewsEnabled(e.target.checked)}
                          className="w-4 h-4 rounded text-blue-600"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 text-[13.5px] text-[#64748b] dark:text-slate-300 cursor-pointer">
                        <span>וידאו ומוזיקה</span>
                        <input
                          type="checkbox"
                          checked={slotMediaEnabled}
                          onChange={(e) => setSlotMediaEnabled(e.target.checked)}
                          className="w-4 h-4 rounded text-blue-600"
                        />
                      </label>
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={busyId === 'save-platform'}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-[13.5px] font-semibold transition-colors"
                  >
                    {busyId === 'save-platform' ? 'שומר...' : 'שמור הגדרות מערכת'}
                  </button>
                </div>
              </form>

              <div className="lg:col-span-5 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-3">
                <div className="flex items-center gap-2 text-[15px] font-semibold text-[#0f172a] dark:text-white">
                  <Globe className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>תצורת Google Sign-In בסביבת הייצור</span>
                </div>
                <dl className="space-y-2 text-[13.5px]">
                  <div className="flex justify-between gap-2 py-1.5 border-b border-slate-200/70 dark:border-slate-800">
                    <dt className="text-[#64748b]">שיטת התחברות בלעדית</dt>
                    <dd className="font-mono font-semibold text-[#0f172a] dark:text-white">
                      Google OAuth Only
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 py-1.5 border-b border-slate-200/70 dark:border-slate-800">
                    <dt className="text-[#64748b]">Scopes מינימליים</dt>
                    <dd className="font-mono text-emerald-700 dark:text-emerald-400">
                      {(serverAuthConfig?.scopes || ['openid', 'email', 'profile']).join(', ')}
                    </dd>
                  </div>
                  <div className="py-1.5 border-b border-slate-200/70 dark:border-slate-800 space-y-0.5">
                    <dt className="text-[#64748b]">Live Domain (מ-ENV)</dt>
                    <dd dir="ltr" className="font-mono text-[12.5px] text-slate-800 dark:text-slate-200 break-all">
                      {serverAuthConfig?.liveDomain || getAuthRuntimeConfig().liveDomain}
                    </dd>
                  </div>
                  <div className="py-1.5 space-y-0.5">
                    <dt className="text-[#64748b]">OAuth Callback URL (מ-ENV)</dt>
                    <dd dir="ltr" className="font-mono text-[12.5px] text-slate-800 dark:text-slate-200 break-all">
                      {serverAuthConfig?.callbackUrl || getAuthRuntimeConfig().callbackUrl}
                    </dd>
                  </div>
                </dl>
              </div>

              {isFounder && (
                <div className="lg:col-span-12 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <FounderAbExperimentsPanel
                    currentUid={currentUid}
                    isFounder={isFounder}
                    experiments={abExperiments}
                    onToast={showToast}
                  />
                </div>
              )}
            </div>
          )}

          {/* TAB 5: IMMUTABLE SYSTEM AUDIT LOGS */}
          {tab === 'audit' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-[#0f172a] dark:text-white">
                  יומן ביקורת מערכת (Append-Only · בלתי ניתן לעריכה או מחיקה)
                </h3>
              </div>
              {auditLogs.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-[13.5px] text-[#64748b] dark:text-slate-400 leading-[1.45]">
                  עדיין לא נרשמו פעולות ממשל ביומן הביקורת.
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-[13.5px]">
                      <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[#64748b] dark:text-slate-400">
                        <tr>
                          <th className="px-3.5 py-2.5 font-semibold">זמן</th>
                          <th className="px-3.5 py-2.5 font-semibold">מבצע</th>
                          <th className="px-3.5 py-2.5 font-semibold">פעולה</th>
                          <th className="px-3.5 py-2.5 font-semibold">פירוט</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {auditLogs.map((log) => (
                          <tr key={log.id} className="bg-white dark:bg-slate-950/30">
                            <td className="px-3.5 py-2.5 whitespace-nowrap text-[#64748b] tabular-nums">
                              {formatHebrewTimeAgo(log.createdAtMs ? new Date(log.createdAtMs) : undefined)}
                            </td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap font-semibold text-[#0f172a] dark:text-slate-100">
                              {log.actorName}{' '}
                              <span className="font-mono text-[11.5px] font-normal text-[#64748b]">
                                ({log.actorRole})
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap font-mono text-[12px] text-blue-600 dark:text-blue-400">
                              {log.action}
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-700 dark:text-slate-300 leading-[1.45]">
                              {log.details}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: 50 ACTIVE PROFILES & 50x50 SIMULATION ORCHESTRATOR */}
          {tab === 'simulation' &&
            simulationState &&
            onChangeSimulationState &&
            simMatrixResult && (
              <AdminSimulationOrchestratorPanel
                state={simulationState}
                onChangeState={onChangeSimulationState}
                scheduledActions={scheduledSimActions}
                executedActions={executedSimActions}
                onExecuteNextAction={() => onExecuteNextSimAction?.()}
                onRunFullMatrix={() => onRunFullSimMatrix?.()}
                matrixResult={simMatrixResult}
                healthChecks={simHealthChecks}
                onStartDirectChat={onStartDirectChatWithMember}
                onToast={showToast}
              />
            )}
        </div>
      </div>
    </div>
  );
}
