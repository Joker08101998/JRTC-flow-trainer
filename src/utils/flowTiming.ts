import type { LyricToken, ParsedLine } from './lyricsParser';

export interface TimedToken {
  token: LyricToken;
  tokenIndex: number;
  startBeat: number;
  endBeat: number;
}

export interface TimedLine {
  line: ParsedLine;
  timedTokens: TimedToken[];
  totalBeats: number;
}

/**
 * Maps each token in a ParsedLine onto beat positions [0, beatsPerBar).
 * Words are weighted by their syllable count; pauses are weighted by pauseUnits * 1.25
 * so breath gaps visibly hold the cursor before moving to the next stressed anchor.
 */
export function buildTimedLine(line: ParsedLine, beatsPerBar = 4): TimedLine {
  if (line.tokens.length === 0) {
    return {
      line,
      timedTokens: [],
      totalBeats: beatsPerBar,
    };
  }

  const weights = line.tokens.map((token) => {
    if (token.type === 'pause') {
      return Math.max(1, token.pauseUnits * 1.25);
    }
    return Math.max(1, token.syllables);
  });

  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  const timedTokens: TimedToken[] = [];
  let cursorBeat = 0;

  line.tokens.forEach((token, idx) => {
    const duration = (weights[idx] / totalWeight) * beatsPerBar;
    const startBeat = cursorBeat;
    const endBeat = idx === line.tokens.length - 1 ? beatsPerBar : cursorBeat + duration;
    timedTokens.push({
      token,
      tokenIndex: idx,
      startBeat,
      endBeat,
    });
    cursorBeat = endBeat;
  });

  return {
    line,
    timedTokens,
    totalBeats: beatsPerBar,
  };
}

/**
 * Finds the active token index inside a timed line for a given beat offset [0, beatsPerBar).
 */
export function getActiveTokenIndex(timedLine: TimedLine, beatInBar: number): number {
  if (timedLine.timedTokens.length === 0) {
    return -1;
  }

  const clampedBeat = Math.max(0, Math.min(timedLine.totalBeats - 0.0001, beatInBar));
  for (let i = 0; i < timedLine.timedTokens.length; i++) {
    const t = timedLine.timedTokens[i];
    if (clampedBeat >= t.startBeat && clampedBeat < t.endBeat) {
      return i;
    }
  }
  return timedLine.timedTokens.length - 1;
}
