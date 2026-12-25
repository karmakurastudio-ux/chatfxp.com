import { useCallback, useEffect, useState } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import {
  ExternalLink,
  Loader2,
  MessageCircle,
  MessageSquare,
  Plus,
  Radio,
  RefreshCw,
  Trash2,
  Youtube,
} from 'lucide-react';
import { auth } from '../firebase';
import { formatHebrewTimeAgo } from '../utils/formatters';

export interface FollowedYouTubeChannel {
  channelId: string;
  title: string;
  categoryHe: string;
  fromGoogleSub?: boolean;
}

export interface YouTubeEpisode {
  videoId: string;
  title: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  watchUrl: string;
  thumbnailUrl: string;
}

interface YouTubePodcastTabProps {
  onShareToForum: (episode: YouTubeEpisode) => void;
  onShareToChat: (episode: YouTubeEpisode) => void;
}

const STORAGE_KEY = 'chatfxp-yt-followed-channels-v1';

const STARTER_CHANNELS: readonly FollowedYouTubeChannel[] = [
  { channelId: 'UC_HwfTAcjBESKZRJq6BTCpg', title: 'כאן 11 · פודקאסטים ותוכן', categoryHe: 'ישראל ותרבות' },
  { channelId: 'UCSHZKyawb77ixDdsGog4iWA', title: 'Lex Fridman Podcast', categoryHe: 'טכנולוגיה ו-AI' },
  { channelId: 'UCBJycsmduvYEL83R_U4JriQ', title: 'MKBHD · גאדג׳טים', categoryHe: 'סקירות וטק' },
  { channelId: 'UCsBjURrPoezykLs9EqgamOA', title: 'Fireship · תכנות ב-100 שניות', categoryHe: 'פיתוח וקוד' },
  { channelId: 'UC2D2CMWXMOVWx7giW1n3LIg', title: 'Huberman Lab', categoryHe: 'מדע וכושר' },
];

function loadSavedChannels(): FollowedYouTubeChannel[] {
  if (typeof window === 'undefined') return [...STARTER_CHANNELS];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...STARTER_CHANNELS];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return [...STARTER_CHANNELS];
    const valid = parsed.filter(
      (item): item is FollowedYouTubeChannel =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as FollowedYouTubeChannel).channelId === 'string' &&
            /^UC[a-zA-Z0-9_-]{22}$/.test((item as FollowedYouTubeChannel).channelId) &&
            typeof (item as FollowedYouTubeChannel).title === 'string',
        ),
    );
    return valid.length > 0 ? valid.slice(0, 24) : [...STARTER_CHANNELS];
  } catch {
    return [...STARTER_CHANNELS];
  }
}

export function YouTubePodcastTab({
  onShareToForum,
  onShareToChat,
}: YouTubePodcastTabProps) {
  const [channels, setChannels] = useState<FollowedYouTubeChannel[]>(loadSavedChannels);
  const [selectedChannelId, setSelectedChannelId] = useState<string>('all');
  const [episodes, setEpisodes] = useState<YouTubeEpisode[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [feedError, setFeedError] = useState('');

  // Add custom YouTube channel / podcast URL
  const [channelInput, setChannelInput] = useState('');
  const [resolvingChannel, setResolvingChannel] = useState(false);
  const [addError, setAddError] = useState('');

  // Optional Google YouTube Subscriptions import (OAuth token held in memory ONLY)
  const [syncingGoogleSubs, setSyncingGoogleSubs] = useState(false);
  const [googleSubsNotice, setGoogleSubsNotice] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(channels.slice(0, 24)));
    } catch {
      // ignore quota error
    }
  }, [channels]);

  const fetchEpisodes = useCallback(async (targetChannels: FollowedYouTubeChannel[]) => {
    if (targetChannels.length === 0) {
      setEpisodes([]);
      return;
    }
    setLoadingFeed(true);
    setFeedError('');
    try {
      const batch = targetChannels.slice(0, 6);
      const settled = await Promise.allSettled(
        batch.map(async (ch) => {
          const res = await fetch(`/api/youtube/feed?channelId=${encodeURIComponent(ch.channelId)}`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = (await res.json()) as { ok?: boolean; items?: YouTubeEpisode[] };
          return data.ok && Array.isArray(data.items) ? data.items : [];
        }),
      );

      const merged: YouTubeEpisode[] = [];
      const seenIds = new Set<string>();
      for (const result of settled) {
        if (result.status === 'fulfilled') {
          for (const ep of result.value) {
            if (!seenIds.has(ep.videoId)) {
              seenIds.add(ep.videoId);
              merged.push(ep);
            }
          }
        }
      }

      merged.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
      setEpisodes(merged.slice(0, 20));
      if (merged.length === 0) {
        setFeedError('לא נטענו פרקים כרגע מ-YouTube. לחץ רענון בעוד רגע.');
      }
    } catch {
      setFeedError('שגיאה בטעינת פיד הפרקים מ-YouTube.');
    } finally {
      setLoadingFeed(false);
    }
  }, []);

  useEffect(() => {
    const subset =
      selectedChannelId === 'all'
        ? channels
        : channels.filter((c) => c.channelId === selectedChannelId);
    void fetchEpisodes(subset);
  }, [channels, selectedChannelId, fetchEpisodes]);

  const handleAddCustomChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = channelInput.trim();
    if (!trimmed) return;
    setResolvingChannel(true);
    setAddError('');
    try {
      const res = await fetch(`/api/youtube/resolve?input=${encodeURIComponent(trimmed)}`);
      const data = (await res.json()) as {
        ok?: boolean;
        channelId?: string;
        channelTitle?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.channelId) {
        setAddError(data.error || 'לא הצלחנו למצוא את הערוץ.');
        return;
      }
      const nextChannel: FollowedYouTubeChannel = {
        channelId: data.channelId,
        title: (data.channelTitle || trimmed).slice(0, 60),
        categoryHe: 'ערוץ אישי',
      };
      setChannels((prev) => {
        if (prev.some((c) => c.channelId === nextChannel.channelId)) return prev;
        return [nextChannel, ...prev].slice(0, 24);
      });
      setSelectedChannelId(nextChannel.channelId);
      setChannelInput('');
    } catch {
      setAddError('שגיאת רשת בפענוח כתובת הערוץ.');
    } finally {
      setResolvingChannel(false);
    }
  };

  const handleRemoveChannel = (channelId: string) => {
    setChannels((prev) => prev.filter((c) => c.channelId !== channelId));
    if (selectedChannelId === channelId) setSelectedChannelId('all');
  };

  const handleImportGoogleYoutubeSubs = async () => {
    setSyncingGoogleSubs(true);
    setGoogleSubsNotice('');
    try {
      const ytProvider = new GoogleAuthProvider();
      ytProvider.addScope('https://www.googleapis.com/auth/youtube.readonly');
      ytProvider.setCustomParameters({ prompt: 'consent' });
      const result = await signInWithPopup(auth, ytProvider);
      const cred = GoogleAuthProvider.credentialFromResult(result);
      const accessToken = cred?.accessToken;

      if (!accessToken) {
        setGoogleSubsNotice(
          'Google לא החזיר הרשאת קריאה ל-YouTube. ניתן להוסיף כאן כל פודקאסט או ערוץ ישירות לפי קישור או @handle ללא מפתח API.',
        );
        return;
      }

      // Use token in memory only (never persisted to localStorage)
      const ytRes = await fetch(
        'https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&maxResults=15',
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );

      if (!ytRes.ok) {
        setGoogleSubsNotice(
          'התחברת בהצלחה, אך YouTube Data API v3 טרם הופעל בפרויקט Google Cloud. בינתיים תוכל להדביק כאן כל ערוץ/פודקאסט ולקבל פרקים חיים מיד.',
        );
        return;
      }

      const ytData = (await ytRes.json()) as {
        items?: Array<{
          snippet?: {
            title?: string;
            resourceId?: { channelId?: string };
          };
        }>;
      };

      const imported: FollowedYouTubeChannel[] = [];
      for (const item of ytData.items || []) {
        const cid = item.snippet?.resourceId?.channelId;
        const title = item.snippet?.title;
        if (cid && /^UC[a-zA-Z0-9_-]{22}$/.test(cid) && title) {
          imported.push({
            channelId: cid,
            title: title.slice(0, 60),
            categoryHe: 'מנוי YouTube שלי',
            fromGoogleSub: true,
          });
        }
      }

      if (imported.length === 0) {
        setGoogleSubsNotice('לא נמצאו מנויים ציבוריים בחשבון ה-YouTube שלך.');
        return;
      }

      setChannels((prev) => {
        const existingIds = new Set(prev.map((c) => c.channelId));
        const fresh = imported.filter((c) => !existingIds.has(c.channelId));
        return [...fresh, ...prev].slice(0, 24);
      });
      setSelectedChannelId('all');
      setGoogleSubsNotice(`יובאו ${imported.length} ערוצים ממנויי ה-YouTube שלך!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setGoogleSubsNotice('חלון אישור ההרשאה נסגר לפני השלמה.');
      } else {
        setGoogleSubsNotice(
          'לא ניתן לייבא מנויים אוטומטית כרגע — ניתן להוסיף כאן כל פודקאסט או ערוץ YouTube בקליק לפי @handle או קישור.',
        );
      }
    } finally {
      setSyncingGoogleSubs(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Explanation + Optional Google YouTube Subscriptions Sync */}
      <div className="p-4 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/50 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
              <Youtube className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              מנויי YouTube והצעות פודקאסטים לדיון ולצ׳אט
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              כניסה רגילה עם Google אינה חושפת אוטומטית את מנויי ה-YouTube שלך (מטעמי פרטיות). תוכל לייבא מנויים בהרשאת קריאה חד-פעמית, או לעקוב כאן אחרי הפודקאסטים והערוצים האהובים עליך ולשתף פרקים בקליק לפורום או לצ׳אט.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleImportGoogleYoutubeSubs()}
            disabled={syncingGoogleSubs}
            className="h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            {syncingGoogleSubs ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Youtube className="w-3.5 h-3.5" />
            )}
            ייבא מנויי YouTube
          </button>
        </div>

        {googleSubsNotice && (
          <div className="text-xs text-slate-700 dark:text-slate-300 bg-white/80 dark:bg-slate-900/70 border border-rose-200/70 dark:border-rose-900/40 rounded-lg px-3 py-2">
            {googleSubsNotice}
          </div>
        )}
      </div>

      {/* Add any YouTube Podcast / Channel by URL or @handle (Keyless!) */}
      <form onSubmit={handleAddCustomChannel} className="space-y-2">
        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          הוסף פודקאסט או ערוץ YouTube אהוב (קישור או @handle)
        </label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            dir="ltr"
            value={channelInput}
            onChange={(e) => setChannelInput(e.target.value)}
            placeholder="https://youtube.com/@Kan11  או  @MKBHD"
            className="flex-1 h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={resolvingChannel || !channelInput.trim()}
            className="h-10 px-4 rounded-xl bg-[#0f5e43] hover:bg-[#0b4b35] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            {resolvingChannel ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            הוסף ערוץ
          </button>
        </div>
        {addError && <p className="text-xs text-rose-600 dark:text-rose-400">{addError}</p>}
      </form>

      {/* Channel Filter Strip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400" />
            הערוצים והפודקאסטים שלי ({channels.length})
          </span>
          <button
            type="button"
            onClick={() => {
              const subset =
                selectedChannelId === 'all'
                  ? channels
                  : channels.filter((c) => c.channelId === selectedChannelId);
              void fetchEpisodes(subset);
            }}
            disabled={loadingFeed}
            className="inline-flex items-center gap-1 text-xs text-[#0f5e43] dark:text-emerald-400 hover:underline disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingFeed ? 'animate-spin' : ''}`} />
            רענן פרקים
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedChannelId('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
              selectedChannelId === 'all'
                ? 'bg-[#0f5e43] border-[#0f5e43] text-white'
                : 'bg-[#f4f7f2] dark:bg-[#0f261e] border-[#d5e2d2] dark:border-emerald-900/50 text-slate-700 dark:text-slate-300'
            }`}
          >
            כל ההצעות
          </button>
          {channels.map((ch) => {
            const active = selectedChannelId === ch.channelId;
            return (
              <div
                key={ch.channelId}
                className={`inline-flex items-center rounded-lg border text-xs overflow-hidden ${
                  active
                    ? 'bg-[#0f5e43] border-[#0f5e43] text-white'
                    : 'bg-[#f4f7f2] dark:bg-[#0f261e] border-[#d5e2d2] dark:border-emerald-900/50 text-slate-700 dark:text-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedChannelId(ch.channelId)}
                  className="px-2.5 py-1 font-medium truncate max-w-[165px]"
                >
                  {ch.title}
                </button>
                {channels.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveChannel(ch.channelId)}
                    aria-label={`הסר את ${ch.title}`}
                    className={`px-1.5 py-1 hover:bg-black/10 ${active ? 'text-white/80' : 'text-slate-400'}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Episodes Suggestions Grid */}
      {loadingFeed ? (
        <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          טוען פרקים וסרטונים אחרונים מ-YouTube...
        </div>
      ) : feedError ? (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
          {feedError}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {episodes.map((ep) => (
            <div
              key={ep.videoId}
              className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col justify-between"
            >
              <div>
                <a
                  href={ep.watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block relative aspect-video bg-slate-900 overflow-hidden group"
                >
                  <img
                    src={ep.thumbnailUrl}
                    alt={ep.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-medium inline-flex items-center gap-1">
                    <ExternalLink className="w-3 h-3" />
                    YouTube
                  </span>
                </a>
                <div className="p-3 space-y-1">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                    {ep.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                    <span className="truncate">{ep.channelTitle}</span>
                    <span className="shrink-0 tabular-nums">{formatHebrewTimeAgo(ep.publishedAt)}</span>
                  </div>
                </div>
              </div>

              <div className="px-3 pb-3 pt-1 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onShareToForum(ep)}
                  className="flex-1 h-8 px-2.5 rounded-lg bg-[#0f5e43] hover:bg-[#0b4b35] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  פתח דיון בפורום
                </button>
                <button
                  type="button"
                  onClick={() => onShareToChat(ep)}
                  className="h-8 px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  שלח לצ׳אט
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
