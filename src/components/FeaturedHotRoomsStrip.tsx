import { Flame } from 'lucide-react';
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
}: FeaturedHotRoomsStripProps) {
  return (
    <section
      dir="rtl"
      aria-label={titleHe}
      className="space-y-2"
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <Flame className="w-4 h-4 text-amber-400 shrink-0" />
          <h2 className="text-[13.5px] sm:text-[14.5px] font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {titleHe}
          </h2>
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
          {FEATURED_HOT_ROOMS.length} חדרים חיים · החלק ←
        </span>
      </div>

      {/* Sleek horizontal swipeable row of compact live room cards */}
      <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 -mx-0.5 px-0.5">
        {FEATURED_HOT_ROOMS.map((room) => {
          const isActive = activeRoomId === room.id;
          const isRedPulse = room.pulseTone === 'red';
          return (
            <button
              key={room.id}
              type="button"
              onClick={() => onSelectRoom(room)}
              title={room.subtitleHe}
              className={`group relative w-[214px] sm:w-[228px] shrink-0 snap-start text-right rounded-2xl border px-3 py-2.5 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2 active:scale-[0.98] ${
                isActive
                  ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] shadow-sm'
                  : 'border-slate-200/85 dark:border-white/10 bg-white/95 dark:bg-[#111c18]/95 hover:border-[var(--theme-accent)]/60 hover:bg-white dark:hover:bg-[#162620]'
              }`}
            >
              {/* Top Row: Pulsing Red/Gold Live Dot + Room Title + Stacked Avatars & Count */}
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                    <span
                      className={`animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full opacity-75 ${
                        isRedPulse ? 'bg-rose-500' : 'bg-amber-400'
                      }`}
                    />
                    <span
                      className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                        isRedPulse ? 'bg-rose-500' : 'bg-amber-400'
                      }`}
                    />
                  </span>
                  <span className="text-[13.5px] font-bold text-slate-950 dark:text-white truncate group-hover:text-[var(--theme-accent-text)] transition-colors">
                    {room.titleHe}
                  </span>
                </div>

                {/* Tiny stacked member avatars + live count */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="flex items-center -space-x-2 space-x-reverse" aria-hidden="true">
                    {room.previewAvatars.slice(0, 3).map((src, avatarIdx) => (
                      <img
                        key={`${room.id}-av-${avatarIdx}`}
                        src={src}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-5 h-5 rounded-full object-cover ring-[1.5px] ring-white dark:ring-[#111c18]"
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-bold tabular-nums text-slate-600 dark:text-slate-300">
                    {room.activeNow}
                  </span>
                </div>
              </div>

              {/* 1-line intriguing live hook */}
              <p className="text-[12px] font-medium leading-snug text-slate-600 dark:text-slate-300 truncate">
                {room.liveHookHe}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
