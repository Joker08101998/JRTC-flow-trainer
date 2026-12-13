import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countWordSyllables,
  parseLyricLine,
  parseLyricsText,
  DEMO_LYRICS,
  formatLyricsForCopy,
} from './lyricsParser';
import { buildTimedLine, getActiveTokenIndex } from './flowTiming';

test('countWordSyllables handles German words, umlauts, and diphthongs accurately', () => {
  assert.equal(countWordSyllables('Straßen'), 2);
  assert.equal(countWordSyllables('Neon'), 2);
  assert.equal(countWordSyllables('Takt'), 1);
  assert.equal(countWordSyllables('Silbe'), 2);
  assert.equal(countWordSyllables('Betonung'), 3);
  assert.equal(countWordSyllables('Verzögerung'), 4);
  assert.equal(countWordSyllables('Flow'), 1);
  assert.equal(countWordSyllables('Rhythmus'), 2);
  assert.equal(countWordSyllables('Keine'), 2);
});

test('parseLyricLine extracts **stressed** words, _ pauses, and total syllables', () => {
  const parsed = parseLyricLine('Mein **Flow** trifft **hart** _ und **bleibt** __ im **Takt**', 0);
  assert.equal(parsed.isEmpty, false);
  assert.equal(parsed.stressCount, 4);
  assert.equal(parsed.pauseCount, 2);
  assert.equal(parsed.syllableCount, 8);

  const pauseTokens = parsed.tokens.filter((t) => t.type === 'pause');
  assert.equal(pauseTokens.length, 2);
  assert.equal(pauseTokens[0].pauseUnits, 1);
  assert.equal(pauseTokens[1].pauseUnits, 2);

  const stressedTokens = parsed.tokens.filter((t) => t.type === 'stressed');
  assert.deepEqual(
    stressedTokens.map((t) => t.displayText),
    ['Flow', 'hart', 'bleibt', 'Takt']
  );
});

test('DEMO_LYRICS contains exactly 8 non-empty lines with stresses and pauses', () => {
  const lines = parseLyricsText(DEMO_LYRICS).filter((l) => !l.isEmpty);
  assert.equal(lines.length, 8);
  assert.ok(lines.every((l) => l.stressCount >= 2));
  assert.ok(lines.some((l) => l.pauseCount >= 1));
});

test('buildTimedLine and getActiveTokenIndex advance cursor monotonically across beats', () => {
  const line = parseLyricLine('**Eins** zwei **Drei** _ vier', 0);
  const timed = buildTimedLine(line, 4);
  assert.equal(timed.timedTokens.length, 5);
  assert.equal(timed.timedTokens[0].startBeat, 0);
  assert.equal(timed.timedTokens[4].endBeat, 4);

  const indices = [0, 0.9, 1.8, 2.7, 3.8].map((b) => getActiveTokenIndex(timed, b));
  assert.equal(indices[0], 0);
  assert.equal(indices[indices.length - 1], 4);
  for (let i = 1; i < indices.length; i++) {
    assert.ok(indices[i] >= indices[i - 1]);
  }
});

test('formatLyricsForCopy appends syllable metadata per line', () => {
  const formatted = formatLyricsForCopy('**Eins** zwei drei\n\nVier fünf');
  assert.match(formatted, /\*\*Eins\*\* zwei drei\s+\[3 Silben\]/);
  assert.match(formatted, /Vier fünf\s+\[2 Silben\]/);
});
