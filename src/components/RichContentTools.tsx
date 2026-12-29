import { useEffect, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { auth } from '../firebase';
import { ResilientYouTubeEmbed } from './ResilientYouTubeEmbed';
import { cleanDisplayText } from '../utils/cleanDisplayText';
import {
  Bold,
  Cloud,
  Code,
  Eye,
  EyeOff,
  Film,
  Italic,
  List,
  Loader2,
  MessageSquarePlus,
  Music2,
  PictureInPicture2,
  Play,
  Quote,
  Search,
  Smile,
  Sparkles,
  Star,
  X,
  Youtube,
  Zap,
} from 'lucide-react';
import {
  BUILTIN_GIF_PACK,
  EMOJI_CATEGORIES,
  isSafeExternalGifUrl,
  loadFavoriteGifIds,
  parseRichMediaContent,
  resolveLocalImageSrc,
  toggleFavoriteGifId,
  type BuiltInGifPreset,
} from '../utils/richContent';
import {
  claimMediaFocus,
  extractSpotifyRefs,
  extractYouTubeMediaRefs,
  requestDockPlayback,
  requestTopicFromMedia,
  subscribeMediaFocus,
  type ZeroApiMediaRef,
} from '../utils/zeroApiMedia';
import { ResilientMedia } from './PortalLogo';
import { extractFirstHttpUrl } from '../services/mediaAndLinkService';
import { RichLinkPreviewCard } from './RichLinkPreviewCard';

interface RemoteGifItem {
  id: string;
  title: string;
  previewUrl: string;
  gifUrl: string;
  source: 'self-wired' | 'cloudflare-worker' | 'cloudflare-ai' | 'klipy';
}

export function EmojiPickerPopover({
  onSelect,
  onClose,
}: {
  onSelect: (emoji: string) => void;
  onClose: () => void;
}) {
  const [activeCat, setActiveCat] = useState(EMOJI_CATEGORIES[0].id);
  const current = EMOJI_CATEGORIES.find((c) => c.id === activeCat) || EMOJI_CATEGORIES[0];

  return (
    <div className="p-2.5 rounded-[4px] bg-white dark:bg-[#0d1412] border border-slate-300 dark:border-slate-700 shadow-sm space-y-2 w-full max-w-xs z-30">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {EMOJI_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCat(cat.id)}
              className={`px-2 py-0.5 rounded-[2px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors duration-100 ${
                activeCat === cat.id
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat.labelHe}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="סגור אימוג׳ים"
          className="p-1 rounded-[2px] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-6 gap-1">
        {current.emojis.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onSelect(emoji)}
            className="h-8 rounded-[2px] hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-base transition-colors duration-100"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * 1-Click Lazy Funny GIF Quick-Reply Strip for forums, replies, and chat.
 * Flat, typographic inline chips so threads stay clean and readable first.
 */
export function LazyGifQuickBar({
  onQuickSendGif,
  onOpenFullPicker,
}: {
  onQuickSendGif: (gifToken: string) => void;
  onOpenFullPicker?: () => void;
}) {
  const [favIds] = useState<string[]>(() => loadFavoriteGifIds());
  const quickPicks = BUILTIN_GIF_PACK.filter((g) => favIds.includes(g.id)).slice(0, 6);
  const picks = quickPicks.length >= 4 ? quickPicks : BUILTIN_GIF_PACK.slice(0, 6);

  return (
    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
      <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 pl-0.5">
        <Zap className="w-3 h-3 opacity-75" />
        <span>תגובת GIF בקליק:</span>
      </span>
      {picks.map((gif) => (
        <button
          key={gif.id}
          type="button"
          onClick={() => onQuickSendGif(`[gif:${gif.id}]`)}
          title={`שלח מיידית: ${gif.labelHe}`}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#0d1412] text-slate-700 dark:text-slate-200 text-[11px] font-medium whitespace-nowrap shrink-0 hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-950 dark:hover:text-white transition-colors duration-100"
        >
          <span aria-hidden="true">{gif.emoji}</span>
          <span>{gif.labelHe.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '').trim()}</span>
        </button>
      ))}
      {onOpenFullPicker && (
        <button
          type="button"
          onClick={onOpenFullPicker}
          className="px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-2 whitespace-nowrap shrink-0 transition-colors duration-100"
        >
          עוד GIF...
        </button>
      )}
    </div>
  );
}

export function GifPickerPopover({
  onSelectGif,
  onClose,
}: {
  onSelectGif: (token: string) => void;
  onClose: () => void;
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [catFilter, setCatFilter] = useState('הכל');
  const [customGifUrl, setCustomGifUrl] = useState('');
  const [favIds, setFavIds] = useState<string[]>(() => loadFavoriteGifIds());
  const [remoteItems, setRemoteItems] = useState<RemoteGifItem[]>([]);
  const [gifProvider, setGifProvider] = useState<string>('self-wired');
  const [loadingGifs, setLoadingGifs] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiCard, setAiCard] = useState<RemoteGifItem | null>(null);
  const [aiSourceLabel, setAiSourceLabel] = useState('');

  const categories = ['הכל', 'הסגנון שלי ★', 'צחוקים', 'צבא ותיכון', 'תגובות', 'הלם', 'מסיבות וטיולים', 'גיימינג וטק', 'אהבה וכבוד'];
  const quickSearchChips = ['צחוק', 'עד מתי', 'בגרות', 'פופקורן', 'קאפ', 'תאילנד', 'אש'];

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoadingGifs(true);
      const q = searchTerm.trim();
      fetch(`/api/gifs?q=${encodeURIComponent(q)}&limit=9`, { signal: controller.signal })
        .then((res) => res.json())
        .then((data: { provider?: string; items?: RemoteGifItem[] }) => {
          setGifProvider(data.provider || 'self-wired');
          setRemoteItems(Array.isArray(data.items) ? data.items : []);
        })
        .catch(() => {
          setRemoteItems([]);
        })
        .finally(() => setLoadingGifs(false));
    }, 240);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchTerm]);

  const handleGenerateCloudflareAiGif = async () => {
    setAiGenerating(true);
    try {
      const idToken = await auth.currentUser?.getIdToken().catch(() => null);
      const res = await fetch('/api/cloudflare/ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
        body: JSON.stringify({
          mode: 'gif-caption',
          prompt: searchTerm.trim() || 'תגובה מצחיקה לקהילה בעברית',
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        connected?: boolean;
        provider?: string;
        gifCard?: RemoteGifItem;
      };
      if (data.gifCard) {
        setAiCard(data.gifCard);
        setAiSourceLabel(
          data.connected
            ? 'נוצר ביוצר התגובות החכם'
            : 'נוצר במנוע התגובות המקומי',
        );
      }
    } catch {
      // ignore transient error
    } finally {
      setAiGenerating(false);
    }
  };

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const visibleGifs = BUILTIN_GIF_PACK.filter((g) => {
    if (catFilter === 'הסגנון שלי ★' && !favIds.includes(g.id)) return false;
    if (catFilter !== 'הכל' && catFilter !== 'הסגנון שלי ★' && g.categoryHe !== catFilter) return false;
    if (normalizedQuery) {
      const hay = `${g.labelHe} ${g.captionHe} ${g.categoryHe} ${g.keywords.join(' ')}`.toLowerCase();
      return hay.includes(normalizedQuery);
    }
    return true;
  });

  const handleToggleFav = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavIds(toggleFavoriteGifId(id));
  };

  const handleAttachUrl = () => {
    const trimmed = customGifUrl.trim();
    if (!isSafeExternalGifUrl(trimmed)) return;
    onSelectGif(`[gif:${trimmed}]`);
    setCustomGifUrl('');
    onClose();
  };

  const providerLabel =
    gifProvider === 'cloudflare-worker'
      ? 'ספריית GIF חיה'
      : gifProvider === 'klipy'
        ? 'ספריית GIF מונפשת'
        : 'ספריית GIF מובנית';

  return (
    <div className="p-2.5 rounded-[4px] bg-white dark:bg-[#0d1412] border border-slate-300 dark:border-slate-700 shadow-sm space-y-2 w-full max-w-md z-30">
      {/* Search Bar + Cloudflare AI Generate + Close */}
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="חפש או הקלד משפט ליצירת GIF מונפש..."
            className="w-full h-8 pr-8 pl-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
          />
        </div>
        <button
          type="button"
          onClick={() => void handleGenerateCloudflareAiGif()}
          disabled={aiGenerating}
          title="צור כרטיס GIF מונפש מותאם אישית"
          className="h-8 px-2.5 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
        >
          {aiGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>צור GIF</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="סגור GIF"
          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Cloudflare Workers AI Generated Reaction Preview */}
      {aiCard && (
        <div className="p-2 rounded-xl bg-orange-50/80 dark:bg-orange-950/25 border border-orange-200 dark:border-orange-900/60 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-medium text-orange-700 dark:text-orange-300">
            <span className="inline-flex items-center gap-1">
              <Cloud className="w-3 h-3" />
              {aiSourceLabel}
            </span>
            <span>לחץ על הכרטיס לשליחה</span>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectGif(`[gif:${aiCard.gifUrl}]`);
              onClose();
            }}
            className="block w-full rounded-lg overflow-hidden border border-orange-300/70 dark:border-orange-800 hover:opacity-95 transition-opacity"
          >
            <img
              src={aiCard.previewUrl}
              alt={aiCard.title}
              className="w-full h-24 object-cover"
            />
          </button>
        </div>
      )}

      {/* Quick Funny Mood Searches */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        {quickSearchChips.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => setSearchTerm(searchTerm === chip ? '' : chip)}
            className={`px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
              searchTerm === chip
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCatFilter(c)}
            className={`px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
              catFilter === c
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Self-Wired / Cloudflare Worker / KLIPY Animated Results */}
      {loadingGifs && (
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 py-1">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>טוען תגובות מונפשות...</span>
        </div>
      )}

      {remoteItems.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-slate-500">
            <span>{providerLabel}</span>
            <span>לחיצה לשליחה מיידית</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 max-h-40 overflow-y-auto">
            {remoteItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectGif(`[gif:${item.gifUrl}]`);
                  onClose();
                }}
                title={item.title}
                className="relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 h-20 bg-slate-100 dark:bg-slate-900 hover:opacity-90 transition-opacity"
              >
                <img
                  src={item.previewUrl}
                  alt={item.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Curated Instant Hebrew Reaction GIFs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto">
        {visibleGifs.map((gif) => {
          const isFav = favIds.includes(gif.id);
          return (
            <div
              key={gif.id}
              onClick={() => {
                onSelectGif(`[gif:${gif.id}]`);
                onClose();
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectGif(`[gif:${gif.id}]`);
                  onClose();
                }
              }}
              className={`relative rounded-xl bg-gradient-to-br ${gif.bgClass} p-2.5 text-white text-right flex flex-col justify-between min-h-[76px] hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xl leading-none">{gif.emoji}</span>
                <button
                  type="button"
                  onClick={(e) => handleToggleFav(gif.id, e)}
                  aria-label={isFav ? 'הסר מהסגנון שלי' : 'שמור לסגנון שלי'}
                  className="p-0.5 rounded text-white/85 hover:text-amber-200"
                >
                  <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-300 text-amber-300' : ''}`} />
                </button>
              </div>
              <div className="mt-1">
                <div className="text-[11px] font-bold leading-tight">{gif.labelHe}</div>
                <div className="text-[10px] opacity-85 truncate">{gif.captionHe}</div>
              </div>
            </div>
          );
        })}
        {visibleGifs.length === 0 && remoteItems.length === 0 && (
          <div className="col-span-full py-4 text-center text-xs text-slate-500">
            לא נמצא GIF מתאים — לחץ על כפתור CF AI למעלה כדי ליצור אחד במקום!
          </div>
        )}
      </div>

      {/* Direct HTTPS GIF URL Paste */}
      <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
        <input
          type="url"
          dir="ltr"
          value={customGifUrl}
          onChange={(e) => setCustomGifUrl(e.target.value)}
          placeholder="או הדבק קישור HTTPS ל-GIF (KLIPY / GIPHY / Worker)..."
          className="flex-1 h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-900 dark:text-slate-100"
        />
        <button
          type="button"
          disabled={!isSafeExternalGifUrl(customGifUrl.trim())}
          onClick={handleAttachUrl}
          className="h-8 px-2.5 rounded-lg bg-blue-600 disabled:opacity-40 text-white text-[11px] font-medium whitespace-nowrap"
        >
          צרף GIF
        </button>
      </div>
    </div>
  );
}

export function RichTextToolbar({
  onInsertSnippet,
  onInsertEmoji,
  onInsertGif,
}: {
  onInsertSnippet: (before: string, after?: string, placeholder?: string) => void;
  onInsertEmoji: (emoji: string) => void;
  onInsertGif: (gifToken: string) => void;
}) {
  const [openTool, setOpenTool] = useState<'none' | 'emoji' | 'gif' | 'youtube' | 'spotify'>('none');
  const [ytInput, setYtInput] = useState('');
  const [spInput, setSpInput] = useState('');

  const handleAttachYoutube = () => {
    const trimmed = ytInput.trim();
    if (!trimmed) return;
    onInsertSnippet(`\n${trimmed}\n`, '', '');
    setYtInput('');
    setOpenTool('none');
  };

  const handleAttachSpotify = () => {
    const trimmed = spInput.trim();
    if (!trimmed) return;
    onInsertSnippet(`\n${trimmed}\n`, '', '');
    setSpInput('');
    setOpenTool('none');
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
        <button
          type="button"
          onClick={() => onInsertSnippet('**', '**', 'טקסט מודגש')}
          title="הדגשה (Bold)"
          className="h-7 px-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 inline-flex items-center gap-1 text-xs transition-colors"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onInsertSnippet('*', '*', 'טקסט נטוי')}
          title="נטוי (Italic)"
          className="h-7 px-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 inline-flex items-center gap-1 text-xs transition-colors"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onInsertSnippet('\n> ', '', 'ציטוט מתוך הדיון')}
          title="ציטוט"
          className="h-7 px-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 inline-flex items-center gap-1 text-xs transition-colors"
        >
          <Quote className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onInsertSnippet('`', '`', 'קוד')}
          title="קטע קוד"
          className="h-7 px-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 inline-flex items-center gap-1 text-xs transition-colors"
        >
          <Code className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onInsertSnippet('\n- ', '', 'סעיף ברשימה')}
          title="רשימת נקודות"
          className="h-7 px-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 inline-flex items-center gap-1 text-xs transition-colors"
        >
          <List className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onInsertSnippet('||', '||', 'ספוילר מוסתר')}
          title="ספוילר (לחיצה לחשיפה)"
          className="h-7 px-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 inline-flex items-center gap-1 text-xs font-medium transition-colors whitespace-nowrap"
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span>ספוילר</span>
        </button>

        <span className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setOpenTool(openTool === 'emoji' ? 'none' : 'emoji')}
          className={`h-7 px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
            openTool === 'emoji'
              ? 'bg-blue-600 text-white'
              : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
          }`}
        >
          <Smile className="w-3.5 h-3.5" />
          <span>אימוג׳י</span>
        </button>

        <button
          type="button"
          onClick={() => setOpenTool(openTool === 'gif' ? 'none' : 'gif')}
          className={`h-7 px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
            openTool === 'gif'
              ? 'bg-blue-600 text-white'
              : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
          }`}
        >
          <Film className="w-3.5 h-3.5" />
          <span>GIF</span>
        </button>

        <button
          type="button"
          onClick={() => setOpenTool(openTool === 'youtube' ? 'none' : 'youtube')}
          className={`h-7 px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
            openTool === 'youtube'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
              : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
          }`}
        >
          <Youtube className="w-3.5 h-3.5" />
          <span>YouTube</span>
        </button>

        <button
          type="button"
          onClick={() => setOpenTool(openTool === 'spotify' ? 'none' : 'spotify')}
          className={`h-7 px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
            openTool === 'spotify'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
              : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
          }`}
        >
          <Music2 className="w-3.5 h-3.5" />
          <span>Spotify</span>
        </button>
      </div>

      {openTool === 'emoji' && (
        <EmojiPickerPopover
          onSelect={(emoji) => onInsertEmoji(emoji)}
          onClose={() => setOpenTool('none')}
        />
      )}

      {openTool === 'gif' && (
        <GifPickerPopover
          onSelectGif={(token) => onInsertGif(token)}
          onClose={() => setOpenTool('none')}
        />
      )}

      {openTool === 'youtube' && (
        <div className="p-2.5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 flex items-center gap-2">
          <Youtube className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
          <input
            type="url"
            dir="ltr"
            value={ytInput}
            onChange={(e) => setYtInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAttachYoutube();
              }
            }}
            placeholder="https://www.youtube.com/watch?v=... או Shorts / Playlist"
            className="flex-1 h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={handleAttachYoutube}
            className="h-8 px-3 rounded-lg bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-900 text-xs font-medium whitespace-nowrap"
          >
            הוסף סרטון
          </button>
        </div>
      )}

      {openTool === 'spotify' && (
        <div className="p-2.5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 flex items-center gap-2">
          <Music2 className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
          <input
            type="url"
            dir="ltr"
            value={spInput}
            onChange={(e) => setSpInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAttachSpotify();
              }
            }}
            placeholder="https://open.spotify.com/track/... או playlist / album / episode"
            className="flex-1 h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={handleAttachSpotify}
            className="h-8 px-3 rounded-lg bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-900 text-xs font-medium whitespace-nowrap"
          >
            הוסף Spotify
          </button>
        </div>
      )}
    </div>
  );
}

function AnimatedGifCard({
  preset,
  compact = false,
}: {
  preset: BuiltInGifPreset;
  compact?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const animProps = reduceMotion
    ? {}
    : preset.animation === 'bounce'
      ? { y: [0, -6, 0], scale: [1, 1.08, 1] }
      : preset.animation === 'wiggle'
        ? { rotate: [-8, 8, -8] }
        : preset.animation === 'float'
          ? { y: [0, -5, 0], x: [0, 3, 0] }
          : { scale: [1, 1.14, 1] };

  return (
    <div
      className={`rounded-[3px] border border-slate-200 dark:border-slate-700/90 bg-slate-50 dark:bg-slate-900/80 text-slate-800 dark:text-slate-100 overflow-hidden select-none ${
        compact ? 'px-2 py-1 inline-flex items-center gap-2 max-w-[230px]' : 'px-3 py-2 inline-flex items-center gap-2.5 max-w-xs'
      }`}
    >
      <motion.span
        animate={animProps}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        className={compact ? 'text-base leading-none shrink-0' : 'text-xl leading-none shrink-0'}
      >
        {preset.emoji}
      </motion.span>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className={compact ? 'text-[11.5px] font-semibold truncate' : 'text-xs font-semibold'}>
            {preset.labelHe}
          </span>
          <span className="text-[9.5px] font-mono text-slate-400 dark:text-slate-500">GIF</span>
        </div>
        {!compact && <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{preset.captionHe}</div>}
      </div>
    </div>
  );
}

function YouTubePreviewCard({ yt, compact = false }: { yt: ZeroApiMediaRef; compact?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const instanceId = `inline_yt_${yt.id}_${compact ? 'c' : 'f'}`;

  useEffect(() => {
    return subscribeMediaFocus((detail) => {
      if (detail.ownerId !== instanceId) {
        setPlaying(false);
      }
    });
  }, [instanceId]);

  const handlePlayInline = () => {
    claimMediaFocus(instanceId, 'youtube');
    setPlaying(true);
  };

  const handleOpenInDock = () => {
    setPlaying(false);
    requestDockPlayback(yt);
  };

  const extractedVideoId = yt.id.startsWith('yt_') && yt.id.length === 14 ? yt.id.slice(3) : undefined;

  return (
    <div
      className={`rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 ${
        compact ? 'max-w-[280px]' : yt.isShort ? 'max-w-[300px]' : 'max-w-lg'
      }`}
    >
      {playing ? (
        <div className="space-y-0">
          <div className={yt.isShort ? 'aspect-[9/14] w-full' : 'aspect-video w-full'}>
            {extractedVideoId ? (
              <ResilientYouTubeEmbed
                videoId={extractedVideoId}
                category="default"
                title={yt.titleHe}
                autoplay
                className="w-full h-full"
                iframeClassName="w-full h-full border-0"
              />
            ) : (
              <iframe
                src={yt.embedUrl.includes('?') ? `${yt.embedUrl}&autoplay=1` : `${yt.embedUrl}?autoplay=1`}
                title={yt.titleHe}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="w-full h-full border-0"
              />
            )}
          </div>
          <div className="px-2.5 py-2 bg-slate-900 text-slate-300 flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate">{yt.kindLabelHe}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => requestTopicFromMedia(yt)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white whitespace-nowrap"
              >
                <MessageSquarePlus className="w-3 h-3" />
                <span>פתח דיון</span>
              </button>
              <button
                type="button"
                onClick={handleOpenInDock}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white whitespace-nowrap"
              >
                <PictureInPicture2 className="w-3 h-3" />
                <span>ברקע</span>
              </button>
              <button
                type="button"
                onClick={() => setPlaying(false)}
                aria-label="סגור נגן"
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative">
          <button
            type="button"
            onClick={handlePlayInline}
            className="relative block w-full aspect-video group text-right overflow-hidden bg-slate-900"
          >
            {yt.thumbnailUrl ? (
              <img
                src={yt.thumbnailUrl}
                alt={yt.titleHe}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-400">
                <Youtube className="w-10 h-10" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-between p-3">
              <div className="flex items-center justify-between text-[11px] text-white/90">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Youtube className="w-3.5 h-3.5" />
                  <span>{yt.kindLabelHe}</span>
                </span>
                <span className="text-white/75">מוגן פרטיות</span>
              </div>
              <div className="self-center w-11 h-11 rounded-full bg-white/95 group-hover:bg-white text-slate-900 flex items-center justify-center shadow-lg transition-transform group-hover:scale-105">
                <Play className="w-5 h-5 fill-current mr-[-2px]" />
              </div>
              <div className="text-[11px] text-white/80 font-mono truncate" dir="ltr">
                {yt.sourceUrl}
              </div>
            </div>
          </button>
          <div className="absolute bottom-2 left-2 z-10 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => requestTopicFromMedia(yt)}
              title="פתח דיון חדש מהסרטון הזה"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950/85 hover:bg-slate-900 text-white text-[11px] font-medium border border-white/15 transition-colors"
            >
              <MessageSquarePlus className="w-3 h-3" />
              <span>פתח דיון</span>
            </button>
            <button
              type="button"
              onClick={handleOpenInDock}
              title="הפעל בנגן ברקע בזמן הגלישה"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950/85 hover:bg-slate-900 text-white text-[11px] font-medium border border-white/15 transition-colors"
            >
              <PictureInPicture2 className="w-3 h-3" />
              <span>נגן ברקע</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SpotifyEmbedCard({ sp, compact = false }: { sp: ZeroApiMediaRef; compact?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const instanceId = `inline_sp_${sp.id}_${compact ? 'c' : 'f'}`;

  useEffect(() => {
    return subscribeMediaFocus((detail) => {
      if (detail.ownerId !== instanceId) {
        setLoaded(false);
      }
    });
  }, [instanceId]);

  const handleLoadInline = () => {
    claimMediaFocus(instanceId, 'spotify');
    setLoaded(true);
  };

  const handleOpenInDock = () => {
    setLoaded(false);
    requestDockPlayback(sp);
  };

  return (
    <div
      className={`rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 ${
        compact ? 'max-w-[300px]' : 'max-w-lg'
      }`}
    >
      {loaded ? (
        <div>
          <iframe
            src={sp.embedUrl}
            title={sp.titleHe}
            width="100%"
            height={sp.mediaKind === 'playlist' || sp.mediaKind === 'album' ? (compact ? 152 : 232) : 152}
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            className="block w-full border-0 bg-slate-950"
          />
          <div className="px-3 py-1.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="truncate">{sp.kindLabelHe}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenInDock}
                className="font-medium text-slate-900 dark:text-white hover:underline whitespace-nowrap"
              >
                המשך בנגן הצף
              </button>
              <button
                type="button"
                onClick={() => setLoaded(false)}
                aria-label="סגור נגן Spotify"
                className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center shrink-0">
              <Music2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {sp.titleHe}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono" dir="ltr">
                {sp.sourceUrl.replace(/^https?:\/\//, '')}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleLoadInline}
              className="min-h-[34px] px-2.5 rounded-lg theme-accent-btn text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap hover:opacity-90 transition-opacity"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>נגן</span>
            </button>
            <button
              type="button"
              onClick={handleOpenInDock}
              title="פתח בנגן הרקע להאזנה רציפה"
              className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-medium whitespace-nowrap hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              ברקע
            </button>
            <button
              type="button"
              onClick={() => requestTopicFromMedia(sp)}
              title="פתח דיון מהשיר הזה"
              aria-label="פתח דיון מהשיר"
              className="min-h-[34px] min-w-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Drop-in zero-API media detector for text blocks (Literature stories, Dating profiles, etc.).
 * Automatically renders lazy Spotify and privacy-enhanced YouTube cards when pasted links exist.
 */
export function InlineZeroApiMediaStrip({
  text,
  compact = false,
}: {
  text: string;
  compact?: boolean;
}) {
  const spotifyRefs = extractSpotifyRefs(text, 2);
  const youtubeRefs = extractYouTubeMediaRefs(text, 2);
  if (spotifyRefs.length === 0 && youtubeRefs.length === 0) return null;

  return (
    <div className="space-y-2 mt-2">
      {spotifyRefs.map((sp) => (
        <SpotifyEmbedCard key={sp.id} sp={sp} compact={compact} />
      ))}
      {youtubeRefs.map((yt) => (
        <YouTubePreviewCard key={yt.id} yt={yt} compact={compact} />
      ))}
    </div>
  );
}

function SpoilerInline({ text }: { text: string }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setRevealed((v) => !v)}
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-xs transition-colors mx-0.5 ${
        revealed
          ? 'bg-amber-50 dark:bg-amber-950/50 text-slate-900 dark:text-slate-100'
          : 'bg-slate-800 dark:bg-slate-700 text-transparent select-none hover:bg-slate-700'
      }`}
      title={revealed ? 'הסתר ספוילר' : 'לחץ לחשיפת ספוילר'}
    >
      {!revealed && <Eye className="w-3 h-3 text-slate-300 shrink-0" />}
      <span className={revealed ? '' : 'blur-xs text-slate-300'}>{text}</span>
    </button>
  );
}

function renderFormattedInline(
  line: string,
  onTagClick?: (tag: string) => void,
): ReactNode[] {
  const pattern =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\|\|[^|]+\|\||#[\u0590-\u05FFa-zA-Z0-9_]+)/g;
  const parts = line.split(pattern);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-slate-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          dir="ltr"
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[12px] text-blue-700 dark:text-blue-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('||') && part.endsWith('||') && part.length > 4) {
      return <SpoilerInline key={idx} text={part.slice(2, -2)} />;
    }
    if (part.startsWith('#') && part.length > 1) {
      const tag = part.slice(1);
      if (onTagClick) {
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onTagClick(tag)}
            className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
          >
            {part}
          </button>
        );
      }
      return (
        <span key={idx} className="text-blue-600 dark:text-blue-400 font-medium">
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function RichContentRenderer({
  text,
  compact = false,
  inverted = false,
  onTagClick,
}: {
  text: string;
  compact?: boolean;
  inverted?: boolean;
  onTagClick?: (tag: string) => void;
}) {
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const parsed = parseRichMediaContent(text);
  const lines = parsed.cleanText
    ? parsed.cleanText.split('\n').map((line) => cleanDisplayText(line))
    : [];

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {lines.length > 0 && (
        <div
          className={
            compact
              ? `text-xs leading-relaxed space-y-1 break-words ${inverted ? 'text-white' : 'text-slate-800 dark:text-slate-200'}`
              : 'text-sm leading-relaxed space-y-1.5 text-slate-700 dark:text-slate-300 break-words'
          }
        >
          {lines.map((line, lineIdx) => {
            const trimmed = line.trim();
            if (!trimmed) return <div key={lineIdx} className="h-1" />;
            if (trimmed.startsWith('> ')) {
              return (
                <div
                  key={lineIdx}
                  className={`px-3 py-1.5 rounded-lg text-xs italic ${
                    inverted
                      ? 'bg-white/15 text-blue-50'
                      : 'bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {renderFormattedInline(trimmed.slice(2), onTagClick)}
                </div>
              );
            }
            if (trimmed.startsWith('- ')) {
              return (
                <div key={lineIdx} className="flex items-start gap-2 pr-1">
                  <span aria-hidden="true">•</span>
                  <span>{renderFormattedInline(trimmed.slice(2), onTagClick)}</span>
                </div>
              );
            }
            return <p key={lineIdx}>{renderFormattedInline(line, onTagClick)}</p>;
          })}
        </div>
      )}

      {/* Attached GIFs */}
      {parsed.gifTokens.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {parsed.gifTokens.map((token, idx) => {
            const preset = BUILTIN_GIF_PACK.find((g) => g.id === token);
            if (preset) {
              return <AnimatedGifCard key={`${token}-${idx}`} preset={preset} compact={compact} />;
            }
            if (isSafeExternalGifUrl(token)) {
              return (
                <div
                  key={`${token}-${idx}`}
                  className={`rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 ${
                    compact ? 'max-w-[200px]' : 'max-w-xs'
                  }`}
                >
                  <ResilientMedia src={token} alt="GIF מצורף" className="w-full h-auto object-cover" />
                </div>
              );
            }
            return null;
          })}
        </div>
      )}

      {/* Extra Reference Photos */}
      {parsed.extraPhotos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {parsed.extraPhotos.map((token, idx) => {
            const src = resolveLocalImageSrc(token);
            if (!src) return null;
            return (
              <button
                key={`${token}-${idx}`}
                type="button"
                onClick={() => setLightboxSrc(src)}
                className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 w-32 h-24 shrink-0"
              >
                <ResilientMedia
                  src={src}
                  alt={`תמונת ייחוס ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Auto-Detected Official Spotify Embeds (Zero-API, Lazy-Loaded) */}
      {parsed.spotifyRefs.length > 0 && (
        <div className="space-y-2">
          {parsed.spotifyRefs.map((sp) => (
            <SpotifyEmbedCard key={sp.id} sp={sp} compact={compact} />
          ))}
        </div>
      )}

      {/* Auto-Detected Privacy-Enhanced YouTube Previews (Videos, Shorts, Playlists, Live) */}
      {parsed.youtubeMediaRefs.length > 0 && (
        <div className="space-y-2">
          {parsed.youtubeMediaRefs.map((yt) => (
            <YouTubePreviewCard key={yt.id} yt={yt} compact={compact} />
          ))}
        </div>
      )}

      {/* Auto-Detected Rich OpenGraph Link Preview Card for Shared External URLs */}
      {parsed.spotifyRefs.length === 0 &&
        parsed.youtubeMediaRefs.length === 0 &&
        (() => {
          const sharedUrl = extractFirstHttpUrl(parsed.cleanText);
          return sharedUrl ? <RichLinkPreviewCard url={sharedUrl} compact={compact} /> : null;
        })()}

      {/* Reference Photo Lightbox */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setLightboxSrc(null)}
          role="dialog"
          aria-modal="true"
          aria-label="תצוגת תמונה מוגדלת"
        >
          <div className="relative max-w-4xl max-h-[88vh]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxSrc(null)}
              aria-label="סגור תצוגה"
              className="absolute -top-3 -left-3 w-8 h-8 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={lightboxSrc}
              alt="תצוגה מוגדלת"
              referrerPolicy="no-referrer"
              className="max-h-[84vh] w-auto rounded-2xl object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
