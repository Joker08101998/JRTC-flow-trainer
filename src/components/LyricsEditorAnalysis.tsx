import { Sparkles, Trash2 } from 'lucide-react';
import type { ParsedLine } from '../utils/lyricsParser';

interface LyricsEditorAnalysisProps {
  rawText: string;
  onChangeText: (text: string) => void;
  parsedLines: ParsedLine[];
  onLoadDemo: () => void;
  onClear: () => void;
  onJumpToTeleprompterLine: (nonEmptyIndex: number) => void;
}

export function LyricsEditorAnalysis({
  rawText,
  onChangeText,
  parsedLines,
  onLoadDemo,
  onClear,
  onJumpToTeleprompterLine,
}: LyricsEditorAnalysisProps) {
  const nonEmptyLines = parsedLines.filter((l) => !l.isEmpty);
  const totalSyllables = nonEmptyLines.reduce((acc, l) => acc + l.syllableCount, 0);
  const totalStresses = nonEmptyLines.reduce((acc, l) => acc + l.stressCount, 0);

  let nonEmptyCounter = -1;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Left Column: Text-Editor */}
      <section
        aria-label="Lyrics-Editor"
        className="lg:col-span-5 flex flex-col rounded-xl bg-[#11121A] border border-white/10 overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-white">Text-Editor</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              <span className="text-[#2EE59D] font-mono">**Wort**</span> = Betonung ·{' '}
              <span className="text-[#C084FC] font-mono">_ / __</span> = Pause
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLoadDemo}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#A855F7]/20 text-[#E9D5FF] border border-[#A855F7]/45 hover:bg-[#A855F7]/30 hover:border-[#A855F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#2EE59D] shrink-0" />
              <span>Demo-Text laden</span>
            </button>
            <button
              type="button"
              onClick={onClear}
              disabled={!rawText.trim()}
              aria-label="Text leeren"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#171824] text-zinc-300 border border-white/10 hover:text-white hover:border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>Leeren</span>
            </button>
          </div>
        </div>

        <div className="flex-1 p-4 flex flex-col">
          <label htmlFor="lyrics-textarea" className="sr-only">
            Rap-Lyrics eingeben oder einfügen
          </label>
          <textarea
            id="lyrics-textarea"
            value={rawText}
            onChange={(e) => onChangeText(e.target.value)}
            placeholder={`Schreibe oder füge deine Rap-Lyrics hier ein...\nBeispiel:\nMein **Flow** trifft **hart** _ und **bleibt** im **Takt**`}
            spellCheck={false}
            className="w-full flex-1 min-h-[280px] lg:min-h-[380px] resize-y rounded-lg bg-[#0B0B10] border border-white/10 p-4 text-sm sm:text-base leading-relaxed text-zinc-100 placeholder:text-zinc-600 font-sans focus:outline-none focus:border-[#2EE59D]/70 focus:ring-1 focus:ring-[#2EE59D]/40"
          />
          <div className="mt-3 flex items-center justify-between text-xs text-zinc-400 font-mono">
            <span>
              {nonEmptyLines.length} {nonEmptyLines.length === 1 ? 'Zeile' : 'Zeilen'} · {totalSyllables}{' '}
              Silben · {totalStresses} Betonungen
            </span>
            <span className="text-zinc-500">Auto-Gespeichert</span>
          </div>
        </div>
      </section>

      {/* Right Column: Live Flow-Analyse & Silbenzähler */}
      <section
        aria-label="Flow-Analyse und Silbenzähler"
        className="lg:col-span-7 flex flex-col rounded-xl bg-[#11121A] border border-white/10 overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-white">Analyse-Modus</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Richtwert pro 4/4-Takt: 10–16 Silben · Überlänge wird markiert
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-zinc-400 font-mono">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#2EE59D]" aria-hidden="true" />
              Betonung
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-4 h-2 rounded-sm bg-[#A855F7]/70" aria-hidden="true" />
              Pause
            </span>
          </div>
        </div>

        <div className="flex-1 p-4 overflow-y-auto max-h-[460px]" data-testid="analysis-list">
          {nonEmptyLines.length === 0 ? (
            <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center px-6 py-10 border border-dashed border-white/10 rounded-lg bg-[#0B0B10]/50">
              <p className="font-display text-base font-semibold text-zinc-200">
                Noch keine Lyrics in der Analyse
              </p>
              <p className="text-sm text-zinc-400 mt-1.5 max-w-md">
                Gib links eigene Zeilen ein oder lade den 8-Zeilen-Demo-Text, um Betonungen, Pausen-Balken und Silben pro Zeile zu sehen.
              </p>
              <button
                type="button"
                onClick={onLoadDemo}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#2EE59D] text-[#09090D] hover:bg-[#34F5A8] transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Demo-Text laden</span>
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-white/8">
              {parsedLines.map((line) => {
                if (line.isEmpty) {
                  return null;
                }
                nonEmptyCounter += 1;
                const currentNonEmptyIdx = nonEmptyCounter;
                const isTooLong = line.syllableCount > 16;
                const isCompact = line.syllableCount > 0 && line.syllableCount < 8;

                return (
                  <li
                    key={line.lineIndex}
                    data-testid="analysis-row"
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-4 group"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onJumpToTeleprompterLine(currentNonEmptyIdx)}
                        title={`Zeile ${currentNonEmptyIdx + 1} im Teleprompter öffnen`}
                        className="mt-0.5 font-mono text-xs text-zinc-500 hover:text-[#C084FC] w-6 text-right shrink-0 cursor-pointer"
                      >
                        {String(currentNonEmptyIdx + 1).padStart(2, '0')}
                      </button>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm sm:text-[15px] leading-relaxed">
                        {line.tokens.map((token) => {
                          if (token.type === 'pause') {
                            const widthClass = token.pauseUnits >= 2 ? 'w-12' : 'w-6';
                            return (
                              <span
                                key={token.id}
                                data-token-type="pause"
                                title={token.displayText}
                                aria-label={token.displayText}
                                className={`inline-flex items-center justify-center ${widthClass} h-3.5 rounded-sm bg-[#A855F7]/30 border border-[#C084FC]/70 align-middle`}
                              >
                                <span className="w-3/4 h-0.5 rounded-full bg-[#C084FC]" />
                              </span>
                            );
                          }

                          if (token.type === 'stressed') {
                            return (
                              <span
                                key={token.id}
                                data-token-type="stressed"
                                className="px-1.5 py-0.5 rounded bg-[#2EE59D]/18 border border-[#2EE59D]/55 text-[#2EE59D] font-bold tracking-wide"
                              >
                                {token.displayText}
                              </span>
                            );
                          }

                          return (
                            <span key={token.id} data-token-type="word" className="text-zinc-200">
                              {token.displayText}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {/* Automatic Syllable Counter right next to each line */}
                    <div
                      data-testid="syllable-count"
                      className={`shrink-0 text-right font-mono text-xs px-2.5 py-1 rounded border ${
                        isTooLong
                          ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                          : isCompact
                          ? 'bg-[#171824] border-white/10 text-zinc-400'
                          : 'bg-[#151821] border-[#2EE59D]/25 text-[#2EE59D]'
                      }`}
                    >
                      <span className="font-bold">{line.syllableCount}</span>{' '}
                      <span className="text-[11px] opacity-85">
                        {line.syllableCount === 1 ? 'Silbe' : 'Silben'}
                        {isTooLong ? ' · Lang' : ''}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
