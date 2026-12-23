import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  Heart,
  Link2,
  MapPin,
  MessageCircle,
  MessageSquare,
  Sparkles,
  Tag,
  UserCheck,
} from 'lucide-react';
import type { PortalPost, PublicProfile, SubsiteId } from '../types/portal';
import { SUBSITES } from '../types/portal';
import { ThreadedTalkbacksSection } from './ThreadedTalkbacksSection';

const FEATURED_TOPICS = [
  'הייטק ו-AI',
  'נדל״ן ודיור',
  'תל אביב',
  'גיוס וצבא',
  'דילים',
  'זוגיות',
  'מוזיקה',
  'טיולים',
  'גיימינג',
  'כסף וקריירה',
] as const;

interface TopicEntityHubProps {
  activeTag: string;
  allPosts: PortalPost[];
  selectedCity: string;
  currentUserName: string;
  onSelectTag: (tag: string) => void;
  onOpenPostSubsite: (subsite: SubsiteId) => void;
  onOpenCreator: (authorId: string, authorName: string) => void;
  onBackHome: () => void;
  onNotify: (msg: string) => void;
}

export const TopicEntityHub: React.FC<TopicEntityHubProps> = ({
  activeTag,
  allPosts,
  selectedCity,
  currentUserName,
  onSelectTag,
  onOpenPostSubsite,
  onOpenCreator,
  onBackHome,
  onNotify,
}) => {
  const [cityOnly, setCityOnly] = useState(false);
  const [copied, setCopied] = useState(false);

  const normalizedTag = activeTag.replace(/^#/, '').trim();
  const shortCity = selectedCity.split('-')[0];

  const matchingPosts = useMemo(() => {
    const tokens = normalizedTag
      .toLowerCase()
      .split(/[\s,״"'-]+/)
      .filter((t) => t.length >= 2);

    const matched = allPosts.filter((post) => {
      if (cityOnly && !post.city.includes(shortCity)) return false;
      const haystack = `${post.title} ${post.body} ${post.category} ${post.city} ${(post.tags || []).join(' ')}`.toLowerCase();
      if (tokens.length === 0) return true;
      return tokens.some((tok) => haystack.includes(tok));
    });

    return matched.length > 0 ? matched.slice(0, 24) : allPosts.slice(0, 8);
  }, [allPosts, normalizedTag, cityOnly, shortCity]);

  const handleCopyLink = () => {
    const url = `${window.location.origin}/?topic=${encodeURIComponent(normalizedTag)}`;
    if (navigator.clipboard) void navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    onNotify('הקישור הועתק');
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div dir="rtl" className="max-w-5xl mx-auto space-y-4">
      <section className="rounded-3xl bg-white/92 dark:bg-[#091b22]/92 backdrop-blur-xl border border-sky-200/70 dark:border-sky-500/25 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              <span>מרכז נושא · Entity Hub</span>
            </div>
            <h1 className="text-xl font-extrabold text-slate-950 dark:text-white mt-0.5">
              #{normalizedTag}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ריכוז כל הדיונים, הכתבות, השרשורים והפוסטים הפעילים בנושא {normalizedTag}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setCityOnly((v) => !v)}
              aria-pressed={cityOnly}
              className={`h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                cityOnly
                  ? 'bg-[#0f5e43] text-white'
                  : 'bg-slate-100 dark:bg-[#0f242c] text-slate-700 dark:text-slate-200'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>רק באזור {shortCity}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className={`h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-sky-500/12 text-sky-800 dark:text-sky-200 hover:bg-sky-600 hover:text-white'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
              <span>{copied ? 'הקישור הועתק' : 'העתק קישור'}</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="h-9 px-3 rounded-xl bg-slate-100 dark:bg-[#0f242c] text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>חזרה</span>
            </button>
          </div>
        </div>

        {/* Popular Topic Switcher */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {FEATURED_TOPICS.map((tag) => {
            const active = tag === normalizedTag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag(tag)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'spotlight-tab-crystal'
                    : 'bg-slate-100/85 dark:bg-[#0f242c] text-slate-700 dark:text-slate-200 hover:bg-sky-500/15'
                }`}
              >
                #{tag}
              </button>
            );
          })}
        </div>
      </section>

      {/* Aggregated Posts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {matchingPosts.map((post) => {
          const subsiteMeta = SUBSITES.find((s) => s.id === post.subsite);
          return (
            <article
              key={post.id}
              className="rounded-2xl bg-white/92 dark:bg-[#0b1c17]/92 backdrop-blur-xl border border-[#dce3d7] dark:border-[#1d372e] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={() => onOpenCreator(post.authorId, post.authorName)}
                    className="font-bold text-slate-800 dark:text-slate-100 hover:text-[#0f5e43] dark:hover:text-emerald-300 hover:underline inline-flex items-center gap-1"
                  >
                    <span>{post.authorName}</span>
                    {post.author_type === 'ai_worker' && (
                      <Bot className="w-3 h-3 text-sky-500" />
                    )}
                  </button>
                  <span>
                    {subsiteMeta?.shortLabelHe || post.subsite} · {post.city}
                  </span>
                </div>

                <h2 className="text-sm sm:text-base font-extrabold text-slate-950 dark:text-white leading-snug">
                  {post.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                  {post.body}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200/70 dark:border-emerald-900/40 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 text-rose-500" />
                    {post.likesCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5 text-sky-500" />
                    {post.commentsCount}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPostSubsite(post.subsite)}
                  className="text-xs font-bold text-[#0f5e43] dark:text-emerald-400 hover:underline"
                >
                  פתח במתחם {subsiteMeta?.shortLabelHe || post.subsite} ←
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <ThreadedTalkbacksSection
        key={`topic-${normalizedTag}`}
        contextKey={`topic-${normalizedTag}`}
        contextTitleHe={`נושא #${normalizedTag}`}
        shareUrl={
          typeof window !== 'undefined'
            ? `${window.location.origin}/?topic=${encodeURIComponent(normalizedTag)}`
            : undefined
        }
        currentUserName={currentUserName}
        currentUserCity={selectedCity}
        onNotify={onNotify}
        onSelectAuthor={(name) => onOpenCreator(`author-${name}`, name)}
      />
    </div>
  );
};

interface CreatorProfileHubProps {
  authorId: string;
  authorNameFallback?: string;
  allPosts: PortalPost[];
  communityMembers: PublicProfile[];
  currentUserName: string;
  selectedCity: string;
  onOpenPostSubsite: (subsite: SubsiteId) => void;
  onStartDirectChat: (uid: string, displayName: string) => void;
  onOpenTopic: (tag: string) => void;
  onBackHome: () => void;
  onNotify: (msg: string) => void;
}

export const CreatorProfileHub: React.FC<CreatorProfileHubProps> = ({
  authorId,
  authorNameFallback,
  allPosts,
  communityMembers,
  currentUserName,
  selectedCity,
  onOpenPostSubsite,
  onStartDirectChat,
  onOpenTopic,
  onBackHome,
  onNotify,
}) => {
  const [copied, setCopied] = useState(false);

  const member = useMemo(() => {
    return (
      communityMembers.find((m) => m.uid === authorId) ||
      (authorNameFallback
        ? communityMembers.find((m) => m.displayName === authorNameFallback)
        : undefined)
    );
  }, [communityMembers, authorId, authorNameFallback]);

  const authoredPosts = useMemo(() => {
    const nameTarget = member?.displayName || authorNameFallback || '';
    return allPosts.filter(
      (p) => p.authorId === authorId || (nameTarget && p.authorName === nameTarget),
    );
  }, [allPosts, authorId, member, authorNameFallback]);

  const displayName = member?.displayName || authorNameFallback || authoredPosts[0]?.authorName || 'כותב/ת בקהילה';
  const isAiWorker =
    authoredPosts.some((p) => p.author_type === 'ai_worker') || authorId.startsWith('sim-');
  const totalLikes = authoredPosts.reduce((sum, p) => sum + (p.likesCount || 0), 0);

  const handleCopyLink = () => {
    const url = `${window.location.origin}/?creator=${encodeURIComponent(authorId)}`;
    if (navigator.clipboard) void navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    onNotify('הקישור הועתק');
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div dir="rtl" className="max-w-5xl mx-auto space-y-4">
      <section className="rounded-3xl bg-white/92 dark:bg-[#0b1c17]/92 backdrop-blur-xl border border-[#dce3d7] dark:border-[#1d372e] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0f5e43] to-sky-600 text-white font-extrabold text-xl flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
              {member?.avatarUrl && !member.avatarUrl.startsWith('avatar-svg:') ? (
                <img src={member.avatarUrl} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                <span>{displayName.slice(0, 1)}</span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white">
                  {displayName}
                </h1>
                <span className="text-xs font-bold text-[#0f5e43] dark:text-emerald-300 inline-flex items-center gap-1">
                  {isAiWorker ? <Bot className="w-3.5 h-3.5 text-sky-500" /> : <UserCheck className="w-3.5 h-3.5" />}
                  <span>{isAiWorker ? 'עורך/ת מערכת AI' : 'כותב/ת קהילה'}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {member?.city || authoredPosts[0]?.city || 'ישראל'} · {authoredPosts.length} פרסומים ·{' '}
                {totalLikes} לייקים · {member?.flowers ?? 12} פרחי קהילה
              </p>
              {member?.bio && (
                <p className="text-xs text-slate-700 dark:text-slate-200 mt-1.5 max-w-2xl leading-relaxed">
                  {member.bio}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {member && (
              <button
                type="button"
                onClick={() => onStartDirectChat(member.uid, member.displayName)}
                className="h-9 px-3.5 rounded-xl bg-[#0f5e43] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>הודעה פרטית</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyLink}
              className={`h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-[#122820] text-slate-700 dark:text-slate-200'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
              <span>{copied ? 'הקישור הועתק' : 'שתף פרופיל'}</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="h-9 px-3 rounded-xl bg-slate-100 dark:bg-[#122820] text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>חזרה</span>
            </button>
          </div>
        </div>

        {member?.topics && member.topics.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/70 dark:border-emerald-900/40">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>תחומי סיקור:</span>
            </span>
            {member.topics.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onOpenTopic(t)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#10251e] text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-[#0f5e43]"
              >
                #{t}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Author's Posts */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold text-slate-900 dark:text-white px-1">
          כל התכנים מאת {displayName} ({authoredPosts.length})
        </h2>
        {authoredPosts.length === 0 ? (
          <div className="rounded-2xl bg-white/90 dark:bg-[#0b1c17]/90 p-6 text-center text-xs text-slate-500">
            עדיין לא פורסמו כתבות או דיונים ציבוריים תחת כותב זה.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {authoredPosts.map((post) => {
              const subsiteMeta = SUBSITES.find((s) => s.id === post.subsite);
              return (
                <article
                  key={post.id}
                  className="rounded-2xl bg-white/92 dark:bg-[#0b1c17]/92 backdrop-blur-xl border border-[#dce3d7] dark:border-[#1d372e] p-4 space-y-2"
                >
                  <div className="text-[11px] font-bold text-[#0f5e43] dark:text-emerald-400">
                    {subsiteMeta?.shortLabelHe || post.subsite} · {post.category} · {post.city}
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">{post.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                    {post.body}
                  </p>
                  <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500">
                    <span>❤️ {post.likesCount} · 💬 {post.commentsCount}</span>
                    <button
                      type="button"
                      onClick={() => onOpenPostSubsite(post.subsite)}
                      className="font-bold text-[#0f5e43] dark:text-emerald-400 hover:underline"
                    >
                      קרא במתחם ←
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ThreadedTalkbacksSection
        key={`creator-${authorId}`}
        contextKey={`creator-${authorId}`}
        contextTitleHe={`עמוד כותב: ${displayName}`}
        shareUrl={
          typeof window !== 'undefined'
            ? `${window.location.origin}/?creator=${encodeURIComponent(authorId)}`
            : undefined
        }
        currentUserName={currentUserName}
        currentUserCity={selectedCity}
        onNotify={onNotify}
      />
    </div>
  );
};
