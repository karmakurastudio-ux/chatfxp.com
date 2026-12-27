import { Flame, Users } from 'lucide-react';
import { FEATURED_HOT_ROOMS, type FeaturedHotRoom } from '../data/trendingSeed';

interface FeaturedHotRoomsStripProps {
  activeRoomId?: string | null;
  onSelectRoom: (room: FeaturedHotRoom) => void;
  titleHe?: string;
  compact?: boolean;
}

export function FeaturedHotRoomsStrip({
  activeRoomId,
  onSelectRoom,
  titleHe = 'חדרים חמים עכשיו',
  compact = false,
}: FeaturedHotRoomsStripProps) {
  return (
    <section
      dir="rtl"
      aria-label={titleHe}
      className="rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-slate-200/90 dark:border-white/10 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.08)] p-3 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Flame className="w-4 h-4 text-amber-500 shrink-0" />
          <h2 className="text-xs sm:text-[13.5px] font-display font-extrabold text-slate-900 dark:text-white truncate">
            {titleHe}
          </h2>
        </div>
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
          6 חדרים פעילים
        </span>
      </div>

      <div
        className={
          compact
            ? 'flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-0.5'
            : 'grid grid-cols-2 sm:grid-cols-3 gap-2'
        }
      >
        {FEATURED_HOT_ROOMS.map((room) => {
          const isActive = activeRoomId === room.id;
          return (
            <button
              key={room.id}
              type="button"
              onClick={() => onSelectRoom(room)}
              title={room.subtitleHe}
              className={`group text-right rounded-xl border px-3 py-2 transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                compact ? 'min-w-[148px] shrink-0' : 'min-w-0'
              } ${
                isActive
                  ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] shadow-xs'
                  : 'border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] hover:border-[var(--theme-accent)]/60 hover:bg-white dark:hover:bg-white/[0.07]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: room.accentHex }}
                    aria-hidden="true"
                  />
                  <span className="text-[12.5px] font-extrabold text-slate-900 dark:text-white truncate group-hover:text-[var(--theme-accent-text)] transition-colors">
                    {room.titleHe}
                  </span>
                </span>
              </div>

              <div className="flex items-center justify-between gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                <span className="truncate">{room.tagHe}</span>
                <span className="inline-flex items-center gap-0.5 font-mono tabular-nums font-bold text-slate-600 dark:text-slate-300 shrink-0">
                  <Users className="w-2.5 h-2.5 shrink-0" />
                  {room.activeNow}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
