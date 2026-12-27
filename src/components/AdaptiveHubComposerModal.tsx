import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart2,
  Bookmark,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  EyeOff,
  FileText,
  ImagePlus,
  Link2,
  MapPin,
  MoreHorizontal,
  Plus,
  Sparkles,
  Trash2,
  VenetianMask,
  Video,
  X,
} from 'lucide-react';
import {
  deleteSavedDraft,
  loadSavedDrafts,
  upsertSavedDraft,
  type SavedPostDraft,
} from '../utils/savedDraftsStore';
import {
  ISRAEL_CITIES,
  VALIDATION_LIMITS,
  type PostSubsiteId,
  type PublicProfile,
  type SystemPersona,
} from '../types/portal';
import type { PortalHubSpec } from '../config/portalHubs';
import type { PersonaAliasState } from './UniversalSectionEngine';
import type { SpeechLang } from '../utils/webSpeech';
import { parseZeroApiMediaUrl } from '../utils/zeroApiMedia';
import { resolveLocalImageSrc } from '../utils/richContent';
import {
  extractFirstHttpUrl,
  uploadPhotoToR2,
} from '../services/mediaAndLinkService';
import { RichLinkPreviewCard } from './RichLinkPreviewCard';
import { VoiceMicButton } from './SpeechControls';
import { UserAvatar } from './PortalLogo';
import { requestAiComposeSuggestion } from '../services/aiWorkerClient';

export interface AdaptiveComposerPayload {
  kind: 'post' | 'girls' | 'dating_profile';
  subsite: PostSubsiteId;
  title: string;
  body: string;
  category: string;
  city: string;
  priceIls: number;
  imageUrl: string;
  isAnonymous: boolean;
  pollOptions: string[];
  mediaUrl?: string;
  postedAsPersonaId?: string;
  datingUpdate?: {
    datingActive: boolean;
    datingAge: number;
    datingLookingFor: string;
    city: string;
    bio: string;
  };
}

export interface AdaptiveComposerPrefill {
  title?: string;
  body?: string;
  mediaUrl?: string;
  focusMode?: 'default' | 'photo' | 'video' | 'meme' | 'music' | 'question';
}

interface AdaptiveHubComposerModalProps {
  open: boolean;
  hub: PortalHubSpec;
  currentUid: string | null;
  currentProfile: PublicProfile | null;
  detectedCity: string;
  personaAlias: PersonaAliasState;
  onChangePersonaAlias: (next: PersonaAliasState) => void;
  canUseEditorialPersonas: boolean;
  systemPersonas: SystemPersona[];
  initialPrefill?: AdaptiveComposerPrefill | null;
  onClose: () => void;
  onRequireLogin: () => void;
  onSubmit: (payload: AdaptiveComposerPayload) => Promise<void>;
}

const MUSIC_PRESETS = [
  {
    labelHe: 'מגה-מיקס לייב',
    url: 'https://www.youtube.com/watch?v=yj-9VFpM2DQ',
    titleHe: 'פסקול מגה-מיקס חם לערב 🎧',
  },
  {
    labelHe: 'צ׳יל וקפה',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    titleHe: 'ביטים רגועים לעבודה וקפה ☕',
  },
  {
    labelHe: 'פלייליסט מסיבה',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DXaXB8fQg7xif',
    titleHe: 'הפלייליסט שמרים את האווירה 🔥',
  },
] as const;

function deriveFallbackTitle(
  explicitTitle: string,
  bodyText: string,
  hasPhoto: boolean,
  mediaKindLabel?: string,
): string {
  const cleanTitle = explicitTitle.trim();
  if (cleanTitle.length >= 2) return cleanTitle.slice(0, VALIDATION_LIMITS.titleMax);

  const firstLine = bodyText
    .split('\n')
    .map((line) => line.replace(/https?:\/\/\S+/g, '').trim())
    .find((line) => line.length >= 2);

  if (firstLine) {
    return firstLine.slice(0, Math.min(84, VALIDATION_LIMITS.titleMax));
  }
  if (mediaKindLabel) return `שיתוף: ${mediaKindLabel}`.slice(0, VALIDATION_LIMITS.titleMax);
  if (hasPhoto) return 'תמונה חדשה מהקהילה';
  return cleanTitle;
}

/**
 * Sleek Facebook + modern iOS sheet Create Post modal.
 * Rendered via Portal at z-[120] with safe top padding so it never clips under the sticky navbar.
 * Uses solid elevated surfaces, zero backdrop blur, single borderless writing canvas,
 * unified media/link previews, and a sticky bottom "הוסף לפוסט" + "פרסם" footer.
 */
export function AdaptiveHubComposerModal({
  open,
  hub,
  currentUid,
  currentProfile,
  detectedCity,
  personaAlias,
  onChangePersonaAlias,
  canUseEditorialPersonas,
  systemPersonas,
  initialPrefill = null,
  onClose,
  onRequireLogin,
  onSubmit,
}: AdaptiveHubComposerModalProps) {
  const cfg = hub.composer;
  const isDatingMode = cfg.writeSubsite === 'dating_profile';

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState(cfg.categories[0] || 'כללי');
  const [city, setCity] = useState(currentProfile?.city || detectedCity || 'תל אביב-יפו');
  const [priceStr, setPriceStr] = useState('');
  const [venueName, setVenueName] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [linkOpen, setLinkOpen] = useState(false);
  const [photoToken, setPhotoToken] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [pollEnabled, setPollEnabled] = useState(hub.id === 'ask');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [datingAge, setDatingAge] = useState<string>(
    typeof currentProfile?.datingAge === 'number' && currentProfile.datingAge >= 18
      ? String(currentProfile.datingAge)
      : '',
  );
  const [datingLookingFor, setDatingLookingFor] = useState<string>(
    currentProfile?.datingLookingFor || '',
  );
  const [selectedEditorialId, setSelectedEditorialId] = useState('');
  const [speechLang, setSpeechLang] = useState<SpeechLang>('he-IL');
  const [interimText, setInterimText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedDrafts, setSavedDrafts] = useState<SavedPostDraft[]>(() => loadSavedDrafts());
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [moreOptionsOpen, setMoreOptionsOpen] = useState(false);
  const [draftFeedback, setDraftFeedback] = useState('');
  const [assistBusy, setAssistBusy] = useState(false);
  const [assistNote, setAssistNote] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setSavedDrafts(loadSavedDrafts());
    setDraftFeedback('');
    setCategory(hub.composer.categories[0] || 'כללי');
    setPollEnabled(hub.id === 'ask');
    setMoreOptionsOpen(Boolean(cfg.showPriceField || cfg.showVenueField));
    setLinkOpen(
      Boolean(initialPrefill?.mediaUrl) ||
        initialPrefill?.focusMode === 'video' ||
        initialPrefill?.focusMode === 'music',
    );
    setErrorMsg('');
    if (hub.composer.writeSubsite === 'dating_profile' && currentProfile) {
      setTitle(currentProfile.datingLookingFor || '');
      setBody(currentProfile.bio || '');
      setDatingAge(
        typeof currentProfile.datingAge === 'number' && currentProfile.datingAge >= 18
          ? String(currentProfile.datingAge)
          : '',
      );
      setDatingLookingFor(currentProfile.datingLookingFor || '');
      setCity(currentProfile.city || detectedCity || 'תל אביב-יפו');
    } else if (initialPrefill) {
      if (initialPrefill.title) setTitle(initialPrefill.title);
      if (initialPrefill.body) setBody(initialPrefill.body);
      if (initialPrefill.mediaUrl) setMediaUrl(initialPrefill.mediaUrl);
      if (initialPrefill.focusMode === 'question') {
        setPollEnabled(true);
      } else if (initialPrefill.focusMode === 'video' || initialPrefill.focusMode === 'music') {
        window.setTimeout(() => mediaInputRef.current?.focus(), 140);
      } else if (initialPrefill.focusMode === 'photo') {
        window.setTimeout(() => fileInputRef.current?.click(), 180);
      }
    }
  }, [hub, currentProfile, detectedCity, open, initialPrefill, cfg.showPriceField, cfg.showVenueField]);

  // Auto-grow seamless main writing canvas as user types
  useEffect(() => {
    const el = bodyTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, cfg.isVerseEditor ? 148 : 112), 340);
    el.style.height = `${nextHeight}px`;
  }, [body, open, cfg.isVerseEditor]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const parsedMedia = mediaUrl.trim() ? parseZeroApiMediaUrl(mediaUrl.trim()) : null;
  const detectedLinkUrl = !parsedMedia
    ? extractFirstHttpUrl(mediaUrl.trim() || body)
    : null;
  const previewPhotoSrc = resolveLocalImageSrc(photoToken);
  const activePersonas = systemPersonas.filter((p) => p.isActive);
  const effectiveAnonymous = isAnonymous || personaAlias.enabled;

  const displayAuthorName = effectiveAnonymous
    ? personaAlias.enabled
      ? personaAlias.aliasName || 'צל_לילי_42'
      : 'פוסט אנונימי'
    : selectedEditorialId
      ? activePersonas.find((p) => p.id === selectedEditorialId)?.displayName ||
        currentProfile?.displayName ||
        'חבר קהילה'
      : currentProfile?.displayName || 'חבר קהילה';

  const hasContent = isDatingMode
    ? Boolean(body.trim())
    : Boolean(title.trim() || body.trim() || previewPhotoSrc || mediaUrl.trim());

  const handlePhotoPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingPhoto(true);
    setErrorMsg('');
    try {
      const uploaded = await uploadPhotoToR2(file);
      setPhotoToken(uploaded.url);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'לא ניתן לעבד את התמונה — נסה תמונה אחרת.',
      );
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePasteMediaFromClipboard = async () => {
    setLinkOpen(true);
    try {
      if (navigator.clipboard?.readText) {
        const clip = (await navigator.clipboard.readText()).trim();
        if (clip) {
          setMediaUrl(clip);
          return;
        }
      }
    } catch {
      // Clipboard permission may be restricted — focus input directly
    }
    window.setTimeout(() => mediaInputRef.current?.focus(), 40);
  };

  const handleBodyPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (isDatingMode) return;
    const pasted = e.clipboardData?.getData('text') || '';
    const foundUrl = extractFirstHttpUrl(pasted);
    if (foundUrl && !mediaUrl.trim()) {
      setMediaUrl(foundUrl);
      setLinkOpen(true);
    }
  };

  const handleSaveDraft = () => {
    if (!title.trim() && !body.trim()) {
      setDraftFeedback('כתוב משהו כדי לשמור טיוטה');
      window.setTimeout(() => setDraftFeedback(''), 2000);
      return;
    }
    const next = upsertSavedDraft({
      id: activeDraftId || undefined,
      subsite: hub.id,
      category,
      title: title.trim(),
      body: body.trim(),
      city,
      priceStr,
      mediaUrl,
      isAnonymous,
    });
    setSavedDrafts(next);
    if (next[0]) setActiveDraftId(next[0].id);
    setDraftFeedback('נשמר בטיוטות');
    window.setTimeout(() => setDraftFeedback(''), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireLogin();
      return;
    }

    setErrorMsg('');

    if (isDatingMode) {
      const cleanLooking = (datingLookingFor || title || 'חברים והיכרויות')
        .trim()
        .slice(0, 80);
      const cleanBio = body.trim().slice(0, VALIDATION_LIMITS.bioMax);
      if (!cleanBio) {
        setErrorMsg('נא לכתוב כמה מילים על עצמך לכרטיס ההיכרויות.');
        return;
      }
      const parsedAge = Number(datingAge);
      if (!Number.isInteger(parsedAge) || parsedAge < 18 || parsedAge > 99) {
        setErrorMsg('נא להזין גיל מפורש (18–99) לכרטיס ההיכרויות.');
        return;
      }
      setSubmitting(true);
      try {
        await onSubmit({
          kind: 'dating_profile',
          subsite: 'forum',
          title: cleanLooking,
          body: cleanBio,
          category,
          city,
          priceIls: 0,
          imageUrl: '',
          isAnonymous: false,
          pollOptions: [],
          datingUpdate: {
            datingActive: true,
            datingAge: parsedAge,
            datingLookingFor: cleanLooking,
            city,
            bio: cleanBio,
          },
        });
        onClose();
      } catch {
        setErrorMsg('עדכון הכרטיס נכשל — נסה שוב.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const cleanMedia = mediaUrl.trim();
    const venuePrefix =
      cfg.showVenueField && venueName.trim() ? `📍 מקום: ${venueName.trim()}\n` : '';
    const rawBody = `${venuePrefix}${body.trim()}${
      cleanMedia && !body.includes(cleanMedia) ? `\n\n${cleanMedia}` : ''
    }`
      .trim()
      .slice(0, VALIDATION_LIMITS.bodyMax);

    const derivedTitle = deriveFallbackTitle(
      title,
      body.trim(),
      Boolean(previewPhotoSrc),
      parsedMedia?.kindLabelHe,
    );

    if (derivedTitle.length < 2 && !rawBody && !previewPhotoSrc) {
      setErrorMsg('כתוב כמה מילים או צרף תמונה / קישור לפני הפרסום.');
      return;
    }

    const finalTitle =
      derivedTitle.length >= 2 ? derivedTitle : `${hub.shortLabelHe} · שיתוף חדש`;
    const combinedBody = rawBody || finalTitle;

    const cleanPolls = pollEnabled
      ? pollOptions
          .map((opt) => opt.trim().slice(0, 80))
          .filter(Boolean)
          .slice(0, VALIDATION_LIMITS.maxPollOptions)
      : [];

    const parsedPrice = priceStr.trim()
      ? Math.max(0, Math.round(Number(priceStr) || 0))
      : 0;

    setSubmitting(true);
    try {
      await onSubmit({
        kind: cfg.writeSubsite === 'girls' ? 'girls' : 'post',
        subsite:
          cfg.writeSubsite === 'girls' || cfg.writeSubsite === 'dating_profile'
            ? 'forum'
            : cfg.writeSubsite,
        title: finalTitle,
        body: combinedBody,
        category,
        city,
        priceIls: cfg.showPriceField ? parsedPrice : 0,
        imageUrl: photoToken,
        isAnonymous: effectiveAnonymous,
        pollOptions: cleanPolls.length >= 2 ? cleanPolls : [],
        mediaUrl: cleanMedia || undefined,
        postedAsPersonaId:
          canUseEditorialPersonas && selectedEditorialId ? selectedEditorialId : undefined,
      });

      setTitle('');
      setBody('');
      setVenueName('');
      setMediaUrl('');
      setPhotoToken('');
      setPriceStr('');
      setPollOptions(['', '']);
      setPollEnabled(false);
      setLinkOpen(false);
      setIsAnonymous(false);
      onClose();
    } catch {
      setErrorMsg('הפרסום נכשל — ודא שיש לך הרשאה מתאימה ונסה שוב.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={isDatingMode ? 'כרטיס ההיכרויות שלי' : 'יצירת פוסט'}
      onClick={onClose}
      className="fixed inset-0 z-[120] bg-neutral-950/55 flex items-end sm:items-center justify-center pt-16 sm:pt-8 pb-0 sm:pb-6 px-0 sm:px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[540px] max-h-[85vh] rounded-t-[26px] sm:rounded-3xl bg-white dark:bg-[#1c1c1e] border border-neutral-200/80 dark:border-white/10 shadow-[0_24px_64px_rgba(0,0,0,0.28)] flex flex-col overflow-hidden"
      >
        {/* Mobile grabber handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-9 h-1 rounded-full bg-neutral-300 dark:bg-neutral-700" />
        </div>

        {/* ── 1. CLEAN CENTERED HEADER (Round X on left) ── */}
        <header className="relative h-14 px-4 border-b border-neutral-200/70 dark:border-white/10 flex items-center justify-center shrink-0">
          <h2 className="text-[16.5px] leading-tight font-bold tracking-tight text-neutral-950 dark:text-white">
            {isDatingMode ? 'עדכון כרטיס' : 'יצירת פוסט'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="absolute end-3.5 w-9 h-9 rounded-full bg-neutral-100 dark:bg-white/10 hover:bg-neutral-200/80 dark:hover:bg-white/15 text-neutral-600 dark:text-neutral-200 flex items-center justify-center transition-colors duration-150 active:scale-[0.95] cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </header>

        {/* Hidden file input for photo attachment */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handlePhotoPicked(e)}
          className="hidden"
        />

        {/* ── FORM WRAPPER (Scrollable Middle + Pinned Sticky Footer) ── */}
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="flex-1 min-h-0 flex flex-col overflow-hidden"
        >
          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 pt-4 pb-4 space-y-3">
            {/* Author Row: Avatar + Display Name + Category Pill Dropdown + Subtle אנונימי Pill */}
            <div className="flex items-center gap-3">
              <div className="shrink-0">
                {effectiveAnonymous ? (
                  <div className="w-11 h-11 rounded-full bg-neutral-900 dark:bg-neutral-800 text-white flex items-center justify-center">
                    <VenetianMask className="w-5 h-5" />
                  </div>
                ) : (
                  <UserAvatar
                    src={currentProfile?.avatarUrl || ''}
                    name={displayAuthorName}
                    size="md"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="text-[14.5px] leading-tight font-bold text-neutral-950 dark:text-white truncate">
                  {displayAuthorName}
                </div>

                {!isDatingMode && (
                  <div className="flex items-center flex-wrap gap-1.5">
                    {/* Compact Forum / Category Pill Dropdown */}
                    <div className="relative inline-flex items-center">
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        aria-label={cfg.categoryLabelHe || 'בחירת קטגוריה'}
                        className="appearance-none h-7 ps-2.5 pe-6 rounded-full bg-neutral-100 dark:bg-white/10 hover:bg-neutral-200/75 dark:hover:bg-white/15 text-[12px] font-semibold text-neutral-800 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40 transition-colors cursor-pointer"
                      >
                        {cfg.categories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-300 absolute end-2 pointer-events-none" />
                    </div>

                    {/* Subtle Anonymous Toggle Pill */}
                    <button
                      type="button"
                      onClick={() => setIsAnonymous((v) => !v)}
                      aria-pressed={effectiveAnonymous}
                      className={`h-7 px-2.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1 transition-colors duration-150 active:scale-[0.97] cursor-pointer ${
                        effectiveAnonymous
                          ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                          : 'bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/75 dark:hover:bg-white/15'
                      }`}
                    >
                      <EyeOff className="w-3 h-3" />
                      <span>אנונימי</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Dating-only structured fields */}
            {isDatingMode && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <input
                  type="text"
                  maxLength={80}
                  value={datingLookingFor}
                  onChange={(e) => setDatingLookingFor(e.target.value)}
                  placeholder="מה מחפש/ת? (קשר רציני, חברים...)"
                  className="h-10 px-3.5 rounded-xl bg-neutral-100 dark:bg-white/[0.08] text-[13.5px] text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={18}
                    max={99}
                    value={datingAge}
                    onChange={(e) => setDatingAge(e.target.value)}
                    placeholder="גיל (18+)"
                    className="h-10 px-3 rounded-xl bg-neutral-100 dark:bg-white/[0.08] text-[13.5px] font-mono tabular-nums text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
                  />
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    aria-label="עיר"
                    className="h-10 px-2.5 rounded-xl bg-neutral-100 dark:bg-white/[0.08] text-[13px] text-neutral-950 dark:text-white focus:outline-none"
                  >
                    {ISRAEL_CITIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* ── 2. SINGLE SEAMLESS WRITING CANVAS (Borderless, No Nested Boxes) ── */}
            <div className="relative pt-1">
              {!isDatingMode && (
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.titleMax}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="כותרת (אופציונלי)"
                  className="w-full bg-transparent px-0 py-1.5 text-[18px] leading-[1.25] font-bold text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
                />
              )}

              <div className="relative">
                <textarea
                  ref={bodyTextareaRef}
                  rows={cfg.isVerseEditor ? 6 : 4}
                  maxLength={isDatingMode ? VALIDATION_LIMITS.bioMax : VALIDATION_LIMITS.bodyMax}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  onPaste={handleBodyPaste}
                  placeholder={
                    isDatingMode
                      ? cfg.bodyPlaceholderHe
                      : 'על מה בא לך לדבר או לשתף?'
                  }
                  className={`w-full bg-transparent px-0 pt-1 pb-10 text-[16px] leading-[1.55] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none resize-none ${
                    cfg.isVerseEditor ? 'font-serif text-[17px] leading-loose' : ''
                  }`}
                />

                {/* Mic icon tucked subtly in the corner */}
                <div className="absolute bottom-1 end-0 flex items-center gap-2">
                  {interimText && (
                    <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 max-w-[180px] truncate">
                      מאזין: {interimText}...
                    </span>
                  )}
                  <VoiceMicButton
                    compact
                    lang={speechLang}
                    onToggleLang={() =>
                      setSpeechLang((l) => (l === 'he-IL' ? 'en-US' : 'he-IL'))
                    }
                    onFinalTranscript={(chunk) =>
                      setBody((prev) =>
                        `${prev ? `${prev}${prev.endsWith('\n') ? '' : ' '}` : ''}${chunk}`,
                      )
                    }
                    onInterimChange={setInterimText}
                  />
                </div>
              </div>
            </div>

            {/* ── 3. UNIFIED MEDIA & LINK PREVIEW (Clean Full-Width Photo + Single Horizontal Link Card) ── */}
            {previewPhotoSrc && (
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-900 border border-neutral-200/70 dark:border-white/10">
                <img
                  src={previewPhotoSrc}
                  alt="תמונה מצורפת"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPhotoToken('')}
                  aria-label="הסר תמונה"
                  className="absolute top-2.5 end-2.5 w-8 h-8 rounded-full bg-neutral-950/75 hover:bg-neutral-950 text-white flex items-center justify-center shadow-sm transition-colors active:scale-95 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* URL input ONLY shown when Link icon is clicked or when a link is pasted */}
            {!isDatingMode && linkOpen && (
              <div className="space-y-2">
                {!parsedMedia && !detectedLinkUrl && (
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 flex items-center">
                      <Video className="w-4 h-4 text-neutral-400 absolute start-3 pointer-events-none" />
                      <input
                        ref={mediaInputRef}
                        type="url"
                        dir="ltr"
                        value={mediaUrl}
                        onChange={(e) => setMediaUrl(e.target.value)}
                        placeholder={
                          cfg.mediaPlaceholderHe || 'https://youtube.com/... או Spotify'
                        }
                        className="w-full h-10 ps-9 pe-9 rounded-xl bg-neutral-100 dark:bg-white/[0.08] text-[12.5px] font-mono text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
                      />
                      {mediaUrl && (
                        <button
                          type="button"
                          onClick={() => setMediaUrl('')}
                          aria-label="נקה קישור"
                          className="absolute end-1.5 w-7 h-7 rounded-full text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void handlePasteMediaFromClipboard()}
                      className="h-10 px-3 rounded-xl bg-neutral-100 dark:bg-white/[0.08] hover:bg-neutral-200/80 dark:hover:bg-white/14 text-xs font-semibold text-neutral-700 dark:text-neutral-200 inline-flex items-center gap-1.5 shrink-0 transition-colors active:scale-[0.98] cursor-pointer"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5" />
                      <span>הדבק</span>
                    </button>
                  </div>
                )}

                {initialPrefill?.focusMode === 'music' && !mediaUrl && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {MUSIC_PRESETS.map((preset) => (
                      <button
                        key={preset.labelHe}
                        type="button"
                        onClick={() => {
                          setMediaUrl(preset.url);
                          if (!title.trim()) setTitle(preset.titleHe);
                        }}
                        className="h-7 px-2.5 rounded-full bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 text-[11px] font-medium hover:bg-neutral-200/80 dark:hover:bg-white/15 transition-colors cursor-pointer"
                      >
                        + {preset.labelHe}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Single clean horizontal Link / YouTube preview card with corner X */}
            {!isDatingMode && (parsedMedia || detectedLinkUrl) && (
              parsedMedia ? (
                <div className="relative flex items-center gap-3 p-2.5 rounded-2xl bg-neutral-100 dark:bg-white/[0.07] border border-neutral-200/70 dark:border-white/10">
                  {parsedMedia.thumbnailUrl ? (
                    <img
                      src={parsedMedia.thumbnailUrl}
                      alt={parsedMedia.titleHe}
                      referrerPolicy="no-referrer"
                      className="w-24 h-16 rounded-xl object-cover shrink-0 bg-neutral-200 dark:bg-neutral-800"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-neutral-200 dark:bg-white/10 text-neutral-700 dark:text-neutral-200 flex items-center justify-center shrink-0">
                      <Link2 className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 text-start pe-7 space-y-0.5">
                    <div className="text-[13px] font-bold text-neutral-950 dark:text-white line-clamp-1">
                      {parsedMedia.titleHe || parsedMedia.kindLabelHe}
                    </div>
                    <div className="text-[11.5px] font-medium text-neutral-500 dark:text-neutral-400">
                      {parsedMedia.kindLabelHe}
                    </div>
                    <div
                      dir="ltr"
                      className="text-[11px] font-mono text-neutral-400 truncate text-end"
                    >
                      {parsedMedia.sourceUrl}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMediaUrl('');
                      setLinkOpen(false);
                    }}
                    aria-label="הסר קישור"
                    className="absolute top-2 end-2 w-7 h-7 rounded-full bg-white dark:bg-[#2c2c2e] border border-neutral-200/70 dark:border-white/10 text-neutral-600 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/15 flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : detectedLinkUrl ? (
                <RichLinkPreviewCard
                  url={detectedLinkUrl}
                  compact
                  onDismiss={() => {
                    setMediaUrl('');
                    setLinkOpen(false);
                  }}
                />
              ) : null
            )}

            {/* Inline Poll Builder (clean hairline divider) */}
            {!isDatingMode && pollEnabled && (
              <div className="pt-3 border-t border-neutral-200/70 dark:border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-bold text-neutral-700 dark:text-neutral-200">
                    סקר מהיר
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPollEnabled(false);
                      setPollOptions(['', '']);
                    }}
                    className="text-[11.5px] font-medium text-neutral-500 hover:text-rose-600 cursor-pointer"
                  >
                    הסר סקר
                  </button>
                </div>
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
                      className="flex-1 h-9.5 px-3.5 rounded-xl bg-neutral-100 dark:bg-white/[0.08] text-[13px] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          setPollOptions((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="הסר אפשרות"
                        className="h-9 w-9 rounded-xl text-neutral-400 hover:text-rose-500 flex items-center justify-center cursor-pointer"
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
                    className="text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white inline-flex items-center gap-1 pt-0.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>הוסף אפשרות</span>
                  </button>
                )}
              </div>
            )}

            {/* Tucked Secondary Options (City, Price/Venue, Alias, Editorial Persona, Drafts, Helpers) */}
            {!isDatingMode && moreOptionsOpen && (
              <div className="pt-3 border-t border-neutral-200/70 dark:border-white/10 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {cfg.showPriceField && (
                    <input
                      type="number"
                      min={0}
                      value={priceStr}
                      onChange={(e) => setPriceStr(e.target.value)}
                      placeholder={cfg.priceLabelHe || 'מחיר (₪)'}
                      className="w-32 h-9 px-3 rounded-xl bg-neutral-100 dark:bg-white/[0.08] text-xs font-mono tabular-nums text-neutral-900 dark:text-neutral-100 focus:outline-none"
                    />
                  )}

                  {cfg.showCityField && (
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      aria-label="עיר"
                      className="flex-1 min-w-[140px] h-9 px-3 rounded-xl bg-neutral-100 dark:bg-white/[0.08] text-xs font-medium text-neutral-900 dark:text-neutral-100 focus:outline-none"
                    >
                      {ISRAEL_CITIES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {cfg.showVenueField && (
                  <div className="relative flex items-center">
                    <MapPin className="w-4 h-4 text-neutral-400 absolute start-3 pointer-events-none" />
                    <input
                      type="text"
                      maxLength={80}
                      value={venueName}
                      onChange={(e) => setVenueName(e.target.value)}
                      placeholder={cfg.venuePlaceholderHe}
                      className="w-full h-9 ps-9 pe-3 rounded-xl bg-neutral-100 dark:bg-white/[0.08] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300 min-w-0">
                    <VenetianMask className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {personaAlias.enabled
                        ? `כינוי: ${personaAlias.aliasName || 'צל_לילי_42'}`
                        : currentProfile?.displayName || 'הפרופיל הראשי'}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-neutral-100 dark:bg-white/[0.08] shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onChangePersonaAlias({
                          enabled: false,
                          aliasName: personaAlias.aliasName || 'צל_לילי_42',
                        })
                      }
                      className={`h-7 px-2.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                        !personaAlias.enabled
                          ? 'bg-white dark:bg-[#2c2c2e] text-neutral-950 dark:text-white shadow-xs font-semibold'
                          : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      שם ראשי
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangePersonaAlias({
                          enabled: true,
                          aliasName: personaAlias.aliasName || 'צל_לילי_42',
                        })
                      }
                      className={`h-7 px-2.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                        personaAlias.enabled
                          ? 'bg-white dark:bg-[#2c2c2e] text-neutral-950 dark:text-white shadow-xs font-semibold'
                          : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      כינוי חלופי
                    </button>
                  </div>
                </div>

                {canUseEditorialPersonas && activePersonas.length > 0 && (
                  <select
                    value={selectedEditorialId}
                    onChange={(e) => setSelectedEditorialId(e.target.value)}
                    aria-label="פרסם בתור פרופיל מערכת"
                    className="w-full h-9 px-3 rounded-xl bg-neutral-100 dark:bg-white/[0.08] text-xs text-neutral-900 dark:text-neutral-100"
                  >
                    <option value="">הפרופיל האישי שלי</option>
                    {activePersonas.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.displayName} ({p.badgeLabel})
                      </option>
                    ))}
                  </select>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { mode: 'starter' as const, label: 'פתיחה מהירה' },
                        { mode: 'polish' as const, label: 'לטש ניסוח' },
                        { mode: 'shorter' as const, label: 'קצר טקסט' },
                      ] as const
                    ).map((action) => (
                      <button
                        key={action.mode}
                        type="button"
                        disabled={assistBusy}
                        onClick={async () => {
                          setAssistBusy(true);
                          setAssistNote('');
                          try {
                            const res = await requestAiComposeSuggestion({
                              mode: action.mode,
                              subsite: hub.id,
                              title,
                              body,
                              category,
                            });
                            if (!title.trim() && res.suggestionTitle && !isDatingMode) {
                              setTitle(res.suggestionTitle);
                            }
                            setBody(res.suggestionBody);
                            setAssistNote('הטקסט עודכן');
                          } finally {
                            setAssistBusy(false);
                          }
                        }}
                        className="h-7 px-2.5 rounded-full bg-neutral-100 dark:bg-white/[0.08] hover:bg-neutral-200/80 dark:hover:bg-white/15 text-neutral-700 dark:text-neutral-200 font-medium inline-flex items-center gap-1 transition-colors active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>{action.label}</span>
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    className="inline-flex items-center gap-1 font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>שמור טיוטה ({savedDrafts.length})</span>
                  </button>
                </div>

                {(assistNote || draftFeedback) && (
                  <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    {draftFeedback || assistNote}
                  </p>
                )}

                {savedDrafts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {savedDrafts.map((d) => (
                      <div
                        key={d.id}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] ${
                          activeDraftId === d.id
                            ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-semibold'
                            : 'bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200'
                        }`}
                      >
                        <FileText className="w-3 h-3 shrink-0 opacity-70" />
                        <button
                          type="button"
                          onClick={() => {
                            setTitle(d.title);
                            setBody(d.body);
                            setCategory(d.category || hub.composer.categories[0] || 'כללי');
                            setCity(d.city || detectedCity || 'תל אביב-יפו');
                            setPriceStr(d.priceStr || '');
                            setMediaUrl(d.mediaUrl || '');
                            if (d.mediaUrl) setLinkOpen(true);
                            setIsAnonymous(Boolean(d.isAnonymous));
                            setActiveDraftId(d.id);
                            setDraftFeedback('טיוטה נטענה');
                            window.setTimeout(() => setDraftFeedback(''), 1600);
                          }}
                          className="max-w-[140px] truncate cursor-pointer"
                        >
                          {d.title || d.body.slice(0, 20) || 'טיוטה ללא כותרת'}
                        </button>
                        <button
                          type="button"
                          aria-label="מחק טיוטה"
                          onClick={() => {
                            setSavedDrafts(deleteSavedDraft(d.id));
                            if (activeDraftId === d.id) setActiveDraftId(null);
                          }}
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

            {errorMsg && (
              <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {errorMsg}
              </p>
            )}
          </div>

          {/* ── 4. STICKY BOTTOM ACTION BAR + ALWAYS-VISIBLE "פרסם" BUTTON ── */}
          <footer className="shrink-0 bg-white dark:bg-[#1c1c1e] border-t border-neutral-200/70 dark:border-white/10 px-4 sm:px-5 pt-2.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] space-y-2.5">
            {!isDatingMode && (
              <div className="h-11 px-3 rounded-2xl border border-neutral-200/80 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-bold text-neutral-700 dark:text-neutral-200 shrink-0">
                  הוסף לפוסט
                </span>

                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-8 px-2.5 rounded-full hover:bg-neutral-200/70 dark:hover:bg-white/10 text-[12px] font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 whitespace-nowrap transition-colors active:scale-[0.96] cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>{uploadingPhoto ? 'מעלה...' : 'תמונה'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !linkOpen;
                      setLinkOpen(next);
                      if (next) {
                        window.setTimeout(() => mediaInputRef.current?.focus(), 60);
                      }
                    }}
                    aria-pressed={linkOpen || Boolean(mediaUrl)}
                    className={`h-8 px-2.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors active:scale-[0.96] cursor-pointer ${
                      linkOpen || Boolean(mediaUrl)
                        ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                        : 'hover:bg-neutral-200/70 dark:hover:bg-white/10 text-sky-600 dark:text-sky-400'
                    }`}
                  >
                    <Link2 className="w-4 h-4" />
                    <span>קישור</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPollEnabled((v) => !v)}
                    aria-pressed={pollEnabled}
                    className={`h-8 px-2.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors active:scale-[0.96] cursor-pointer ${
                      pollEnabled
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'hover:bg-neutral-200/70 dark:hover:bg-white/10 text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    <BarChart2 className="w-4 h-4" />
                    <span>סקר</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAnonymous((v) => !v)}
                    aria-pressed={effectiveAnonymous}
                    className={`h-8 px-2.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors active:scale-[0.96] cursor-pointer ${
                      effectiveAnonymous
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                        : 'hover:bg-neutral-200/70 dark:hover:bg-white/10 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    <EyeOff className="w-4 h-4" />
                    <span>אנונימי</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMoreOptionsOpen((v) => !v)}
                    aria-expanded={moreOptionsOpen}
                    aria-label="עוד אפשרויות"
                    title="עוד אפשרויות"
                    className={`w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 transition-colors active:scale-[0.96] cursor-pointer ${
                      moreOptionsOpen
                        ? 'bg-neutral-200 dark:bg-white/15 text-neutral-900 dark:text-white'
                        : 'hover:bg-neutral-200/70 dark:hover:bg-white/10 text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {moreOptionsOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <MoreHorizontal className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {!currentUid ? (
              <div className="flex items-center gap-2">
                {!isDatingMode && (
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    className="h-11 px-4 rounded-xl bg-neutral-100 dark:bg-white/10 hover:bg-neutral-200/80 dark:hover:bg-white/15 text-neutral-800 dark:text-neutral-100 text-[13px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors active:scale-[0.98] cursor-pointer"
                  >
                    <Bookmark className="w-4 h-4" />
                    <span>טיוטה</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="flex-1 h-11 rounded-xl theme-accent-btn text-[14.5px] font-bold transition-colors active:scale-[0.98] cursor-pointer"
                >
                  התחבר כדי לפרסם
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={submitting || !hasContent}
                className="w-full h-11 rounded-xl theme-accent-btn disabled:bg-neutral-200 disabled:text-neutral-400 dark:disabled:bg-white/10 dark:disabled:text-neutral-500 disabled:bg-none disabled:shadow-none disabled:cursor-not-allowed text-[14.5px] font-bold transition-colors duration-150 active:scale-[0.99] cursor-pointer"
              >
                {submitting
                  ? 'מפרסם...'
                  : isDatingMode
                    ? 'שמור כרטיס'
                    : 'פרסם'}
              </button>
            )}
          </footer>
        </form>
      </div>
    </div>,
    document.body,
  );
}
