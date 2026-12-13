import { Play, Square, Volume2, VolumeX } from 'lucide-react';
import type { SoundMode } from '../audio/beatEngine';

interface BeatControlDeckProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  bpm: number;
  onBpmChange: (bpm: number) => void;
  volume: number;
  onVolumeChange: (volume: number) => void;
  currentBeat: number;
  barIndex: number;
  soundMode: SoundMode;
  onSoundModeChange: (mode: SoundMode) => void;
}

const BEAT_LABELS = [
  { num: 1, role: 'Kick', isSnare: false },
  { num: 2, role: 'Snare', isSnare: true },
  { num: 3, role: 'Kick', isSnare: false },
  { num: 4, role: 'Snare', isSnare: true },
];

export function BeatControlDeck({
  isPlaying,
  onTogglePlay,
  bpm,
  onBpmChange,
  volume,
  onVolumeChange,
  currentBeat,
  barIndex,
  soundMode,
  onSoundModeChange,
}: BeatControlDeckProps) {
  const volumePercent = Math.round(volume * 100);

  return (
    <section
      aria-label="Beat-Steuerung und Takt-Visualizer"
      className="rounded-xl bg-[#11121A] border border-white/10 p-3.5 sm:p-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 lg:gap-5">
        {/* Left: Start/Stop + 4-Beat Takt-Balken */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5 flex-1">
          <button
            type="button"
            onClick={onTogglePlay}
            className={`inline-flex items-center justify-center gap-2.5 px-5 py-2.5 sm:py-3 rounded-lg font-display font-bold text-sm sm:text-base transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE59D] min-h-[44px] ${
              isPlaying
                ? 'bg-[#A855F7] text-white shadow-[0_0_20px_rgba(168,85,247,0.35)] hover:bg-[#9333EA]'
                : 'bg-[#2EE59D] text-[#09090D] shadow-[0_0_20px_rgba(46,229,157,0.25)] hover:bg-[#34F5A8]'
            }`}
          >
            {isPlaying ? (
              <>
                <Square className="w-4 h-4 fill-current shrink-0" />
                <span>Stoppen</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>Live-Modus starten</span>
              </>
            )}
          </button>

          {/* 4-Beat Visual Takt-Balken */}
          <div className="flex-1 max-w-md">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-1.5 font-mono">
              <span>
                Takt {isPlaying ? barIndex + 1 : 1} · Beat {isPlaying ? currentBeat + 1 : 1}/4
              </span>
              <span className="text-zinc-500">Snare auf 2 &amp; 4</span>
            </div>
            <div
              data-testid="beat-visualizer"
              data-playing={isPlaying ? 'true' : 'false'}
              data-active-beat={isPlaying ? currentBeat + 1 : 0}
              className="grid grid-cols-4 gap-2"
            >
              {BEAT_LABELS.map((beat, idx) => {
                const isActive = isPlaying && currentBeat === idx;
                const snareLit = isActive && beat.isSnare;
                const kickLit = isActive && !beat.isSnare;

                return (
                  <div
                    key={beat.num}
                    data-beat-index={beat.num}
                    data-active={isActive ? 'true' : 'false'}
                    className={`h-10 sm:h-11 rounded-lg border px-2 sm:px-2.5 flex items-center justify-between transition-all duration-100 ${
                      snareLit
                        ? 'bg-[#2EE59D] border-[#2EE59D] text-[#09090D] shadow-[0_0_22px_rgba(46,229,157,0.6)] scale-[1.03]'
                        : kickLit
                        ? 'bg-[#A855F7]/30 border-[#C084FC] text-white shadow-[0_0_16px_rgba(168,85,247,0.4)]'
                        : beat.isSnare
                        ? 'bg-[#171824] border-[#A855F7]/30 text-zinc-300'
                        : 'bg-[#151620] border-white/10 text-zinc-400'
                    }`}
                  >
                    <span className="font-mono text-sm font-bold">{beat.num}</span>
                    <span
                      className={`text-[11px] font-medium ${
                        snareLit ? 'text-[#09090D] font-bold' : beat.isSnare ? 'text-[#C084FC]' : 'text-zinc-500'
                      }`}
                    >
                      {beat.role}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: BPM Slider + Volume Slider + Sound Mode */}
        <div className="grid grid-cols-2 sm:flex sm:flex-row sm:items-center gap-3.5 sm:gap-5 border-t lg:border-t-0 lg:border-l border-white/10 pt-3.5 lg:pt-0 lg:pl-6">
          {/* BPM Control */}
          <div className="flex flex-col gap-1.5 sm:min-w-[165px]">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="bpm-slider" className="text-xs font-medium text-zinc-300">
                Tempo (BPM)
              </label>
              <span className="font-mono text-xs sm:text-sm font-bold text-[#2EE59D]" data-testid="bpm-readout">
                {bpm} BPM
              </span>
            </div>
            <input
              id="bpm-slider"
              type="range"
              min={60}
              max={160}
              step={1}
              value={bpm}
              onChange={(e) => onBpmChange(Number(e.target.value))}
              className="cyber-slider w-full"
            />
          </div>

          {/* Volume Control */}
          <div className="flex flex-col gap-1.5 sm:min-w-[135px]">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="volume-slider" className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                {volume === 0 ? (
                  <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#C084FC]" />
                )}
                <span>Lautstärke</span>
              </label>
              <span className="font-mono text-xs font-semibold text-zinc-300">{volumePercent}%</span>
            </div>
            <input
              id="volume-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={volumePercent}
              onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
              className="cyber-slider purple-thumb w-full"
            />
          </div>

          {/* Sound Mode Selector */}
          <div className="col-span-2 flex flex-col gap-1.5">
            <span className="text-xs font-medium text-zinc-400">Beat-Sound</span>
            <div className="inline-flex rounded-lg bg-[#0B0B10] border border-white/10 p-0.5 self-start">
              {(
                [
                  { id: 'groove', label: 'Drums + Klick' },
                  { id: 'drums', label: 'Drums' },
                  { id: 'metronome', label: 'Klick' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSoundModeChange(opt.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    soundMode === opt.id
                      ? 'bg-[#A855F7]/25 text-[#2EE59D] border border-[#A855F7]/40'
                      : 'text-zinc-400 hover:text-white border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
