import { ArrowLeft, RotateCcw } from 'lucide-react';
import type { ParsedLine } from '../utils/lyricsParser';
import { buildTimedLine, getActiveTokenIndex } from '../utils/flowTiming';

interface LiveTeleprompterProps {
  lines: ParsedLine[];
  isPlaying: boolean;
  activeLineIndex: number;
  fractionalBeatInBar: number;
  currentBeat: number;
  onSelectLine: (nonEmptyIndex: number) => void;
  onBackToEditor: () => void;
  onResetToStart: () => void;
  onLoadDemo: () => void;
}

export function LiveTeleprompter({
  lines,
  isPlaying,
  activeLineIndex,
  fractionalBeatInBar,
  currentBeat,
  onSelectLine,
  onBackToEditor,
  onResetToStart,
  onLoadDemo,
}: LiveTeleprompterProps) {
  const nonEmptyLines = lines.filter((l) => !l.isEmpty);

  if (nonEmptyLines.length === 0) {
    return (
      <section
        aria-label="Live-Teleprompter"
        className="rounded-xl bg-[#11121A] border border-white/10 p-8 sm:p-12 text-center"
      >
        <h2 className="font-display text-xl font-bold text-white">Live-Teleprompter bereit</h2>
        <p className="text-sm text-zinc-400 mt-2 max-w-md mx-auto">
          Füge zuerst Lyrics im Editor ein oder lade den Demo-Text, um den Takt-Cursor im Live-Modus zu trainieren.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onLoadDemo}
            className="px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#2EE59D] text-[#09090D] hover:bg-[#34F5A8] transition-colors cursor-pointer"
          >
            Demo-Text laden
          </button>
          <button
            type="button"
            onClick={onBackToEditor}
            className="px-4 py-2.5 rounded-lg text-sm font-medium bg-[#171824] text-zinc-200 border border-white/10 hover:border-white/25 transition-colors cursor-pointer"
          >
            Zum Editor
          </button>
        </div>
      </section>
    );
  }

  const safeIndex = Math.max(0, Math.min(nonEmptyLines.length - 1, activeLineIndex));
  const currentLine = nonEmptyLines[safeIndex];
  const prevLine = safeIndex > 0 ? nonEmptyLines[safeIndex - 1] : null;
  const nextIndex = (safeIndex + 1) % nonEmptyLines.length;
  const nextLine = nonEmptyLines.length > 1 ? nonEmptyLines[nextIndex] : null;
  const upcomingIndex = (safeIndex + 2) % nonEmptyLines.length;
  const upcomingLine = nonEmptyLines.length > 2 ? nonEmptyLines[upcomingIndex] : null;

  const timedLine = buildTimedLine(currentLine, 4);
  const activeTokenIdx = isPlaying ? getActiveTokenIndex(timedLine, fractionalBeatInBar) : -1;
  const progressPercent = isPlaying ? Math.min(100, Math.max(0, (fractionalBeatInBar / 4) * 100)) : 0;

  return (
    <section
      aria-label="Live-Teleprompter"
      className="rounded-xl bg-[#11121A] border border-white/10 overflow-hidden"
    >
      {/* Teleprompter Top Bar */}
      <div className="px-4 sm:px-6 py-2.5 sm:py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToEditor}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#171824] text-zinc-200 border border-white/10 hover:border-white/25 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Editor</span>
          </button>
          <span className="font-mono text-xs text-zinc-400">
            Zeile {safeIndex + 1} / {nonEmptyLines.length} · {currentLine.syllableCount} Silben
          </span>
        </div>

        <button
          type="button"
          onClick={onResetToStart}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#171824] text-zinc-300 border border-white/10 hover:text-white hover:border-[#A855F7]/50 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>An den Anfang</span>
        </button>
      </div>

      {/* Beat Progress Bar across current line */}
      <div className="h-1.5 w-full bg-[#0B0B10] relative overflow-hidden">
        <div
          className={`h-full transition-none ${
            currentBeat === 1 || currentBeat === 3 ? 'bg-[#2EE59D]' : 'bg-[#A855F7]'
          }`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Main Teleprompter Stage */}
      <div className="px-3.5 sm:px-10 py-4 sm:py-7 flex flex-col items-center justify-center text-center">
        {/* Previous Line (Faded context, desktop/tablet) */}
        <div className="hidden sm:block min-h-[22px] mb-3 text-sm text-zinc-500 max-w-3xl truncate">
          {prevLine ? prevLine.tokens.map((t) => (t.type === 'pause' ? '—' : t.displayText)).join(' ') : 'Start der Strophe'}
        </div>

        {/* Active Line (Large, Cursor moves across words & pauses) */}
        <div
          data-testid="teleprompter-active-line"
          data-line-index={safeIndex}
          className="w-full max-w-4xl min-h-[96px] sm:min-h-[144px] flex items-center justify-center rounded-xl bg-[#0B0B10] border border-[#A855F7]/40 px-3.5 sm:px-8 py-4 sm:py-6 shadow-[0_0_30px_rgba(168,85,247,0.08)]"
        >
          <div className="flex flex-wrap items-center justify-center gap-x-2 sm:gap-x-3 gap-y-3 sm:gap-y-4 text-lg sm:text-3xl font-display leading-snug">
            {currentLine.tokens.map((token, idx) => {
              const isCursorHere = isPlaying && idx === activeTokenIdx;
              const isPassed = isPlaying && idx < activeTokenIdx;

              if (token.type === 'pause') {
                const widthClass = token.pauseUnits >= 2 ? 'w-14 sm:w-24' : 'w-11 sm:w-14';
                return (
                  <span
                    key={token.id}
                    data-active-cursor={isCursorHere ? 'true' : 'false'}
                    className={`inline-flex flex-col items-center justify-center ${widthClass} h-7 sm:h-8 rounded-md border transition-all duration-100 ${
                      isCursorHere
                        ? 'bg-[#A855F7]/35 border-[#C084FC] scale-105 shadow-[0_0_16px_rgba(168,85,247,0.5)]'
                        : 'bg-[#171824] border-[#A855F7]/35'
                    }`}
                    title="Atmen / Pause"
                  >
                    <span className="text-[9px] sm:text-[10px] font-mono text-[#C084FC] leading-none mb-0.5">
                      {isCursorHere ? 'Atmen' : 'Pause'}
                    </span>
                    <span className="w-4/5 h-1 rounded-full bg-[#C084FC]" />
                  </span>
                );
              }

              if (token.type === 'stressed') {
                return (
                  <span
                    key={token.id}
                    data-active-cursor={isCursorHere ? 'true' : 'false'}
                    className={`relative px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg border font-bold transition-all duration-75 ${
                      isCursorHere
                        ? 'bg-[#2EE59D] text-[#09090D] border-[#2EE59D] scale-105 shadow-[0_0_24px_rgba(46,229,157,0.65)]'
                        : isPassed
                        ? 'bg-[#2EE59D]/10 text-[#2EE59D]/60 border-[#2EE59D]/25'
                        : 'bg-[#2EE59D]/15 text-[#2EE59D] border-[#2EE59D]/45'
                    }`}
                  >
                    {token.displayText}
                    {isCursorHere && (
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-1 rounded-full bg-[#C084FC]"
                      />
                    )}
                  </span>
                );
              }

              return (
                <span
                  key={token.id}
                  data-active-cursor={isCursorHere ? 'true' : 'false'}
                  className={`relative px-1.5 py-0.5 sm:py-1 rounded-md transition-all duration-75 ${
                    isCursorHere
                      ? 'bg-[#A855F7]/30 text-white border border-[#C084FC] scale-105'
                      : isPassed
                      ? 'text-zinc-500 border border-transparent'
                      : 'text-zinc-100 border border-transparent'
                  }`}
                >
                  {token.displayText}
                  {isCursorHere && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-1 rounded-full bg-[#2EE59D]"
                    />
                  )}
                </span>
              );
            })}
          </div>
        </div>

        {/* Next Line Preview (Always visible with stresses & pauses so you can prepare ahead) */}
        {nextLine && (
          <button
            type="button"
            data-testid="teleprompter-next-line"
            onClick={() => onSelectLine(nextIndex)}
            aria-label={`Nächste Zeile ${nextIndex + 1} anspringen`}
            className="mt-3 sm:mt-4 w-full max-w-4xl rounded-xl bg-[#0D0E15] border border-white/10 hover:border-[#A855F7]/40 px-3.5 sm:px-6 py-3 sm:py-4 transition-colors cursor-pointer text-center block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-mono text-zinc-400 mb-2">
              <span>
                Als Nächstes · Zeile {nextIndex + 1}
                {safeIndex + 1 >= nonEmptyLines.length ? ' (Loop)' : ''}
              </span>
              <span className="text-zinc-500">{nextLine.syllableCount} Silben</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-sm sm:text-lg font-display leading-snug">
              {nextLine.tokens.map((token) => {
                if (token.type === 'pause') {
                  const widthClass = token.pauseUnits >= 2 ? 'w-10 sm:w-12' : 'w-6 sm:w-8';
                  return (
                    <span
                      key={token.id}
                      className={`inline-flex items-center justify-center ${widthClass} h-3 rounded-sm bg-[#A855F7]/20 border border-[#C084FC]/45`}
                      title={token.displayText}
                    >
                      <span className="w-3/4 h-0.5 rounded-full bg-[#C084FC]/80" />
                    </span>
                  );
                }

                if (token.type === 'stressed') {
                  return (
                    <span
                      key={token.id}
                      className="px-1.5 py-0.5 rounded bg-[#2EE59D]/10 border border-[#2EE59D]/35 text-[#2EE59D]/90 font-semibold"
                    >
                      {token.displayText}
                    </span>
                  );
                }

                return (
                  <span key={token.id} className="text-zinc-300">
                    {token.displayText}
                  </span>
                );
              })}
            </div>
          </button>
        )}

        {/* Second Upcoming Line (Subtle 2-line lookahead on desktop) */}
        {upcomingLine && (
          <div className="hidden sm:block mt-3 max-w-3xl text-xs sm:text-sm text-zinc-500 truncate">
            Danach (Z{upcomingIndex + 1}):{' '}
            {upcomingLine.tokens.map((t) => (t.type === 'pause' ? '—' : t.displayText)).join(' ')}
          </div>
        )}
      </div>

      {/* Clickable Line Selector Strip */}
      <div className="border-t border-white/10 bg-[#0B0B10]/70 px-4 py-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {nonEmptyLines.map((line, idx) => {
            const isCurrent = idx === safeIndex;
            return (
              <button
                key={line.lineIndex}
                type="button"
                onClick={() => onSelectLine(idx)}
                className={`px-3 py-1.5 rounded-md text-xs font-mono whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  isCurrent
                    ? 'bg-[#A855F7]/25 border-[#C084FC] text-white font-bold'
                    : 'bg-[#151621] border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                Z{idx + 1} ({line.syllableCount})
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
