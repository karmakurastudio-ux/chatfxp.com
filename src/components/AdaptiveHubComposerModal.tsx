import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BarChart2,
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
 * Shared Create Post sheet/modal whose fields adapt automatically to the active subdomain:
 * - Ask / Q&A: Question + Poll builder (2-4 options) + Anonymous toggle
 * - Nightlife: Event/Party + Venue/Club + Entry price + City + DJ set embed + 18+ Alias
 * - Dating / Shlish / Babylee: Quick Match Profile & Icebreaker publisher
 * - Poems / Stage: Literary verse/manuscript editor + soundtrack embed + Anonymous
 * - Boards / Marketplace / Jobs / Partners / Hardware: Price/Budget + City + Category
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
  const [draftsBarOpen, setDraftsBarOpen] = useState(false);
  const [draftFeedback, setDraftFeedback] = useState('');
  const [aiAssistBusy, setAiAssistBusy] = useState(false);
  const [aiAssistNote, setAiAssistNote] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setSavedDrafts(loadSavedDrafts());
    setDraftFeedback('');
    setCategory(hub.composer.categories[0] || 'כללי');
    setPollEnabled(hub.id === 'ask');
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
  }, [hub, currentProfile, detectedCity, open, initialPrefill]);

  if (!open) return null;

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
    mediaInputRef.current?.focus();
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

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={cfg.actionTitleHe}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl max-h-[90dvh] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-950 border-t sm:border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
              <HubIcon className="w-4 h-4 text-slate-800 dark:text-slate-200" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-950 dark:text-white truncate">
                {cfg.actionTitleHe}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {hub.labelHe} · {hub.subtitleHe}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="min-w-[44px] min-h-[44px] -ml-1 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Compact Personal Drafts Switcher */}
        {!isDatingMode && (
          <div className="px-4 py-2 bg-[#f6f4ee] dark:bg-[#0d1f19] border-b border-slate-200/70 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setDraftsBarOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:text-[#0f5e43] dark:hover:text-emerald-300 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>טיוטות שמורות ({savedDrafts.length})</span>
                {activeDraftId && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-[#0f5e43] dark:text-emerald-200 text-[10px]">
                    פתוחה
                  </span>
                )}
              </button>

              <div className="flex items-center gap-2">
                {draftFeedback && (
                  <span className="text-[11px] font-semibold text-[#0f5e43] dark:text-emerald-300">
                    {draftFeedback}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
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
                    setDraftFeedback('נשמר בטיוטות!');
                    window.setTimeout(() => setDraftFeedback(''), 2000);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-[11px] font-semibold text-slate-800 dark:text-slate-100 hover:border-emerald-400 cursor-pointer"
                >
                  <Bookmark className="w-3 h-3" />
                  <span>שמור טיוטה</span>
                </button>
              </div>
            </div>

            {draftsBarOpen && (
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pt-0.5">
                {savedDrafts.length === 0 ? (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    אין עדיין טיוטות שמורות — שמור רעיון כדי לחזור אליו בכל רגע.
                  </p>
                ) : (
                  savedDrafts.map((d) => (
                    <div
                      key={d.id}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] border ${
                        activeDraftId === d.id
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-[#0f5e43] dark:text-emerald-200 font-bold'
                          : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setTitle(d.title);
                          setBody(d.body);
                          setCategory(d.category || hub.composer.categories[0] || 'כללי');
                          setCity(d.city || detectedCity || 'תל אביב-יפו');
                          setPriceStr(d.priceStr || '');
                          setMediaUrl(d.mediaUrl || '');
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
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* Adaptive Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* Universal Identity Switcher: Main Username vs Anonymous Alt-Nickname */}
          {!isDatingMode && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#f4f8f5] dark:bg-[#0e241d] border border-[#dce7df] dark:border-[#1d3b30]">
              <div className="flex items-center gap-2 min-w-0 text-xs">
                <VenetianMask className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                <span className="text-slate-700 dark:text-slate-200 truncate">
                  {personaAlias.enabled
                    ? `מפרסם בכינוי האנונימי: ${personaAlias.aliasName || 'צל_לילי_42'}`
                    : `מפרסם בשם המשתמש: ${currentProfile?.displayName || 'הפרופיל הראשי'}`}
                </span>
              </div>
              <div className="inline-flex items-center gap-1 bg-white dark:bg-[#081712] p-0.5 rounded-lg border border-[#d6e4db] dark:border-[#1e3d32]">
                <button
                  type="button"
                  onClick={() =>
                    onChangePersonaAlias({
                      enabled: false,
                      aliasName: personaAlias.aliasName || 'צל_לילי_42',
                    })
                  }
                  className={`h-7 px-2.5 rounded-md text-[11px] font-bold transition-colors ${
                    !personaAlias.enabled
                      ? 'bg-[#0f5e43] text-white'
                      : 'text-slate-600 dark:text-slate-300'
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
                  className={`h-7 px-2.5 rounded-md text-[11px] font-bold transition-colors ${
                    personaAlias.enabled
                      ? 'bg-[#0f5e43] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  כינוי אנונימי
                </button>
              </div>
            </div>
          )}

          {/* Editorial System Persona Selector */}
          {!isDatingMode && canUseEditorialPersonas && activePersonas.length > 0 && (
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-slate-500 shrink-0" />
              <select
                value={selectedEditorialId}
                onChange={(e) => setSelectedEditorialId(e.target.value)}
                aria-label="פרסם בתור דמות מערכת"
                className="flex-1 h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="">הפרופיל האישי שלי</option>
                {activePersonas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.displayName} ({p.badgeLabel})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Dating Profile Specific Fields */}
          {isDatingMode ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  מה מחפש/ת?
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={datingLookingFor}
                  onChange={(e) => setDatingLookingFor(e.target.value)}
                  placeholder="קשר רציני, חברים לטיולים, דייטים..."
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-950 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    גיל (18+)
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={99}
                    value={datingAge}
                    onChange={(e) => setDatingAge(e.target.value)}
                    placeholder="18+"
                    className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    עיר
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-11 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-950 dark:text-white"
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
            <>
              {/* Title Input */}
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.titleMax}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={cfg.titlePlaceholderHe}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-400/40"
              />

              {/* Nightlife Venue / Club Field */}
              {cfg.showVenueField && (
                <div className="relative flex items-center">
                  <MapPin className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
                  <input
                    type="text"
                    maxLength={80}
                    value={venueName}
                    onChange={(e) => setVenueName(e.target.value)}
                    placeholder={cfg.venuePlaceholderHe}
                    className="w-full h-10 pr-9 pl-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
              )}

              {/* Category + Optional Price + Optional City */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label={cfg.categoryLabelHe}
                  className="flex-1 min-w-[140px] h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100"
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
                    className="w-32 h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                  />
                )}

                {cfg.showCityField && (
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    aria-label="עיר"
                    className="w-36 h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {ISRAEL_CITIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </>
          )}

          {/* Body / Verse / Bio Textarea with Voice Mic */}
          <div className="relative">
            <textarea
              rows={cfg.isVerseEditor ? 7 : 5}
              maxLength={isDatingMode ? VALIDATION_LIMITS.bioMax : VALIDATION_LIMITS.bodyMax}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={cfg.bodyPlaceholderHe}
              className={`w-full p-3.5 pb-12 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm leading-relaxed text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-400/40 resize-none ${
                cfg.isVerseEditor ? 'font-serif text-[15px] leading-loose' : ''
              }`}
            />
            <div className="absolute bottom-2.5 left-2.5 right-3 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {interimText ? `מאזין: ${interimText}...` : 'לחץ על המיקרופון להכתבה קולית'}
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

          {/* Non-blocking writing assistant hooks (Worker-ready with safe local fallback) */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { mode: 'starter' as const, label: 'פתיחה חכמה' },
                  { mode: 'polish' as const, label: 'לטש ניסוח' },
                  { mode: 'shorter' as const, label: 'קצר טקסט' },
                ] as const
              ).map((action) => (
                <button
                  key={action.mode}
                  type="button"
                  disabled={aiAssistBusy}
                  onClick={async () => {
                    setAiAssistBusy(true);
                    setAiAssistNote('');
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
                      setAiAssistNote(
                        res.source === 'worker'
                          ? 'עודכן בעזרת עוזר הכתיבה'
                          : 'הוחלה הצעת ניסוח מקומית',
                      );
                    } finally {
                      setAiAssistBusy(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#f3f7f4] dark:bg-[#0f241d] hover:bg-emerald-100/70 dark:hover:bg-emerald-950/60 border border-[#dce7df] dark:border-[#1d3b30] text-[#0f5e43] dark:text-emerald-300 font-semibold transition-colors disabled:opacity-60"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
            {aiAssistNote && (
              <span className="text-slate-500 dark:text-slate-400">{aiAssistNote}</span>
            )}
          </div>

          {/* Ask / Forum Community Poll Builder */}
          {!isDatingMode && cfg.showPollFields && (
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <BarChart2 className="w-4 h-4 text-slate-500" />
                  <span>הוסף סקר הצבעה קהילתי</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPollEnabled((v) => !v)}
                  className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold ${
                    pollEnabled
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {pollEnabled ? 'פעיל' : 'הוסף סקר'}
                </button>
              </div>

              {pollEnabled && (
                <div className="space-y-1.5 pt-1">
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
                        className="flex-1 h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100"
                      />
                      {pollOptions.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPollOptions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="הסר אפשרות"
                          className="h-9 w-9 rounded-lg text-slate-400 hover:text-rose-500 flex items-center justify-center"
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
                      className="text-xs font-medium text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 pt-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>הוסף אפשרות נוספת</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Frictionless 1-Tap Photo Upload & Video/Song Paste (Youth Creator Friendly) */}
          {!isDatingMode && (
            <div className="space-y-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handlePhotoPicked(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 transition-colors"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>{uploadingPhoto ? 'מעלה תמונה...' : 'העלה תמונה'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handlePasteMediaFromClipboard()}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 transition-colors"
                >
                  <ClipboardPaste className="w-4 h-4" />
                  <span>הדבק וידאו / שיר</span>
                </button>
              </div>

              {/* Uploaded Photo Live Preview */}
              {previewPhotoSrc && (
                <div className="relative inline-block rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 max-h-40">
                  <img
                    src={previewPhotoSrc}
                    alt="תמונה מצורפת"
                    referrerPolicy="no-referrer"
                    className="h-32 w-auto object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setPhotoToken('')}
                    aria-label="הסר תמונה"
                    className="absolute top-1.5 left-1.5 w-7 h-7 rounded-full bg-slate-950/80 text-white flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Quick 1-Tap Music & Megamix Starters when sharing music */}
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
                      className="h-7 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-[#0f5e43] dark:text-emerald-300 text-[11px] font-bold hover:opacity-90 transition-opacity"
                    >
                      + {preset.labelHe}
                    </button>
                  ))}
                </div>
              )}

              {/* Paste YouTube / Spotify Link Input */}
              <div className="relative flex items-center">
                <Video className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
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
                  placeholder={cfg.mediaPlaceholderHe || 'הדבק קישור YouTube / Shorts או Spotify...'}
                  className="w-full h-10 pr-9 pl-9 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-slate-100"
                />
                {mediaUrl && (
                  <button
                    type="button"
                    onClick={() => setMediaUrl('')}
                    aria-label="נקה קישור"
                    className="absolute left-2 w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {parsedMedia ? (
                <div className="flex items-center gap-3 p-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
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
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {parsedMedia.kindLabelHe} · מוכן לניגון בפוסט
                    </div>
                    <div dir="ltr" className="text-[11px] font-mono text-slate-500 truncate text-right">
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

          {/* Anonymous Toggle */}
          {!isDatingMode && cfg.showAnonymousToggle && (
            <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 cursor-pointer">
              <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                <EyeOff className="w-4 h-4 text-slate-500" />
                <span>פרסם באנונימיות</span>
              </div>
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="w-4 h-4 accent-slate-900 dark:accent-white"
              />
            </label>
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
                    onClick={() => {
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
                      setDraftFeedback('נשמר! התחבר לפרסום');
                      setDraftsBarOpen(true);
                    }}
                    className="sm:w-40 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Bookmark className="w-4 h-4" />
                    <span>שמור טיוטה מקומית</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="flex-1 h-12 rounded-xl theme-accent-btn text-sm font-bold cursor-pointer"
                >
                  התחבר כדי לפרסם בקהילה
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 disabled:opacity-45 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'שומר...' : cfg.submitLabelHe}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
