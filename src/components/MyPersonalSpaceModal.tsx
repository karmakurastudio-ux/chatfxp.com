import { useEffect, useState } from 'react';
import { ResilientYouTubeEmbed } from './ResilientYouTubeEmbed';
import { claimMediaFocus, subscribeMediaFocus } from '../utils/zeroApiMedia';
import {
  Check,
  Flame,
  Headphones,
  Heart,
  MapPin,
  Music2,
  Play,
  Plus,
  Sparkles,
  Trash2,
  User,
  Video,
  X,
} from 'lucide-react';
import {
  CURATED_PERSONAL_MUSIC,
  CURATED_PERSONAL_VIDEOS,
  HOBBY_TILES,
  PET_TILES,
  SELF_AVATAR_PRESETS,
  extractYouTubeVideoId,
  type PersonalMusicItem,
  type PersonalSpaceData,
  type PersonalVideoItem,
} from '../data/ageAndPersonalSpace';
import {
  ENRICHED_AVATARS,
  ILLUSTRATED_AVATARS,
  ISRAEL_CITIES,
  type MemberGender,
  type PublicProfile,
} from '../types/portal';
import { UserAvatar } from './PortalLogo';

interface MyPersonalSpaceModalProps {
  open: boolean;
  initialTab?: 'avatar' | 'music' | 'videos' | 'hobbies';
  profile: PublicProfile | null;
  googlePhotoUrl: string | null;
  detectedCity: string;
  personalSpace: PersonalSpaceData;
  streakDays: number;
  karmaPoints: number;
  onClose: () => void;
  onSavePersonalSpace: (
    nextSpace: PersonalSpaceData,
    profilePatch?: { avatarUrl?: string; city?: string; moodStatus?: string; gender?: MemberGender },
  ) => void;
  onPlayMusicUrl: (url: string, title: string) => void;
  onOpenFullProfileSettings: () => void;
  onRequestAuth: () => void;
}

const MOOD_PRESETS = [
  'זמין לשיחה וטיפים',
  'מתכנן טיול לחו״ל ✈️',
  'עובד אונליין עם מוזיקה 🎧',
  'לומד ומתרכז 📚',
  'מחפש חברים מהמחזור 🎓',
  'במצב רוח טוב 🔥',
];

const TOP_CITY_PICKS = ['תל אביב-יפו', 'פתח תקווה', 'ירושלים', 'חיפה', 'ראשון לציון', 'באר שבע'];

export function MyPersonalSpaceModal({
  open,
  initialTab = 'avatar',
  profile,
  googlePhotoUrl,
  detectedCity,
  personalSpace,
  streakDays,
  karmaPoints,
  onClose,
  onSavePersonalSpace,
  onPlayMusicUrl,
  onOpenFullProfileSettings,
  onRequestAuth,
}: MyPersonalSpaceModalProps) {
  const [tab, setTab] = useState<'avatar' | 'music' | 'videos' | 'hobbies'>(initialTab);
  const [draft, setDraft] = useState<PersonalSpaceData>(personalSpace);
  const [selectedAvatar, setSelectedAvatar] = useState<string>(
    profile?.avatarUrl || googlePhotoUrl || SELF_AVATAR_PRESETS[0].dataUrl,
  );
  const [selectedCity, setSelectedCity] = useState<string>(profile?.city || detectedCity || 'תל אביב-יפו');
  const [selectedGender, setSelectedGender] = useState<MemberGender>(profile?.gender || 'unspecified');
  const [musicTitleInput, setMusicTitleInput] = useState('');
  const [musicUrlInput, setMusicUrlInput] = useState('');
  const [videoTitleInput, setVideoTitleInput] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [videoError, setVideoError] = useState('');

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setDraft(personalSpace);
    setSelectedAvatar(profile?.avatarUrl || googlePhotoUrl || SELF_AVATAR_PRESETS[0].dataUrl);
    setSelectedCity(profile?.city || detectedCity || 'תל אביב-יפו');
    setSelectedGender(profile?.gender || 'unspecified');
    setPlayingVideoId(null);
    setVideoError('');
  }, [open, initialTab, personalSpace, profile?.avatarUrl, profile?.city, profile?.gender, googlePhotoUrl, detectedCity]);

  useEffect(() => {
    return subscribeMediaFocus((detail) => {
      if (detail.ownerId !== 'cfxp_personal_space_yt' && detail.provider !== 'none') {
        setPlayingVideoId(null);
      }
    });
  }, []);

  if (!open) return null;

  const visibleHobbies = HOBBY_TILES;

  const toggleHobby = (id: string) => {
    setDraft((prev) => {
      const exists = prev.hobbies.includes(id);
      if (exists) {
        return { ...prev, hobbies: prev.hobbies.filter((h) => h !== id) };
      }
      if (prev.hobbies.length >= 8) return prev;
      return { ...prev, hobbies: [...prev.hobbies, id] };
    });
  };

  const togglePet = (id: string) => {
    setDraft((prev) => {
      const current = prev.pets || [];
      const exists = current.includes(id);
      if (exists) {
        return { ...prev, pets: current.filter((p) => p !== id) };
      }
      if (current.length >= 6) return prev;
      return { ...prev, pets: [...current, id] };
    });
  };

  const handleTogglePinnedMusic = (item: PersonalMusicItem) => {
    setDraft((prev) => {
      const exists = prev.pinnedMusic.some((m) => m.id === item.id);
      return {
        ...prev,
        pinnedMusic: exists
          ? prev.pinnedMusic.filter((m) => m.id !== item.id)
          : [item, ...prev.pinnedMusic].slice(0, 8),
      };
    });
  };

  const handleAddCustomMusic = () => {
    const cleanUrl = musicUrlInput.trim();
    if (!cleanUrl) return;
    const item: PersonalMusicItem = {
      id: `custom-m-${Date.now()}`,
      title: musicTitleInput.trim() || 'הפלייליסט שלי',
      subtitle: 'הוספה אישית',
      url: cleanUrl,
    };
    setDraft((prev) => ({
      ...prev,
      pinnedMusic: [item, ...prev.pinnedMusic].slice(0, 8),
    }));
    setMusicTitleInput('');
    setMusicUrlInput('');
  };

  const handleAddCustomVideo = () => {
    const ytId = extractYouTubeVideoId(videoUrlInput);
    if (!ytId) {
      setVideoError('הדבק קישור YouTube תקין (למשל youtu.be/...)');
      return;
    }
    setVideoError('');
    const item: PersonalVideoItem = {
      id: `custom-v-${Date.now()}`,
      title: videoTitleInput.trim() || 'סרטון מועדף שלי',
      youtubeId: ytId,
      tag: 'הסרטונים שלי',
    };
    setDraft((prev) => ({
      ...prev,
      pinnedVideos: [item, ...prev.pinnedVideos].slice(0, 8),
    }));
    setVideoTitleInput('');
    setVideoUrlInput('');
  };

  const handleTogglePinnedVideo = (item: PersonalVideoItem) => {
    setDraft((prev) => {
      const exists = prev.pinnedVideos.some((v) => v.youtubeId === item.youtubeId);
      return {
        ...prev,
        pinnedVideos: exists
          ? prev.pinnedVideos.filter((v) => v.youtubeId !== item.youtubeId)
          : [item, ...prev.pinnedVideos].slice(0, 8),
      };
    });
  };

  const handleSave = () => {
    onSavePersonalSpace(
      { ...draft, onboardingDone: true },
      {
        avatarUrl: selectedAvatar,
        city: selectedCity,
        moodStatus: draft.moodStatus,
        gender: selectedGender,
      },
    );
    onClose();
  };

  const nextLevelTarget = Math.max(100, Math.ceil((karmaPoints + 1) / 100) * 100);
  const levelProgressPct = Math.min(100, Math.round((karmaPoints / nextLevelTarget) * 100));

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="המרחב האישי שלי"
    >
      <div className="w-full max-w-2xl max-h-[90dvh] bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Clean Personal Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <UserAvatar
              src={selectedAvatar}
              name={profile?.displayName || 'אורח'}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                  המרחב של {profile?.displayName || 'אורח'}
                </h2>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs font-mono tabular-nums text-amber-600 dark:text-amber-400 inline-flex items-center gap-1 whitespace-nowrap">
                  <Flame className="w-3.5 h-3.5" />
                  {streakDays} ימים · {karmaPoints} קארמה
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="w-28 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 dark:bg-blue-400 rounded-full transition-all"
                    style={{ width: `${levelProgressPct}%` }}
                  />
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {karmaPoints}/{nextLevelTarget}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגור מרחב אישי"
            className="h-9 w-9 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4 Visual Mouse-First Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'avatar', label: 'אווטאר ופרופיל', icon: User },
              { id: 'hobbies', label: `תחביבים (${draft.hobbies.length})`, icon: Heart },
              { id: 'music', label: `מוזיקה (${draft.pinnedMusic.length})`, icon: Headphones },
              { id: 'videos', label: `וידאו (${draft.pinnedVideos.length})`, icon: Video },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'avatar' && (
            <div className="space-y-5">

              {/* 1-Click Gender Selector (Personalization & girls.chatfxp.com access) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    מגדר (לפרופיל והתאמת פלייליסטים ומתחם בנות)
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'male', label: 'גבר' },
                      { id: 'female', label: 'אישה' },
                      { id: 'other', label: 'אחר' },
                      { id: 'unspecified', label: 'לא משנה' },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGender(g.id)}
                      className={`h-8 rounded-xl border text-xs font-semibold transition-all ${
                        selectedGender === g.id
                          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 1-Click Self-Avatar Gallery */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  בחר אווטאר אישי בקליק
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
                  {googlePhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setSelectedAvatar(googlePhotoUrl)}
                      title="תמונת Google שלי"
                      className={`p-1 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                        selectedAvatar === googlePhotoUrl
                          ? 'border-blue-600 ring-2 ring-blue-500/30 bg-blue-50/60 dark:bg-blue-950/40'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <img
                        src={googlePhotoUrl}
                        alt="Google"
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover"
                      />
                      <span className="text-[10px] text-slate-600 dark:text-slate-300 truncate w-full text-center">
                        Google
                      </span>
                    </button>
                  )}
                  {SELF_AVATAR_PRESETS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setSelectedAvatar(av.dataUrl)}
                      title={av.labelHe}
                      className={`p-1 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                        selectedAvatar === av.dataUrl
                          ? 'border-blue-600 ring-2 ring-blue-500/30 bg-blue-50/60 dark:bg-blue-950/40'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <img
                        src={av.dataUrl}
                        alt={av.labelHe}
                        className="w-11 h-11 rounded-full object-cover"
                      />
                      <span className="text-[10px] text-slate-600 dark:text-slate-300 truncate w-full text-center">
                        {av.labelHe}
                      </span>
                    </button>
                  ))}
                  {[...ENRICHED_AVATARS.slice(0, 4), ...ILLUSTRATED_AVATARS.slice(0, 3)].map(
                    (av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setSelectedAvatar(av.url)}
                        title={av.label}
                        className={`p-1 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                          selectedAvatar === av.url
                            ? 'border-blue-600 ring-2 ring-blue-500/30 bg-blue-50/60 dark:bg-blue-950/40'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                        }`}
                      >
                        <img
                          src={av.url}
                          alt={av.label}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-full object-cover"
                        />
                        <span className="text-[10px] text-slate-600 dark:text-slate-300 truncate w-full text-center">
                          {av.label}
                        </span>
                      </button>
                    ),
                  )}
                </div>
              </div>

              {/* 1-Click City & Mood */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    העיר שלי
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {TOP_CITY_PICKS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setSelectedCity(c)}
                        className={`h-7 px-2.5 rounded-lg text-xs font-medium transition-colors ${
                          selectedCity === c
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    aria-label="בחר עיר"
                    className="w-full h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  >
                    {ISRAEL_CITIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    סטטוס אישי בקליק
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MOOD_PRESETS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, moodStatus: m }))}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-medium transition-colors ${
                          draft.moodStatus === m
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'hobbies' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  בחר את התחביבים שלך (עד 8) — הפורטל יסדר את דף הבית עבורך
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {draft.hobbies.length}/8
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {visibleHobbies.map((tile) => {
                  const selected = draft.hobbies.includes(tile.id);
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => toggleHobby(tile.id)}
                      className={`p-3 rounded-xl border text-right transition-all flex items-start justify-between gap-2 ${
                        selected
                          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-500/40'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span aria-hidden="true">{tile.emoji}</span>
                          <span className="truncate">{tile.labelHe}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {tile.shortDescHe}
                        </div>
                      </div>
                      {selected && (
                        <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* 1-Click Pets Selector (Saved to Google account DB) */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    חיות מחמד (נשמר בפרופיל Google שלך)
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {(draft.pets || []).length}/6
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {PET_TILES.map((pet) => {
                    const selected = (draft.pets || []).includes(pet.id);
                    return (
                      <button
                        key={pet.id}
                        type="button"
                        onClick={() => togglePet(pet.id)}
                        className={`h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                          selected
                            ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 ring-1 ring-emerald-500/30'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <span aria-hidden="true">{pet.emoji}</span>
                        <span>{pet.labelHe}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'music' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  הפלייליסט והסטנדאפ המוצמדים שלי
                </div>
                {draft.pinnedMusic.length === 0 ? (
                  <div className="text-xs text-slate-500 dark:text-slate-400 py-3">
                    בחר תחנות מומלצות למטה או הדבק קישור Spotify.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {draft.pinnedMusic.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.subtitle}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onPlayMusicUrl(item.url, item.title)}
                            className="h-8 px-3 rounded-lg bg-[#1DB954] hover:bg-[#19a64b] text-white text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>נגן</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTogglePinnedMusic(item)}
                            aria-label="הסר מוזיקה"
                            className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Curated Picks */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  הוספה מהירה בקליק
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CURATED_PERSONAL_MUSIC.map((item) => {
                    const pinned = draft.pinnedMusic.some((m) => m.id === item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleTogglePinnedMusic(item)}
                        className={`p-2.5 rounded-xl border text-right flex items-center justify-between gap-2 transition-colors ${
                          pinned
                            ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">{item.subtitle}</div>
                        </div>
                        {pinned ? (
                          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Plus className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Add Spotify Link */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={musicTitleInput}
                  onChange={(e) => setMusicTitleInput(e.target.value)}
                  placeholder="שם השיר / הפלייליסט"
                  className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs flex-1"
                />
                <input
                  type="url"
                  value={musicUrlInput}
                  onChange={(e) => setMusicUrlInput(e.target.value)}
                  placeholder="קישור Spotify..."
                  dir="ltr"
                  className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs flex-1"
                />
                <button
                  type="button"
                  onClick={handleAddCustomMusic}
                  className="h-9 px-3.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <Music2 className="w-3.5 h-3.5" />
                  <span>הצמד</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'videos' && (
            <div className="space-y-4">
              {playingVideoId && (
                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                  <div className="aspect-video w-full">
                    <ResilientYouTubeEmbed
                      videoId={playingVideoId}
                      category="default"
                      title="נגן וידאו אישי"
                      autoplay
                      className="w-full h-full"
                      iframeClassName="w-full h-full border-0"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {draft.pinnedVideos.map((vid) => (
                  <div
                    key={vid.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        claimMediaFocus('cfxp_personal_space_yt', 'youtube');
                        setPlayingVideoId(vid.youtubeId);
                      }}
                      className="flex items-center gap-2.5 text-right min-w-0 flex-1"
                    >
                      <div className="w-9 h-9 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                        <Play className="w-4 h-4 fill-current" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {vid.title}
                        </div>
                        <div className="text-[10px] text-slate-500">{vid.tag}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePinnedVideo(vid)}
                      aria-label="הסר סרטון"
                      className="h-7 w-7 rounded-lg text-slate-400 hover:text-rose-600 flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Curated Video Quick Add */}
              <div className="flex flex-wrap gap-1.5">
                {CURATED_PERSONAL_VIDEOS.filter(
                  (cv) => !draft.pinnedVideos.some((p) => p.youtubeId === cv.youtubeId),
                ).map((cv) => (
                  <button
                    key={cv.id}
                    type="button"
                    onClick={() => handleTogglePinnedVideo(cv)}
                    className="h-7 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{cv.title}</span>
                  </button>
                ))}
              </div>

              {/* Paste YouTube URL */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={videoTitleInput}
                    onChange={(e) => setVideoTitleInput(e.target.value)}
                    placeholder="כותרת לסרטון"
                    className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs flex-1"
                  />
                  <input
                    type="url"
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="קישור YouTube..."
                    dir="ltr"
                    className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs flex-1"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomVideo}
                    className="h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>הוסף וידאו</span>
                  </button>
                </div>
                {videoError && <div className="text-[11px] text-rose-600">{videoError}</div>}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/60">
          <div className="flex items-center gap-2">
            {profile ? (
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenFullProfileSettings();
                  }}
                  className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 underline underline-offset-4"
                >
                  הגדרות פרופיל מלאות
                </button>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  מסונכרן אוטומטית לחשבון Google
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={onRequestAuth}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                התחבר עם Google לשמירה בענן
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold"
            >
              ביטול
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>שמור מרחב אישי</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
