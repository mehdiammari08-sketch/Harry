import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  Eye,
  Film,
  Layers,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Send,
} from 'lucide-react';
import {
  CHAPTER_MAP,
  FABRICATION_CHAPTERS,
  FOUR_COMPONENTS,
  SUGGESTED_QUESTIONS,
} from './data/chapters';
import { Natura3DStage } from './three/naturaScene';
import type {
  VideoChapterId,
  VideoDirectorResponse,
  VideoShot,
} from './types/natura';
import { ProductReferenceModal } from './components/ProductReferenceModal';
import { EmbedCodeModal } from './components/EmbedCodeModal';

interface ActiveSequence {
  chapterId: VideoChapterId;
  title: string;
  visualNote: string;
  shots: VideoShot[];
  totalDurationSec: number;
  isAiDirected: boolean;
  userQuestion?: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function formatSeconds(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function inferImmediatePreviewChapter(q: string): VideoChapterId {
  const low = q.toLowerCase();
  if (low.includes('vitamine') || low.includes('10%') || low.includes('10 %')) return 'vitamine_e';
  if (low.includes('coco')) return 'huile_coco';
  if (low.includes('cire') || low.includes('abeille')) return 'cire_abeille';
  if (low.includes('karit') || low.includes('carit')) return 'beurre_karite';
  if (low.includes('coul') || low.includes('maroc') || low.includes('pot')) return 'coulage_maroc';
  if (low.includes('éclat') || low.includes('anatomie')) return 'vue_eclatee';
  return 'beurre_karite';
}

export default function App() {
  const initialEmbed = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('embed') === 'true';
  }, []);

  const [isEmbedMode, setIsEmbedMode] = useState<boolean>(initialEmbed);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [timelineProgress, setTimelineProgress] = useState(0);
  const [activeShotIdx, setActiveShotIdx] = useState(0);
  const [question, setQuestion] = useState('');
  const [isDirecting, setIsDirecting] = useState(false);
  const [directorError, setDirectorError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showEmbedModal, setShowEmbedModal] = useState(false);

  const defaultChapter = CHAPTER_MAP.atelier_360;
  const [activeSequence, setActiveSequence] = useState<ActiveSequence>({
    chapterId: defaultChapter.id,
    title: defaultChapter.title,
    visualNote: defaultChapter.visualNote,
    shots: defaultChapter.shots,
    totalDurationSec: defaultChapter.durationSec,
    isAiDirected: false,
  });

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Natura3DStage | null>(null);
  const questionInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const stage = new Natura3DStage(
      container,
      (progress, shotIdx) => {
        setTimelineProgress(progress);
        setActiveShotIdx(shotIdx);
      },
      (lost) => setContextLost(lost),
    );
    stageRef.current = stage;
    stage.setStoryboard(CHAPTER_MAP.atelier_360.shots, 1, true);

    return () => {
      stage.dispose();
      stageRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key.toLowerCase() === 'h') {
        setDockCollapsed((prev) => !prev);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => {
          const next = !prev;
          stageRef.current?.setPlaying(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectChapter = useCallback((chapterId: VideoChapterId) => {
    const ch = CHAPTER_MAP[chapterId];
    setDirectorError(null);
    setActiveShotIdx(0);
    setActiveSequence({
      chapterId: ch.id,
      title: ch.title,
      visualNote: ch.visualNote,
      shots: ch.shots,
      totalDurationSec: ch.durationSec,
      isAiDirected: false,
    });
    setIsPlaying(true);
    stageRef.current?.setStoryboard(ch.shots, 1, true);
  }, []);

  const togglePlayPause = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      stageRef.current?.setPlaying(next);
      return next;
    });
  }, []);

  const askForVideoResponse = useCallback(async (rawQuestion: string) => {
    const clean = rawQuestion.trim();
    if (!clean) return;

    setIsDirecting(true);
    setDirectorError(null);

    // 0 ms optimistic visual start so the 3D camera moves immediately while Gemini directs the storyboard
    const quickId = inferImmediatePreviewChapter(clean);
    const quickChapter = CHAPTER_MAP[quickId];
    setActiveShotIdx(0);
    setActiveSequence({
      chapterId: quickChapter.id,
      title: quickChapter.title,
      visualNote: 'Réalisation de la séquence vidéo personnalisée...',
      shots: quickChapter.shots,
      totalDurationSec: quickChapter.durationSec,
      isAiDirected: true,
      userQuestion: clean,
    });
    setIsPlaying(true);
    stageRef.current?.setStoryboard(quickChapter.shots, 1, true);

    try {
      const res = await fetch('/api/video-director', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: clean }),
      });

      const data = (await res.json()) as VideoDirectorResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Impossible de générer la réponse vidéo.');
      }

      const totalDur = data.shots.reduce((acc, s) => acc + Math.max(1, s.durationSec), 0);
      setActiveShotIdx(0);
      setActiveSequence({
        chapterId: data.shots[0]?.chapterId || quickId,
        title: data.videoTitle,
        visualNote: data.visualNote,
        shots: data.shots,
        totalDurationSec: totalDur,
        isAiDirected: true,
        userQuestion: clean,
      });
      setIsPlaying(true);
      setQuestion('');
      stageRef.current?.setStoryboard(data.shots, data.playbackSpeed || 1, true);
    } catch (err) {
      setDirectorError(
        err instanceof Error
          ? err.message
          : 'Erreur de connexion avec le réalisateur vidéo.',
      );
    } finally {
      setIsDirecting(false);
    }
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void askForVideoResponse(question);
  };

  const handleVoiceToggle = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setDirectorError(
        'La dictée vocale n’est pas prise en charge par ce navigateur. Saisissez votre question ci-dessous.',
      );
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'fr-FR';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript?.trim();
      if (spoken) {
        setQuestion(spoken);
        void askForVideoResponse(spoken);
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setDirectorError(null);
    setIsListening(true);
    recognition.start();
  };

  const handleExportVideo = useCallback(() => {
    const stage = stageRef.current;
    if (!stage || isExportingVideo) return;

    const canvas = stage.getCanvasElement();
    if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      setDirectorError('L’enregistrement vidéo WebM n’est pas pris en charge par ce navigateur.');
      return;
    }

    setDirectorError(null);
    setIsExportingVideo(true);

    // Restart sequence from frame 0 and capture the entire storyboard duration
    stage.setStoryboard(activeSequence.shots, 1, true);
    setIsPlaying(true);

    const stream = canvas.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: BlobPart[] = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `natura-3d-${activeSequence.chapterId}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setIsExportingVideo(false);
    };

    recorder.start();
    const recordMs = Math.min(18000, Math.max(6000, activeSequence.totalDurationSec * 1000));
    window.setTimeout(() => {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    }, recordMs);
  }, [activeSequence, isExportingVideo]);

  const currentShot = activeSequence.shots[activeShotIdx] || activeSequence.shots[0];
  const elapsedSec = timelineProgress * activeSequence.totalDurationSec;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#EBE5DB] text-[#1C1A16]">
      {/* Isolated WebGL 3D Canvas Container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Scène 3D interactive du baume à lèvres Natura"
      />

      {contextLost && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#EBE5DB]/90 p-6 text-center">
          <div className="max-w-md rounded-xl border border-[#1C1A16]/12 bg-[#FAF7F2] p-6">
            <p className="font-display text-2xl font-semibold">
              Contexte 3D en cours de restauration
            </p>
            <p className="mt-2 text-sm text-[#4A463E]">
              La scène WebGL se recharge automatiquement.
            </p>
          </div>
        </div>
      )}

      {/* Top Navigation Bar (hidden in frameless ?embed=true mode) */}
      {!isEmbedMode ? (
        <header className="relative z-10 flex items-center justify-between gap-8 border-b border-[#1C1A16]/10 bg-[#F6F2EA]/94 px-6 py-3.5">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              selectChapter('atelier_360');
            }}
            className="font-display text-2xl font-semibold tracking-wide text-[#1C1A16] whitespace-nowrap shrink-0"
          >
            NATURA
          </a>

          <nav
            aria-label="Navigation principale"
            className="hidden items-center gap-6 text-sm font-medium text-[#4A463E] md:flex"
          >
            <button
              type="button"
              onClick={() => selectChapter('atelier_360')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1C1A16] hover:underline"
            >
              Atelier 3D
            </button>
            <button
              type="button"
              onClick={() => selectChapter('beurre_karite')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1C1A16] hover:underline"
            >
              Fabrication
            </button>
            <button
              type="button"
              onClick={() => setShowProductModal(true)}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1C1A16] hover:underline"
            >
              Produit réel
            </button>
            <button
              type="button"
              onClick={() => setShowEmbedModal(true)}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1C1A16] hover:underline"
            >
              Intégrer
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDockCollapsed(false);
                questionInputRef.current?.focus();
              }}
              className="whitespace-nowrap shrink-0 rounded-lg bg-[#4B5A2B] px-4 py-2 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#3C4921] focus-visible:outline-2 focus-visible:outline-[#4B5A2B]"
            >
              Poser une question
            </button>
          </div>
        </header>
      ) : (
        <div className="pointer-events-none absolute top-3 right-3 left-3 z-10 flex items-center justify-between">
          <span className="pointer-events-auto rounded-lg border border-[#1C1A16]/12 bg-[#FAF7F2]/92 px-3 py-1.5 font-display text-lg font-semibold text-[#1C1A16]">
            NATURA · 3D
          </span>
          <button
            type="button"
            onClick={() => setIsEmbedMode(false)}
            className="pointer-events-auto inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1C1A16]/12 bg-[#FAF7F2]/92 px-3 py-1.5 text-xs font-medium text-[#1C1A16] hover:bg-[#EFECE5]"
          >
            <Code2 className="h-3.5 w-3.5" />
            Quitter l’aperçu intégré
          </button>
        </div>
      )}

      {/* Subtle Top-Left Video Context Strip */}
      <div
        className={`pointer-events-none absolute left-4 z-10 max-w-md ${
          isEmbedMode ? 'top-14' : 'top-20'
        }`}
      >
        <div className="pointer-events-auto rounded-xl border border-[#1C1A16]/10 bg-[#FAF7F2]/92 px-4 py-2.5 shadow-sm">
          <div className="flex items-center justify-between gap-3 text-[11px] font-medium text-[#5A6B36]">
            <span className="inline-flex items-center gap-1.5">
              <Film className="h-3.5 w-3.5 shrink-0" />
              {activeSequence.isAiDirected
                ? 'Mini-film 3D réalisé pour vous'
                : 'Séquence de fabrication 3D'}
            </span>
            <span className="font-mono-tabular text-[#6B665B]">
              Plan {activeShotIdx + 1}/{activeSequence.shots.length}
            </span>
          </div>

          <h1 className="mt-0.5 font-display text-xl leading-tight font-semibold text-[#1C1A16]">
            {activeSequence.title}
          </h1>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#5B564C]">
            <span>{activeSequence.visualNote}</span>
            {currentShot?.telemetryTag && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular font-medium text-[#4B5A2B]">
                  {currentShot.telemetryTag}
                </span>
              </>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 border-t border-[#1C1A16]/10 pt-1.5 text-[11px] text-[#5B564C]">
            {FOUR_COMPONENTS.map((comp, idx) => {
              const isSelected = currentShot?.chapterId === comp.id;
              return (
                <span key={comp.id} className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => selectChapter(comp.id)}
                    className={`transition-colors hover:text-[#1C1A16] hover:underline ${
                      isSelected ? 'font-semibold text-[#4B5A2B] underline' : 'text-[#4A463E]'
                    }`}
                  >
                    {comp.label}
                  </button>
                  {idx < FOUR_COMPONENTS.length - 1 && (
                    <span aria-hidden="true" className="text-[#9E9789]">
                      ·
                    </span>
                  )}
                </span>
              );
            })}
          </div>

          {activeSequence.userQuestion && (
            <p className="mt-1 border-t border-[#1C1A16]/10 pt-1 text-xs italic text-[#3F3B34]">
              « {activeSequence.userQuestion} »
            </p>
          )}
        </div>
      </div>

      {/* Subtle Top-Right Camera & Video Export Utilities */}
      <div
        className={`pointer-events-none absolute right-4 z-10 hidden flex-col items-end gap-2 sm:flex ${
          isEmbedMode ? 'top-14' : 'top-20'
        }`}
      >
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-[#1C1A16]/10 bg-[#FAF7F2]/92 p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => selectChapter('vue_eclatee')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              currentShot?.chapterId === 'vue_eclatee'
                ? 'bg-[#4B5A2B] text-[#FAF7F2]'
                : 'text-[#3F3B34] hover:bg-[#EAE4D8]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Vue éclatée
          </button>
          <button
            type="button"
            onClick={() => stageRef.current?.focusCamera('top_label')}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-[#3F3B34] transition-colors hover:bg-[#EAE4D8]"
          >
            <Eye className="h-3.5 w-3.5" />
            Étiquette 3g
          </button>
          <button
            type="button"
            onClick={handleExportVideo}
            disabled={isExportingVideo}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-[#3F3B34] transition-colors hover:bg-[#EAE4D8] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {isExportingVideo ? 'Capture...' : 'Exporter vidéo'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (currentShot) {
                stageRef.current?.focusCamera(currentShot.cameraPreset);
              }
            }}
            aria-label="Réinitialiser la caméra"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#3F3B34] transition-colors hover:bg-[#EAE4D8]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Unified Collapsible Bottom Video & AI Dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center px-3">
        {currentShot?.subtitle && (
          <div className="pointer-events-auto mb-2.5 max-w-2xl rounded-xl border border-[#FAF7F2]/15 bg-[#1C1A16]/90 px-5 py-2.5 text-center shadow-md">
            <p className="text-sm leading-snug font-medium text-[#FAF7F2]">
              {currentShot.subtitle}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1C1A16]/12 bg-[#FAF7F2]/94 px-3 py-1 text-[11px] font-medium text-[#3F3B34] shadow-sm transition-colors hover:bg-[#EFECE5]"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Afficher les contrôles (H)
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              Mode cinéma (H)
            </>
          )}
        </button>

        <div
          className={`pointer-events-auto w-full max-w-[940px] rounded-2xl border border-[#1C1A16]/12 bg-[#FAF7F2]/95 p-3 shadow-xl transition-transform duration-200 ${
            dockCollapsed
              ? 'pointer-events-none h-0 translate-y-[120%] overflow-hidden p-0 opacity-0'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <form onSubmit={handleSubmit} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  ref={questionInputRef}
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  disabled={isDirecting}
                  placeholder="Posez une question — l’IA réalise une séquence vidéo 3D multi-plans..."
                  aria-label="Question pour obtenir une réponse vidéo 3D"
                  className="h-10 w-full rounded-xl border border-[#1C1A16]/15 bg-[#FFFFFF] pr-4 pl-3.5 text-sm text-[#1C1A16] placeholder:text-[#7A7468] focus:border-[#4B5A2B] focus:outline-none disabled:opacity-60"
                />
              </div>

              <button
                type="button"
                onClick={handleVoiceToggle}
                disabled={isDirecting}
                aria-label={isListening ? 'Arrêter le micro' : 'Parler au micro'}
                title={isListening ? 'Arrêter la dictée vocale' : 'Poser la question à la voix'}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  isListening
                    ? 'border-[#8C3B2B] bg-[#8C3B2B] text-[#FAF7F2]'
                    : 'border-[#1C1A16]/15 bg-[#EFECE5] text-[#2C2923] hover:bg-[#E4DDD0]'
                }`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>

              <button
                type="submit"
                disabled={isDirecting || !question.trim()}
                className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#4B5A2B] px-4 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#3C4921] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {isDirecting ? 'Réalisation...' : 'Voir en vidéo'}
              </button>
            </div>

            {directorError && (
              <p role="alert" className="text-xs font-medium text-[#8C2D19]">
                {directorError}
              </p>
            )}

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isDirecting}
                  onClick={() => {
                    setQuestion(q);
                    void askForVideoResponse(q);
                  }}
                  className="whitespace-nowrap shrink-0 rounded-lg border border-[#1C1A16]/10 bg-[#EFECE5] px-2.5 py-1 text-[11px] font-medium text-[#3F3B34] transition-colors hover:border-[#4B5A2B]/40 hover:bg-[#E7E1D5] disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </form>

          {/* Video Timeline Scrubber + Multi-Shot Indicators + Chapter Strip */}
          <div className="mt-2.5 flex flex-col gap-2 border-t border-[#1C1A16]/10 pt-2.5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlayPause}
                aria-label={isPlaying ? 'Mettre en pause la vidéo 3D' : 'Lire la vidéo 3D'}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#1C1A16]/12 bg-[#EFECE5] text-[#1C1A16] transition-colors hover:bg-[#E4DDD0]"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>

              <div className="relative flex flex-1 items-center">
                <input
                  type="range"
                  min={0}
                  max={1000}
                  value={Math.round(timelineProgress * 1000)}
                  onChange={(e) => {
                    const next = Number(e.target.value) / 1000;
                    setTimelineProgress(next);
                    stageRef.current?.scrubTo(next);
                  }}
                  aria-label="Progression de la séquence vidéo 3D"
                  className="h-1.5 w-full cursor-pointer accent-[#4B5A2B]"
                />
              </div>

              <span className="font-mono-tabular shrink-0 text-[11px] text-[#5B564C]">
                {formatSeconds(elapsedSec)} / {formatSeconds(activeSequence.totalDurationSec)}
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {FABRICATION_CHAPTERS.map((ch) => {
                const active = activeSequence.chapterId === ch.id && !activeSequence.isAiDirected;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => selectChapter(ch.id)}
                    className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#1C1A16] text-[#FAF7F2]'
                        : 'bg-[#EFECE5] text-[#3F3B34] hover:bg-[#E4DDD0]'
                    }`}
                  >
                    {ch.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ProductReferenceModal
        isOpen={showProductModal}
        onClose={() => setShowProductModal(false)}
        onJumpToChapter={(chId) => selectChapter(chId)}
      />

      <EmbedCodeModal
        isOpen={showEmbedModal}
        onClose={() => setShowEmbedModal(false)}
        onToggleEmbedPreview={() => setIsEmbedMode(true)}
      />
    </div>
  );
}
