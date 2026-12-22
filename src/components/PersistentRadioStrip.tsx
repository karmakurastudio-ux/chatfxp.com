import {
  ListMusic,
  Pause,
  Play,
  Radio,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useMediaPlayerContext } from '../contexts/MediaPlayerContext';

export function PersistentRadioStrip() {
  const {
    queue,
    currentTrack,
    isPlaying,
    isBuffering,
    volume,
    muted,
    shuffle,
    repeat,
    queueDrawerOpen,
    streamError,
    togglePlay,
    next,
    prev,
    selectTrack,
    setVolume,
    toggleMute,
    toggleShuffle,
    toggleRepeat,
    setQueueDrawerOpen,
  } = useMediaPlayerContext();

  return (
    <div dir="rtl" className="px-3 py-2 border-t border-[#e2e5dc] dark:border-[#1c352c] bg-[#f4f7f2]/90 dark:bg-[#081612]/95 space-y-2 shrink-0">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="w-7 h-7 rounded-lg bg-[#0f5e43]/15 dark:bg-emerald-500/20 text-[#0f5e43] dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Radio className={`w-3.5 h-3.5 ${isPlaying ? 'animate-pulse' : ''}`} />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
              {currentTrack.titleHe}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {streamError || (isBuffering ? 'מתחבר לשידור חי...' : `${currentTrack.artistHe} · ${currentTrack.genreHe}`)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={toggleShuffle}
            aria-label="ערבב"
            className={`w-6 h-6 rounded-lg flex items-center justify-center ${
              shuffle ? 'bg-[#0f5e43]/15 text-[#0f5e43] dark:text-emerald-300' : 'text-slate-500'
            }`}
          >
            <Shuffle className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={prev}
            aria-label="תחנה קודמת"
            className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void togglePlay()}
            aria-label={isPlaying ? 'השהה רדיו חי' : 'הפעל רדיו חי'}
            className="w-7 h-7 rounded-lg bg-[#0f5e43] text-white flex items-center justify-center hover:bg-[#0a4632]"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="תחנה הבאה"
            className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleRepeat}
            aria-label="חזור על רשימה"
            title={`מצב חזרה: ${repeat}`}
            className={`w-6 h-6 rounded-lg flex items-center justify-center ${
              repeat !== 'off' ? 'bg-[#0f5e43]/15 text-[#0f5e43] dark:text-emerald-300' : 'text-slate-500'
            }`}
          >
            <Repeat className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setQueueDrawerOpen(!queueDrawerOpen)}
            aria-label="תור תחנות רדיו"
            className={`w-6 h-6 rounded-lg flex items-center justify-center ${
              queueDrawerOpen ? 'bg-[#0f5e43]/15 text-[#0f5e43] dark:text-emerald-300' : 'text-slate-500'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Volume Slider */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'בטל השתקה' : 'השתק רדיו'}
          className="text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          {muted || volume === 0 ? <VolumeX className="w-3.5 h-3.5 text-rose-500" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={muted ? 0 : volume}
          onChange={(e) => setVolume(Number.parseFloat(e.target.value))}
          aria-label="עוצמת שמע"
          className="flex-1 h-1 accent-[#0f5e43] cursor-pointer"
        />
        <span className="text-[10px] font-mono tabular-nums text-slate-500 w-7 text-left">
          {Math.round((muted ? 0 : volume) * 100)}%
        </span>
      </div>

      {/* Expandable Live Radio Queue Drawer */}
      {queueDrawerOpen && (
        <div className="pt-1.5 border-t border-black/5 dark:border-white/10 space-y-1 max-h-36 overflow-y-auto">
          {queue.map((track) => {
            const active = track.id === currentTrack.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => selectTrack(track.id, true)}
                className={`w-full px-2.5 py-1.5 rounded-lg text-right flex items-center justify-between gap-2 text-[11px] transition-colors ${
                  active
                    ? 'bg-[#0f5e43] text-white font-bold'
                    : 'bg-white/75 dark:bg-[#10261f] text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-[#17352b]'
                }`}
              >
                <span className="truncate">{track.titleHe}</span>
                <span className={`text-[10px] shrink-0 ${active ? 'text-emerald-100' : 'text-slate-500'}`}>
                  {track.genreHe}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
