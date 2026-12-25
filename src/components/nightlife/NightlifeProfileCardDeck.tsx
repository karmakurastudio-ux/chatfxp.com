import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Disc3,
  Globe,
  MapPin,
  MessageCircle,
  Mic,
  Music2,
  Pause,
  Play,
  SlidersHorizontal,
  Square,
  Trash2,
  Wine,
  X,
} from 'lucide-react';
import {
  NIGHTLIFE_ANTHEM_TRACKS,
  NIGHTLIFE_MOODS,
  NIGHTLIFE_VIBE_TAGS,
  SEED_TONIGHT_PROFILES,
  type NightlifeProfileCardData,
} from '../../data/globalNightlifeGuides';
import { useLocationContext } from '../../contexts/LocationContext';
import type { PublicProfile } from '../../types/portal';
import { FM_1075_MEGAMIX_ITEM, requestExternalLineupPlayback } from '../../utils/megamixLineup';
import { parseZeroApiMediaUrl, requestDockPlayback } from '../../utils/zeroApiMedia';
import { GlobalLocationPicker } from '../GlobalLocationPicker';
import { UserAvatar } from '../PortalLogo';

const MY_NIGHTLIFE_CARD_KEY = 'chatfxp_my_nightlife_card_v1';
const NIGHTLIFE_CHEERS_KEY = 'chatfxp_nightlife_cheers_v1';

export interface MyNightlifeCardPrefs {
  moodId: string;
  vibeTags: string[];
  anthemTrackId: string;
  customTrackLabel: string;
  voiceIntroText: string;
  voiceDurationLabel: string;
  voiceAudioDataUrl?: string;
  checkedInVenue: string;
  checkedInCity: string;
  cityOverride: string;
  countryOverride: string;
}

export function loadMyNightlifeCardPrefs(fallbackCity: string, fallbackCountry: string): MyNightlifeCardPrefs {
  const defaults: MyNightlifeCardPrefs = {
    moodId: 'heading-out',
    vibeTags: ['רופטופ ונוף', 'קוקטיילים', 'טכנו ודיפ האוס'],
    anthemTrackId: 'anthem-1075-megamix',
    customTrackLabel: '',
    voiceIntroText: `יוצא/ת לערב טוב ב-${fallbackCity || 'תל אביב-יפו'} — מי פנוי לדרינק או המלצה שווה?`,
    voiceDurationLabel: '0:05',
    checkedInVenue: '',
    checkedInCity: fallbackCity || 'תל אביב-יפו',
    cityOverride: fallbackCity || 'תל אביב-יפו',
    countryOverride: fallbackCountry || 'ישראל',
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(MY_NIGHTLIFE_CARD_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<MyNightlifeCardPrefs>;
    return {
      ...defaults,
      ...parsed,
      vibeTags: Array.isArray(parsed.vibeTags) && parsed.vibeTags.length > 0 ? parsed.vibeTags : defaults.vibeTags,
    };
  } catch {
    return defaults;
  }
}

export function saveMyNightlifeCardPrefs(next: MyNightlifeCardPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MY_NIGHTLIFE_CARD_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

function estimateVoiceDuration(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const secs = Math.max(3, Math.min(15, Math.round(words * 0.45) + 2));
  return `0:${String(secs).padStart(2, '0')}`;
}

interface NightlifeProfileCardDeckProps {
  currentUserProfile: PublicProfile | null;
  currentUserUid: string | null;
  myCardPrefs: MyNightlifeCardPrefs;
  onUpdateMyCard: (next: MyNightlifeCardPrefs) => void;
  onStartDirectChat?: (targetUid: string, targetName: string, prompt?: string) => void;
  onOpenProfilePeek?: (profile: PublicProfile) => void;
  onJumpToCityGuides: (cityName?: string) => void;
  onNotify: (msg: string) => void;
}

type ScopeFilter = 'my-city' | 'all' | 'israel' | 'abroad';

export default function NightlifeProfileCardDeck({
  currentUserProfile,
  currentUserUid,
  myCardPrefs,
  onUpdateMyCard,
  onStartDirectChat,
  onOpenProfilePeek,
  onJumpToCityGuides,
  onNotify,
}: NightlifeProfileCardDeckProps) {
  const { location, gpsBusy, selectLocationPreset, upgradeToBrowserGps } = useLocationContext();
  const [scope, setScope] = useState<ScopeFilter>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<MyNightlifeCardPrefs>(myCardPrefs);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [cheersMap, setCheersMap] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem(NIGHTLIFE_CHEERS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  // Strictly opt-in browser mic recording state
  const [recordingMic, setRecordingMic] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setDraft(myCardPrefs);
  }, [myCardPrefs]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        audioPlayerRef.current = null;
      }
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const stopVoicePlayback = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
      audioPlayerRef.current = null;
    }
    setPlayingVoiceId(null);
  };

  const handleToggleVoiceIntro = (card: NightlifeProfileCardData) => {
    if (playingVoiceId === card.id) {
      stopVoicePlayback();
      return;
    }
    stopVoicePlayback();
    setPlayingVoiceId(card.id);

    if (card.voiceAudioDataUrl) {
      const audio = new Audio(card.voiceAudioDataUrl);
      audioPlayerRef.current = audio;
      audio.onended = () => setPlayingVoiceId(null);
      audio.onerror = () => setPlayingVoiceId(null);
      void audio.play().catch(() => setPlayingVoiceId(null));
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const utter = new SpeechSynthesisUtterance(card.voiceIntroText);
        utter.lang = 'he-IL';
        utter.rate = 1.03;
        utter.onend = () => setPlayingVoiceId(null);
        utter.onerror = () => setPlayingVoiceId(null);
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Fall back to timed equalizer preview
      }
    }

    window.setTimeout(() => {
      setPlayingVoiceId((curr) => (curr === card.id ? null : curr));
    }, 3500);
  };

  const handlePlayAnthem = (trackId: string, customLabel?: string) => {
    const track =
      NIGHTLIFE_ANTHEM_TRACKS.find((t) => t.id === trackId) || NIGHTLIFE_ANTHEM_TRACKS[0];
    if (track.id === 'anthem-1075-megamix') {
      requestExternalLineupPlayback(FM_1075_MEGAMIX_ITEM);
      onNotify(`מתנגן בנגן המוזיקה: ${customLabel || track.title}`);
      return;
    }
    const parsed = parseZeroApiMediaUrl(track.mediaUrl);
    if (parsed) {
      requestDockPlayback({
        ...parsed,
        titleHe: customLabel || `${track.title} — ${track.artist}`,
      });
      onNotify(`מתנגן בנגן המוזיקה: ${customLabel || track.title}`);
      return;
    }
    requestExternalLineupPlayback(FM_1075_MEGAMIX_ITEM);
    onNotify(`מתנגן בנגן המוזיקה: ${customLabel || track.title}`);
  };

  const handleStartMicRecording = async () => {
    if (recordingMic) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      onNotify('הקלטת מיקרופון אינה נתמכת בדפדפן זה — אפשר להקליד פתיח קולי חופשי');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      mediaRecorderRef.current = recorder;
      setRecordingMic(true);
      setRecordingSeconds(0);

      const startedAt = Date.now();
      recordTimerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - startedAt) / 1000);
        setRecordingSeconds(secs);
        if (secs >= 12 && recorder.state !== 'inactive') {
          recorder.stop();
        }
      }, 250);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        if (recordTimerRef.current) {
          window.clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        setRecordingMic(false);
        const elapsed = Math.max(1, Math.min(12, Math.round((Date.now() - startedAt) / 1000)));
        const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : undefined;
          if (dataUrl) {
            setDraft((prev) => ({
              ...prev,
              voiceAudioDataUrl: dataUrl,
              voiceDurationLabel: `0:${String(elapsed).padStart(2, '0')}`,
            }));
            onNotify('הפתיח הקולי הוקלט בהצלחה — לחץ שמור לעדכון הכרטיס');
          }
        };
        reader.readAsDataURL(blob);
      };
      recorder.start();
    } catch {
      setRecordingMic(false);
      onNotify('לא אושרה גישה למיקרופון — ניתן לכתוב פתיח קולי טקסטואלי להשמעה');
    }
  };

  const myActiveCity = myCardPrefs.cityOverride || location.displayLabel || location.city || 'תל אביב-יפו';
  const myActiveCountry = myCardPrefs.countryOverride || location.country || 'ישראל';

  const myCard: NightlifeProfileCardData = useMemo(
    () => ({
      id: 'nl-prof-me',
      uid: currentUserUid || 'guest-pc',
      displayName: currentUserProfile?.displayName || 'הכרטיס שלך להערב',
      handle: currentUserProfile?.handle || 'you_tonight',
      avatarUrl: currentUserProfile?.avatarUrl || '',
      cityHe: myActiveCity,
      countryHe: myActiveCountry,
      isAbroad: myActiveCountry !== 'ישראל',
      moodId: myCardPrefs.moodId,
      vibeTags: myCardPrefs.vibeTags,
      anthemTrackId: myCardPrefs.anthemTrackId,
      customTrackLabel: myCardPrefs.customTrackLabel || undefined,
      voiceIntroText: myCardPrefs.voiceIntroText,
      voiceDurationLabel: myCardPrefs.voiceDurationLabel || estimateVoiceDuration(myCardPrefs.voiceIntroText),
      voiceAudioDataUrl: myCardPrefs.voiceAudioDataUrl,
      checkedInVenue: myCardPrefs.checkedInVenue || undefined,
      checkedInCity: myCardPrefs.checkedInCity || myActiveCity,
      cheersCount: 12,
      isOnlineNow: true,
      isCurrentUser: true,
      profileRef: currentUserProfile || undefined,
    }),
    [currentUserProfile, currentUserUid, myActiveCity, myActiveCountry, myCardPrefs],
  );

  const visibleCrowd = useMemo(() => {
    const activeCityNorm = myActiveCity.split('-')[0].trim().toLowerCase();
    return SEED_TONIGHT_PROFILES.filter((p) => {
      if (scope === 'my-city') {
        return (
          p.cityHe.toLowerCase().includes(activeCityNorm) ||
          activeCityNorm.includes(p.cityHe.split('-')[0].toLowerCase()) ||
          p.countryHe === myActiveCountry
        );
      }
      if (scope === 'israel') return !p.isAbroad;
      if (scope === 'abroad') return p.isAbroad;
      return true;
    });
  }, [scope, myActiveCity, myActiveCountry]);

  const toggleDraftVibe = (tag: string) => {
    setDraft((prev) => {
      const exists = prev.vibeTags.includes(tag);
      if (exists) {
        return prev.vibeTags.length > 1
          ? { ...prev, vibeTags: prev.vibeTags.filter((t) => t !== tag) }
          : prev;
      }
      if (prev.vibeTags.length >= 4) {
        onNotify('אפשר לבחור עד 4 תגיות וייב לכרטיס');
        return prev;
      }
      return { ...prev, vibeTags: [...prev.vibeTags, tag] };
    });
  };

  const handleSaveMyCard = () => {
    const cleanIntro =
      draft.voiceIntroText.trim() || `יוצא/ת לערב טוב ב-${draft.cityOverride || myActiveCity}!`;
    const next: MyNightlifeCardPrefs = {
      ...draft,
      voiceIntroText: cleanIntro,
      voiceDurationLabel: draft.voiceAudioDataUrl
        ? draft.voiceDurationLabel
        : estimateVoiceDuration(cleanIntro),
    };
    onUpdateMyCard(next);
    setEditorOpen(false);
    onNotify('כרטיס הבליין שלך עודכן וחי עכשיו בפיד הערב');
  };

  const handleToggleCheers = (card: NightlifeProfileCardData) => {
    setCheersMap((prev) => {
      const nextVal = !prev[card.id];
      const next = { ...prev, [card.id]: nextVal };
      try {
        window.localStorage.setItem(NIGHTLIFE_CHEERS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      if (nextVal) {
        onNotify(`הרמת כוסית ל-${card.displayName}`);
      }
      return next;
    });
  };

  const renderCard = (card: NightlifeProfileCardData) => {
    const mood = NIGHTLIFE_MOODS.find((m) => m.id === card.moodId) || NIGHTLIFE_MOODS[0];
    const anthem =
      NIGHTLIFE_ANTHEM_TRACKS.find((t) => t.id === card.anthemTrackId) || NIGHTLIFE_ANTHEM_TRACKS[0];
    const isPlayingVoice = playingVoiceId === card.id;
    const cheered = Boolean(cheersMap[card.id]);
    const totalCheers = card.cheersCount + (cheered ? 1 : 0);

    return (
      <article
        key={card.id}
        className={`rounded-2xl p-4 sm:p-5 transition-[transform,border-color] duration-150 flex flex-col justify-between gap-4 ${
          card.isCurrentUser
            ? 'bg-white dark:bg-[#0b1f19] border border-[var(--theme-accent)]/45 shadow-sm'
            : 'bg-white/95 dark:bg-[#0a1b16]/95 border border-slate-200/85 dark:border-[#1c392f] hover:border-[var(--theme-accent)]/40'
        }`}
      >
        <div className="space-y-3.5">
          {/* Header Row: Avatar + Identity + Clean Unboxed Location/Mood Metadata */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (card.isCurrentUser) {
                    setEditorOpen((v) => !v);
                    return;
                  }
                  if (onOpenProfilePeek) {
                    onOpenProfilePeek(
                      card.profileRef || {
                        uid: card.uid,
                        displayName: card.displayName,
                        handle: card.handle,
                        avatarUrl: card.avatarUrl,
                        bio: card.voiceIntroText,
                        city: card.cityHe,
                        topics: card.vibeTags,
                        flowers: card.cheersCount,
                        postsCount: 4,
                        isDiscoverable: true,
                        isOnline: card.isOnlineNow,
                      },
                    );
                  }
                }}
                className="shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)] rounded-full"
                aria-label={`פרופיל של ${card.displayName}`}
              >
                <UserAvatar
                  name={card.displayName}
                  src={card.avatarUrl}
                  size="lg"
                />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-[15px] font-bold text-slate-950 dark:text-white truncate">
                    {card.displayName}
                  </h3>
                  {card.isCurrentUser && (
                    <span
                      className="text-[11px] font-bold shrink-0"
                      style={{ color: 'var(--theme-accent-text)' }}
                    >
                      הכרטיס שלך
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                  <span>{card.cityHe}</span>
                  <span aria-hidden="true">·</span>
                  <span>{card.countryHe}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {mood.labelHe}
                  </span>
                </div>
              </div>
            </div>

            {card.isCurrentUser && (
              <button
                type="button"
                onClick={() => setEditorOpen((v) => !v)}
                className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 dark:bg-[#122b23] hover:bg-slate-200/80 dark:hover:bg-[#193b31] text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{editorOpen ? 'סגור עריכה' : 'ערוך כרטיס'}</span>
              </button>
            )}
          </div>

          {/* Unboxed Vibe Tags Line + Optional Live Check-In Line */}
          <div className="space-y-1 text-xs">
            <div className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {card.vibeTags.join(' · ')}
            </div>
            {card.checkedInVenue && (
              <button
                type="button"
                onClick={() => onJumpToCityGuides(card.checkedInCity || card.cityHe)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline cursor-pointer"
                style={{ color: 'var(--theme-accent-text)' }}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>צ׳ק-אין חי: {card.checkedInVenue}</span>
              </button>
            )}
          </div>

          {/* Interactive Voice Intro Bubble (0:05 ▶) */}
          <div className="rounded-xl bg-slate-50 dark:bg-[#0f261f] border border-slate-200/75 dark:border-[#1f3e34] p-3 space-y-2">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleToggleVoiceIntro(card)}
                aria-label={isPlayingVoice ? 'עצור פתיח קולי' : 'השמע פתיח קולי'}
                className="w-10 h-10 rounded-full theme-accent-btn flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
              >
                {isPlayingVoice ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 mr-0.5" />}
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>{card.voiceAudioDataUrl ? 'הודעה קולית מוקלטת' : 'פתיח קולי להערב'}</span>
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                    {card.voiceDurationLabel}
                  </span>
                </div>
                {/* Tactile Audio Waveform Bars */}
                <div className="mt-1.5 flex items-end gap-0.5 h-4" aria-hidden="true">
                  {[35, 70, 50, 90, 60, 85, 45, 75, 95, 55, 65, 80, 40, 70, 50, 85, 60, 45].map((h, i) => (
                    <span
                      key={i}
                      className={`flex-1 rounded-full transition-all duration-150 ${
                        isPlayingVoice ? 'animate-pulse' : ''
                      }`}
                      style={{
                        height: `${isPlayingVoice ? Math.max(25, ((h + i * 17) % 95)) : h}%`,
                        backgroundColor: isPlayingVoice
                          ? 'var(--theme-accent)'
                          : 'rgba(148, 163, 184, 0.45)',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              &ldquo;{card.voiceIntroText}&rdquo;
            </p>
          </div>

          {/* Signature Night Track Row (Plays inside the single-slot portal music dock) */}
          <button
            type="button"
            onClick={() => handlePlayAnthem(card.anthemTrackId, card.customTrackLabel)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-50/90 dark:bg-[#0e221c] hover:bg-slate-100 dark:hover:bg-[#153128] border border-slate-200/70 dark:border-[#1e3d33] flex items-center justify-between gap-2.5 text-right transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <Disc3 className="w-4 h-4 shrink-0" style={{ color: 'var(--theme-accent-text)' }} />
              <span className="min-w-0">
                <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                  {card.customTrackLabel || anthem.title}
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {anthem.artist} · {anthem.vibeHe} · <span className="font-mono tabular-nums">{anthem.bpm} BPM</span>
                </span>
              </span>
            </span>
            <span
              className="text-[11px] font-bold shrink-0 whitespace-nowrap"
              style={{ color: 'var(--theme-accent-text)' }}
            >
              נגן בנגן
            </span>
          </button>
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-slate-100 dark:border-[#19332b] flex items-center justify-between gap-2">
          {card.isCurrentUser ? (
            <>
              <button
                type="button"
                onClick={() => onJumpToCityGuides(card.cityHe)}
                className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 dark:bg-[#132c24] hover:bg-slate-200/80 dark:hover:bg-[#1b3c32] text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>בחר מקום לצ׳ק-אין</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorOpen((v) => !v)}
                className="min-h-[40px] px-4 rounded-xl theme-accent-btn text-xs font-bold whitespace-nowrap active:scale-[0.98] transition-transform cursor-pointer"
              >
                {editorOpen ? 'סגור עורך' : 'עדכן מוד ופתיח'}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleToggleCheers(card)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  cheered
                    ? 'theme-accent-btn'
                    : 'bg-slate-100 dark:bg-[#132c24] text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-[#1b3c32]'
                }`}
              >
                <Wine className="w-3.5 h-3.5" />
                <span>לחיים</span>
                <span className="font-mono tabular-nums">{totalCheers}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const invitePrompt = `היי ${card.displayName}! ראיתי את כרטיס הלילה שלך ב-${card.cityHe}${
                    card.checkedInVenue ? ` (${card.checkedInVenue})` : ''
                  } — מה התוכניות להערב?`;
                  if (onStartDirectChat) {
                    onStartDirectChat(card.uid, card.displayName, invitePrompt);
                  } else {
                    onNotify(`נשלחה הזמנה ל-${card.displayName}`);
                  }
                }}
                className="min-h-[40px] px-4 rounded-xl theme-accent-btn text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap active:scale-[0.98] transition-transform cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>הזמנה להערב</span>
              </button>
            </>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Section 1: User's Own Live Nightlife Profile Card + Fast Inline Customizer */}
      <div className={`grid grid-cols-1 ${editorOpen ? 'lg:grid-cols-12 items-start' : ''} gap-4`}>
        <div className={editorOpen ? 'lg:col-span-5' : ''}>{renderCard(myCard)}</div>

        {editorOpen && (
          <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#091b16] border border-slate-200 dark:border-[#1d3b31] p-4 sm:p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#173128]">
              <div>
                <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                  התאמה אישית של כרטיס הבליין שלך
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  בחר מוד, וייב, עיר בישראל או בעולם, שיר לילה ופתיח קולי
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="סגור עריכה"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#122b23] text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-[#193b31] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mood Selector */}
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                מה המוד שלך הערב?
              </span>
              <div className="flex flex-wrap gap-1.5">
                {NIGHTLIFE_MOODS.map((m) => {
                  const active = draft.moodId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, moodId: m.id }))}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'theme-accent-btn'
                          : 'bg-slate-100 dark:bg-[#122922] text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-[#19382e]'
                      }`}
                    >
                      {m.labelHe}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Global City Picker (Israel + Overseas like China/Europe/Americas) */}
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                איפה את/ה יוצא/ת הערב? (ישראל או חו״ל)
              </span>
              <GlobalLocationPicker
                value={draft.cityOverride}
                gpsBusy={gpsBusy}
                onRequestGps={() => {
                  void upgradeToBrowserGps().then((resolved) => {
                    if (resolved) {
                      setDraft((prev) => ({
                        ...prev,
                        cityOverride: resolved.displayLabel || resolved.city,
                        countryOverride: resolved.country || 'ישראל',
                      }));
                    }
                  });
                }}
                onChange={(cityName, preset) => {
                  if (preset) selectLocationPreset(preset);
                  setDraft((prev) => ({
                    ...prev,
                    cityOverride: cityName,
                    countryOverride: preset?.country || (cityName === 'ישראל' ? 'ישראל' : prev.countryOverride),
                  }));
                }}
              />
            </div>

            {/* Vibe Tags (up to 4) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800 dark:text-slate-200">תגיות וייב (עד 4)</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {draft.vibeTags.length}/4
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {NIGHTLIFE_VIBE_TAGS.map((tag) => {
                  const selected = draft.vibeTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleDraftVibe(tag)}
                      className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1 transition-colors cursor-pointer ${
                        selected
                          ? 'theme-accent-btn'
                          : 'bg-slate-100 dark:bg-[#122922] text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-[#19382e]'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                      <span>{tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Night Anthem Track */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  טראק או סט פתיחת ערב
                </label>
                <select
                  value={draft.anthemTrackId}
                  onChange={(e) => setDraft((prev) => ({ ...prev, anthemTrackId: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0e231d] border border-slate-200 dark:border-[#1f3e34] text-xs font-semibold text-slate-900 dark:text-white"
                >
                  {NIGHTLIFE_ANTHEM_TRACKS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  שם שיר אישי (אופציונלי)
                </label>
                <div className="relative">
                  <Music2 className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    maxLength={64}
                    value={draft.customTrackLabel}
                    onChange={(e) => setDraft((prev) => ({ ...prev, customTrackLabel: e.target.value }))}
                    placeholder="למשל: Fred again.. — Delilah"
                    className="w-full h-10 pr-8 pl-3 rounded-xl bg-slate-50 dark:bg-[#0e231d] border border-slate-200 dark:border-[#1f3e34] text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Voice Intro Text + Opt-In Mic Recorder */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  פתיח קולי להערב (טקסט להשמעה או הקלטה קצרה)
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleStartMicRecording()}
                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                      recordingMic
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 dark:bg-[#132c24] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1b3c32]'
                    }`}
                  >
                    {recordingMic ? <Square className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                    <span>
                      {recordingMic ? `עצור הקלטה (0:${String(recordingSeconds).padStart(2, '0')})` : 'הקלט קול אמיתי'}
                    </span>
                  </button>
                  {draft.voiceAudioDataUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, voiceAudioDataUrl: undefined }))}
                      aria-label="מחק הקלטה קולית"
                      className="min-h-[34px] px-2 rounded-lg bg-slate-100 dark:bg-[#132c24] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <textarea
                rows={2}
                maxLength={180}
                value={draft.voiceIntroText}
                onChange={(e) => setDraft((prev) => ({ ...prev, voiceIntroText: e.target.value }))}
                placeholder="למשל: היי! אני בשנגחאי הערב, מחפש חבר׳ה לדרינק על הבונד..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#0e231d] border border-slate-200 dark:border-[#1f3e34] text-xs text-slate-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent)]/40"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDraft(myCardPrefs);
                  setEditorOpen(false);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-[#132c24] text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                ביטול
              </button>
              <button
                type="button"
                onClick={handleSaveMyCard}
                className="min-h-[40px] px-5 rounded-xl theme-accent-btn text-xs font-bold active:scale-[0.98] transition-transform cursor-pointer"
              >
                שמור והפעל להערב
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Section 2: Filter Bar for Tonight's Crowd (Israel + Overseas Hebrew Speakers) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div>
          <h2 className="text-base font-bold text-slate-950 dark:text-white">
            מי יוצא הערב — בישראל ובעולם
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            האזן לפתיח קולי, נגן את הטראק שלהם ושלח הזמנה מהירה לדרינק
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-[#0c201a] border border-slate-200/70 dark:border-[#1a362d] overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: 'כולם' },
              { id: 'my-city', label: `האזור שלי (${myActiveCity.split('-')[0]})` },
              { id: 'israel', label: 'ישראל' },
              { id: 'abroad', label: 'ישראלים בחו״ל' },
            ] as const
          ).map((tab) => {
            const active = scope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScope(tab.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'theme-accent-btn shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 3: Responsive 2-Column Crowd Cards Grid */}
      {visibleCrowd.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0a1b16] border border-slate-200 dark:border-[#1c392f] p-8 text-center space-y-3">
          <Globe className="w-8 h-8 mx-auto text-slate-400" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              את/ה הראשון/ה שפותח/ת את הערב ב-{myActiveCity}!
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              עדכן את כרטיס הבליין שלך או עבור לצפות בישראלים שיוצאים הערב בכל העולם.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setScope('all')}
              className="min-h-[40px] px-4 rounded-xl theme-accent-btn text-xs font-bold cursor-pointer"
            >
              הצג את כל היוצאים הערב
            </button>
            <button
              type="button"
              onClick={() => onJumpToCityGuides(myActiveCity)}
              className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-[#132c24] text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              פתח מדריכי ערים
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleCrowd.map((card) => renderCard(card))}
        </div>
      )}
    </div>
  );
}
