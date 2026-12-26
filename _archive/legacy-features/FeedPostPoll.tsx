import { useMemo, useState } from 'react';
import { BarChart3, CheckCircle2 } from 'lucide-react';

const POLL_VOTES_STORAGE_KEY = 'chatfxp-feed-poll-votes-v1';

interface StoredPollChoice {
  optionIndex: number;
  votedAt: number;
}

function loadPollChoice(postId: string): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(POLL_VOTES_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, StoredPollChoice>;
    const entry = map[postId];
    return typeof entry?.optionIndex === 'number' ? entry.optionIndex : null;
  } catch {
    return null;
  }
}

function savePollChoice(postId: string, optionIndex: number): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(POLL_VOTES_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, StoredPollChoice>) : {};
    map[postId] = { optionIndex, votedAt: Date.now() };
    window.localStorage.setItem(POLL_VOTES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function computeSeedCounts(postId: string, optionCount: number, isNewlyCreated: boolean): number[] {
  if (isNewlyCreated) {
    return Array.from({ length: optionCount }, () => 0);
  }
  let hash = 0;
  for (let i = 0; i < postId.length; i += 1) {
    hash = (hash * 31 + postId.charCodeAt(i)) % 997;
  }
  return Array.from({ length: optionCount }, (_, idx) => {
    const wave = ((hash + idx * 17) % 19) + 4;
    return wave;
  });
}

interface FeedPostPollProps {
  postId: string;
  options: string[];
  isNewlyCreated?: boolean;
  onVoted?: (optionLabel: string) => void;
}

export function FeedPostPoll({
  postId,
  options,
  isNewlyCreated = false,
  onVoted,
}: FeedPostPollProps) {
  const cleanOptions = useMemo(
    () => options.map((opt) => opt.trim()).filter(Boolean).slice(0, 4),
    [options],
  );
  const [selectedIdx, setSelectedIdx] = useState<number | null>(() => loadPollChoice(postId));

  const baseCounts = useMemo(
    () => computeSeedCounts(postId, cleanOptions.length, isNewlyCreated),
    [postId, cleanOptions.length, isNewlyCreated],
  );

  if (cleanOptions.length < 2) return null;

  const counts = baseCounts.map((count, idx) => count + (selectedIdx === idx ? 1 : 0));
  const totalVotes = counts.reduce((sum, n) => sum + n, 0);
  const maxVotes = Math.max(...counts, 1);
  const hasVoted = selectedIdx !== null;

  const handleVote = (idx: number) => {
    setSelectedIdx(idx);
    savePollChoice(postId, idx);
    onVoted?.(cleanOptions[idx]);
  };

  return (
    <div
      dir="rtl"
      className="mx-3.5 mb-2.5 rounded-xl bg-[#f6f8f4] dark:bg-[#0a1914] border border-[#e2e7dd] dark:border-[#1c352c] p-3 space-y-2"
    >
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="font-bold text-[#0f5e43] dark:text-emerald-400 inline-flex items-center gap-1.5">
          <BarChart3 className="w-3.5 h-3.5 shrink-0" />
          <span>סקר קהילה מהיר</span>
        </span>
        <span className="font-mono tabular-nums">
          {totalVotes} {totalVotes === 1 ? 'הצבעה' : 'הצבעות'}
          {hasVoted ? ' · לחצו כדי לשנות' : ' · בחרו אפשרות'}
        </span>
      </div>

      <div className="space-y-1.5" role="radiogroup" aria-label="אפשרויות סקר">
        {cleanOptions.map((opt, idx) => {
          const votes = counts[idx];
          const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
          const isSelected = selectedIdx === idx;
          const isLeading = hasVoted && votes === maxVotes && votes > 0;

          return (
            <button
              key={`${postId}-opt-${idx}`}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => handleVote(idx)}
              className={`relative w-full min-h-[38px] px-3 py-2 rounded-xl border text-right overflow-hidden transition-colors flex items-center justify-between gap-2 ${
                isSelected
                  ? 'border-[#0f5e43] dark:border-emerald-400 bg-white dark:bg-[#10261e]'
                  : 'border-[#dfe5db] dark:border-[#1c352c] bg-white/85 dark:bg-[#0d1f19] hover:border-[#0f5e43]/60 dark:hover:border-emerald-500/60'
              }`}
            >
              {/* Animated result fill bar (revealed after voting) */}
              {hasVoted && (
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 right-0 transition-all duration-300 pointer-events-none ${
                    isSelected
                      ? 'bg-[#0f5e43]/16 dark:bg-emerald-500/22'
                      : isLeading
                        ? 'bg-emerald-500/10 dark:bg-emerald-400/12'
                        : 'bg-slate-200/55 dark:bg-white/6'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              )}

              <span className="relative z-10 flex items-center gap-2 min-w-0">
                {isSelected && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0f5e43] dark:text-emerald-400 shrink-0" />
                )}
                <span
                  className={`text-xs sm:text-[13px] truncate ${
                    isSelected || isLeading
                      ? 'font-bold text-slate-950 dark:text-white'
                      : 'font-medium text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {opt}
                </span>
              </span>

              {hasVoted && (
                <span className="relative z-10 flex items-center gap-1.5 shrink-0 font-mono tabular-nums text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">
                    ({votes})
                  </span>
                  <span
                    className={`font-bold ${
                      isSelected || isLeading
                        ? 'text-[#0f5e43] dark:text-emerald-300'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {pct}%
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
