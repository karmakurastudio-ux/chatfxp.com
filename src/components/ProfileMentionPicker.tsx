import { useMemo } from 'react';
import { AtSign, X } from 'lucide-react';
import { SYSTEM_SIMULATED_PROFILES_50 } from '../data/systemProfiles50';
import type { PublicProfile } from '../types/portal';
import { UserAvatar } from './PortalLogo';

export interface ActiveMentionMatch {
  query: string;
  startIdx: number;
}

/**
 * Detects an active `@query` token at the end of the text input so typing `@נו`
 * immediately opens the mention suggestions popover.
 */
export function extractActiveMentionQuery(text: string): ActiveMentionMatch | null {
  const match = text.match(/(?:^|\s)@([^\s@]{0,24})$/);
  if (!match) return null;
  const query = match[1] || '';
  const atIndex = text.lastIndexOf('@');
  if (atIndex < 0) return null;
  return { query, startIdx: atIndex };
}

/**
 * Replaces the active `@query` at the end of `text` (or appends `@displayName `)
 * cleanly when the user selects a profile from the picker.
 */
export function insertMentionIntoText(text: string, displayName: string): string {
  const active = extractActiveMentionQuery(text);
  const token = `@${displayName} `;
  if (active) {
    return `${text.slice(0, active.startIdx)}${token}`;
  }
  const needsSpace = text.length > 0 && !/\s$/.test(text);
  return `${text}${needsSpace ? ' ' : ''}${token}`;
}

/**
 * Finds the first active simulated profile mentioned via `@Full Name` or `@FirstName`
 * in a chat message or post comment so they can reply directly in Hebrew.
 */
export function extractMentionedSimProfile(text: string): PublicProfile | undefined {
  if (!text.includes('@')) return undefined;
  const normalized = text.toLowerCase();
  // First pass: exact full displayName match (`@נועה לוי`)
  for (const profile of SYSTEM_SIMULATED_PROFILES_50) {
    if (normalized.includes(`@${profile.displayName.toLowerCase()}`)) {
      return profile;
    }
  }
  // Second pass: first name token match (`@נועה`)
  for (const profile of SYSTEM_SIMULATED_PROFILES_50) {
    const first = profile.displayName.split(' ')[0]?.toLowerCase();
    if (first && first.length >= 2) {
      const idx = normalized.indexOf(`@${first}`);
      if (idx >= 0) {
        const after = normalized[idx + first.length + 1];
        if (!after || /[\s,.:!?()[\]"'־-]/.test(after)) {
          return profile;
        }
      }
    }
  }
  return undefined;
}

interface ProfileMentionPickerProps {
  value: string;
  forceOpen: boolean;
  onSelect: (profile: PublicProfile) => void;
  onClose: () => void;
  extraProfiles?: PublicProfile[];
  align?: 'right' | 'left';
}

export function ProfileMentionPicker({
  value,
  forceOpen,
  onSelect,
  onClose,
  extraProfiles = [],
  align = 'right',
}: ProfileMentionPickerProps) {
  const activeMatch = useMemo(() => extractActiveMentionQuery(value), [value]);
  const isOpen = forceOpen || activeMatch !== null;

  const matches = useMemo(() => {
    if (!isOpen) return [];
    const seen = new Set<string>();
    const combined: PublicProfile[] = [];
    for (const p of [...extraProfiles, ...SYSTEM_SIMULATED_PROFILES_50]) {
      if (!p.uid || seen.has(p.uid)) continue;
      seen.add(p.uid);
      combined.push(p);
    }
    const q = (activeMatch?.query || '').trim().toLowerCase();
    if (!q) return combined.slice(0, 6);
    return combined
      .filter((p) => {
        const hay = `${p.displayName} ${p.city} ${p.topics.join(' ')}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);
  }, [isOpen, activeMatch, extraProfiles]);

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      className={`absolute bottom-full mb-2 ${align === 'right' ? 'right-0' : 'left-0'} z-40 w-72 max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#0e201a] border border-[#dce3d6] dark:border-[#214034] shadow-xl overflow-hidden`}
    >
      <div className="px-3 py-2 bg-[#f4f7f2] dark:bg-[#132922] border-b border-[#e5ebe0] dark:border-[#1f3b31] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0f5e43] dark:text-emerald-300">
          <AtSign className="w-3.5 h-3.5" />
          <span>תייג חבר/ה מהקהילה (50 פעילים)</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="סגור תפריט תיוג"
          className="p-0.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {matches.length === 0 ? (
        <div className="px-3 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
          לא נמצא פרופיל תואם ל-@{activeMatch?.query}
        </div>
      ) : (
        <ul className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1a342a]">
          {matches.map((profile) => (
            <li key={profile.uid}>
              <button
                type="button"
                onClick={() => onSelect(profile)}
                className="w-full px-3 py-2 flex items-center gap-2.5 text-right hover:bg-emerald-50/80 dark:hover:bg-[#173329] transition-colors"
              >
                <div className="relative shrink-0">
                  <UserAvatar
                    name={profile.displayName}
                    src={profile.avatarUrl}
                    size="xs"
                  />
                  <span className="absolute -bottom-0.5 -left-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0e201a]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {profile.displayName}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {profile.city}
                    {profile.topics[0] ? ` · ${profile.topics[0]}` : ''}
                  </div>
                </div>
                <span className="text-[10px] font-bold text-[#0f5e43] dark:text-emerald-400 shrink-0">
                  @תייג
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
