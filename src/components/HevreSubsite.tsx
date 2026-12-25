import { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Building2,
  Check,
  GraduationCap,
  Heart,
  MapPin,
  MessageCircle,
  Plus,
  School,
  Search,
  Send,
  Share2,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  HEVRE_ALUMNI_SEED,
  HEVRE_INSTITUTIONS,
  type HevreAlumniMember,
  type InstitutionKind,
} from '../data/hevreMekusharimSectorSeed';
import type { AuthorAnalyticsSummary } from '../hooks/usePostAnalytics';
import {
  ISRAEL_CITIES,
  VALIDATION_LIMITS,
  type PortalPost,
  type PostComment,
  type PostStat,
} from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { UserAvatar } from './PortalLogo';
import { PostAnalyticsBadge, UserPostStatsCard } from './PostAnalyticsBadge';

interface SavedSchoolAffiliation {
  id: string;
  institutionName: string;
  kind: InstitutionKind;
  graduationYear: string;
  classLabel: string;
}

interface HevreSubsiteProps {
  posts: PortalPost[];
  commentsByPost: Record<string, PostComment[]>;
  likedIds: Set<string>;
  currentUid: string | null;
  isAdmin: boolean;
  detectedCity: string;
  searchQuery: string;
  getPostStat: (post: PortalPost) => PostStat;
  onRecordView: (post: PortalPost) => void;
  authorStatsSummary: AuthorAnalyticsSummary;
  onCreatePost: (payload: {
    subsite: 'hevre';
    category: string;
    title: string;
    body: string;
    city: string;
    price: number;
    imageUrl: string;
    isAnonymous: boolean;
    pollOptions: string[];
  }) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
  onLikePost: (postId: string) => Promise<void>;
  onAddComment: (postId: string, body: string, isAnonymous: boolean) => Promise<void>;
  onSharePost: (post: PortalPost) => void;
  onMessageMember: (targetUid: string, targetName: string, prompt?: string) => void;
  onRequireLogin: () => void;
  onNotify: (msg: string) => void;
}

const SAVED_FRIENDS_KEY = 'chatfxp-hevre-saved-friends-v1';
const SAVED_AFFILIATIONS_KEY = 'chatfxp-hevre-my-schools-v1';

function loadSavedIds(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadAffiliations(): SavedSchoolAffiliation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_AFFILIATIONS_KEY);
    const parsed = raw ? (JSON.parse(raw) as SavedSchoolAffiliation[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function HevreSubsite({
  posts,
  commentsByPost,
  likedIds,
  currentUid,
  isAdmin,
  detectedCity,
  searchQuery,
  getPostStat,
  onRecordView,
  authorStatsSummary,
  onCreatePost,
  onDeletePost,
  onLikePost,
  onAddComment,
  onSharePost,
  onMessageMember,
  onRequireLogin,
  onNotify,
}: HevreSubsiteProps) {
  const [activeTab, setActiveTab] = useState<'schools' | 'friends' | 'reunions'>('schools');
  const [kindFilter, setKindFilter] = useState<'all' | InstitutionKind>('all');
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string | null>(null);
  const [localSearch, setLocalSearch] = useState('');

  // Saved school/university friends & user's own school/university cohorts
  const [savedFriendIds, setSavedFriendIds] = useState<string[]>(() => loadSavedIds(SAVED_FRIENDS_KEY));
  const [myAffiliations, setMyAffiliations] = useState<SavedSchoolAffiliation[]>(loadAffiliations);
  const [affilFormOpen, setAffilFormOpen] = useState(false);
  const [affilName, setAffilName] = useState(HEVRE_INSTITUTIONS[0].nameHe);
  const [affilKind, setAffilKind] = useState<InstitutionKind>('highschool');
  const [affilYear, setAffilYear] = useState('2020');
  const [affilClass, setAffilClass] = useState('י״ב 3');

  // Reunion Wall Composer
  const [composerOpen, setComposerOpen] = useState(false);
  const [postCategory, setPostCategory] = useState('פגישות מחזור ואירועים');
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postCity, setPostCity] = useState(detectedCity || 'תל אביב-יפו');
  const [submitting, setSubmitting] = useState(false);

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const effectiveQuery = (localSearch || searchQuery).trim().toLowerCase();

  const toggleSaveFriend = (member: HevreAlumniMember) => {
    setSavedFriendIds((prev) => {
      const exists = prev.includes(member.id);
      const next = exists ? prev.filter((id) => id !== member.id) : [...prev, member.id];
      try {
        window.localStorage.setItem(SAVED_FRIENDS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      onNotify(
        exists
          ? `${member.displayName} הוסר/ה מרשימת החברים השמורים שלך`
          : `${member.displayName} (${member.institutionName}) נשמר/ה ברשימת החבר׳ה שלך!`,
      );
      return next;
    });
  };

  const handleAddAffiliation = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = affilName.trim();
    if (cleanName.length < 2) return;
    const entry: SavedSchoolAffiliation = {
      id: `aff-${Date.now()}`,
      institutionName: cleanName,
      kind: affilKind,
      graduationYear: affilYear.trim() || '2022',
      classLabel: affilClass.trim() || 'מחזור כללי',
    };
    const next = [entry, ...myAffiliations].slice(0, 12);
    setMyAffiliations(next);
    try {
      window.localStorage.setItem(SAVED_AFFILIATIONS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setAffilFormOpen(false);
    onNotify(`נשמרת ב-${cleanName} (מחזור ${entry.graduationYear})!`);
  };

  const handleRemoveAffiliation = (id: string) => {
    const next = myAffiliations.filter((a) => a.id !== id);
    setMyAffiliations(next);
    try {
      window.localStorage.setItem(SAVED_AFFILIATIONS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const filteredInstitutions = useMemo(() => {
    return HEVRE_INSTITUTIONS.filter((inst) => {
      if (kindFilter !== 'all' && inst.kind !== kindFilter) return false;
      if (!effectiveQuery) return true;
      return `${inst.nameHe} ${inst.city} ${inst.mottoHe}`.toLowerCase().includes(effectiveQuery);
    });
  }, [kindFilter, effectiveQuery]);

  const filteredAlumni = useMemo(() => {
    return HEVRE_ALUMNI_SEED.filter((member) => {
      if (kindFilter !== 'all' && member.kind !== kindFilter) return false;
      if (selectedInstitutionId && member.institutionId !== selectedInstitutionId) return false;
      if (!effectiveQuery) return true;
      return `${member.displayName} ${member.institutionName} ${member.classLabel} ${member.cityNow} ${member.todayRoleHe} ${member.graduationYear}`
        .toLowerCase()
        .includes(effectiveQuery);
    });
  }, [kindFilter, selectedInstitutionId, effectiveQuery]);

  const savedFriendsList = useMemo(
    () => HEVRE_ALUMNI_SEED.filter((m) => savedFriendIds.includes(m.id)),
    [savedFriendIds],
  );

  const hevrePosts = useMemo(() => {
    return posts.filter((p) => {
      if (p.subsite !== 'hevre') return false;
      if (!effectiveQuery) return true;
      return `${p.title} ${p.body} ${p.category} ${p.city} ${p.authorName}`
        .toLowerCase()
        .includes(effectiveQuery);
    });
  }, [posts, effectiveQuery]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    if (postTitle.trim().length < 2 || postBody.trim().length < 5) {
      onNotify('יש למלא כותרת ותוכן קצר להודעת המחזור.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreatePost({
        subsite: 'hevre',
        category: postCategory,
        title: postTitle.trim().slice(0, VALIDATION_LIMITS.titleMax),
        body: postBody.trim().slice(0, VALIDATION_LIMITS.bodyMax),
        city: postCity,
        price: 0,
        imageUrl: '',
        isAnonymous: false,
        pollOptions: [],
      });
      setPostTitle('');
      setPostBody('');
      setComposerOpen(false);
      setActiveTab('reunions');
      onNotify('הפוסט פורסם בלוח המחזורים של חבר׳ה!');
    } finally {
      setSubmitting(false);
    }
  };

  const kindLabelHe = (kind: InstitutionKind) =>
    kind === 'highschool' ? 'תיכון' : kind === 'university' ? 'אוניברסיטה / מכללה' : 'צבא / יחידה';

  return (
    <div className="space-y-4">
      {/* Clean Editorial Header */}
      <section className="rounded-2xl border border-[#d5e2d2] dark:border-emerald-900/45 bg-white/88 dark:bg-[#0b1f19]/90 backdrop-blur-md p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-sky-700 dark:text-sky-400 font-medium">
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>תיכונים, אוניברסיטאות ומחזורי גיוס</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              חבר׳ה — שמור על הקשר עם התיכון, האוניברסיטה והמחזור
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              אתרו חברים מהכיתה, מהתואר ומהיחידה, שמרו את רשימת החברים שלכם, הוסיפו את המחזור שלכם וארגנו פגישות מחזור ושרשורי &quot;איפה הם היום&quot;.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAffilFormOpen((v) => !v)}
              className="h-9 px-3.5 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 text-xs font-semibold hover:bg-sky-100 dark:hover:bg-sky-950/80 transition-colors inline-flex items-center gap-1.5"
            >
              <School className="w-3.5 h-3.5" />
              <span>הוסף את התיכון / האונ׳ שלי</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!currentUid) {
                  onRequireLogin();
                  return;
                }
                setComposerOpen((v) => !v);
              }}
              className="h-9 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>פתח שרשור מחזור</span>
            </button>
          </div>
        </div>

        {/* User's Saved Schools / Universities Strip */}
        {myAffiliations.length > 0 && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5 text-sky-600" />
              <span>המחזורים והמוסדות השמורים שלי ({myAffiliations.length}):</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {myAffiliations.map((aff) => (
                <div
                  key={aff.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                >
                  <span className="font-semibold text-slate-900 dark:text-white">{aff.institutionName}</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    מחזור {aff.graduationYear} · {aff.classLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAffiliation(aff.id)}
                    aria-label="הסר מוסד"
                    className="text-slate-400 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add School / University Form */}
        {affilFormOpen && (
          <form
            onSubmit={handleAddAffiliation}
            className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5"
          >
            <select
              value={affilKind}
              onChange={(e) => setAffilKind(e.target.value as InstitutionKind)}
              className="h-9 px-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="highschool">תיכון / בית ספר</option>
              <option value="university">אוניברסיטה / מכללה</option>
              <option value="army">צבא / יחידה</option>
            </select>
            <input
              type="text"
              list="hevre-institutions-datalist"
              value={affilName}
              onChange={(e) => setAffilName(e.target.value)}
              placeholder="שם התיכון, האוניברסיטה או היחידה"
              className="h-9 px-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 sm:col-span-2"
            />
            <datalist id="hevre-institutions-datalist">
              {HEVRE_INSTITUTIONS.map((inst) => (
                <option key={inst.id} value={inst.nameHe} />
              ))}
            </datalist>
            <input
              type="text"
              value={affilYear}
              onChange={(e) => setAffilYear(e.target.value)}
              placeholder="שנת סיום / מחזור (למשל 2020)"
              className="h-9 px-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                value={affilClass}
                onChange={(e) => setAffilClass(e.target.value)}
                placeholder="כיתה / חוג"
                className="flex-1 min-w-0 h-9 px-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold whitespace-nowrap"
              >
                שמור
              </button>
            </div>
          </form>
        )}

        {/* Primary View Tabs + Search + Type Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setActiveTab('schools')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'schools'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              תיכונים ואוניברסיטאות ({filteredInstitutions.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('friends')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'friends'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              חברים ושמורים ({savedFriendsList.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reunions')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'reunions'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              לוח מחזורים ופגישות ({hevrePosts.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 text-xs">
              {(['all', 'highschool', 'university', 'army'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setKindFilter(k);
                    setSelectedInstitutionId(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    kindFilter === k
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {k === 'all' ? 'הכל' : kindLabelHe(k)}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="חיפוש בית ספר, חבר או שנתון..."
                className="h-8 pr-8 pl-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 w-52"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Collapsible Audience Stats Summary */}
      {authorStatsSummary.totalPosts > 0 && (
        <UserPostStatsCard titleHe="סטטיסטיקות חשיפה · חבר׳ה" summary={authorStatsSummary} />
      )}

      {/* Reunion Post Composer */}
      {composerOpen && (
        <form
          onSubmit={handlePublish}
          className="rounded-2xl border border-emerald-300/60 dark:border-emerald-800/55 bg-white/90 dark:bg-[#0b1f19]/92 backdrop-blur-md p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              פרסום הודעת מחזור / חיפוש חברים בחבר׳ה
            </h2>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              סגור
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={postCategory}
              onChange={(e) => setPostCategory(e.target.value)}
              className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="תיכון ובית ספר">תיכון ובית ספר</option>
              <option value="אוניברסיטאות ומכללות">אוניברסיטאות ומכללות</option>
              <option value="צבא ומחזורי גיוס">צבא ומחזורי גיוס</option>
              <option value="פגישות מחזור ואירועים">פגישות מחזור ואירועים</option>
              <option value="איפה הם היום">איפה הם היום</option>
            </select>
            <select
              value={postCity}
              onChange={(e) => setPostCity(e.target.value)}
              className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            >
              {ISRAEL_CITIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            maxLength={VALIDATION_LIMITS.titleMax}
            value={postTitle}
            onChange={(e) => setPostTitle(e.target.value)}
            placeholder="לדוגמה: מחפש/ת את החבר׳ה מי״ב 4 בגימנסיה הרצליה מחזור 2019!"
            className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
          />
          <textarea
            rows={3}
            maxLength={VALIDATION_LIMITS.bodyMax}
            value={postBody}
            onChange={(e) => setPostBody(e.target.value)}
            placeholder="ספרו על הכיתה, המורים הזכורים, תאריך מפגש מחזור או איך ליצור קשר..."
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-semibold"
            >
              {submitting ? 'מפרסם...' : 'פרסם ללוח המחזורים'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 1: Schools, Universities & IDF Directory + Filtered Alumni */}
      {activeTab === 'schools' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredInstitutions.map((inst) => {
              const isSelected = selectedInstitutionId === inst.id;
              return (
                <article
                  key={inst.id}
                  className={`rounded-xl border p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50/40 dark:bg-sky-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-sky-300 dark:hover:border-sky-700'
                  }`}
                  onClick={() => setSelectedInstitutionId(isSelected ? null : inst.id)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {inst.kind === 'highschool' ? (
                          <School className="w-3.5 h-3.5 text-sky-600" />
                        ) : inst.kind === 'university' ? (
                          <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                        ) : (
                          <Shield className="w-3.5 h-3.5 text-emerald-600" />
                        )}
                        <span>{kindLabelHe(inst.kind)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{inst.city}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">מאז {inst.foundedYear}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {inst.nameHe}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{inst.mottoHe}</p>
                    </div>
                    <div className="text-left shrink-0">
                      <div className="text-sm font-extrabold font-mono tabular-nums text-sky-700 dark:text-sky-400">
                        {inst.alumniCount.toLocaleString('he-IL')}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">בוגרים</div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      מחזורים פעילים: <strong className="text-slate-700 dark:text-slate-200">{inst.activeCohorts.join(' · ')}</strong>
                    </span>
                    <span className="text-sky-600 dark:text-sky-400 font-semibold whitespace-nowrap">
                      {isSelected ? 'מציג חבר׳ה ✓' : 'צפה בחבר׳ה'}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Alumni Grid (filtered by clicked institution or all) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-sky-600" />
                <span>
                  {selectedInstitutionId
                    ? `חבר׳ה מ-${HEVRE_INSTITUTIONS.find((i) => i.id === selectedInstitutionId)?.nameHe}`
                    : 'חבר׳ה ובוגרים רשומים עכשיו'}
                </span>
              </h2>
              {selectedInstitutionId && (
                <button
                  type="button"
                  onClick={() => setSelectedInstitutionId(null)}
                  className="text-xs text-sky-600 hover:underline"
                >
                  הצג את כל המוסדות
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredAlumni.map((member) => {
                const isSaved = savedFriendIds.includes(member.id);
                return (
                  <div
                    key={member.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <UserAvatar
                        name={member.displayName}
                        src={member.avatarUrl}
                        size="md"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {member.displayName}
                          </h4>
                          <span className="text-[11px] font-mono tabular-nums text-sky-700 dark:text-sky-400 font-semibold shrink-0">
                            מחזור {member.graduationYear}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                          {member.institutionName} · {member.classLabel}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          היום: {member.todayRoleHe} · {member.cityNow}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 pt-1 italic">
                          &quot;{member.memoryNoteHe}&quot;
                        </p>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSaveFriend(member)}
                        className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                          isSaved
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-sky-950/40 hover:text-sky-700'
                        }`}
                      >
                        {isSaved ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                        <span>{isSaved ? 'שמור בחבר׳ה ✓' : 'שמור חבר/ה'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUid) {
                            onRequireLogin();
                            return;
                          }
                          onMessageMember(
                            member.uid,
                            member.displayName,
                            `היי ${member.displayName}! מצאתי אותך בחבר׳ה (${member.institutionName}, מחזור ${member.graduationYear}) — מה נשמע?`,
                          );
                        }}
                        className="h-8 px-3 rounded-lg text-xs font-semibold text-[#0f5e43] dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/45 inline-flex items-center gap-1.5 transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>שלח הודעה</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Saved High School & University Friends List */}
      {activeTab === 'friends' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                החברים השמורים שלי מהתיכון והאוניברסיטה ({savedFriendsList.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                רשימת החבר׳ה ששמרת למעקב מהיר, צ׳אט ישיר וארגון מפגשי מחזור.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('schools')}
              className="text-xs font-semibold text-sky-600 hover:underline"
            >
              + חפש עוד חבר׳ה
            </button>
          </div>

          {savedFriendsList.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                עדיין לא שמרת חברים מהתיכון או מהאוניברסיטה
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                עבור ללשונית &quot;תיכונים ואוניברסיטאות&quot; ולחץ על &quot;שמור חבר/ה&quot; ליד מכרים מהמחזור שלך.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {savedFriendsList.map((member) => (
                <div
                  key={member.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar name={member.displayName} src={member.avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {member.displayName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {member.institutionName} · מחזור {member.graduationYear}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUid) {
                          onRequireLogin();
                          return;
                        }
                        onMessageMember(member.uid, member.displayName);
                      }}
                      className="h-8 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                    >
                      צ׳אט
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSaveFriend(member)}
                      title="הסר מהשמורים"
                      className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 flex items-center justify-center"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Reunion Wall Posts with View Counter & Audience Stats */}
      {activeTab === 'reunions' && (
        <div className="space-y-4">
          {hevrePosts.map((post) => {
            const isLiked = likedIds.has(post.id);
            const postComments = commentsByPost[post.id] || [];
            const isExpanded = expandedPostId === post.id;
            const canDelete = Boolean(currentUid && (currentUid === post.authorId || isAdmin));

            return (
              <article
                key={post.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
              >
                <div className="ps-4 pe-4 py-3.5 sm:p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="shrink-0 pt-0.5">
                        <UserAvatar name={post.authorName} src={post.authorAvatar} size="sm" />
                      </div>
                      <div className="min-w-0 flex-1 text-right">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {post.authorName}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{post.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span>{post.city}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatHebrewTimeAgo(post.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                    {canDelete && !post.isDemo && (
                      <button
                        type="button"
                        onClick={() => void onDeletePost(post.id)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="מחק פוסט"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {post.title}
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {post.body}
                  </p>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void onLikePost(post.id)}
                        className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                          isLiked
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                        <span className="font-mono tabular-nums">{post.likesCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!isExpanded) onRecordView(post);
                          setExpandedPostId(isExpanded ? null : post.id);
                        }}
                        className="h-8 px-3 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span className="font-mono tabular-nums">{post.commentsCount + postComments.length}</span>
                        <span>תגובות</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSharePost(post)}
                        className="h-8 px-3 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>שתף</span>
                      </button>
                    </div>

                    <PostAnalyticsBadge
                      post={post}
                      stat={getPostStat(post)}
                      onRecordView={onRecordView}
                    />
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    {postComments.map((c) => (
                      <div key={c.id} className="flex items-start gap-2 text-xs">
                        <UserAvatar name={c.authorName} src={c.authorAvatar} size="xs" />
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 flex-1">
                          <span className="font-bold text-slate-900 dark:text-white">{c.authorName}</span>
                          <p className="text-slate-700 dark:text-slate-300 mt-0.5">{c.body}</p>
                        </div>
                      </div>
                    ))}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const text = (commentDrafts[post.id] || '').trim();
                        if (!text) return;
                        if (!currentUid) {
                          onRequireLogin();
                          return;
                        }
                        await onAddComment(post.id, text, false);
                        setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={commentDrafts[post.id] || ''}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        placeholder="כתוב/י תגובה לחבר׳ה מהמחזור..."
                        className="flex-1 h-8 px-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="submit"
                        className="h-8 px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>שלח</span>
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
