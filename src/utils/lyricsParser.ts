export type LyricTokenType = 'word' | 'stressed' | 'pause';

export interface LyricToken {
  id: string;
  type: LyricTokenType;
  text: string;
  /** Raw text without markdown wrappers */
  displayText: string;
  /** Syllable count (words) or pause length (underscores) */
  syllables: number;
  /** Length of underscore run for pause tokens (1 = short, 2+ = long) */
  pauseUnits: number;
}

export interface ParsedLine {
  lineIndex: number;
  raw: string;
  tokens: LyricToken[];
  syllableCount: number;
  stressCount: number;
  pauseCount: number;
  isEmpty: boolean;
}

export const DEMO_LYRICS = `Nachts durch die **Straßen** im **Neon**-Licht _ ich **halt** den **Takt**
Jede **Silbe** sitzt **scharf** wie ein **Schnitt** __ durch die **Nacht**
**Bass** drückt im **Brustkorb**, der **Puls** geht auf **achtzig** _
**Atem** gezügelt, mein **Kopf** bleibt be**dacht** _ ich
**Spitt** auf die **Snare**, genau auf die **Zwei** und die **Vier**
**Keine** Ver**zögerung**, **jeder** Be**tonungs**-Punkt **hier** __
**Lila** die **Wolken**, das **Grün** auf dem **Beat**-Raster **brennt**
**JRTC** Flow-**Training** bis **jeder** den **Rhythmus** er**kennt**`;

/**
 * Counts syllables for a single German/English rap word.
 * Handles German umlauts, diphthongs (ei, au, eu, äu, ie, ai, oi),
 * silent trailing patterns, and numeric tokens cleanly.
 */
export function countWordSyllables(rawWord: string): number {
  const cleaned = rawWord
    .toLowerCase()
    .replace(/[^\wäöüß]/g, '')
    .trim();

  if (!cleaned) {
    return 0;
  }

  // Handle pure digits crudely (1 syllable per digit group if short)
  if (/^\d+$/.test(cleaned)) {
    return Math.max(1, Math.min(4, cleaned.length));
  }

  // Strip trailing non-syllabic single consonants or apostrophe remnants
  const letters = cleaned.replace(/[0-9_]/g, '');
  if (!letters) {
    return 0;
  }

  // Normalize common German & English diphthongs/digraphs into single vowel markers
  // so vowel clusters count accurately while hiatuses like "Neon" (e-o) count as 2 syllables.
  const normalized = letters
    .replace(/qu/g, 'q') // 'qu' is consonant onset, not a separate syllable
    .replace(/(äu|eu|ei|au|ai|oi|oy|ay|ey|ie|ee|oo|aa|ou|ea)/g, 'V')
    .replace(/[aeiouyäöü]/g, 'V');

  const vowelGroups = normalized.match(/V/g);
  if (!vowelGroups) {
    // Consonant-only interjection like "brr", "shh", "hm"
    return 1;
  }

  let count = vowelGroups.length;

  // Common English silent-e loanwords in rap (e.g., "Flow" already 1, "Time", "Beat", "Vibe", "Style")
  // Only subtract if word looks English-like ending in consonant + 'e' and doesn't end in German '-te', '-de', '-ne', '-ge', '-le', '-re', '-se', '-ze'
  // Actually in German, final '-e' IS almost always pronounced (e.g., "Straße", "Silbe", "Keine", "Pause"),
  // so we keep German final -e counted! Only subtract for clear English silent-e endings like 'vibe', 'time', 'style', 'rhyme', 'line', 'game', 'flow' (no e).
  if (
    count > 1 &&
    /(?:ime|ibe|yle|yme|ame|ate|ake|oke|ice|ide|ove|ive|one|ade|ude|ule)$/.test(letters) &&
    !/^(?:eine|keine|meine|deine|seine|beide|leide|weide|kreide|schneide|müde|bude|mode|krone|zone|schone|ohne|sohne|lohn)$/.test(letters)
  ) {
    count -= 1;
  }

  return Math.max(1, count);
}

/**
 * Parses a single lyric line into tokens (`stressed`, `word`, `pause`).
 * Syntax:
 *   - `**text**` -> stressed anchor (also supports partial word stress like `be**dacht**` or `**Neon**-Licht`)
 *   - `_`, `__`, `___` -> pause bar
 */
export function parseLyricLine(raw: string, lineIndex: number): ParsedLine {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      lineIndex,
      raw,
      tokens: [],
      syllableCount: 0,
      stressCount: 0,
      pauseCount: 0,
      isEmpty: true,
    };
  }

  const tokens: LyricToken[] = [];
  let syllableCount = 0;
  let stressCount = 0;
  let pauseCount = 0;

  // Split by whitespace first to preserve word boundaries cleanly, then inspect each chunk
  const chunks = trimmed.split(/\s+/);

  chunks.forEach((chunk, chunkIdx) => {
    // Check if the chunk is purely underscores (pause bar)
    if (/^_+$/.test(chunk)) {
      pauseCount += 1;
      tokens.push({
        id: `l${lineIndex}-t${chunkIdx}`,
        type: 'pause',
        text: chunk,
        displayText: chunk.length > 1 ? 'Lange Pause' : 'Pause',
        syllables: 0,
        pauseUnits: chunk.length,
      });
      return;
    }

    // Check if chunk contains **...** markers
    const hasStressMarkup = /\*\*[^*]+\*\*/.test(chunk);
    const cleanWordForSyllables = chunk.replace(/\*\*/g, '');
    const wordSyllables = countWordSyllables(cleanWordForSyllables);
    syllableCount += wordSyllables;

    if (hasStressMarkup) {
      stressCount += 1;
      tokens.push({
        id: `l${lineIndex}-t${chunkIdx}`,
        type: 'stressed',
        text: chunk,
        displayText: cleanWordForSyllables,
        syllables: wordSyllables,
        pauseUnits: 0,
      });
    } else {
      tokens.push({
        id: `l${lineIndex}-t${chunkIdx}`,
        type: 'word',
        text: chunk,
        displayText: chunk,
        syllables: wordSyllables,
        pauseUnits: 0,
      });
    }
  });

  return {
    lineIndex,
    raw,
    tokens,
    syllableCount,
    stressCount,
    pauseCount,
    isEmpty: false,
  };
}

export function parseLyricsText(text: string): ParsedLine[] {
  const lines = text.split(/\r?\n/);
  return lines.map((line, index) => parseLyricLine(line, index));
}

export function formatLyricsForCopy(text: string): string {
  const parsed = parseLyricsText(text);
  const nonEmpty = parsed.filter((l) => !l.isEmpty);
  if (nonEmpty.length === 0) {
    return '';
  }

  return parsed
    .map((line) => {
      if (line.isEmpty) {
        return '';
      }
      const sylLabel = `${line.syllableCount} Silben`;
      return `${line.raw.trim()}  [${sylLabel}]`;
    })
    .join('\n');
}
