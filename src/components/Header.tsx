import { Check, Copy } from 'lucide-react';

interface HeaderProps {
  onSelectHome: () => void;
  onCopyFormatted: () => void;
  copied: boolean;
  hasLyrics: boolean;
}

export function Header({
  onSelectHome,
  onCopyFormatted,
  copied,
  hasLyrics,
}: HeaderProps) {
  return (
    <header className="border-b border-white/10 bg-[#09090D]/95 backdrop-blur-sm sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectHome();
          }}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2.5"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#A855F7]/20 border border-[#A855F7]/50 text-[#2EE59D] font-mono text-xs font-bold">
            JR
          </span>
          <span>JRTC Flow-Trainer</span>
        </a>

        {/* Zone 2: Quiet inline studio context (desktop) */}
        <div className="hidden md:flex items-center gap-3 text-xs text-zinc-400 font-mono whitespace-nowrap">
          <span>4/4 Beat-Raster</span>
          <span aria-hidden="true">·</span>
          <span>Silben-Analyse</span>
          <span aria-hidden="true">·</span>
          <span>Web Audio Engine</span>
        </div>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onCopyFormatted}
            disabled={!hasLyrics}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EE59D] disabled:opacity-40 disabled:cursor-not-allowed ${
              copied
                ? 'bg-[#2EE59D] text-[#09090D]'
                : 'bg-[#161722] text-zinc-100 border border-[#A855F7]/40 hover:border-[#2EE59D]/70 hover:text-[#2EE59D]'
            }`}
          >
            {copied ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
            <span>{copied ? 'Kopiert!' : 'Text kopieren'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
