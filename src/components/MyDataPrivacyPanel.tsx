import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Lock,
  Shield,
  SlidersHorizontal,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { deleteUser, reauthenticateWithPopup } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  getAuthRuntimeConfig,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type { PublicProfile, UserPrivacyConsent, UserRoleTier } from '../types/portal';
import { normalizeHandleKey } from '../utils/formatters';

interface MyDataPrivacyPanelProps {
  currentUid: string;
  userEmail: string | null;
  profile: PublicProfile | null;
  currentRole: UserRoleTier;
  consent: UserPrivacyConsent;
  onUpdateConsent: (next: {
    analyticsPersonalization: boolean;
    marketingAttribution: boolean;
  }) => Promise<void>;
  onSwitchToProfileEdit: () => void;
  onAccountDeleted: () => void;
}

export function MyDataPrivacyPanel({
  currentUid,
  userEmail,
  profile,
  currentRole,
  consent,
  onUpdateConsent,
  onSwitchToProfileEdit,
  onAccountDeleted,
}: MyDataPrivacyPanelProps) {
  const [analyticsOn, setAnalyticsOn] = useState(consent.analyticsPersonalization);
  const [marketingOn, setMarketingOn] = useState(consent.marketingAttribution);
  const [savingConsent, setSavingConsent] = useState(false);
  const [consentSaved, setConsentSaved] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState('');

  const [postWipeMode, setPostWipeMode] = useState<'anonymize' | 'delete'>('anonymize');
  const [confirmPhrase, setConfirmPhrase] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [authInfo, setAuthInfo] = useState(() => getAuthRuntimeConfig());

  useEffect(() => {
    setAnalyticsOn(consent.analyticsPersonalization);
    setMarketingOn(consent.marketingAttribution);
  }, [consent]);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.ok) return;
        setAuthInfo({
          provider: 'google',
          scopes: Array.isArray(data.scopes) ? data.scopes : ['openid', 'email', 'profile'],
          liveDomain: data.liveDomain,
          authDomain: data.authDomain,
          cookieDomain: typeof data.cookieDomain === 'string' ? data.cookieDomain : '.chatfxp.com',
          callbackUrl: data.callbackUrl,
        });
      })
      .catch(() => {
        // Fallback already initialized from getAuthRuntimeConfig()
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveConsent = async (nextAnalytics: boolean, nextMarketing: boolean) => {
    setAnalyticsOn(nextAnalytics);
    setMarketingOn(nextMarketing);
    setSavingConsent(true);
    setConsentSaved(false);
    try {
      await onUpdateConsent({
        analyticsPersonalization: nextAnalytics,
        marketingAttribution: nextMarketing,
      });
      setConsentSaved(true);
      setTimeout(() => setConsentSaved(false), 2500);
    } finally {
      setSavingConsent(false);
    }
  };

  const handleDownloadJsonExport = async () => {
    setExporting(true);
    setExportStatus('');
    try {
      const [
        privateUserSnap,
        publicProfileSnap,
        ageStatusSnap,
        datingCardSnap,
        roleSnap,
        postsSnap,
        appsSnap,
        friendsSnap,
        likesFromSnap,
      ] = await Promise.all([
        getDoc(doc(db, 'users', currentUid)),
        getDoc(doc(db, 'publicProfiles', currentUid)),
        getDoc(doc(db, 'ageStatus', currentUid)).catch(() => null),
        getDoc(doc(db, 'datingCards', currentUid)).catch(() => null),
        getDoc(doc(db, 'userRoles', currentUid)).catch(() => null),
        getDocs(query(collection(db, 'posts'), where('authorId', '==', currentUid), limit(200))),
        getDocs(
          query(
            collection(db, 'moderatorApplications'),
            where('applicantUid', '==', currentUid),
            limit(50),
          )
        ).catch(() => null),
        getDocs(
          query(
            collection(db, 'friendships'),
            where('participantIds', 'array-contains', currentUid),
            limit(100),
          )
        ).catch(() => null),
        getDocs(
          query(collection(db, 'datingLikes'), where('fromUid', '==', currentUid), limit(100))
        ).catch(() => null),
      ]);

      // Collect chat messages sent by this user in rule-accessible rooms (bounded & filtered)
      const chatMessages: Array<Record<string, unknown>> = [];
      try {
        const [publicRoomsSnap, directRoomsSnap] = await Promise.all([
          getDocs(query(collection(db, 'chatRooms'), where('isPublic', '==', true), limit(25))).catch(
            () => null
          ),
          getDocs(
            query(
              collection(db, 'chatRooms'),
              where('participantIds', 'array-contains', currentUid),
              limit(25)
            )
          ).catch(() => null),
        ]);
        const seenRoomIds = new Set<string>();
        const accessibleRoomIds: string[] = [];
        for (const snap of [publicRoomsSnap, directRoomsSnap]) {
          if (!snap) continue;
          for (const d of snap.docs) {
            if (!seenRoomIds.has(d.id)) {
              seenRoomIds.add(d.id);
              accessibleRoomIds.push(d.id);
            }
          }
        }
        for (const roomId of accessibleRoomIds.slice(0, 30)) {
          const msgsSnap = await getDocs(
            query(
              collection(db, 'chatRooms', roomId, 'messages'),
              where('senderId', '==', currentUid),
              limit(200)
            )
          ).catch(() => null);
          if (msgsSnap) {
            msgsSnap.forEach((m) => {
              chatMessages.push({ id: m.id, roomId, ...m.data() });
            });
          }
        }
      } catch {
        // Optional chat export fallback
      }

      // Collect locally uploaded media/photos stored under chatfxp local keys
      const localMediaUploads: Array<{ key: string; bytes: number }> = [];
      try {
        for (let i = 0; i < localStorage.length; i += 1) {
          const key = localStorage.key(i);
          if (key && (key.startsWith('chatfxp-photo-') || key.startsWith('chatfxp-media-'))) {
            const val = localStorage.getItem(key) || '';
            localMediaUploads.push({ key, bytes: val.length });
          }
        }
      } catch {
        // Ignore storage read errors
      }

      // Stamp DSAR export audit timestamp in private user record
      await updateDoc(doc(db, 'users', currentUid), {
        lastExportedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);

      const payload = {
        exportedAt: new Date().toISOString(),
        gdprDsarStandard: 'ISO-27001 / GDPR Art. 20 Portability',
        portal: 'chatfxp.com',
        authProvider: 'google',
        uid: currentUid,
        role: currentRole,
        privateAccount: privateUserSnap.exists() ? privateUserSnap.data() : null,
        publicProfile: publicProfileSnap.exists() ? publicProfileSnap.data() : null,
        ageStatus: ageStatusSnap && ageStatusSnap.exists() ? ageStatusSnap.data() : null,
        datingCard: datingCardSnap && datingCardSnap.exists() ? datingCardSnap.data() : null,
        roleAssignment: roleSnap && roleSnap.exists() ? roleSnap.data() : null,
        posts: postsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        chatMessages,
        moderatorApplications: appsSnap ? appsSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : [],
        friendships: friendsSnap ? friendsSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : [],
        datingLikes: likesFromSnap
          ? likesFromSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
          : [],
        localMediaUploads,
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `chatfxp-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportStatus(
        `הקובץ ירד בהצלחה (${payload.posts.length} פוסטים, ${payload.chatMessages.length} הודעות צ׳אט).`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${currentUid}`);
      setExportStatus('אירעה שגיאה בהפקת קובץ הנתונים. נסה שוב בעוד רגע.');
    } finally {
      setExporting(false);
    }
  };

  const handlePermanentAccountDelete = async () => {
    const normalized = confirmPhrase.trim().toUpperCase();
    if (normalized !== 'DELETE' && confirmPhrase.trim() !== 'מחק') {
      setDeleteError('יש להקליד DELETE או "מחק" כדי לאשר מחיקה לצמיתות.');
      return;
    }

    setDeleting(true);
    setDeleteError('');
    try {
      // 1. Delete or anonymize user's posts in bounded batches (GDPR Art. 17 Right to Erasure)
      const postsSnap = await getDocs(
        query(collection(db, 'posts'), where('authorId', '==', currentUid), limit(400))
      );
      for (let i = 0; i < postsSnap.docs.length; i += 400) {
        const chunk = postsSnap.docs.slice(i, i + 400);
        const batch = writeBatch(db);
        for (const postDoc of chunk) {
          if (postWipeMode === 'delete') {
            batch.delete(postDoc.ref);
          } else {
            batch.update(postDoc.ref, {
              authorId: 'deleted_user',
              authorName: 'משתמש שנמחק',
              authorAvatar: '',
              isAnonymous: true,
              updatedAt: serverTimestamp(),
            });
          }
        }
        await batch.commit();
      }

      // 2. Delete user's moderator applications, friendships, dating likes, call invites
      const [appsSnap, friendsSnap, likesSnap, callInvitesSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'moderatorApplications'),
            where('applicantUid', '==', currentUid),
            limit(100)
          )
        ).catch(() => null),
        getDocs(
          query(
            collection(db, 'friendships'),
            where('participantIds', 'array-contains', currentUid),
            limit(200)
          )
        ).catch(() => null),
        getDocs(
          query(collection(db, 'datingLikes'), where('fromUid', '==', currentUid), limit(200))
        ).catch(() => null),
        getDocs(
          query(
            collection(db, 'callInvites'),
            where('participantIds', 'array-contains', currentUid),
            limit(100)
          )
        ).catch(() => null),
      ]);

      for (const snap of [appsSnap, friendsSnap, likesSnap, callInvitesSnap]) {
        if (!snap || snap.empty) continue;
        const batch = writeBatch(db);
        snap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit().catch(() => undefined);
      }

      // 2b. Delete user's own messages in rule-accessible chat rooms (bounded & filtered)
      try {
        const [publicRoomsSnap, directRoomsSnap] = await Promise.all([
          getDocs(query(collection(db, 'chatRooms'), where('isPublic', '==', true), limit(25))).catch(
            () => null
          ),
          getDocs(
            query(
              collection(db, 'chatRooms'),
              where('participantIds', 'array-contains', currentUid),
              limit(25)
            )
          ).catch(() => null),
        ]);
        const roomIds = new Set<string>();
        [publicRoomsSnap, directRoomsSnap].forEach((snap) => {
          snap?.docs.forEach((d) => roomIds.add(d.id));
        });
        for (const roomId of Array.from(roomIds).slice(0, 30)) {
          const msgsSnap = await getDocs(
            query(
              collection(db, 'chatRooms', roomId, 'messages'),
              where('senderId', '==', currentUid),
              limit(200)
            )
          ).catch(() => null);
          if (msgsSnap && !msgsSnap.empty) {
            const batch = writeBatch(db);
            msgsSnap.docs.forEach((m) => batch.delete(m.ref));
            await batch.commit().catch(() => undefined);
          }
        }
      } catch {
        // Non-blocking cleanup
      }

      // 2c. Release normalized @handle lock (checked per key so a missing handle doc never aborts the core wipe)
      const handleLockKeys = new Set<string>();
      if (profile?.handleKey) handleLockKeys.add(profile.handleKey);
      if (profile?.handle) handleLockKeys.add(normalizeHandleKey(profile.handle));
      for (const lockKey of handleLockKeys) {
        await deleteDoc(doc(db, 'handles', lockKey)).catch(() => undefined);
      }

      // 3. Atomically delete role, dating card, public profile, and private user record in one batch
      // (Server-only /ageStatus/{uid} is intentionally non-deletable by clients to prevent age-reset bypass.)
      const accountWipeBatch = writeBatch(db);
      accountWipeBatch.delete(doc(db, 'userRoles', currentUid));
      accountWipeBatch.delete(doc(db, 'datingCards', currentUid));
      accountWipeBatch.delete(doc(db, 'publicProfiles', currentUid));
      accountWipeBatch.delete(doc(db, 'users', currentUid));
      await accountWipeBatch.commit();

      // 4. Clear local client storage records for chatfxp
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i += 1) {
          const k = localStorage.key(i);
          if (k && k.startsWith('chatfxp')) keysToRemove.push(k);
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
      } catch {
        // Ignore localStorage cleanup issues
      }

      // 5. Permanently delete Firebase Auth user (with Google re-auth fallback if session is old)
      const currentUser = auth.currentUser;
      if (currentUser) {
        try {
          await deleteUser(currentUser);
        } catch (authErr: unknown) {
          const code = (authErr as { code?: string })?.code;
          if (code === 'auth/requires-recent-login') {
            await reauthenticateWithPopup(currentUser, googleProvider);
            await deleteUser(currentUser);
          } else {
            throw authErr;
          }
        }
      }

      onAccountDeleted();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${currentUid}`);
      setDeleteError(
        'לא ניתן היה להשלים את מחיקת החשבון. אם נפתח חלון אימות מחדש של Google, יש לאשר אותו ולנסות שוב.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Google Sign-In Status */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-blue-600 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                הנתונים והפרטיות שלי · שליטה עצמאית מלאה
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                מחובר באמצעות Google Sign-In בלבד ({userEmail || 'חשבון מאומת'})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSwitchToProfileEdit}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-400 inline-flex items-center gap-1.5 self-start sm:self-auto"
          >
            <UserCheck className="w-3.5 h-3.5" />
            ערוך פרטי פרופיל
          </button>
        </div>

        <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            הרשאות OAuth: <strong className="font-mono text-slate-700 dark:text-slate-200">{authInfo.scopes.join(', ')}</strong>
          </span>
          <span>
            דומיין מאומת: <strong dir="ltr" className="font-mono text-slate-700 dark:text-slate-200">{authInfo.authDomain}</strong>
          </span>
          <span>
            תפקיד נוכחי: <strong className="font-mono text-slate-700 dark:text-slate-200">{currentRole}</strong>
          </span>
        </div>
      </div>

      {/* Cookie & Consent Toggles */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-slate-700 dark:text-slate-300" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              ניהול העדפות עוגיות והסכמות (Consent)
            </h4>
          </div>
          {consentSaved && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              עודכן ונשמר
            </span>
          )}
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {/* Essential Cookies - LOCKED ON */}
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                עוגיות חיוניות ואבטחת התחברות (Essential)
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                נדרשות לשמירת סשן Google Sign-In, הגנת CSRF ותפקוד בסיסי של הפורטל. נעול כפעיל תמיד.
              </p>
            </div>
            <div
              aria-label="עוגיות חיוניות פעילות ונעולות"
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 shrink-0 inline-flex items-center gap-1"
            >
              <Lock className="w-3 h-3" />
              פעיל תמיד
            </div>
          </div>

          {/* Analytics & Personalization */}
          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                אנליטיקה והתאמה אישית (Analytics & Personalization)
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                התאמת פיד, המלצות תוכן לפי תחומי עניין וסטטיסטיקות צפייה אנונימיות (כולל וריאציות A/B).
              </p>
            </div>
            <input
              type="checkbox"
              disabled={savingConsent}
              checked={analyticsOn}
              onChange={(e) => void handleSaveConsent(e.target.checked, marketingOn)}
              className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-600 shrink-0"
            />
          </label>

          {/* Marketing & Attribution */}
          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                שיווק וייחוס שותפים (Marketing & Attribution)
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                הצעות ממומנות מותאמות הקשר ומדידת שיתופי פעולה מסחריים בפורטל.
              </p>
            </div>
            <input
              type="checkbox"
              disabled={savingConsent}
              checked={marketingOn}
              onChange={(e) => void handleSaveConsent(analyticsOn, e.target.checked)}
              className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-600 shrink-0"
            />
          </label>
        </div>
      </div>

      {/* Complete JSON Data Export */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            ייצוא מלא של כל הנתונים שלי (JSON)
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            הורד קובץ JSON הכולל את הפרופיל שלך, הגדרות הפרטיות, הפוסטים, הודעות הצ׳אט, בקשות הניהול והמדיה שהעלית.
          </p>
          {exportStatus && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {exportStatus}
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={() => void handleDownloadJsonExport()}
          className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-60 text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
        >
          <Download className="w-4 h-4" />
          {exporting ? 'מפיק קובץ...' : 'הורד ייצוא JSON מלא'}
        </button>
      </div>

      {/* Permanent Account Deletion & Wipe/Anonymize */}
      <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 space-y-3.5">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-rose-700 dark:text-rose-300">
              מחיקת חשבון לצמיתות ומחיקה/אנונימיזציה של רשומות
            </h4>
            <p className="text-xs text-rose-700/80 dark:text-rose-300/80 mt-0.5 leading-relaxed">
              פעולה זו בלתי הפיכה: תמחק את פרופיל המשתמש, החשבון הפרטי, נעילת הכינוי, הקשרים וחשבון ההתחברות שלך בצעד אחד.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label
            className={`p-2.5 rounded-xl border cursor-pointer text-xs flex items-start gap-2 ${
              postWipeMode === 'anonymize'
                ? 'border-rose-500 bg-white dark:bg-slate-900'
                : 'border-rose-200/70 dark:border-rose-900/40'
            }`}
          >
            <input
              type="radio"
              name="wipe-mode"
              checked={postWipeMode === 'anonymize'}
              onChange={() => setPostWipeMode('anonymize')}
              className="mt-0.5 text-rose-600"
            />
            <div>
              <div className="font-semibold text-slate-900 dark:text-white">
                הפוך את הפוסטים שלי לאנונימיים
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                מסיר את שמך, תמונתך וה-UID מכל פוסט (יוצג כ״משתמש שנמחק״)
              </div>
            </div>
          </label>
          <label
            className={`p-2.5 rounded-xl border cursor-pointer text-xs flex items-start gap-2 ${
              postWipeMode === 'delete'
                ? 'border-rose-500 bg-white dark:bg-slate-900'
                : 'border-rose-200/70 dark:border-rose-900/40'
            }`}
          >
            <input
              type="radio"
              name="wipe-mode"
              checked={postWipeMode === 'delete'}
              onChange={() => setPostWipeMode('delete')}
              className="mt-0.5 text-rose-600"
            />
            <div>
              <div className="font-semibold text-slate-900 dark:text-white">
                מחק את כל הפוסטים שלי לצמיתות
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                מוחק לחלוטין את כל הדיונים והפוסטים שפרסמת ממסד הנתונים
              </div>
            </div>
          </label>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            value={confirmPhrase}
            onChange={(e) => {
              setConfirmPhrase(e.target.value);
              if (deleteError) setDeleteError('');
            }}
            placeholder='הקלד DELETE או "מחק" לאישור סופי'
            className="flex-1 h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 text-xs text-slate-900 dark:text-slate-100"
          />
          <button
            type="button"
            disabled={deleting}
            onClick={() => void handlePermanentAccountDelete()}
            className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <Trash2 className="w-4 h-4" />
            {deleting ? 'מוחק חשבון ורשומות...' : 'מחק חשבון לצמיתות'}
          </button>
        </div>

        {deleteError && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{deleteError}</p>
        )}
      </div>
    </div>
  );
}
