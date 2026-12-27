import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart2,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  EyeOff,
  Heart,
  ImagePlus,
  Link2,
  MessageCircle,
  Play,
  Plus,
  Send,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  fetchLatestRoomMedia,
  getDefaultRoomVideo,
  getRoomSeedComments,
  type FeaturedHotRoom,
  type RoomSeedComment,
  type RoomVideoClip,
} from '../data/trendingSeed';
import {
  ISRAEL_CITIES,
  VALIDATION_LIMITS,
  type PostSubsiteId,
  type PublicProfile,
} from '../types/portal';
import {
  deleteSavedDraft,
  loadSavedDrafts,
  upsertSavedDraft,
  type SavedPostDraft,
} from '../utils/savedDraftsStore';
import { uploadPhotoToR2 } from '../services/mediaAndLinkService';
import { resolveLocalImageSrc } from '../utils/richContent';
import { VoiceMicButton } from './SpeechControls';
import type { SpeechLang } from '../utils/webSpeech';
import type { AdaptiveComposerPayload } from './AdaptiveHubComposerModal';

export type RoomHubTab = 'video' | 'chat' | 'post';

export interface RoomHubInitialPrefill {
  tab?: RoomHubTab;
  title?: string;
  body?: string;
  mediaUrl?: string;
  videoOverride?: Partial<RoomVideoClip>;
}

interface RoomHubSheetModalProps {
  open: boolean;
  room: FeaturedHotRoom | null;
  initialPrefill?: RoomHubInitialPrefill | null;
  currentUid: string | null;
  currentProfile: PublicProfile | null;
  detectedCity: string;
  onClose: () => void;
  onRequireLogin: () => void;
  onPublishPost: (payload: AdaptiveComposerPayload) => Promise<void>;
}

const ROOM_CHAT_STORAGE_PREFIX = 'chatfxp_room_chat_v1:';

const QUICK_STANDUP_CLIPS: ReadonlyArray<{
  labelHe: string;
  youtubeId: string;
  channelHe: string;
  titleHe: string;
}> = [
  {
    labelHe: 'סטנדאפ פקטורי',
    youtubeId: 'kW7hDkZoY70',
    channelHe: 'סטנדאפ פקטורי · Stand up Factory',
    titleHe: 'סטנדאפ פקטורי · לילה של פאנצ׳ים ואלתורים מול הקהל',
  },
  {
    labelHe: 'קומדי בר',
    youtubeId: '1eEQTw3f81U',
    channelHe: 'קומדי בר · Comedy Bar',
    titleHe: 'קומדי בר · לקט קטעי במה חמים מהמועדון',
  },
  {
    labelHe: 'סטנדאפ ישראל',
    youtubeId: 'CZZpzX1Cw6U',
    channelHe: 'סטנדאפ ישראל · שחר חסון',
    titleHe: 'סטנדאפ ישראל · רגעי צחוק ואילתורי שורה ראשונה',
  },
];

const ROOM_POST_CATEGORIES = [
  'דיבורים',
  'סטנדאפ וצחוקים',
  'פודקאסטים ותרבות',
  'עבודה והייטק',
  'השקעות וכסף',
  'המלצות וטיפים',
  'כללי',
] as const;

function loadStoredRoomComments(roomId: string): RoomSeedComment[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${ROOM_CHAT_STORAGE_PREFIX}${roomId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as RoomSeedComment[]) : [];
  } catch {
    return [];
  }
}

function saveStoredRoomComments(roomId: string, comments: RoomSeedComment[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${ROOM_CHAT_STORAGE_PREFIX}${roomId}`,
      JSON.stringify(comments.slice(-40)),
    );
  } catch {
    // ignore quota errors
  }
}

export function RoomHubSheetModal({
  open,
  room,
  initialPrefill = null,
  currentUid,
  currentProfile,
  detectedCity,
  onClose,
  onRequireLogin,
  onPublishPost,
}: RoomHubSheetModalProps) {
  const [activeTab, setActiveTab] = useState<RoomHubTab>('video');
  const [videoClip, setVideoClip] = useState<RoomVideoClip | null>(null);
  const [videoReaction, setVideoReaction] = useState<'laugh' | 'fire' | 'clap' | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  // Live Chat & Discussion state
  const [userComments, setUserComments] = useState<RoomSeedComment[]>([]);
  const [likedCommentIds, setLikedCommentIds] = useState<Record<string, boolean>>({});
  const [chatInput, setChatInput] = useState('');
  const [chatSpeechLang, setChatSpeechLang] = useState<SpeechLang>('he-IL');
  const [chatPhotoToken, setChatPhotoToken] = useState('');
  const [uploadingChatPhoto, setUploadingChatPhoto] = useState(false);
  const chatFileInputRef = useRef<HTMLInputElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Minimalist New Post Composer state
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [linkEnabled, setLinkEnabled] = useState(false);
  const [mediaUrl, setMediaUrl] = useState('');
  const [moreOptionsOpen, setMoreOptionsOpen] = useState(false);
  const [category, setCategory] = useState<string>('דיבורים');
  const [city, setCity] = useState<string>(currentProfile?.city || detectedCity || 'תל אביב-יפו');
  const [savedDrafts, setSavedDrafts] = useState<SavedPostDraft[]>([]);
  const [draftNotice, setDraftNotice] = useState('');
  const [submittingPost, setSubmittingPost] = useState(false);
  const [postError, setPostError] = useState('');
  const [postSuccess, setPostSuccess] = useState('');

  useEffect(() => {
    if (!open || !room) return;
    const baseClip = getDefaultRoomVideo(room.id);
    const mergedClip: RoomVideoClip = initialPrefill?.videoOverride
      ? {
          ...baseClip,
          ...initialPrefill.videoOverride,
          roomId: room.id,
        }
      : baseClip;

    setVideoClip(mergedClip);
    setActiveTab(initialPrefill?.tab || 'video');
    setVideoReaction(null);
    setCopiedShare(false);

    setUserComments(loadStoredRoomComments(room.id));
    setChatInput('');
    setChatPhotoToken('');

    setPostTitle(initialPrefill?.title || '');
    setPostBody(initialPrefill?.body || '');
    setMediaUrl(initialPrefill?.mediaUrl || '');
    setLinkEnabled(Boolean(initialPrefill?.mediaUrl));
    setIsAnonymous(false);
    setPollEnabled(false);
    setPollOptions(['', '']);
    setMoreOptionsOpen(false);
    setCategory(room.categoryHe || 'דיבורים');
    setCity(currentProfile?.city || detectedCity || 'תל אביב-יפו');
    setSavedDrafts(loadSavedDrafts());
    setDraftNotice('');
    setPostError('');
    setPostSuccess('');

    if (initialPrefill?.videoOverride?.youtubeId) return;

    const controller = new AbortController();
    void fetchLatestRoomMedia(room.id, controller.signal).then((fresh) => {
      if (!controller.signal.aborted) {
        setVideoClip(fresh);
      }
    });
    return () => controller.abort();
  }, [open, room, initialPrefill, currentProfile?.city, detectedCity]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const allComments = useMemo(() => {
    if (!room) return [];
    return [...getRoomSeedComments(room.id), ...userComments];
  }, [room, userComments]);

  if (!open || !room || typeof document === 'undefined') return null;

  const activeClip = videoClip || getDefaultRoomVideo(room.id);
  const previewChatPhoto = resolveLocalImageSrc(chatPhotoToken);

  const handleShareVideo = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${activeClip.titleHe}\n${activeClip.watchUrl}`);
      }
    } catch {
      // ignore clipboard errors
    }
    setCopiedShare(true);
    window.setTimeout(() => setCopiedShare(false), 1800);
  };

  const handleChatPhotoPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingChatPhoto(true);
    try {
      const uploaded = await uploadPhotoToR2(file);
      setChatPhotoToken(uploaded.url);
    } catch {
      // ignore upload error silently
    } finally {
      setUploadingChatPhoto(false);
      if (chatFileInputRef.current) chatFileInputRef.current.value = '';
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = chatInput.trim();
    if (!cleanText && !chatPhotoToken) return;

    const nextComment: RoomSeedComment = {
      id: `me-${Date.now()}`,
      authorName: currentProfile?.displayName || 'אני',
      authorCity: currentProfile?.city || detectedCity || 'ישראל',
      textHe: cleanText || 'שיתף/ה תמונה בחדר',
      timeLabelHe: 'עכשיו',
      likes: 0,
      isMine: true,
    };
    const updated = [...userComments, nextComment];
    setUserComments(updated);
    saveStoredRoomComments(room.id, updated);
    setChatInput('');
    setChatPhotoToken('');
    window.setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 40);
  };

  const handleSubmitNewPost = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostError('');
    setPostSuccess('');

    if (!currentUid) {
      onRequireLogin();
      return;
    }

    const cleanTitle = postTitle.trim().slice(0, VALIDATION_LIMITS.titleMax);
    const cleanMedia = linkEnabled ? mediaUrl.trim() : '';
    const combinedBody = `${postBody.trim()}${cleanMedia ? `\n\n${cleanMedia}` : ''}`
      .trim()
      .slice(0, VALIDATION_LIMITS.bodyMax);

    if (cleanTitle.length < 2 || !combinedBody) {
      setPostError('נא למלא כותרת (לפחות 2 תווים) ותוכן לפני הפרסום.');
      return;
    }

    const cleanPolls = pollEnabled
      ? pollOptions
          .map((o) => o.trim().slice(0, 80))
          .filter(Boolean)
          .slice(0, VALIDATION_LIMITS.maxPollOptions)
      : [];

    const writeSubsite: PostSubsiteId =
      room.targetSubsite === 'meme' ? 'meme' : 'forum';

    setSubmittingPost(true);
    try {
      await onPublishPost({
        kind: 'post',
        subsite: writeSubsite,
        title: cleanTitle,
        body: combinedBody,
        category,
        city,
        priceIls: 0,
        imageUrl: '',
        isAnonymous,
        pollOptions: cleanPolls.length >= 2 ? cleanPolls : [],
        mediaUrl: cleanMedia || undefined,
      });
      setPostSuccess('הפוסט פורסם בהצלחה בחדר!');
      setPostTitle('');
      setPostBody('');
      setMediaUrl('');
      setPollOptions(['', '']);
      setPollEnabled(false);
      setLinkEnabled(false);
      window.setTimeout(() => onClose(), 650);
    } catch {
      setPostError('הפרסום נכשל כרגע — נסה שוב בעוד רגע.');
    } finally {
      setSubmittingPost(false);
    }
  };

  return createPortal(
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={room.titleHe}
      onClick={onClose}
      className="fixed inset-0 z-[120] bg-neutral-950/55 flex items-end sm:items-center justify-center pt-16 sm:pt-8 pb-0 sm:pb-6 px-0 sm:px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[560px] max-h-[85vh] rounded-t-[24px] sm:rounded-2xl bg-white dark:bg-[#1c1c1e] border border-neutral-200/80 dark:border-white/10 shadow-[0_24px_60px_rgba(15,23,42,0.28)] flex flex-col overflow-hidden"
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-2.5 pb-0.5 flex justify-center shrink-0">
          <div className="w-9 h-1 rounded-full bg-neutral-300 dark:bg-neutral-700" />
        </div>

        {/* Native iOS Sheet Header */}
        <div className="px-4 pt-3 pb-2.5 border-b border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 text-start">
            <h2 className="text-[17px] leading-snug font-display font-extrabold text-neutral-950 dark:text-white truncate">
              {room.titleHe}
            </h2>
            <p className="text-[12px] text-neutral-500 dark:text-neutral-400 truncate">
              <span className="font-mono tabular-nums">{room.activeNow}</span> מחוברים · {room.subtitleHe}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חדר"
            className="min-w-[44px] min-h-[44px] -me-1.5 rounded-full text-neutral-500 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/10 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Native iOS Segmented Control */}
        <div className="px-4 py-2.5 border-b border-neutral-200/70 dark:border-white/10 shrink-0">
          <div
            role="tablist"
            aria-label="לשוניות החדר"
            className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-white/[0.08]"
          >
            {(
              [
                { id: 'video', labelHe: 'פרק / ריל אחרון' },
                { id: 'chat', labelHe: 'צ׳אט ודיון' },
                { id: 'post', labelHe: 'פוסט חדש' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[36px] px-2 rounded-lg text-[12.5px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#2c2c2e] text-neutral-950 dark:text-white shadow-[0_1px_3px_rgba(0,0,0,0.12)]'
                      : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {tab.labelHe}
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: Latest Episode / Reel */}
        {activeTab === 'video' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {/* Clean 16:9 Rounded YouTube Player (Unmounts cleanly when switching tabs or closing) */}
            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-neutral-950 border border-neutral-200/80 dark:border-white/10">
              <iframe
                key={activeClip.youtubeId}
                src={`https://www.youtube-nocookie.com/embed/${activeClip.youtubeId}?rel=0&modestbranding=1`}
                title={activeClip.titleHe}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 w-full h-full border-0"
              />
            </div>

            {/* Video Title + Clean Unboxed Channel Metadata */}
            <div className="space-y-1 text-start">
              <h3 className="text-[15px] sm:text-[16px] font-display font-extrabold text-neutral-950 dark:text-white leading-snug">
                {activeClip.titleHe}
              </h3>
              <div className="text-[12px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                  {activeClip.channelHe}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeClip.durationHe}</span>
              </div>
            </div>

            {/* Quick Stand-Up Clip Switcher inside Standup / Comedy rooms */}
            {(room.id === 'room-standup-laughs' || room.id === 'room-gag-itzhaki') && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                {QUICK_STANDUP_CLIPS.map((clip) => {
                  const selected = activeClip.youtubeId === clip.youtubeId;
                  return (
                    <button
                      key={clip.youtubeId}
                      type="button"
                      onClick={() =>
                        setVideoClip({
                          ...activeClip,
                          id: `quick-${clip.youtubeId}`,
                          youtubeId: clip.youtubeId,
                          channelHe: clip.channelHe,
                          titleHe: clip.titleHe,
                          watchUrl: `https://www.youtube.com/watch?v=${clip.youtubeId}`,
                        })
                      }
                      className={`h-8 px-3 rounded-full text-[12px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        selected
                          ? 'theme-accent-btn'
                          : 'bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/15'
                      }`}
                    >
                      <Play className="w-3 h-3 fill-current shrink-0" />
                      <span>{clip.labelHe}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Quick Reaction + Share Pills */}
            <div className="pt-2 border-t border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'laugh' as const, emoji: '😂', labelHe: 'מצחיק', base: 24 },
                    { id: 'fire' as const, emoji: '🔥', labelHe: 'חזק', base: 19 },
                    { id: 'clap' as const, emoji: '👏', labelHe: 'אהבתי', base: 12 },
                  ] as const
                ).map((item) => {
                  const active = videoReaction === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setVideoReaction((prev) => (prev === item.id ? null : item.id))}
                      aria-pressed={active}
                      className={`h-9 px-3 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'theme-accent-btn'
                          : 'bg-neutral-100 dark:bg-white/[0.08] text-neutral-800 dark:text-neutral-100 hover:bg-neutral-200/80 dark:hover:bg-white/15'
                      }`}
                    >
                      <span aria-hidden="true">{item.emoji}</span>
                      <span className="font-mono tabular-nums">{item.base + (active ? 1 : 0)}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleShareVideo()}
                  className="h-9 px-3 rounded-full bg-neutral-100 dark:bg-white/[0.08] hover:bg-neutral-200/80 dark:hover:bg-white/15 text-[12px] font-bold text-neutral-800 dark:text-neutral-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedShare ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedShare ? 'הועתק' : 'שתף'}</span>
                </button>

                <a
                  href={activeClip.watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3 rounded-full bg-neutral-100 dark:bg-white/[0.08] hover:bg-neutral-200/80 dark:hover:bg-white/15 text-[12px] font-bold text-neutral-800 dark:text-neutral-100 inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>יוטיוב</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* One-tap jump to Live Room Chat */}
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className="w-full h-11 rounded-xl bg-neutral-100 dark:bg-white/[0.08] hover:bg-neutral-200/80 dark:hover:bg-white/14 text-[13px] font-bold text-neutral-900 dark:text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>הצטרף לצ׳אט החדר ({allComments.length} תגובות)</span>
            </button>
          </div>
        )}

        {/* TAB 2: Live Chat & Discussion */}
        {activeTab === 'chat' && (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3">
              {allComments.map((msg) => {
                const liked = Boolean(likedCommentIds[msg.id]);
                const isMine = Boolean(msg.isMine);
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col gap-1 ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div className="px-1 text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                      <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                        {msg.authorName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{msg.authorCity}</span>
                      <span aria-hidden="true">·</span>
                      <span>{msg.timeLabelHe}</span>
                    </div>

                    <div
                      className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed text-start ${
                        isMine
                          ? 'theme-accent-btn rounded-es-md'
                          : 'bg-neutral-100 dark:bg-[#2c2c2e] text-neutral-900 dark:text-neutral-100 rounded-ee-md'
                      }`}
                    >
                      <p className="break-words">{msg.textHe}</p>
                    </div>

                    {!isMine && (
                      <button
                        type="button"
                        onClick={() =>
                          setLikedCommentIds((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                        }
                        aria-pressed={liked}
                        className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                          liked
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
                        }`}
                      >
                        <Heart className={`w-3 h-3 ${liked ? 'fill-current' : ''}`} />
                        <span className="font-mono tabular-nums">{msg.likes + (liked ? 1 : 0)}</span>
                      </button>
                    )}
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {/* Slim Sticky Bottom Composer Bar */}
            <form
              onSubmit={handleSendChat}
              className="px-3 py-2.5 border-t border-neutral-200/70 dark:border-white/10 bg-neutral-50 dark:bg-[#161618] space-y-2 shrink-0"
            >
              {previewChatPhoto && (
                <div className="relative inline-block rounded-xl overflow-hidden border border-neutral-200 dark:border-white/15">
                  <img
                    src={previewChatPhoto}
                    alt="תמונה מצורפת"
                    referrerPolicy="no-referrer"
                    className="h-16 w-auto object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setChatPhotoToken('')}
                    aria-label="הסר תמונה"
                    className="absolute top-1 left-1 w-5 h-5 rounded-full bg-neutral-950/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <input
                  ref={chatFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleChatPhotoPicked(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingChatPhoto}
                  onClick={() => chatFileInputRef.current?.click()}
                  aria-label="צרף תמונה"
                  title="צרף תמונה"
                  className="min-w-[40px] min-h-[40px] rounded-full bg-white dark:bg-[#2c2c2e] border border-neutral-200/80 dark:border-white/10 text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" />
                </button>

                <VoiceMicButton
                  lang={chatSpeechLang}
                  onToggleLang={() => setChatSpeechLang((l) => (l === 'he-IL' ? 'en-US' : 'he-IL'))}
                  onFinalTranscript={(chunk) =>
                    setChatInput((prev) => `${prev ? `${prev} ` : ''}${chunk}`)
                  }
                />

                <input
                  type="text"
                  maxLength={320}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`כתוב הודעה ב${room.titleHe}...`}
                  className="flex-1 min-w-0 h-10 px-3.5 rounded-full bg-white dark:bg-[#2c2c2e] border border-neutral-200/80 dark:border-white/10 text-[13.5px] text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
                />

                <button
                  type="submit"
                  disabled={!chatInput.trim() && !chatPhotoToken}
                  aria-label="שלח הודעה"
                  className="min-w-[40px] min-h-[40px] rounded-full theme-accent-btn disabled:opacity-40 inline-flex items-center justify-center shrink-0 transition-opacity cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 3: Minimalist New Post Composer */}
        {activeTab === 'post' && (
          <form onSubmit={handleSubmitNewPost} className="flex-1 overflow-y-auto p-4 space-y-3">
            <input
              type="text"
              maxLength={VALIDATION_LIMITS.titleMax}
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder={`כותרת לפוסט ב${room.titleHe}...`}
              className="w-full h-11 px-3.5 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] border border-neutral-200/70 dark:border-white/10 text-[14px] font-semibold text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
            />

            <textarea
              rows={4}
              maxLength={VALIDATION_LIMITS.bodyMax}
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              placeholder="מה על הראש שלך? שתף סיפור, המלצה או שאלה לחבר׳ה..."
              className="w-full p-3.5 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] border border-neutral-200/70 dark:border-white/10 text-[14px] leading-relaxed text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40 resize-none"
            />

            {/* Subtle Interactive Pill Toggles: אנונימי · סקר · קישור */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setIsAnonymous((v) => !v)}
                aria-pressed={isAnonymous}
                className={`h-9 px-3 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isAnonymous
                    ? 'theme-accent-btn'
                    : 'bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/14'
                }`}
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>אנונימי</span>
              </button>

              <button
                type="button"
                onClick={() => setPollEnabled((v) => !v)}
                aria-pressed={pollEnabled}
                className={`h-9 px-3 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  pollEnabled
                    ? 'theme-accent-btn'
                    : 'bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/14'
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5" />
                <span>סקר</span>
              </button>

              <button
                type="button"
                onClick={() => setLinkEnabled((v) => !v)}
                aria-pressed={linkEnabled}
                className={`h-9 px-3 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  linkEnabled
                    ? 'theme-accent-btn'
                    : 'bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/14'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>קישור</span>
              </button>

              <button
                type="button"
                onClick={() => setMoreOptionsOpen((v) => !v)}
                aria-expanded={moreOptionsOpen}
                className="h-9 px-3 ms-auto rounded-full text-[12px] font-semibold text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>אפשרויות</span>
                {moreOptionsOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Expandable Poll Options */}
            {pollEnabled && (
              <div className="pt-2 border-t border-neutral-200/70 dark:border-white/10 space-y-2">
                {pollOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={80}
                      value={opt}
                      onChange={(e) => {
                        const next = [...pollOptions];
                        next[idx] = e.target.value;
                        setPollOptions(next);
                      }}
                      placeholder={`אפשרות ${idx + 1}`}
                      className="flex-1 h-9 px-3 rounded-xl bg-neutral-100 dark:bg-[#2c2c2e] border border-neutral-200/70 dark:border-white/10 text-xs text-neutral-900 dark:text-neutral-100"
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setPollOptions((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="הסר אפשרות"
                        className="w-9 h-9 rounded-xl text-neutral-400 hover:text-rose-500 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                {pollOptions.length < VALIDATION_LIMITS.maxPollOptions && (
                  <button
                    type="button"
                    onClick={() => setPollOptions((prev) => [...prev, ''])}
                    className="text-xs font-semibold text-neutral-600 dark:text-neutral-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>הוסף אפשרות</span>
                  </button>
                )}
              </div>
            )}

            {/* Expandable Link / Video Input */}
            {linkEnabled && (
              <div className="pt-2 border-t border-neutral-200/70 dark:border-white/10">
                <input
                  type="url"
                  dir="ltr"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="https://youtube.com/... או קישור לכתבה"
                  className="w-full h-10 px-3 rounded-xl bg-neutral-100 dark:bg-[#2c2c2e] border border-neutral-200/70 dark:border-white/10 text-xs font-mono text-neutral-900 dark:text-neutral-100"
                />
              </div>
            )}

            {/* Compact Tucked Secondary Options (Category, City, Drafts) */}
            {moreOptionsOpen && (
              <div className="pt-2.5 border-t border-neutral-200/70 dark:border-white/10 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    aria-label="קטגוריה"
                    className="h-9 px-2.5 rounded-xl bg-neutral-100 dark:bg-[#2c2c2e] border border-neutral-200/70 dark:border-white/10 text-xs text-neutral-900 dark:text-neutral-100"
                  >
                    {ROOM_POST_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    aria-label="עיר"
                    className="h-9 px-2.5 rounded-xl bg-neutral-100 dark:bg-[#2c2c2e] border border-neutral-200/70 dark:border-white/10 text-xs text-neutral-900 dark:text-neutral-100"
                  >
                    {ISRAEL_CITIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <button
                    type="button"
                    onClick={() => {
                      if (!postTitle.trim() && !postBody.trim()) {
                        setDraftNotice('כתוב משהו לפני השמירה');
                        return;
                      }
                      const next = upsertSavedDraft({
                        subsite: room.targetSubsite,
                        category,
                        title: postTitle.trim(),
                        body: postBody.trim(),
                        city,
                        priceStr: '',
                        mediaUrl,
                        isAnonymous,
                      });
                      setSavedDrafts(next);
                      setDraftNotice('נשמר בטיוטות');
                      window.setTimeout(() => setDraftNotice(''), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 font-semibold text-neutral-700 dark:text-neutral-200 hover:text-[var(--theme-accent-text)] cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>שמור טיוטה ({savedDrafts.length})</span>
                  </button>
                  {draftNotice && (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      {draftNotice}
                    </span>
                  )}
                </div>

                {savedDrafts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {savedDrafts.slice(0, 4).map((d) => (
                      <div
                        key={d.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-[#2c2c2e] text-[11px] text-neutral-700 dark:text-neutral-200"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setPostTitle(d.title);
                            setPostBody(d.body);
                            if (d.mediaUrl) {
                              setMediaUrl(d.mediaUrl);
                              setLinkEnabled(true);
                            }
                            setIsAnonymous(Boolean(d.isAnonymous));
                          }}
                          className="max-w-[130px] truncate cursor-pointer"
                        >
                          {d.title || d.body.slice(0, 20) || 'טיוטה'}
                        </button>
                        <button
                          type="button"
                          aria-label="מחק טיוטה"
                          onClick={() => setSavedDrafts(deleteSavedDraft(d.id))}
                          className="text-neutral-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {postError && (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{postError}</p>
            )}
            {postSuccess && (
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {postSuccess}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingPost}
              className="w-full h-11 rounded-xl theme-accent-btn disabled:opacity-45 text-[14px] font-bold inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>
                {!currentUid
                  ? 'התחבר כדי לפרסם פוסט'
                  : submittingPost
                    ? 'מפרסם...'
                    : 'פרסם בחדר'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
