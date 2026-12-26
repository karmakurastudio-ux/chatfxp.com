import { useEffect, useMemo, useState } from 'react';
import {
  Flower2,
  Heart,
  MessageCircle,
  Sparkles,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import type { PublicProfile } from '../types/portal';
import {
  loadAnimalBondsMap,
  loadExtraFlowersMap,
  loadFriendUids,
  saveExtraFlowersMap,
  saveFriendUids,
  SOCIAL_STORAGE_EVENT,
} from '../utils/profileLookup';
import { UserAvatar } from './PortalLogo';

interface AnimalMeta {
  id: string;
  nameHe: string;
  treatNameHe: string;
  treatEmoji: string;
  vibeHe: string;
}

const NANO_ANIMALS_CATALOG: readonly AnimalMeta[] = [
  {
    id: 'nano-frog',
    nameHe: 'צפרדע עץ טרופית',
    treatNameHe: 'זבובון דבש',
    treatEmoji: '🫐',
    vibeHe: 'קופצת בין הברים',
  },
  {
    id: 'nano-gecko',
    nameHe: 'שממית זהב ננסית',
    treatNameHe: 'מנגו בשל',
    treatEmoji: '🥭',
    vibeHe: 'שומרת על פינות הכרטיסים',
  },
  {
    id: 'nano-bird',
    nameHe: 'יונק דבש אזמרגד',
    treatNameHe: 'טיפת צוף',
    treatEmoji: '🌺',
    vibeHe: 'מרחף מהר בין לשוניות',
  },
  {
    id: 'nano-fennec',
    nameHe: 'שועל פנק ננסי',
    treatNameHe: 'תמר מדברי',
    treatEmoji: '🌴',
    vibeHe: 'קולט כל מבזק חדש',
  },
  {
    id: 'nano-tamarin',
    nameHe: 'טמרין זהוב זעיר',
    treatNameHe: 'פלח אננס',
    treatEmoji: '🍍',
    vibeHe: 'אוהב מוזיקת ג׳ונגל',
  },
  {
    id: 'nano-glider',
    nameHe: 'דאון סוכר זעיר',
    treatNameHe: 'גרגר פטל',
    treatEmoji: '🍓',
    vibeHe: 'דואה בין מסגרות',
  },
];

interface YouSocialCircleSectionProps {
  communityMembers?: PublicProfile[];
  crittersVisible?: boolean;
  onOpenProfilePeek?: (profile: PublicProfile) => void;
  onStartDirectChat?: (uid: string, displayName: string, prompt?: string) => void;
  onSendFlowerXp?: (displayName: string) => void;
  onFeedAnimal?: () => void;
  onToggleCritters?: () => void;
  compactSummaryOnly?: boolean;
  onOpenFullCircleTab?: () => void;
}

export function YouSocialCircleSection({
  communityMembers = [],
  crittersVisible = true,
  onOpenProfilePeek,
  onStartDirectChat,
  onSendFlowerXp,
  onFeedAnimal,
  onToggleCritters,
  compactSummaryOnly = false,
  onOpenFullCircleTab,
}: YouSocialCircleSectionProps) {
  const [friendUids, setFriendUids] = useState<string[]>(loadFriendUids);
  const [flowersMap, setFlowersMap] = useState<Record<string, number>>(loadExtraFlowersMap);
  const [animalBonds, setAnimalBonds] = useState<Record<string, number>>(loadAnimalBondsMap);

  useEffect(() => {
    const syncAll = () => {
      setFriendUids(loadFriendUids());
      setFlowersMap(loadExtraFlowersMap());
      setAnimalBonds(loadAnimalBondsMap());
    };
    window.addEventListener(SOCIAL_STORAGE_EVENT, syncAll);
    window.addEventListener('storage', syncAll);
    return () => {
      window.removeEventListener(SOCIAL_STORAGE_EVENT, syncAll);
      window.removeEventListener('storage', syncAll);
    };
  }, []);

  const memberPool = useMemo(() => {
    const map = new Map<string, PublicProfile>();
    for (const m of SYSTEM_SIMULATED_PROFILES_50) map.set(m.uid, m);
    for (const m of communityMembers) map.set(m.uid, m);
    return map;
  }, [communityMembers]);

  const friendProfiles = useMemo(
    () =>
      friendUids
        .map((uid) => memberPool.get(uid))
        .filter((p): p is PublicProfile => Boolean(p)),
    [friendUids, memberPool],
  );

  const suggestedProfiles = useMemo(() => {
    const friendSet = new Set(friendUids);
    return SYSTEM_SIMULATED_PROFILES_50.filter((p) => !friendSet.has(p.uid)).slice(0, 4);
  }, [friendUids]);

  const flowerEntries = useMemo(() => {
    return Object.entries(flowersMap)
      .filter(([, count]) => count > 0)
      .map(([uid, count]) => ({
        uid,
        count,
        profile: memberPool.get(uid) || null,
      }))
      .filter((entry): entry is { uid: string; count: number; profile: PublicProfile } =>
        Boolean(entry.profile),
      )
      .sort((a, b) => b.count - a.count);
  }, [flowersMap, memberPool]);

  const totalFlowersSent = useMemo(
    () => Object.values(flowersMap).reduce((sum, n) => sum + (Number(n) || 0), 0),
    [flowersMap],
  );

  const totalPetInteractions = useMemo(
    () => Object.values(animalBonds).reduce((sum, n) => sum + (Number(n) || 0), 0),
    [animalBonds],
  );

  const handleToggleFriend = (uid: string) => {
    const exists = friendUids.includes(uid);
    const next = exists ? friendUids.filter((id) => id !== uid) : [...friendUids, uid];
    setFriendUids(next);
    saveFriendUids(next);
  };

  const handleSendFlower = (profile: PublicProfile) => {
    const next = { ...flowersMap, [profile.uid]: (flowersMap[profile.uid] || 0) + 1 };
    setFlowersMap(next);
    saveExtraFlowersMap(next);
    onSendFlowerXp?.(profile.displayName);
  };

  // Compact KPI summary strip for the Overview tab
  if (compactSummaryOnly) {
    return (
      <div className="rounded-2xl bg-white/95 dark:bg-[var(--portal-surface)]/95 border border-[var(--portal-border)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[var(--theme-accent)]" />
            <span>המעגל החברתי וחיות ה-3D שלך</span>
          </div>
          {onOpenFullCircleTab && (
            <button
              type="button"
              onClick={onOpenFullCircleTab}
              className="text-xs font-semibold text-[var(--theme-accent-text)] hover:underline whitespace-nowrap cursor-pointer"
            >
              פתח הכל ←
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={onOpenFullCircleTab}
            className="rounded-xl bg-[#f6f8f4] dark:bg-[#122620] hover:bg-[#edf2ea] dark:hover:bg-[#173028] p-3 text-right transition-colors"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400">חברים</div>
            <div className="font-mono tabular-nums text-lg font-extrabold text-slate-950 dark:text-white">
              {friendProfiles.length}
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenFullCircleTab}
            className="rounded-xl bg-[#f6f8f4] dark:bg-[#122620] hover:bg-[#edf2ea] dark:hover:bg-[#173028] p-3 text-right transition-colors"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400">פרחים שנשלחו</div>
            <div className="font-mono tabular-nums text-lg font-extrabold text-rose-600 dark:text-rose-400">
              {totalFlowersSent}
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenFullCircleTab}
            className="rounded-xl bg-[#f6f8f4] dark:bg-[#122620] hover:bg-[#edf2ea] dark:hover:bg-[#173028] p-3 text-right transition-colors"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400">ליטופי 3D</div>
            <div className="font-mono tabular-nums text-lg font-extrabold text-[#c79236]">
              {totalPetInteractions}
            </div>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ── SECTION 1: MY FRIENDS ── */}
      <section className="rounded-2xl bg-white/95 dark:bg-[var(--portal-surface)]/95 border border-[var(--portal-border)] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-white inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[var(--theme-accent)]" />
              <span>החברים שלי בקהילה ({friendProfiles.length})</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              לחץ על כל חבר לפתיחת כרטיס הפרופיל או שליחת הודעה מהירה.
            </p>
          </div>
        </div>

        {friendProfiles.length === 0 ? (
          <div className="rounded-xl bg-[#f6f8f4] dark:bg-[#122620] p-4 space-y-3">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              עדיין לא הוספת חברים למעגל שלך. הנה כמה חברים מחוברים כרגע שאפשר להכיר:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {suggestedProfiles.map((member) => (
                <div
                  key={member.uid}
                  className="rounded-xl bg-white/95 dark:bg-white/[0.04] border border-[var(--portal-border)] p-2.5 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProfilePeek?.(member)}
                    className="flex items-center gap-2 min-w-0 text-right group cursor-pointer"
                  >
                    <UserAvatar src={member.avatarUrl} name={member.displayName} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-950 dark:text-white group-hover:text-[var(--theme-accent-text)] truncate">
                        {member.displayName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {member.city} · {member.occupation}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleFriend(member.uid)}
                    className="h-8 px-2.5 rounded-lg theme-accent-btn text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>הוסף</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#ecefe8] dark:divide-[#173028]">
            {friendProfiles.map((member) => (
              <div
                key={member.uid}
                className="py-2.5 flex items-center justify-between gap-3 flex-wrap sm:flex-nowrap"
              >
                <button
                  type="button"
                  onClick={() => onOpenProfilePeek?.(member)}
                  className="flex items-center gap-2.5 min-w-0 text-right group"
                >
                  <UserAvatar src={member.avatarUrl} name={member.displayName} size="sm" />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white group-hover:text-[var(--theme-accent-text)] truncate">
                      {member.displayName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      @{member.handle} · {member.city} · {member.occupation}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  {onStartDirectChat && (
                    <button
                      type="button"
                      onClick={() => onStartDirectChat(member.uid, member.displayName)}
                      className="h-8 px-3 rounded-lg theme-accent-btn text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>הודעה</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleSendFlower(member)}
                    title="שלח פרח (+5 XP)"
                    className="h-8 px-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-300 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Flower2 className="w-3.5 h-3.5" />
                    <span>פרח</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleFriend(member.uid)}
                    title="הסר מחברים"
                    aria-label={`הסר את ${member.displayName} מחברים`}
                    className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-white/[0.08] hover:bg-slate-200 dark:hover:bg-white/[0.14] text-slate-500 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                  >
                    <UserMinus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── SECTION 2: FLOWERS SENT & APPRECIATION ── */}
      <section className="rounded-2xl bg-white/95 dark:bg-[var(--portal-surface)]/95 border border-[var(--portal-border)] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-white inline-flex items-center gap-1.5">
              <Flower2 className="w-4 h-4 text-rose-500" />
              <span>פרחים ששלחת בקהילה ({totalFlowersSent})</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              כל פרח מעניק +5 XP ומחזק את החיבור עם חברי הקהילה.
            </p>
          </div>
        </div>

        {flowerEntries.length === 0 ? (
          <div className="rounded-xl bg-[#f6f8f4] dark:bg-[#122620] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              עדיין לא שלחת פרח היום — שלח פרח ראשון לאחד מחברי הקהילה וקבל +5 XP!
            </div>
            {suggestedProfiles[0] && (
              <button
                type="button"
                onClick={() => handleSendFlower(suggestedProfiles[0])}
                className="h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Flower2 className="w-3.5 h-3.5" />
                <span>שלח פרח ל{suggestedProfiles[0].displayName.split(' ')[0]}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {flowerEntries.map(({ profile, count }) => (
              <div
                key={profile.uid}
                className="rounded-xl bg-slate-50/90 dark:bg-white/[0.04] border border-[var(--portal-border)] p-3 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => onOpenProfilePeek?.(profile)}
                  className="flex items-center gap-2.5 min-w-0 text-right group cursor-pointer"
                >
                  <UserAvatar src={profile.avatarUrl} name={profile.displayName} size="sm" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-950 dark:text-white group-hover:text-[var(--theme-accent-text)] truncate">
                      {profile.displayName}
                    </div>
                    <div className="text-[11px] text-rose-600 dark:text-rose-300 font-mono tabular-nums font-semibold">
                      {count} פרחים ממך · {(profile.flowers || 0) + count} סה״כ
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleSendFlower(profile)}
                  className="h-8 px-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-700 dark:text-rose-300 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Flower2 className="w-3.5 h-3.5" />
                  <span>+1</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── SECTION 3: 3D NANO-ANIMALS BOND LEVELS ── */}
      <section className="rounded-2xl bg-white/95 dark:bg-[var(--portal-surface)]/95 border border-[var(--portal-border)] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-white inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[var(--theme-gold)]" />
              <span>חיות ה-3D שלי ורמות החיבור ({totalPetInteractions} אינטראקציות)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              לטפו או האכילו את חיות ה-3D שעל המסך כדי להעלות את רמת החיבור ולאסוף XP.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!crittersVisible && onToggleCritters && (
              <button
                type="button"
                onClick={onToggleCritters}
                className="h-8 px-3 rounded-lg bg-[var(--theme-accent-soft)] text-[var(--theme-accent-text)] text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                הצג חיות 3D
              </button>
            )}
            {onFeedAnimal && (
              <button
                type="button"
                onClick={() => {
                  if (!crittersVisible) onToggleCritters?.();
                  onFeedAnimal();
                }}
                className="h-8 px-3.5 rounded-lg theme-gold-btn text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>🥭</span>
                <span>פנק חיה עכשיו</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {NANO_ANIMALS_CATALOG.map((animal) => {
            const count = animalBonds[animal.id] || 0;
            const level = Math.min(5, Math.floor(count / 3) + 1);
            const progressInLevel = level >= 5 ? 100 : Math.round(((count % 3) / 3) * 100);
            return (
              <div
                key={animal.id}
                className="rounded-xl bg-slate-50/90 dark:bg-white/[0.04] border border-[var(--portal-border)] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg shrink-0" aria-hidden="true">
                      {animal.treatEmoji}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-950 dark:text-white truncate">
                        {animal.nameHe}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {animal.vibeHe} · פינוק: {animal.treatNameHe}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums font-bold text-[var(--theme-accent-text)] shrink-0">
                    רמה {level}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(count > 0 ? 18 : 6, progressInLevel)}%`,
                        background: 'linear-gradient(270deg, var(--theme-accent), var(--theme-gold))',
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
                      {count} ליטופים ופינוקים
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[var(--theme-accent-text)] font-semibold">
                      <UserCheck className="w-3 h-3" />
                      {level >= 5 ? 'חבר נפש' : 'פעיל'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
