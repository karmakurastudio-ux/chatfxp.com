import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  Heart,
  MapPin,
  MessageCircle,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { ISRAEL_CITIES, type ShlishProfile } from '../types/portal';
import { distanceBetweenCitiesKm } from '../utils/formatters';
import { ResilientMedia } from './PortalLogo';

interface ShlishSubsiteProps {
  profiles: ShlishProfile[];
  currentUid: string | null;
  detectedCity: string;
  likedUids: Set<string>;
  matchedUids: Set<string>;
  onLikeProfile: (target: { uid: string; displayName: string }) => Promise<void>;
  onStartDirectChat: (target: { uid: string; displayName: string }) => Promise<void>;
  onOpenProfileStudio: () => void;
  onRequireLogin: () => void;
}

const SECTORS = ['הכל', 'דתי לאומי', 'תורני', 'מסורתי', 'דתי לייט', 'חרדי מודרני'] as const;
const REGIONS = ['כל הארץ', 'ירושלים', 'תל אביב והמרכז', 'חיפה והצפון', 'באר שבע והדרום'] as const;

export function ShlishSubsite({
  profiles,
  currentUid,
  detectedCity,
  likedUids,
  matchedUids,
  onLikeProfile,
  onStartDirectChat,
  onOpenProfileStudio,
  onRequireLogin,
}: ShlishSubsiteProps) {
  const [sectorFilter, setSectorFilter] = useState<string>('הכל');
  const [regionFilter, setRegionFilter] = useState<string>('כל הארץ');
  const [maxAge, setMaxAge] = useState<number>(40);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const visibleProfiles = useMemo(() => {
    return profiles
      .filter((p) => {
        if (sectorFilter !== 'הכל' && p.sector !== sectorFilter) return false;
        if (p.age > maxAge) return false;
        if (regionFilter !== 'כל הארץ') {
          const cityMeta = ISRAEL_CITIES.find((c) => c.name === p.city);
          if (cityMeta?.region !== regionFilter) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const distA = distanceBetweenCitiesKm(detectedCity, a.city) ?? 999;
        const distB = distanceBetweenCitiesKm(detectedCity, b.city) ?? 999;
        return distA - distB;
      });
  }, [profiles, sectorFilter, regionFilter, maxAge, detectedCity]);

  return (
    <div className="space-y-5">
      {/* Subsite Hero Header */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            היכרויות ברוח של כבוד, ערכים ובית נאמן
          </div>
          <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
            שליש — היכרויות למגזר הדתי והמסורתי
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            התאמה לפי השקפה דתית, שמירת שבת וכשרות, שירות וקרבת מגורים ל-{detectedCity}. כניסה אחת מאוחדת ב-chatfxp.com עם שיחה פרטית ומכבדת.
          </p>
        </div>

        <button
          type="button"
          onClick={currentUid ? onOpenProfileStudio : onRequireLogin}
          className="px-4 py-2.5 rounded-xl text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
        >
          {currentUid ? 'עדכן כרטיס בשליש' : 'הצטרף עם Google'}
        </button>
      </section>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 overflow-x-auto no-scrollbar">
          {SECTORS.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setSectorFilter(sec)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                sectorFilter === sec
                  ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <label className="text-slate-500 dark:text-slate-400" htmlFor="shlish-region">
              אזור מגורים:
            </label>
            <select
              id="shlish-region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-slate-500 dark:text-slate-400" htmlFor="shlish-age">
              עד גיל: <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{maxAge}</strong>
            </label>
            <input
              id="shlish-age"
              type="range"
              min={21}
              max={50}
              value={maxAge}
              onChange={(e) => setMaxAge(Number(e.target.value))}
              className="w-28 accent-indigo-600"
            />
          </div>
        </div>
      </div>

      {/* Profiles Grid */}
      {visibleProfiles.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            לא נמצאו כרטיסים התואמים לסינון המגזר או האזור
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            נסה להרחיב את הסינון ל-"הכל" או להגדיל את טווח הגילאים.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleProfiles.map((profile) => {
            const dist = distanceBetweenCitiesKm(detectedCity, profile.city);
            const isLiked = likedUids.has(profile.uid);
            const isMatched = matchedUids.has(profile.uid);

            return (
              <article
                key={profile.uid}
                className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-900 overflow-hidden">
                    <ResilientMedia
                      src={profile.avatarUrl}
                      alt={profile.displayName}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-end p-4">
                      <div className="text-white space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-lg font-semibold leading-tight">
                            {profile.displayName}, {profile.age}
                          </h3>
                          {profile.verified && (
                            <BadgeCheck className="w-4 h-4 text-sky-300 shrink-0" aria-label="פרופיל מאומת" />
                          )}
                        </div>
                        <div className="text-xs text-white/90 flex items-center gap-1.5 flex-wrap">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span>{profile.city}</span>
                          {dist !== null && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {dist === 0 ? 'באותה עיר' : `${dist} ק"מ`}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{profile.sector}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    {/* Unboxed clean values metadata */}
                    <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                      <span className="font-medium text-indigo-700 dark:text-indigo-300">{profile.shabbat}</span>
                      <span aria-hidden="true">·</span>
                      <span>{profile.kashrut}</span>
                      <span aria-hidden="true">·</span>
                      <span>{profile.service}</span>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      עיסוק והשכלה:{' '}
                      <span className="text-slate-800 dark:text-slate-200 font-medium">
                        {profile.educationOrJob}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {profile.bio}
                    </p>

                    <div className="text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                      <div>
                        <span className="font-medium text-slate-800 dark:text-slate-200">מחפש/ת: </span>
                        {profile.lookingFor}
                      </div>
                      <div className="flex items-start gap-1.5 text-slate-500 dark:text-slate-400">
                        <BookOpen className="w-3.5 h-3.5 shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-400" />
                        <span>{profile.matchmakerNote}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyUid === profile.uid}
                    onClick={async () => {
                      if (!currentUid) {
                        onRequireLogin();
                        return;
                      }
                      setBusyUid(profile.uid);
                      try {
                        await onLikeProfile({ uid: profile.uid, displayName: profile.displayName });
                      } finally {
                        setBusyUid(null);
                      }
                    }}
                    className={`flex-1 h-10 px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      isMatched
                        ? 'bg-emerald-600 text-white'
                        : isLiked
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-700 dark:hover:text-indigo-300'
                    }`}
                  >
                    {isMatched ? (
                      <>
                        <UserCheck className="w-4 h-4" />
                        התאמה הדדית
                      </>
                    ) : isLiked ? (
                      <>
                        <Heart className="w-4 h-4 fill-current" />
                        נשלחה פנייה
                      </>
                    ) : (
                      <>
                        <Heart className="w-4 h-4" />
                        מעוניין/ת בהיכרות
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!currentUid) {
                        onRequireLogin();
                        return;
                      }
                      void onStartDirectChat({ uid: profile.uid, displayName: profile.displayName });
                    }}
                    className="h-10 px-3.5 rounded-xl text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    שיחה מכבדת
                  </button>
                </div>

                {isMatched && (
                  <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/30 border-t border-emerald-100 dark:border-emerald-900/50 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    יש התאמה הדדית! פתחו שיחה ישירה בתיאום ציפיות.
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
