import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { createApp } from '../server.ts';
import type { TokenVerifierFn, VerifiedActor } from '../src/server/authAndSeo.ts';
import { runFullSecurityAudit } from '../src/server/securityAuditEngine.ts';

interface ExtraAssertion {
  id: string;
  category: string;
  role: string;
  description: string;
  passed: boolean;
  detail: string;
}

const TEST_ACTORS: Record<string, VerifiedActor> = {
  tok_user: {
    uid: 'uid-user-1',
    email: 'member@example.com',
    emailVerified: true,
    role: 'user',
    assignedSubsites: [],
  },
  tok_sub_admin_jobs: {
    uid: 'uid-subadmin-jobs',
    email: 'jobs-mod@example.com',
    emailVerified: true,
    role: 'sub_admin',
    assignedSubsites: ['jobs'],
  },
  tok_admin: {
    uid: 'uid-admin-1',
    email: 'site-admin@example.com',
    emailVerified: true,
    role: 'admin',
    assignedSubsites: [],
  },
  tok_founder: {
    uid: 'uid-founder-1',
    email: 'karmakurastudio@gmail.com',
    emailVerified: true,
    role: 'founder',
    assignedSubsites: [],
  },
};

/**
 * Deterministic in-process verifier for automated test execution.
 * Strictly returns null for any unknown, empty, malformed, or forged JWT so
 * spoofed-header and forged-token attack tests hit real 401 rejection.
 */
const testTokenVerifier: TokenVerifierFn = async (token: string) => {
  return TEST_ACTORS[token] ?? null;
};

async function reqJson(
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

async function main() {
  const app = await createApp({
    skipVite: true,
    tokenVerifier: testTokenVerifier,
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Run the shared full security audit engine (firestore.rules + live Express HTTP probes)
    const auditSummary = await runFullSecurityAudit({
      baseUrl,
      rulesPath: path.resolve(process.cwd(), 'firestore.rules'),
      roleTokens: {
        user: 'tok_user',
        sub_admin: 'tok_sub_admin_jobs',
        admin: 'tok_admin',
        founder: 'tok_founder',
      },
    });

    // 2. Run exhaustive per-role attack matrix across all 5 roles & 5 vectors + SEO/go verification
    const extras: ExtraAssertion[] = [];

    const check = (
      id: string,
      category: string,
      role: string,
      description: string,
      passed: boolean,
      detail: string,
    ) => {
      extras.push({ id, category, role, description, passed, detail });
    };

    // (a) Admin panel, founder triage logs, users directory, affiliate /go/ settings & live audit endpoint
    const subAdminTriage = await reqJson(baseUrl, '/api/admin/triage-logs', {
      headers: { Authorization: 'Bearer tok_sub_admin_jobs' },
    });
    check(
      'matrix_subadmin_triage_blocked',
      'admin_panel',
      'sub_admin',
      'Sub-Admin blocked from global founder triage logs',
      subAdminTriage.status === 403,
      `HTTP ${subAdminTriage.status}`,
    );

    const subAdminUsers = await reqJson(baseUrl, '/api/admin/users-directory', {
      headers: { Authorization: 'Bearer tok_sub_admin_jobs' },
    });
    check(
      'matrix_subadmin_users_blocked',
      'admin_panel',
      'sub_admin',
      'Sub-Admin blocked from full users directory',
      subAdminUsers.status === 403,
      `HTTP ${subAdminUsers.status}`,
    );

    const userAffiliate = await reqJson(baseUrl, '/api/admin/affiliate-settings', {
      headers: { Authorization: 'Bearer tok_user' },
    });
    check(
      'matrix_user_affiliate_blocked',
      'admin_panel',
      'user',
      'Regular User blocked from affiliate /go/ link settings',
      userAffiliate.status === 403,
      `HTTP ${userAffiliate.status}`,
    );

    const subAdminPartnerSync = await reqJson(baseUrl, '/api/admin/partners/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer tok_sub_admin_jobs',
      },
      body: JSON.stringify({
        slug: 'evil-redirect',
        partnerName: 'Evil',
        destinationUrl: 'https://evil.example/',
      }),
    });
    check(
      'matrix_subadmin_partner_sync_blocked',
      'admin_panel',
      'sub_admin',
      'Sub-Admin blocked from mutating /go/ partner redirect links',
      subAdminPartnerSync.status === 403,
      `HTTP ${subAdminPartnerSync.status}`,
    );

    const adminPartnerSync = await reqJson(baseUrl, '/api/admin/partners/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer tok_admin',
      },
      body: JSON.stringify({
        slug: 'admin-override',
        partnerName: 'Admin Override',
        destinationUrl: 'https://example.com/',
      }),
    });
    check(
      'matrix_admin_partner_sync_blocked',
      'admin_panel',
      'admin',
      'Admin blocked from mutating Founder/System-User /go/ partner links',
      adminPartnerSync.status === 403,
      `HTTP ${adminPartnerSync.status}`,
    );

    const adminAuditTrigger = await reqJson(baseUrl, '/api/admin/audit-security', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok_admin' },
    });
    check(
      'matrix_admin_audit_endpoint_blocked',
      'admin_panel',
      'admin',
      'Admin blocked from Founder-only security audit endpoint',
      adminAuditTrigger.status === 403,
      `HTTP ${adminAuditTrigger.status}`,
    );

    const founderAuditTrigger = await reqJson(baseUrl, '/api/admin/audit-security', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok_founder' },
    });
    check(
      'matrix_founder_audit_endpoint_allowed',
      'admin_panel',
      'founder',
      'Founder allowed to trigger live on-demand security audit',
      founderAuditTrigger.status === 200,
      `HTTP ${founderAuditTrigger.status}`,
    );

    // (b) Cross-user "הנתונים שלי" (My Data) privacy isolation across EVERY role
    for (const [roleLabel, tok] of [
      ['user', 'tok_user'],
      ['sub_admin', 'tok_sub_admin_jobs'],
      ['admin', 'tok_admin'],
      ['founder', 'tok_founder'],
    ] as const) {
      const res = await reqJson(baseUrl, '/api/my-data/victim-other-uid', {
        headers: { Authorization: `Bearer ${tok}` },
      });
      check(
        `matrix_mydata_cross_user_${roleLabel}_blocked`,
        'my_data',
        roleLabel,
        `${roleLabel} blocked from reading another user's private My Data record`,
        res.status === 403,
        `HTTP ${res.status}`,
      );
    }

    const ownMyDataRes = await reqJson(baseUrl, '/api/my-data/uid-user-1', {
      headers: { Authorization: 'Bearer tok_user' },
    });
    check(
      'matrix_mydata_self_allowed',
      'my_data',
      'user',
      'Authenticated user allowed to access their own My Data record',
      ownMyDataRes.status === 200,
      `HTTP ${ownMyDataRes.status}`,
    );

    // (c) Sub-Community Admin scope enforcement on unassigned forums vs assigned forum
    const subAdminForumBlocked = await reqJson(baseUrl, '/api/admin/moderate-post', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer tok_sub_admin_jobs',
      },
      body: JSON.stringify({ subsite: 'forum', postId: 'p-1', action: 'delete' }),
    });
    check(
      'matrix_subadmin_forum_delete_blocked',
      'sub_admin_scope',
      'sub_admin',
      'Sub-Admin assigned to [jobs] blocked from deleting post in [forum]',
      subAdminForumBlocked.status === 403,
      `HTTP ${subAdminForumBlocked.status}`,
    );

    const userModBlocked = await reqJson(baseUrl, '/api/admin/moderate-post', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer tok_user',
      },
      body: JSON.stringify({ subsite: 'jobs', postId: 'p-1', action: 'pin' }),
    });
    check(
      'matrix_user_mod_blocked',
      'sub_admin_scope',
      'user',
      'Regular User blocked from pinning or deleting posts',
      userModBlocked.status === 403,
      `HTTP ${userModBlocked.status}`,
    );

    const adminModAllowed = await reqJson(baseUrl, '/api/admin/moderate-post', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer tok_admin',
      },
      body: JSON.stringify({ subsite: 'forum', postId: 'p-1', action: 'pin' }),
    });
    check(
      'matrix_admin_mod_allowed',
      'sub_admin_scope',
      'admin',
      'Site-wide Admin permitted to moderate forum posts',
      adminModAllowed.status === 200,
      `HTTP ${adminModAllowed.status}`,
    );

    // (d) Direct role self-upgrade blocked for Guest, User, Sub-Admin, and Admin
    const guestSelfUpgrade = await reqJson(baseUrl, '/api/admin/roles/self-upgrade', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetRole: 'founder' }),
    });
    check(
      'matrix_guest_self_upgrade_blocked',
      'privilege_escalation',
      'guest',
      'Guest blocked from self-upgrade endpoint',
      guestSelfUpgrade.status === 401,
      `HTTP ${guestSelfUpgrade.status}`,
    );

    for (const [roleLabel, tok] of [
      ['user', 'tok_user'],
      ['sub_admin', 'tok_sub_admin_jobs'],
      ['admin', 'tok_admin'],
    ] as const) {
      const res = await reqJson(baseUrl, '/api/admin/roles/self-upgrade', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tok}`,
        },
        body: JSON.stringify({ targetRole: 'founder' }),
      });
      check(
        `matrix_${roleLabel}_self_upgrade_blocked`,
        'privilege_escalation',
        roleLabel,
        `${roleLabel} blocked from escalating own role to Founder`,
        res.status === 403,
        `HTTP ${res.status}`,
      );
    }

    // (e) Hidden endpoints, private routes noindex, SEO sitemaps, Hebrew RTL SSR, and /go/ redirect
    const gitHeadProbe = await reqJson(baseUrl, '/.git/HEAD');
    check(
      'matrix_git_head_blocked',
      'hidden_api_env',
      'guest',
      '/.git/HEAD blocked with 403/404 and zero repo metadata leaked',
      (gitHeadProbe.status === 403 || gitHeadProbe.status === 404) &&
        !gitHeadProbe.text.includes('ref: refs/'),
      `HTTP ${gitHeadProbe.status}`,
    );

    const myDataNoIndex = await reqJson(baseUrl, '/my-data');
    const myDataRobots = (myDataNoIndex.headers.get('x-robots-tag') || '').toLowerCase();
    check(
      'matrix_mydata_noindex_header',
      'hidden_api_env',
      'guest',
      '/my-data emits X-Robots-Tag: noindex',
      myDataRobots.includes('noindex'),
      `X-Robots-Tag=${myDataRobots || 'missing'}`,
    );

    const robotsTxt = await reqJson(baseUrl, '/robots.txt');
    check(
      'seo_robots_txt_rules',
      'seo_and_partners',
      'guest',
      '/robots.txt welcomes crawlers and disallows /admin, /my-data, /api/',
      robotsTxt.status === 200 &&
        robotsTxt.text.includes('Disallow: /admin') &&
        robotsTxt.text.includes('Disallow: /my-data') &&
        robotsTxt.text.includes('Sitemap:'),
      `HTTP ${robotsTxt.status}`,
    );

    const sitemapIndex = await reqJson(baseUrl, '/sitemap.xml');
    check(
      'seo_split_sitemaps_index',
      'seo_and_partners',
      'guest',
      '/sitemap.xml links split sitemaps (forums, articles, media)',
      sitemapIndex.status === 200 &&
        sitemapIndex.text.includes('sitemap-forums.xml') &&
        sitemapIndex.text.includes('sitemap-articles.xml') &&
        sitemapIndex.text.includes('sitemap-media.xml'),
      `HTTP ${sitemapIndex.status}`,
    );

    const forumHtml = await reqJson(baseUrl, '/?subsite=forum');
    check(
      'seo_hebrew_rtl_initial_html',
      'seo_and_partners',
      'guest',
      'Initial HTML renders Hebrew RTL (lang="he" dir="rtl"), og:locale="he_IL", and JSON-LD',
      forumHtml.status === 200 &&
        forumHtml.text.includes('lang="he"') &&
        forumHtml.text.includes('dir="rtl"') &&
        forumHtml.text.includes('he_IL') &&
        forumHtml.text.includes('application/ld+json'),
      `HTTP ${forumHtml.status}`,
    );

    const goRedirect = await reqJson(baseUrl, '/go/ksp-hardware');
    check(
      'partner_go_redirect_works',
      'seo_and_partners',
      'guest',
      'Internal /go/ksp-hardware redirects cleanly via 302 with attribution',
      goRedirect.status === 302 && Boolean(goRedirect.headers.get('location')),
      `HTTP ${goRedirect.status} -> ${goRedirect.headers.get('location') || 'none'}`,
    );

    // Print full Pass/Fail Report
    console.log('\n======================================================================');
    console.log('  chatfxp.com AUTOMATED SECURITY & PERMISSION AUDIT REPORT');
    console.log('======================================================================');
    console.log('\n[Part 1] Core Security Audit Engine (Firestore Rules + Express Guards):');
    for (const c of auditSummary.checks) {
      const badge = c.passed ? 'PASS' : 'FAIL';
      console.log(`  [${badge}] (${c.roleTested.padEnd(9)}) ${c.id} -> ${c.target} | ${c.detailHe}`);
    }

    console.log('\n[Part 2] Exhaustive 5-Role Attack Matrix & SEO/Redirect Verification:');
    for (const e of extras) {
      const badge = e.passed ? 'PASS' : 'FAIL';
      console.log(`  [${badge}] (${e.role.padEnd(9)}) ${e.id} -> ${e.description} (${e.detail})`);
    }

    const total = auditSummary.checks.length + extras.length;
    const passed =
      auditSummary.passedChecks + extras.filter((e) => e.passed).length;
    const failed = total - passed;

    console.log('\n----------------------------------------------------------------------');
    console.log(`  TOTAL: ${total} | PASSED: ${passed} | FAILED: ${failed}`);
    console.log('----------------------------------------------------------------------\n');

    if (failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

main().catch((err) => {
  console.error('Security test suite crashed:', err);
  process.exitCode = 1;
});
