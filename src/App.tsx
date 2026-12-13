import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BeatEngine, type SoundMode } from './audio/beatEngine';
import { BeatControlDeck } from './components/BeatControlDeck';
import { Header } from './components/Header';
import { LyricsEditorAnalysis } from './components/LyricsEditorAnalysis';
import { LiveTeleprompter } from './components/LiveTeleprompter';
import { DEMO_LYRICS, formatLyricsForCopy, parseLyricsText } from './utils/lyricsParser';

type WorkspaceTab = 'editor' | 'teleprompter';

const STORAGE_KEY_TEXT = 'jrtc_flow_trainer_lyrics_v1';
const STORAGE_KEY_BPM = 'jrtc_flow_trainer_bpm_v1';
const STORAGE_KEY_VOLUME = 'jrtc_flow_trainer_volume_v1';

function readStoredText(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY_TEXT) ?? '';
  } catch {
    return '';
  }
}

function readStoredBpm(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_BPM);
    if (!raw) return 92;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? Math.max(60, Math.min(160, parsed)) : 92;
  } catch {
    return 92;
  }
}

function readStoredVolume(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_VOLUME);
    if (!raw) return 0.75;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : 0.75;
  } catch {
    return 0.75;
  }
}

export default function App() {
  const [rawText, setRawText] = useState<string>(readStoredText);
  const [bpm, setBpm] = useState<number>(readStoredBpm);
  const [volume, setVolume] = useState<number>(readStoredVolume);
  const [soundMode, setSoundMode] = useState<SoundMode>('groove');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('editor');

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [barIndex, setBarIndex] = useState(0);
  const [fractionalBeatInBar, setFractionalBeatInBar] = useState(0);
  const [copied, setCopied] = useState(false);

  const engineRef = useRef<BeatEngine | null>(null);
  const rafRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const parsedLines = useMemo(() => parseLyricsText(rawText), [rawText]);
  const nonEmptyLines = useMemo(() => parsedLines.filter((l) => !l.isEmpty), [parsedLines]);
  const lineCount = Math.max(1, nonEmptyLines.length);

  // Persist lyrics, BPM, and volume to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_TEXT, rawText);
    } catch {
      // Ignore storage quota errors
    }
  }, [rawText]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_BPM, String(bpm));
    } catch {
      // Ignore storage quota errors
    }
    engineRef.current?.setBpm(bpm);
  }, [bpm]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_VOLUME, String(volume));
    } catch {
      // Ignore storage quota errors
    }
    engineRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    engineRef.current?.setSoundMode(soundMode);
  }, [soundMode]);

  // Initialize and clean up BeatEngine
  useEffect(() => {
    const engine = new BeatEngine((beat, bar) => {
      setCurrentBeat(beat);
      setBarIndex(bar);
    });
    engine.setBpm(bpm);
    engine.setVolume(volume);
    engine.setSoundMode(soundMode);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Smooth animation loop while playing for teleprompter cursor
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const tick = () => {
      const snap = engineRef.current?.getSnapshot();
      if (snap && snap.isPlaying) {
        setFractionalBeatInBar(snap.fractionalBeatInBar);
        setCurrentBeat(snap.currentBeat);
        setBarIndex(snap.barIndex);
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isPlaying]);

  const handleTogglePlay = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;

    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
    } else {
      engine.start(barIndex % lineCount);
      setIsPlaying(true);
      setActiveTab('teleprompter');
    }
  }, [isPlaying, barIndex, lineCount]);

  const handleSelectLine = useCallback(
    (nonEmptyIdx: number) => {
      const targetBar = Math.max(0, nonEmptyIdx);
      setBarIndex(targetBar);
      setFractionalBeatInBar(0);
      setCurrentBeat(0);
      engineRef.current?.jumpToBar(targetBar);
    },
    []
  );

  const handleJumpFromAnalysis = useCallback(
    (nonEmptyIdx: number) => {
      handleSelectLine(nonEmptyIdx);
      setActiveTab('teleprompter');
    },
    [handleSelectLine]
  );

  const handleLoadDemo = useCallback(() => {
    setRawText(DEMO_LYRICS);
    setBarIndex(0);
    setFractionalBeatInBar(0);
    setCurrentBeat(0);
  }, []);

  const handleClear = useCallback(() => {
    setRawText('');
    setBarIndex(0);
    setFractionalBeatInBar(0);
    setCurrentBeat(0);
    if (isPlaying) {
      engineRef.current?.stop();
      setIsPlaying(false);
    }
  }, [isPlaying]);

  const handleCopyFormatted = useCallback(async () => {
    const formatted = formatLyricsForCopy(rawText);
    if (!formatted) return;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(formatted);
      } else {
        const temp = document.createElement('textarea');
        temp.value = formatted;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy
      const temp = document.createElement('textarea');
      temp.value = formatted;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    }
  }, [rawText]);

  const activeLineIndex = nonEmptyLines.length > 0 ? barIndex % nonEmptyLines.length : 0;

  return (
    <div className="min-h-screen bg-[#09090D] text-[#F3F4F6] flex flex-col">
      <Header
        onSelectHome={() => setActiveTab('editor')}
        onCopyFormatted={handleCopyFormatted}
        copied={copied}
        hasLyrics={nonEmptyLines.length > 0}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-5 flex flex-col gap-4">
        {/* Compact Hero Title + Workspace Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-white">
              Flow &amp; Betonung präzise auf den Takt trainieren
            </h1>
            <p className="hidden sm:block text-sm text-zinc-400 mt-1">
              Markiere Beat-Anker mit <span className="text-[#2EE59D] font-mono">**Wort**</span>, setze Atem-Pausen mit{' '}
              <span className="text-[#C084FC] font-mono">_</span> und rappe direkt auf den integrierten Drum-Loop.
            </p>
          </div>

          {/* Mobile & Quick Workspace Switcher */}
          <div className="inline-flex rounded-lg bg-[#11121A] border border-white/10 p-1 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('editor')}
              className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'editor'
                  ? 'bg-[#2EE59D] text-[#09090D]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Editor &amp; Analyse
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('teleprompter')}
              className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'teleprompter'
                  ? 'bg-[#A855F7] text-white'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Live-Teleprompter
            </button>
          </div>
        </div>

        {/* Persistent Beat-Engine & 4-Beat Visualizer */}
        <BeatControlDeck
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          bpm={bpm}
          onBpmChange={setBpm}
          volume={volume}
          onVolumeChange={setVolume}
          currentBeat={currentBeat}
          barIndex={barIndex}
          soundMode={soundMode}
          onSoundModeChange={setSoundMode}
        />

        {/* Active Workspace View */}
        {activeTab === 'editor' ? (
          <LyricsEditorAnalysis
            rawText={rawText}
            onChangeText={setRawText}
            parsedLines={parsedLines}
            onLoadDemo={handleLoadDemo}
            onClear={handleClear}
            onJumpToTeleprompterLine={handleJumpFromAnalysis}
          />
        ) : (
          <LiveTeleprompter
            lines={parsedLines}
            isPlaying={isPlaying}
            activeLineIndex={activeLineIndex}
            fractionalBeatInBar={fractionalBeatInBar}
            currentBeat={currentBeat}
            onSelectLine={handleSelectLine}
            onBackToEditor={() => setActiveTab('editor')}
            onResetToStart={() => handleSelectLine(0)}
            onLoadDemo={handleLoadDemo}
          />
        )}
      </main>
    </div>
  );
}
