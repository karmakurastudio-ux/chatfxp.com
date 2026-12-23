import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Link2, Send, Sparkles, VenetianMask, X } from 'lucide-react';
import {
  ISRAEL_CITIES,
  VALIDATION_LIMITS,
  type PostSubsiteId,
  type SystemPersona,
} from '../types/portal';
import type { UniversalSectionSpec } from '../config/sectionRegistry';
import type { PersonaAliasState } from './UniversalSectionEngine';
import type { SpeechLang } from '../utils/webSpeech';
import { parseZeroApiMediaUrl } from '../utils/zeroApiMedia';
import { resolveLocalImageSrc } from '../utils/richContent';
import { extractFirstHttpUrl, uploadPhotoToR2 } from '../services/mediaAndLinkService';
import { RichLinkPreviewCard } from './RichLinkPreviewCard';
import { VoiceMicButton } from './SpeechControls';

export interface UnifiedComposerSubmission {
  subsite: PostSubsiteId;
  title: string;
  body: string;
  category: string;
  city?: string;
  priceIls?: number;
  mediaUrl?: string;
  imageUrl?: string;
  personaOverride?: {
    displayName: string;
    handle: string;
    avatarUrl: string;
    badgeLabel: string;
  };
}

interface UnifiedQuickComposerProps {
  open: boolean;
  section: UniversalSectionSpec;
  currentUid: string | null;
  detectedCity: string;
  personaAlias: PersonaAliasState;
  onChangePersonaAlias: (next: PersonaAliasState) => void;
  canUseEditorialPersonas: boolean;
  systemPersonas: SystemPersona[];
  onClose: () => void;
  onRequireLogin: () => void;
  onSubmitPost: (payload: UnifiedComposerSubmission) => Promise<void>;
}

/**
 * View (d): Unified Quick Composer (+)
 * Clean mobile bottom sheet (and centered modal on desktop) that adapts its fields
 * automatically to the current section in the Section Registry, with built-in zero-API
 * Speech-to-Text (Voice Write) and automatic Spotify/YouTube link preview.
 */
export function UnifiedQuickComposer({
  open,
  section,
  currentUid,
  detectedCity,
  personaAlias,
  onChangePersonaAlias,
  canUseEditorialPersonas,
  systemPersonas,
  onClose,
  onRequireLogin,
  onSubmitPost,
}: UnifiedQuickComposerProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<string>(section.composer.categories[0] || 'כללי');
  const [mediaUrl, setMediaUrl] = useState('');
  const [photoToken, setPhotoToken] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [city, setCity] = useState(detectedCity || 'תל אביב-יפו');
  const [priceStr, setPriceStr] = useState('');
  const [speechLang, setSpeechLang] = useState<SpeechLang>('he-IL');
  const [interimText, setInterimText] = useState('');
  const [selectedEditorialId, setSelectedEditorialId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setCategory(section.composer.categories[0] || 'כללי');
  }, [section]);

  useEffect(() => {
    if (detectedCity) setCity(detectedCity);
  }, [detectedCity]);

  if (!open) return null;

  const parsedMedia = mediaUrl.trim() ? parseZeroApiMediaUrl(mediaUrl.trim()) : null;
  const detectedLinkUrl = !parsedMedia ? extractFirstHttpUrl(mediaUrl.trim() || body) : null;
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
      setErrorMsg(err instanceof Error ? err.message : 'העלאת התמונה נכשלה.');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireLogin();
      return;
    }

    const cleanTitle = title.trim().slice(0, VALIDATION_LIMITS.titleMax);
    const cleanMedia = mediaUrl.trim();
    const combinedBody = [body.trim(), cleanMedia]
      .filter(Boolean)
      .join('\n\n')
      .slice(0, VALIDATION_LIMITS.bodyMax);

    if (!cleanTitle || !combinedBody) {
      setErrorMsg('נא למלא כותרת ותוכן לפני הפרסום.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      let personaOverride: UnifiedComposerSubmission['personaOverride'];

      if (canUseEditorialPersonas && selectedEditorialId) {
        const chosen = activePersonas.find((p) => p.id === selectedEditorialId);
        if (chosen) {
          personaOverride = {
            displayName: chosen.displayName,
            handle: chosen.handle,
            avatarUrl: chosen.avatarUrl,
            badgeLabel: chosen.badgeLabel,
          };
        }
      } else if (personaAlias.enabled) {
        const aliasName = (personaAlias.aliasName || 'צל_לילי_42').trim().slice(0, 28);
        personaOverride = {
          displayName: aliasName,
          handle: `@${aliasName.replace(/\s+/g, '_').toLowerCase().slice(0, 18) || 'alias'}`,
          avatarUrl: `https://api.dicebear.com/9.x/glass/svg?seed=${encodeURIComponent(aliasName)}`,
          badgeLabel: 'כינוי אנונימי',
        };
      }

      const parsedPrice = priceStr.trim() ? Math.max(0, Math.round(Number(priceStr))) : undefined;

      await onSubmitPost({
        subsite: section.writeSubsite,
        title: cleanTitle,
        body: combinedBody,
        category,
        city: section.composer.showCityField ? city : undefined,
        priceIls:
          section.composer.showPriceField && Number.isFinite(parsedPrice)
            ? parsedPrice
            : undefined,
        mediaUrl: cleanMedia || undefined,
        imageUrl: photoToken || undefined,
        personaOverride,
      });

      setTitle('');
      setBody('');
      setMediaUrl('');
      setPhotoToken('');
      setPriceStr('');
      setInterimText('');
      onClose();
    } catch {
      setErrorMsg('הפרסום נכשל זמנית — נסה שוב.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={`פרסום חדש במתחם ${section.labelHe}`}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl max-h-[90dvh] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0f172a] border-t sm:border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Mobile Grab Handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="px-4 py-2.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <section.icon className="w-4 h-4 text-slate-700 dark:text-slate-300 shrink-0" />
            <span className="text-sm font-bold text-slate-950 dark:text-white truncate">
              חדש ב{section.labelHe}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="h-9 w-9 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* Universal Main Username vs Anonymous Alt-Nickname Switcher */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#f4f8f5] dark:bg-slate-900 border border-[#dce7df] dark:border-slate-800">
            <div className="flex items-center gap-2 min-w-0 text-xs">
              <VenetianMask className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
              <span className="text-slate-700 dark:text-slate-200 truncate">
                {personaAlias.enabled
                  ? `כינוי אנונימי (${personaAlias.aliasName || 'צל_לילי_42'})`
                  : 'פרסום בשם המשתמש הראשי'}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                onChangePersonaAlias({
                  enabled: !personaAlias.enabled,
                  aliasName: personaAlias.aliasName || 'צל_לילי_42',
                })
              }
              className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                personaAlias.enabled
                  ? 'bg-[#0f5e43] text-white'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {personaAlias.enabled ? 'אנונימי פעיל' : 'החלף לאנונימי'}
            </button>
          </div>

          {/* Founder / System Editorial Alter-User Picker */}
          {canUseEditorialPersonas && activePersonas.length > 0 && (
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-slate-500 shrink-0" />
              <select
                value={selectedEditorialId}
                onChange={(e) => setSelectedEditorialId(e.target.value)}
                aria-label="פרסם בתור דמות מערכת"
                className="flex-1 h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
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

          {/* Title */}
          <input
            type="text"
            maxLength={VALIDATION_LIMITS.titleMax}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={section.composer.titlePlaceholderHe}
            className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-400/40"
          />

          {/* Genre / Category Row (+ optional Price & City) */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label={section.composer.categoryLabelHe}
              className="flex-1 min-w-[130px] h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100"
            >
              {section.composer.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {section.composer.showPriceField && (
              <input
                type="number"
                min={0}
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                placeholder="מחיר (₪)"
                className="w-28 h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            )}

            {section.composer.showCityField && (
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

          {/* Body Textarea with Integrated Zero-API Voice Write (STT) */}
          <div className="relative">
            <textarea
              rows={section.isLiteraryStage ? 7 : 5}
              maxLength={VALIDATION_LIMITS.bodyMax}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={section.composer.bodyPlaceholderHe}
              className={`w-full p-3.5 pb-12 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm leading-relaxed text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-400/40 resize-none ${
                section.isRetroDos ? 'font-mono' : ''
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
                  setBody((prev) => `${prev ? `${prev}${prev.endsWith('\n') ? '' : ' '}` : ''}${chunk}`)
                }
                onInterimChange={setInterimText}
              />
            </div>
          </div>

          {/* Photo Upload (/api/upload + local preview) & Shared URL OpenGraph Link Preview */}
          <div className="space-y-2">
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
                className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0f5e43] inline-flex items-center gap-1.5"
              >
                <ImagePlus className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400" />
                <span>{uploadingPhoto ? 'מעלה תמונה...' : 'צרף תמונה'}</span>
              </button>

              <div className="relative flex-1 min-w-[180px] flex items-center">
                <Link2 className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
                <input
                  type="url"
                  dir="ltr"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder={section.composer.mediaPlaceholderHe || 'הדבק קישור לתצוגה מקדימה (URL / YouTube / Spotify)...'}
                  className="w-full h-9 pr-9 pl-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {previewPhotoSrc && (
              <div className="relative inline-block rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                <img
                  src={previewPhotoSrc}
                  alt="תמונה מצורפת לפוסט"
                  referrerPolicy="no-referrer"
                  className="h-28 w-auto object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPhotoToken('')}
                  aria-label="הסר תמונה"
                  className="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-slate-950/80 text-white flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {parsedMedia ? (
              <p className="text-[11px] text-slate-600 dark:text-slate-300 px-1">
                זוהה אוטומטית: {parsedMedia.provider === 'spotify' ? 'Spotify' : 'YouTube'} ·{' '}
                {parsedMedia.titleHe}
              </p>
            ) : detectedLinkUrl ? (
              <RichLinkPreviewCard
                url={detectedLinkUrl}
                compact
                onDismiss={mediaUrl ? () => setMediaUrl('') : undefined}
              />
            ) : null}
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{errorMsg}</p>
          )}

          {/* Sticky Submit Row */}
          <div className="pt-1 flex items-center justify-between gap-2">
            {!currentUid ? (
              <button
                type="button"
                onClick={onRequireLogin}
                className="w-full h-11 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold"
              >
                התחבר עם Google כדי לפרסם
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting || !title.trim() || !body.trim()}
                className="w-full h-11 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 disabled:opacity-45 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-opacity"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'מפרסם...' : 'פרסם עכשיו'}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
