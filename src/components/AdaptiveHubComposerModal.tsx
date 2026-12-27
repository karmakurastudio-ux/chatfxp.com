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
  Plus,
  Send,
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

/**
 * Clean native iOS + shadcn/ui Create Post sheet rendered via Portal at z-[120]
 * so it never clips under the sticky top navbar.
 * Secondary options (drafts, category, city, identity, writing polish) stay neatly tucked
 * behind compact pills/expandable rows instead of a tall wall of nested grey boxes.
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

  useEffect(() => {
    if (!open) return;
    setSavedDrafts(loadSavedDrafts());
    setDraftFeedback('');
    setCategory(hub.composer.categories[0] || 'כללי');
    setPollEnabled(hub.id === 'ask');
    setMoreOptionsOpen(Boolean(cfg.showPriceField || cfg.showVenueField));
    setLinkOpen(Boolean(initialPrefill?.mediaUrl) || initialPrefill?.focusMode === 'video' || initialPrefill?.focusMode === 'music');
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

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const HubIcon = hub.icon;
  const parsedMedia = mediaUrl.trim() ? parseZeroApiMediaUrl(mediaUrl.trim()) : null;
  const detectedLinkUrl = !parsedMedia
    ? extractFirstHttpUrl(mediaUrl.trim() || body)
    : null;
  const previewPhotoSrc = resolveLocalImageSrc(photoToken);
  const activePersonas = systemPersonas.filter((p) => p.isActive);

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
          const parsed = parseZeroApiMediaUrl(clip);
          if (parsed && !title.trim()) {
            setTitle(
              parsed.provider === 'youtube'
                ? 'מה דעתכם על הסרטון הזה?'
                : 'תשמעו את השיר / הפלייליסט הזה',
            );
          }
          return;
        }
      }
    } catch {
      // Clipboard permission may be restricted — focus input directly
    }
    window.setTimeout(() => mediaInputRef.current?.focus(), 40);
  };

  const handleSaveDraft = () => {
    if (!title.trim() && !body.trim()) {
      setDraftFeedback('כתוב כותרת או טקסט לשמירה');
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

    const cleanTitle = title.trim().slice(0, VALIDATION_LIMITS.titleMax);
    const venuePrefix = cfg.showVenueField && venueName.trim() ? `📍 מקום: ${venueName.trim()}\n` : '';
    const cleanMedia = mediaUrl.trim();
    const combinedBody = `${venuePrefix}${body.trim()}${cleanMedia ? `\n\n${cleanMedia}` : ''}`
      .trim()
      .slice(0, VALIDATION_LIMITS.bodyMax);

    if (cleanTitle.length < 2 || !combinedBody) {
      setErrorMsg('נא למלא כותרת (לפחות 2 תווים) ותוכן לפני הפרסום.');
      return;
    }

    const cleanPolls =
      cfg.showPollFields && pollEnabled
        ? pollOptions
            .map((opt) => opt.trim().slice(0, 80))
            .filter(Boolean)
            .slice(0, VALIDATION_LIMITS.maxPollOptions)
        : [];

    const parsedPrice = priceStr.trim() ? Math.max(0, Math.round(Number(priceStr) || 0)) : 0;

    setSubmitting(true);
    try {
      await onSubmit({
        kind: cfg.writeSubsite === 'girls' ? 'girls' : 'post',
        subsite:
          cfg.writeSubsite === 'girls' || cfg.writeSubsite === 'dating_profile'
            ? 'forum'
            : cfg.writeSubsite,
        title: cleanTitle,
        body: combinedBody,
        category,
        city,
        priceIls: cfg.showPriceField ? parsedPrice : 0,
        imageUrl: photoToken,
        isAnonymous:
          (cfg.showAnonymousToggle && isAnonymous) || Boolean(personaAlias.enabled),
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
      aria-label={cfg.actionTitleHe}
      onClick={onClose}
      className="fixed inset-0 z-[120] bg-neutral-950/55 flex items-end sm:items-center justify-center pt-16 sm:pt-8 pb-0 sm:pb-6 px-0 sm:px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[540px] max-h-[85vh] rounded-t-[24px] sm:rounded-2xl bg-white dark:bg-[#1c1c1e] border border-neutral-200/70 dark:border-white/10 shadow-[0_24px_60px_rgba(15,23,42,0.28)] flex flex-col overflow-hidden"
      >
        <div className="sm:hidden pt-2.5 pb-0.5 flex justify-center shrink-0">
          <div className="w-9 h-1 rounded-full bg-neutral-300 dark:bg-neutral-700" />
        </div>

        {/* Clean iOS + shadcn/ui Header */}
        <div className="px-5 py-3.5 border-b border-neutral-200/70 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-neutral-100 dark:bg-white/[0.08] flex items-center justify-center shrink-0">
              <HubIcon className="w-4 h-4 text-neutral-800 dark:text-neutral-200" />
            </div>
            <div className="min-w-0 text-start">
              <h2 className="text-[16px] leading-[1.15] font-display font-bold text-neutral-950 dark:text-white truncate">
                {cfg.actionTitleHe}
              </h2>
              <p className="text-[12px] leading-[1.35] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                {hub.labelHe} · {category}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="min-w-[44px] min-h-[44px] -me-1.5 rounded-full text-neutral-500 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/10 flex items-center justify-center shrink-0 transition-all duration-150 active:scale-[0.98] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Minimalist Flat Composer Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
          {isDatingMode ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                  מה מחפש/ת?
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={datingLookingFor}
                  onChange={(e) => setDatingLookingFor(e.target.value)}
                  placeholder="קשר רציני, חברים לטיולים, דייטים..."
                  className="w-full h-11 px-3.5 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] text-[14px] text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                    גיל (18+)
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={99}
                    value={datingAge}
                    onChange={(e) => setDatingAge(e.target.value)}
                    placeholder="18+"
                    className="w-full h-11 px-3 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] text-[14px] font-mono tabular-nums text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                    עיר
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-11 px-2.5 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] text-[13px] text-neutral-950 dark:text-white focus:outline-none"
                  >
                    {ISRAEL_CITIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <input
              type="text"
              maxLength={VALIDATION_LIMITS.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={cfg.titlePlaceholderHe}
              className="w-full h-11 px-3.5 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] text-[14.5px] font-medium text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
            />
          )}

          {/* Body Textarea with Opt-In Inline Voice Dictation */}
          <div className="relative">
            <textarea
              rows={cfg.isVerseEditor ? 6 : 4}
              maxLength={isDatingMode ? VALIDATION_LIMITS.bioMax : VALIDATION_LIMITS.bodyMax}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={cfg.bodyPlaceholderHe}
              className={`w-full p-3.5 pb-12 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] text-[14px] leading-[1.5] text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40 resize-none ${
                cfg.isVerseEditor ? 'font-serif text-[15px] leading-loose' : ''
              }`}
            />
            <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between gap-2">
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                {interimText ? `מאזין: ${interimText}...` : 'מיקרופון זמין להכתבה קולית'}
              </span>
              <VoiceMicButton
                lang={speechLang}
                showLangToggle
                onToggleLang={() => setSpeechLang((l) => (l === 'he-IL' ? 'en-US' : 'he-IL'))}
                onFinalTranscript={(chunk) =>
                  setBody((prev) =>
                    `${prev ? `${prev}${prev.endsWith('\n') ? '' : ' '}` : ''}${chunk}`,
                  )
                }
                onInterimChange={setInterimText}
              />
            </div>
          </div>

          {/* Compact Pill Toggles Row: אנונימי · סקר · קישור · תמונה · אפשרויות */}
          {!isDatingMode && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handlePhotoPicked(e)}
                className="hidden"
              />

              {(cfg.showAnonymousToggle || true) && (
                <button
                  type="button"
                  onClick={() => setIsAnonymous((v) => !v)}
                  aria-pressed={isAnonymous || personaAlias.enabled}
                  className={`h-9 px-3 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                    isAnonymous || personaAlias.enabled
                      ? 'theme-accent-btn font-semibold'
                      : 'bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/14'
                  }`}
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>אנונימי</span>
                </button>
              )}

              {cfg.showPollFields && (
                <button
                  type="button"
                  onClick={() => setPollEnabled((v) => !v)}
                  aria-pressed={pollEnabled}
                  className={`h-9 px-3 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                    pollEnabled
                      ? 'theme-accent-btn font-semibold'
                      : 'bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/14'
                  }`}
                >
                  <BarChart2 className="w-3.5 h-3.5" />
                  <span>סקר</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setLinkOpen((v) => !v)}
                aria-pressed={linkOpen || Boolean(mediaUrl)}
                className={`h-9 px-3 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                  linkOpen || Boolean(mediaUrl)
                    ? 'theme-accent-btn font-semibold'
                    : 'bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/80 dark:hover:bg-white/14'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>קישור</span>
              </button>

              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3 rounded-full bg-neutral-100 dark:bg-white/[0.08] hover:bg-neutral-200/80 dark:hover:bg-white/14 text-[12px] font-medium text-neutral-700 dark:text-neutral-200 inline-flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98] cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{uploadingPhoto ? 'מעלה...' : 'תמונה'}</span>
              </button>

              <button
                type="button"
                onClick={() => setMoreOptionsOpen((v) => !v)}
                aria-expanded={moreOptionsOpen}
                className="h-9 px-3 ms-auto rounded-full text-[12px] font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white inline-flex items-center gap-1 transition-all duration-150 active:scale-[0.98] cursor-pointer"
              >
                <span>אפשרויות</span>
                {moreOptionsOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          )}

          {/* Uploaded Photo Preview */}
          {previewPhotoSrc && (
            <div className="relative inline-block rounded-xl overflow-hidden border border-neutral-200/70 dark:border-white/10 max-h-40">
              <img
                src={previewPhotoSrc}
                alt="תמונה מצורפת"
                referrerPolicy="no-referrer"
                className="h-28 w-auto object-cover"
              />
              <button
                type="button"
                onClick={() => setPhotoToken('')}
                aria-label="הסר תמונה"
                className="absolute top-1.5 left-1.5 w-7 h-7 rounded-full bg-neutral-950/80 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Expandable Link / Video Panel */}
          {!isDatingMode && linkOpen && (
            <div className="pt-3 border-t border-neutral-200/70 dark:border-white/10 space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="relative flex-1 flex items-center">
                  <Video className="w-4 h-4 text-neutral-400 absolute start-3 pointer-events-none" />
                  <input
                    ref={mediaInputRef}
                    type="url"
                    dir="ltr"
                    value={mediaUrl}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      setMediaUrl(nextVal);
                      const detected = parseZeroApiMediaUrl(nextVal);
                      if (detected && !title.trim()) {
                        setTitle(
                          detected.provider === 'youtube'
                            ? 'מה דעתכם על הסרטון הזה?'
                            : 'תשמעו את הפלייליסט / השיר הזה',
                        );
                      }
                    }}
                    placeholder={cfg.mediaPlaceholderHe || 'https://youtube.com/... או Spotify'}
                    className="w-full h-10 ps-9 pe-9 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] text-xs font-mono text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
                  />
                  {mediaUrl && (
                    <button
                      type="button"
                      onClick={() => setMediaUrl('')}
                      aria-label="נקה קישור"
                      className="absolute end-2 w-7 h-7 rounded-full text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void handlePasteMediaFromClipboard()}
                  className="h-10 px-3 rounded-xl bg-neutral-100 dark:bg-white/[0.08] hover:bg-neutral-200/80 dark:hover:bg-white/14 text-xs font-medium text-neutral-700 dark:text-neutral-200 inline-flex items-center gap-1.5 shrink-0 transition-all duration-150 active:scale-[0.98] cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>הדבק</span>
                </button>
              </div>

              {initialPrefill?.focusMode === 'music' && !mediaUrl && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    {
                      labelHe: 'מגה-מיקס לייב',
                      url: 'https://www.youtube.com/watch?v=yj-9VFpM2DQ',
                      titleHe: 'פסקול מגה-מיקס חם לגלישה ולערב 🎧',
                    },
                    {
                      labelHe: 'צ׳יל וקפה',
                      url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
                      titleHe: 'ביטים רגועים לעבודה, כתיבה וקפה ☕',
                    },
                    {
                      labelHe: 'פלייליסט מסיבה',
                      url: 'https://open.spotify.com/playlist/37i9dQZF1DXaXB8fQg7xif',
                      titleHe: 'הפלייליסט שמרים את האווירה השבוע 🔥',
                    },
                  ].map((preset) => (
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

              {parsedMedia ? (
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-neutral-100/80 dark:bg-[#2c2c2e]">
                  {parsedMedia.thumbnailUrl ? (
                    <img
                      src={parsedMedia.thumbnailUrl}
                      alt={parsedMedia.titleHe}
                      referrerPolicy="no-referrer"
                      className="w-16 h-11 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-lg theme-accent-btn flex items-center justify-center shrink-0">
                      <Link2 className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 text-start">
                    <div className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                      {parsedMedia.kindLabelHe} · מוכן לניגון בפוסט
                    </div>
                    <div dir="ltr" className="text-[11px] font-mono text-neutral-500 truncate text-end">
                      {parsedMedia.sourceUrl}
                    </div>
                  </div>
                </div>
              ) : detectedLinkUrl ? (
                <RichLinkPreviewCard
                  url={detectedLinkUrl}
                  compact
                  onDismiss={mediaUrl ? () => setMediaUrl('') : undefined}
                />
              ) : null}
            </div>
          )}

          {/* Expandable Poll Builder */}
          {!isDatingMode && cfg.showPollFields && pollEnabled && (
            <div className="pt-3 border-t border-neutral-200/70 dark:border-white/10 space-y-2">
              <div className="text-[12px] font-medium text-neutral-600 dark:text-neutral-300">
                אפשרויות הצבעה בסקר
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
                    className="flex-1 h-9 px-3 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
                  />
                  {pollOptions.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions((prev) => prev.filter((_, i) => i !== idx))}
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
                  className="text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white inline-flex items-center gap-1 pt-0.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>הוסף אפשרות נוספת</span>
                </button>
              )}
            </div>
          )}

          {/* Tucked Secondary Options (Category, City, Price/Venue, Identity, Drafts, Polish) */}
          {!isDatingMode && moreOptionsOpen && (
            <div className="pt-3 border-t border-neutral-200/70 dark:border-white/10 space-y-3">
              {/* Category + City + Optional Price */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label={cfg.categoryLabelHe}
                  className="flex-1 min-w-[130px] h-9 px-3 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                >
                  {cfg.categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                {cfg.showPriceField && (
                  <input
                    type="number"
                    min={0}
                    value={priceStr}
                    onChange={(e) => setPriceStr(e.target.value)}
                    placeholder={cfg.priceLabelHe || 'מחיר (₪)'}
                    className="w-28 h-9 px-3 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] text-xs font-mono tabular-nums text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  />
                )}

                {cfg.showCityField && (
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    aria-label="עיר"
                    className="w-36 h-9 px-3 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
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
                    className="w-full h-9 ps-9 pe-3 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  />
                </div>
              )}

              {/* Compact Inline Identity Segmented Switch */}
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
                  className="w-full h-9 px-3 rounded-xl bg-neutral-100/90 dark:bg-[#2c2c2e] text-xs text-neutral-900 dark:text-neutral-100"
                >
                  <option value="">הפרופיל האישי שלי</option>
                  {activePersonas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.displayName} ({p.badgeLabel})
                    </option>
                  ))}
                </select>
              )}

              {/* Subtle Writing Helpers + Drafts Row */}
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
                      className="h-7 px-2.5 rounded-full bg-neutral-100 dark:bg-white/[0.08] hover:bg-neutral-200/80 dark:hover:bg-white/15 text-neutral-700 dark:text-neutral-200 font-medium inline-flex items-center gap-1 transition-all duration-150 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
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
            <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{errorMsg}</p>
          )}

          <div className="pt-1">
            {!currentUid ? (
              <div className="flex flex-col sm:flex-row gap-2">
                {!isDatingMode && (
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    className="sm:w-40 h-11 rounded-xl bg-neutral-100 dark:bg-white/[0.08] hover:bg-neutral-200/80 dark:hover:bg-white/15 text-neutral-900 dark:text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.98] cursor-pointer"
                  >
                    <Bookmark className="w-4 h-4" />
                    <span>שמור טיוטה</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="flex-1 h-11 rounded-xl theme-accent-btn text-sm font-bold transition-all duration-150 active:scale-[0.98] cursor-pointer"
                >
                  התחבר כדי לפרסם בקהילה
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl theme-accent-btn disabled:opacity-45 text-sm font-bold inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'מפרסם...' : cfg.submitLabelHe}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
