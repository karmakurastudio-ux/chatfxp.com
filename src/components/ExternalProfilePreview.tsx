import { useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Eye,
  Flower2,
  Globe,
  Heart,
  MapPin,
  MessageCircle,
  Quote,
  Share2,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import type { PortalPost, PublicProfile, UserRoleTier } from '../types/portal';
import { formatHebrewTimeAgo } from '../utils/formatters';
import { getLogoPresetById, type UserProfileBranding } from '../utils/profileBranding';
import { UserAvatar } from './PortalLogo';
import tropicalCoverImg from '../assets/images/tropical_profile_cover_1797340555725.webp';

interface ExternalProfilePreviewProps {
  profile: PublicProfile | null;
  displayNameOverride?: string;
  handleOverride?: string;
  avatarUrlOverride?: string;
  bioOverride?: string;
  cityOverride?: string;
  topicsOverride?: string[];
  branding: UserProfileBranding;
  actualRole?: UserRoleTier;
  liveStatus?: string;
  travelZoneLabel?: string;
  streakDays?: number;
  karmaPoints?: number;
  publicPosts?: PortalPost[];
  onExitExternalView?: () => void;
  onCopyShareLink?: () => void;
  onOpenPost?: (post: PortalPost) => void;
}

const ROLE_LABELS_HE: Record<UserRoleTier, string> = {
  founder: 'מייסד הפורטל',
  admin: 'מנהל ראשי',
  sub_admin: 'מנהל מתחם',
  system_user: 'עורך מערכת',
  user: 'חבר קהילה',
};

/**
 * "How Others See Me" — External Visitor View of the User's Public Profile.
 * Shows strictly public data (Banner, Avatar, Logo Emblem, Quote, Bio, City, Topics, Public Posts)
 * with ZERO private info (no email, no consent/privacy panel, no private saved bookmarks).
 */
export function ExternalProfilePreview({
  profile,
  displayNameOverride,
  handleOverride,
  avatarUrlOverride,
  bioOverride,
  cityOverride,
  topicsOverride,
  branding,
  actualRole = 'user',
  liveStatus = 'פעיל/ה עכשיו בקהילה',
  travelZoneLabel = 'ישראל',
  streakDays = 1,
  karmaPoints = 35,
  publicPosts = [],
  onExitExternalView,
  onCopyShareLink,
  onOpenPost,
}: ExternalProfilePreviewProps) {
  const [visitorTab, setVisitorTab] = useState<'about' | 'posts' | 'topics'>('about');
  const [copied, setCopied] = useState(false);

  const displayName = displayNameOverride ?? profile?.displayName ?? 'חבר קהילת chatfxp';
  const handle = handleOverride ?? profile?.handle ?? 'chatfxp_member';
  const avatarUrl = avatarUrlOverride ?? profile?.avatarUrl ?? '';
  const bio =
    bioOverride ??
    profile?.bio ??
    'פעיל/ה בקהילת chatfxp — אוהב/ת דיונים מעניינים, מוזיקה וחיבורים חדשים.';
  const city = cityOverride ?? profile?.city ?? 'תל אביב-יפו';
  const topics = topicsOverride ?? profile?.topics ?? ['קהילה', 'מוזיקה', 'טיולים'];
  const logoPreset = getLogoPresetById(branding.logoId);
  const bannerSrc = branding.bannerUrl || tropicalCoverImg;

  const publicProfileUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?profile=${encodeURIComponent(handle)}`
      : `https://chatfxp.com/?profile=${encodeURIComponent(handle)}`;

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(publicProfileUrl).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
    onCopyShareLink?.();
  };

  return (
    <div dir="rtl" className="space-y-4">
      {/* External View Status Banner */}
      <div className="rounded-2xl bg-[#0f5e43] text-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-sm">
        <div className="flex items-start sm:items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4 text-amber-300" />
          </span>
          <div className="space-y-0.5">
            <div className="text-xs sm:text-sm font-extrabold">
              תצוגה חיצונית — כך אחרים רואים את הפרופיל שלך
            </div>
            <div className="text-[11px] text-emerald-100/90 flex items-center gap-1.5 flex-wrap">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>אימייל, הגדרות פרטיות ופוסטים שמורים מוסתרים לחלוטין ממבקרים.</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="h-8 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-amber-300" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'קישור הועתק!' : 'העתק קישור ציבורי'}</span>
          </button>
          {onExitExternalView && (
            <button
              type="button"
              onClick={onExitExternalView}
              className="h-8 px-3 rounded-xl bg-white text-[#0f5e43] hover:bg-emerald-50 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>חזור לעריכה</span>
            </button>
          )}
        </div>
      </div>

      {/* Exact Public Visitor Profile Card */}
      <article className="rounded-3xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#e2e5dc] dark:border-[#1c352c] overflow-hidden shadow-md">
        {/* Public Cover Banner */}
        <div className="relative h-40 sm:h-52 w-full bg-[#071310] overflow-hidden">
          <img
            src={bannerSrc}
            alt={`באנר הפרופיל של ${displayName}`}
            className={`w-full h-full ${branding.bannerFitMode === 'fit' ? 'object-contain' : 'object-cover'}`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#06140f]/85 via-[#06140f]/20 to-transparent" />

          {/* Chosen Logo Emblem */}
          <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/50 backdrop-blur-md text-white text-xs font-bold border border-white/15">
            <span className="text-sm">{logoPreset.emoji}</span>
            <span>{logoPreset.labelHe}</span>
          </div>

          <div className="absolute bottom-3 left-4 hidden sm:inline-flex items-center gap-1.5 text-xs text-emerald-100 bg-black/40 backdrop-blur-xs px-2.5 py-1 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>{liveStatus}</span>
          </div>
        </div>

        {/* Public Identity + Visitor Action Row */}
        <div className="px-5 pb-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 -mt-10 sm:-mt-12 relative z-10">
            <div className="flex items-end gap-3.5 min-w-0">
              <div className="relative shrink-0">
                <div className="ring-4 ring-white dark:ring-[#0d1e19] rounded-full bg-white dark:bg-[#0d1e19] shadow-md">
                  <UserAvatar src={avatarUrl} name={displayName} size="lg" />
                </div>
                <span
                  title="מחובר עכשיו"
                  className="absolute bottom-1 right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0d1e19]"
                />
              </div>

              <div className="min-w-0 pt-10 sm:pt-12 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white truncate">
                    {displayName}
                  </h2>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg theme-gold-soft">
                    {ROLE_LABELS_HE[actualRole]}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-600 dark:text-slate-300">
                  <span dir="ltr" className="font-mono font-semibold text-[#0f5e43] dark:text-emerald-400">
                    @{handle}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#c79236]" />
                    <span>{city}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
                    <span>{travelZoneLabel}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* What Visitors See: Add Friend / Message / Flower / Share */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="h-9 px-3.5 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 opacity-95">
                <MessageCircle className="w-3.5 h-3.5" />
                <span>שלח הודעה</span>
              </span>
              <span className="h-9 px-3.5 rounded-xl bg-[#eff3ee] dark:bg-[#132922] text-slate-900 dark:text-white text-xs font-bold inline-flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5" />
                <span>הוסף לחברים</span>
              </span>
              <span className="h-9 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-900/50 text-xs font-bold inline-flex items-center gap-1.5">
                <Flower2 className="w-3.5 h-3.5" />
                <span>שלח פרח</span>
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="h-9 px-3 rounded-xl border border-[#e2e5dc] dark:border-[#1c352c] text-slate-700 dark:text-slate-200 hover:border-[#0f5e43] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>שתף</span>
              </button>
            </div>
          </div>

          {/* Featured Quote Block */}
          {branding.quote.trim() && (
            <blockquote className="mt-4 rounded-2xl bg-[#f8f6ef] dark:bg-[#112620] border border-[#e5dec9] dark:border-[#1e3d33] px-4 py-3 flex items-start gap-2.5">
              <Quote className="w-4 h-4 text-[#c79236] shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">
                {branding.quote}
              </p>
            </blockquote>
          )}

          {/* Public Stats Strip */}
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#f6f7f4] dark:bg-[#11241e] py-2 px-3">
              <div className="text-sm font-mono font-extrabold text-slate-950 dark:text-white tabular-nums">
                {publicPosts.length}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">פוסטים פומביים</div>
            </div>
            <div className="rounded-xl bg-[#f6f7f4] dark:bg-[#11241e] py-2 px-3">
              <div className="text-sm font-mono font-extrabold text-slate-950 dark:text-white tabular-nums">
                {karmaPoints}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">קארמה בקהילה</div>
            </div>
            <div className="rounded-xl bg-[#f6f7f4] dark:bg-[#11241e] py-2 px-3">
              <div className="text-sm font-mono font-extrabold text-slate-950 dark:text-white tabular-nums">
                {Math.max(1, streakDays)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">ימי רצף</div>
            </div>
          </div>
        </div>

        {/* Visitor Navigation Tabs */}
        <div className="px-4 border-t border-[#e2e5dc] dark:border-[#1c352c] flex items-center gap-1">
          {(
            [
              { id: 'about', label: 'אודות ולוגו' },
              { id: 'posts', label: `פוסטים (${publicPosts.length})` },
              { id: 'topics', label: 'תחומי עניין' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setVisitorTab(t.id)}
              className={`relative h-11 px-3.5 text-xs font-bold transition-colors ${
                visitorTab === t.id
                  ? 'text-[#0f5e43] dark:text-emerald-400'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
              {visitorTab === t.id && (
                <span className="absolute bottom-0 inset-x-2 h-[3px] rounded-t-full bg-[#0f5e43] dark:bg-emerald-400" />
              )}
            </button>
          ))}
        </div>

        <div className="p-5 bg-[#fafaf7] dark:bg-[#091713]">
          {visitorTab === 'about' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-3 py-1 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${logoPreset.accentClass}`}>
                  <span>{logoPreset.emoji}</span>
                  <span>{logoPreset.labelHe}</span>
                  <span className="opacity-70 font-normal">· {logoPreset.taglineHe}</span>
                </span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{bio}</p>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate" dir="ltr">
                {publicProfileUrl}
              </div>
            </div>
          )}

          {visitorTab === 'posts' && (
            <div className="space-y-2.5">
              {publicPosts.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500 dark:text-slate-400">
                  עדיין לא פורסמו פוסטים ציבוריים להצגה למבקרים.
                </div>
              ) : (
                publicPosts.slice(0, 8).map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => onOpenPost?.(post)}
                    className="w-full rounded-2xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] hover:border-[#0f5e43] p-3.5 text-right space-y-1 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{post.category} · {formatHebrewTimeAgo(post.createdAt)}</span>
                      <span className="inline-flex items-center gap-2 font-mono">
                        <span className="inline-flex items-center gap-0.5">
                          <Heart className="w-3 h-3 text-[#c79236]" />
                          {post.likesCount}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <MessageCircle className="w-3 h-3" />
                          {post.commentsCount}
                        </span>
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                      {post.title}
                    </div>
                    {post.body && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {post.body}
                      </p>
                    )}
                  </button>
                ))
              )}
            </div>
          )}

          {visitorTab === 'topics' && (
            <div className="flex flex-wrap gap-2">
              {topics.map((topic) => (
                <span
                  key={topic}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#0d1e19] border border-[#e2e5dc] dark:border-[#1c352c] text-xs font-bold text-[#0f5e43] dark:text-emerald-300 inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-[#c79236]" />
                  <span>#{topic}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
