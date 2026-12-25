import { useMemo, useState } from 'react';
import {
  ArrowUpLeft,
  Compass,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  searchAndRankManifest,
  type PortalQuickActionId,
  type UserBelongingProfile,
} from '../data/siteManifest';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import {
  ISRAEL_CITIES,
  SUBSITES,
  type PortalPost,
  type PublicProfile,
  type SubsiteId,
} from '../types/portal';
import { UserAvatar } from './PortalLogo';

interface SmartSearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  posts: PortalPost[];
  activeSubsite?: SubsiteId;
  userBelonging?: UserBelongingProfile | null;
  onNavigateSubsite: (subsite: SubsiteId) => void;
  onSelectCity: (cityName: string) => void;
  onTriggerSecurityScan: (target: string) => void;
  onQuickAction?: (actionId: PortalQuickActionId) => void;
  onOpenPost?: (post: PortalPost) => void;
  onOpenProfilePeek?: (profile: PublicProfile) => void;
}

interface PredictionItem {
  id: string;
  kind: 'scan' | 'action' | 'belonging' | 'subsite' | 'city' | 'post' | 'member';
  title: string;
  subtitle: string;
  avatarUrl?: string;
  onPick: () => void;
}

export function SmartSearchBar({
  query,
  onQueryChange,
  posts,
  activeSubsite = 'forum',
  userBelonging = null,
  onNavigateSubsite,
  onSelectCity,
  onTriggerSecurityScan,
  onQuickAction,
  onOpenPost,
  onOpenProfilePeek,
}: SmartSearchBarProps) {
  const [open, setOpen] = useState(false);

  const subsiteLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of SUBSITES) map.set(s.id, s.shortLabelHe);
    return map;
  }, []);

  const predictions = useMemo<PredictionItem[]>(() => {
    const trimmed = query.trim();
    const lower = trimmed.toLowerCase();
    const results: PredictionItem[] = [];

    // 1. Domain / IP security scan shortcut
    if (trimmed) {
      const looksLikeDomainOrIp =
        /^(\d{1,3}\.){3}\d{1,3}$/.test(trimmed) ||
        /^(https?:\/\/)?[a-z0-9-]+(\.[a-z]{2,})+/i.test(trimmed);

      if (looksLikeDomainOrIp) {
        results.push({
          id: 'predict-scan',
          kind: 'scan',
          title: `סרוק אבטחה ו-DNS עבור ${trimmed}`,
          subtitle: 'מרכז חדשות ואבטחה · בדיקת VirusTotal ו-IP',
          onPick: () => {
            onTriggerSecurityScan(trimmed);
            setOpen(false);
          },
        });
      }
    }

    // 2. Unified Site Manifest (ranked & floated by relevance + user belonging)
    const rankedManifest = searchAndRankManifest(trimmed, userBelonging, activeSubsite);
    const manifestSlice = trimmed ? rankedManifest.slice(0, 5) : rankedManifest.slice(0, 6);

    for (const { item, reasonHe } of manifestSlice) {
      if (item.actionId && onQuickAction) {
        results.push({
          id: item.id,
          kind: item.kind === 'belonging' ? 'belonging' : 'action',
          title: item.titleHe,
          subtitle: reasonHe ? `${item.groupHe} · ${reasonHe}` : `${item.groupHe} · ${item.shortDescHe}`,
          onPick: () => {
            onQuickAction(item.actionId!);
            onQueryChange('');
            setOpen(false);
          },
        });
      } else if (item.subsite) {
        results.push({
          id: item.id,
          kind: 'subsite',
          title: item.titleHe,
          subtitle: reasonHe ? `${reasonHe} · ${item.shortDescHe}` : item.shortDescHe,
          onPick: () => {
            onNavigateSubsite(item.subsite!);
            setOpen(false);
          },
        });
      }
    }

    if (!trimmed) {
      return results.slice(0, 6);
    }

    // 2.5 Matching active community profiles (50 active profiles)
    if (trimmed && onOpenProfilePeek) {
      const cleanQ = lower.replace(/^@/, '');
      const matchedMembers = SYSTEM_SIMULATED_PROFILES_50.filter(
        (m) =>
          m.displayName.toLowerCase().includes(cleanQ) ||
          m.handle.toLowerCase().includes(cleanQ) ||
          m.city.toLowerCase().includes(cleanQ) ||
          (m.occupation || '').toLowerCase().includes(cleanQ),
      ).slice(0, 4);

      for (const member of matchedMembers) {
        results.push({
          id: `member-${member.uid}`,
          kind: 'member',
          title: member.displayName,
          subtitle: `@${member.handle} · ${member.city} · ${member.occupation}`,
          avatarUrl: member.avatarUrl,
          onPick: () => {
            onOpenProfilePeek(member);
            setOpen(false);
          },
        });
      }
    }

    // 3. Matching Israeli cities
    for (const city of ISRAEL_CITIES) {
      if (city.name.includes(trimmed) || city.region.includes(trimmed)) {
        results.push({
          id: `city-${city.name}`,
          kind: 'city',
          title: `הצג מודעות, דיונים והיכרויות ב${city.name}`,
          subtitle: `${city.region} · סינון לפי עיר`,
          onPick: () => {
            onSelectCity(city.name);
            setOpen(false);
          },
        });
        if (results.length >= 9) break;
      }
    }

    // 4. Matching live community posts (ranked by title match then likes)
    const matchedPosts = posts
      .filter(
        (post) =>
          post.title.toLowerCase().includes(lower) ||
          post.category.toLowerCase().includes(lower) ||
          post.body.toLowerCase().includes(lower),
      )
      .slice(0, 4);

    for (const post of matchedPosts) {
      results.push({
        id: `post-${post.id}`,
        kind: 'post',
        title: post.title,
        subtitle: `${subsiteLabelMap.get(post.subsite) || post.subsite} · ${post.category}`,
        onPick: () => {
          if (onOpenPost) {
            onOpenPost(post);
          } else {
            onNavigateSubsite(post.subsite);
          }
          setOpen(false);
        },
      });
    }

    return results.slice(0, 10);
  }, [
    query,
    posts,
    activeSubsite,
    userBelonging,
    subsiteLabelMap,
    onNavigateSubsite,
    onSelectCity,
    onTriggerSecurityScan,
    onQuickAction,
    onOpenPost,
    onOpenProfilePeek,
    onQueryChange,
  ]);

  return (
    <div className="relative w-full">
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          onChange={(e) => {
            onQueryChange(e.target.value);
            setOpen(true);
          }}
          placeholder="חפש הכל: פוסט חדש, עריכת פרופיל, עיר, תיכון, סין/וייטנאם או פוסט..."
          className="w-full h-9 lg:h-9 pr-10 pl-9 rounded-xl bg-[#f4f7f2] dark:bg-[#0c211b] border border-[#d5e2d2] dark:border-emerald-900/55 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-[#0f5e43] dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-[#0f2920] transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="נקה חיפוש"
            className="absolute left-2.5 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {open && predictions.length > 0 && (
        <div className="absolute top-11 inset-x-0 z-40 bg-white/96 dark:bg-[#0a1d17]/96 backdrop-blur-md border border-[#d5e2d2] dark:border-emerald-800/50 rounded-xl shadow-2xl overflow-hidden">
          <div className="px-3.5 py-2 border-b border-[#e4ece2] dark:border-emerald-900/45 text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>{query.trim() ? 'תוצאות חיפוש מהירות בקהילה' : 'פעולות מהירות ומרחבים מומלצים עבורך'}</span>
            {userBelonging?.city && (
              <span className="text-[#0f5e43] dark:text-emerald-400 font-semibold truncate max-w-[140px]">
                {userBelonging.city}
              </span>
            )}
          </div>
          <ul className="divide-y divide-[#ecf2ea] dark:divide-emerald-900/35 max-h-80 overflow-y-auto">
            {predictions.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    item.onPick();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-right hover:bg-[#eff5ed] dark:hover:bg-[#112c24] transition-colors"
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    {item.kind === 'member' && (
                      <UserAvatar src={item.avatarUrl || ''} name={item.title} size="xs" />
                    )}
                    {item.kind === 'scan' && (
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    {item.kind === 'city' && (
                      <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    {item.kind === 'action' && (
                      <Wrench className="w-4 h-4 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                    )}
                    {item.kind === 'belonging' && (
                      <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    {item.kind === 'subsite' && (
                      <Compass className="w-4 h-4 text-[#0f5e43] dark:text-emerald-300 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <ArrowUpLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
