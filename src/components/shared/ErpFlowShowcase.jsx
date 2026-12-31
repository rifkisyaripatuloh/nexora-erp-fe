import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Boxes,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Database,
  MousePointerClick,
  Pause,
  Play,
  RotateCcw,
  Scale,
  ShoppingBag,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CharacterPortrait } from './CharacterPortrait';
import {
  CAST_ORDER,
  CHARACTERS,
  EMOTION_LABELS,
  STORY_SCENES,
} from './storyScript';
import { useTranslation } from '@/i18n';
import { cn } from '@/lib/utils';
import {
  playEmotionCue,
  playStamp,
  playWhoosh,
  preloadSceneAudio,
  speakScriptSegments,
  stopSpeaking,
  unlockAudio,
} from '@/lib/soundEngine';

const SCENE_ICONS = {
  master: Database,
  sales: ShoppingBag,
  inventory: Boxes,
  purchasing: ClipboardCheck,
  finance: Scale,
  hr: Users,
};

function VoiceEqualizer({ color, active }) {
  return (
    <div className="flex h-3.5 items-end gap-[2px] shrink-0" aria-hidden="true">
      {['animate-eq-1', 'animate-eq-2', 'animate-eq-3', 'animate-eq-4'].map((cls, i) => (
        <span
          key={i}
          className={cn('w-[2.5px] rounded-full origin-bottom', active ? cls : 'opacity-35')}
          style={{
            height: active ? '13px' : '4px',
            backgroundColor: color,
          }}
        />
      ))}
    </div>
  );
}

// Claude-style step-by-step interactive walkthrough panel synced with active voice segment index.
function WalkthroughStepsPanel({ scene, activeStepIdx, language }) {
  const isEn = language === 'en';
  const steps = isEn ? scene.steps.en : scene.steps.id;

  return (
    <div className="rounded-xl border border-white/12 bg-[#070B12] p-4 space-y-3">
      {/* Mini app route header */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="font-mono text-[10px] font-bold uppercase tracking-wider shrink-0"
            style={{ color: scene.accent }}
          >
            STEP {scene.index}/06
          </span>
          <span className="text-slate-600">·</span>
          <h3 className="font-display text-sm font-semibold text-white truncate">
            {isEn ? scene.title.en : scene.title.id}
          </h3>
        </div>
        <span className="hidden sm:inline-flex items-center rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-slate-400 shrink-0">
          {scene.route}
        </span>
      </div>

      {/* 3 Animated Action Steps synced with narration */}
      <div className="grid gap-2 sm:grid-cols-3">
        {steps.map((step, idx) => {
          const isCurrent = idx === activeStepIdx;
          const isDone = idx < activeStepIdx;

          return (
            <div
              key={step.code}
              className={cn(
                'relative rounded-lg border p-3 transition-all duration-300',
                isCurrent
                  ? 'border-white/25 bg-white/[0.07] shadow-[0_0_20px_rgba(255,255,255,0.04)]'
                  : isDone
                    ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                    : 'border-white/[0.07] bg-white/[0.02] opacity-65'
              )}
              style={isCurrent ? { borderColor: `${scene.accent}77` } : undefined}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className={cn(
                    'inline-flex h-5 w-5 items-center justify-center rounded font-mono text-[10px] font-bold',
                    isDone && 'bg-emerald-500/20 text-emerald-300',
                    !isCurrent && !isDone && 'bg-white/10 text-slate-400'
                  )}
                  style={
                    isCurrent
                      ? { backgroundColor: `${scene.accent}28`, color: scene.accent }
                      : undefined
                  }
                >
                  {isDone ? <Check className="h-3 w-3" /> : step.code}
                </span>

                {isCurrent && (
                  <MousePointerClick
                    className="h-3.5 w-3.5 animate-pulse"
                    style={{ color: scene.accent }}
                  />
                )}
              </div>

              <p
                className={cn(
                  'text-xs font-semibold leading-snug',
                  isCurrent ? 'text-white' : isDone ? 'text-emerald-100' : 'text-slate-300'
                )}
              >
                {step.label}
              </p>
              <p className="mt-1 font-mono text-[10px] leading-snug text-slate-400">
                {step.hint}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ErpFlowShowcase({ compact = false }) {
  const { language } = useTranslation();
  const isEn = language === 'en';
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [activeSegmentIdx, setActiveSegmentIdx] = useState(0);
  const [activeEmotion, setActiveEmotion] = useState(STORY_SCENES[0].emotion);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);

  const timerRef = useRef(null);
  const scene = STORY_SCENES[activeIndex];
  const speaker = CHARACTERS[scene.speaker];
  const segments = isEn ? scene.segments.en : scene.segments.id;
  const emotionMeta = EMOTION_LABELS[activeEmotion] || EMOTION_LABELS.calm;

  const clearTimers = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    const nextScene = STORY_SCENES[(activeIndex + 1) % STORY_SCENES.length];
    const nextSegs = isEn ? nextScene.segments.en : nextScene.segments.id;
    preloadSceneAudio(nextScene.id, language, nextSegs.length);
  }, [activeIndex, language, isEn]);

  const goToScene = useCallback(
    (nextIdx, withSfx = true) => {
      stopSpeaking();
      clearTimers();
      setActiveIndex(nextIdx);
      setActiveSegmentIdx(0);
      setActiveEmotion(STORY_SCENES[nextIdx].emotion);
      setCycleKey((k) => k + 1);
      if (withSfx && soundEnabled) {
        playWhoosh();
      }
    },
    [soundEnabled]
  );

  useEffect(() => {
    return () => {
      stopSpeaking();
      clearTimers();
    };
  }, []);

  useEffect(() => {
    clearTimers();
    stopSpeaking();
    setIsSpeaking(false);
    setActiveSegmentIdx(0);
    setActiveEmotion(scene.emotion);

    if (!playing) return undefined;

    if (soundEnabled) {
      playEmotionCue(scene.emotion);
      speakScriptSegments({
        sceneId: scene.id,
        segments,
        language,
        basePitch: speaker.basePitch,
        baseRate: speaker.baseRate,
        gender: speaker.gender,
        onSegmentStart: (idx, seg) => {
          setActiveSegmentIdx(idx);
          if (seg.emotion) setActiveEmotion(seg.emotion);
        },
        onSpeakingChange: (speakingNow) => {
          setIsSpeaking(speakingNow);
        },
        onComplete: () => {
          setIsSpeaking(false);
          playStamp();
          timerRef.current = window.setTimeout(() => {
            setActiveIndex((prev) => (prev + 1) % STORY_SCENES.length);
            setCycleKey((k) => k + 1);
          }, 750);
        },
      });
    } else {
      let idx = 0;
      const stepMs = 2000;
      const step = () => {
        if (idx < segments.length - 1) {
          idx += 1;
          setActiveSegmentIdx(idx);
          setActiveEmotion(segments[idx].emotion || scene.emotion);
          timerRef.current = window.setTimeout(step, stepMs);
        } else {
          timerRef.current = window.setTimeout(() => {
            setActiveIndex((prev) => (prev + 1) % STORY_SCENES.length);
            setCycleKey((k) => k + 1);
          }, stepMs);
        }
      };
      timerRef.current = window.setTimeout(step, stepMs);
    }

    return () => {
      clearTimers();
      stopSpeaking();
    };
  }, [activeIndex, playing, soundEnabled, language, scene, segments, speaker]);

  const handleToggleSound = () => {
    unlockAudio();
    setSoundEnabled((prev) => {
      const next = !prev;
      if (!next) {
        stopSpeaking();
        setIsSpeaking(false);
      } else {
        setPlaying(true);
      }
      return next;
    });
  };

  const handleReplay = () => {
    unlockAudio();
    setPlaying(true);
    goToScene(0, true);
  };

  return (
    <div className={cn('w-full space-y-4', compact ? 'text-white' : '')}>
      {/* 1. Segmented Story Progress Bars */}
      <div className="grid grid-cols-6 gap-1.5" role="tablist" aria-label="Story scenes">
        {STORY_SCENES.map((s, idx) => {
          const isActive = idx === activeIndex;
          const isPast = idx < activeIndex;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`Scene ${s.index}: ${isEn ? s.label.en : s.label.id}`}
              onClick={() => goToScene(idx)}
              className="group py-1 cursor-pointer"
            >
              <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/15 group-hover:bg-white/25 transition-colors">
                {isPast && (
                  <div className="h-full w-full" style={{ backgroundColor: s.accent }} />
                )}
                {isActive && (
                  <div
                    key={`${cycleKey}-${playing}-${soundEnabled}`}
                    className={cn(
                      'h-full w-full',
                      playing && !soundEnabled ? 'animate-fill-story' : ''
                    )}
                    style={{
                      backgroundColor: s.accent,
                      opacity: playing ? 1 : 0.6,
                    }}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* 2. Header & Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-blue-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              {isEn ? 'INTERACTIVE GUIDE // STEP-BY-STEP' : 'PANDUAN INTERAKTIF // LANGKAH DEMI LANGKAH'}
            </span>
          </div>
          <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold leading-snug text-white">
            {isEn
              ? 'How to run your business in 6 steps.'
              : 'Cara menggunakan NEXORA ERP dalam 6 langkah.'}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={soundEnabled}
            className={cn(
              'inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-all',
              soundEnabled
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                : 'border-blue-400/50 bg-blue-500/15 text-blue-200 hover:bg-blue-500/25'
            )}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                <span>{isEn ? 'Sound On' : 'Suara Aktif'}</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                <span>{isEn ? 'Enable Voice' : 'Putar Suara'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause story' : 'Play story'}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay story"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 3. Cast Stage (4 Unique Animated Characters) */}
      <div className="grid grid-cols-4 gap-2.5">
        {CAST_ORDER.map((charId) => {
          const c = CHARACTERS[charId];
          const isActiveSpeaker = scene.speaker === charId;
          const sceneIdx = STORY_SCENES.findIndex((s) => s.speaker === charId);
          return (
            <button
              key={charId}
              type="button"
              onClick={() => sceneIdx >= 0 && goToScene(sceneIdx)}
              className={cn(
                'flex flex-col items-center gap-1.5 rounded-lg border p-2 transition-all duration-300',
                isActiveSpeaker
                  ? 'border-white/25 bg-white/[0.08]'
                  : 'border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.05]'
              )}
            >
              <CharacterPortrait
                characterId={charId}
                emotion={isActiveSpeaker ? activeEmotion : 'calm'}
                speaking={isActiveSpeaker && (isSpeaking || (playing && !soundEnabled))}
                active={isActiveSpeaker}
                className="h-11 w-11 sm:h-12 sm:w-12"
              />
              <div className="text-center min-w-0 w-full">
                <p
                  className={cn(
                    'text-[11px] font-semibold truncate',
                    isActiveSpeaker ? 'text-white' : 'text-slate-400'
                  )}
                >
                  {c.name}
                </p>
                <p className="font-mono text-[9px] uppercase tracking-wider text-slate-500 truncate">
                  {isEn ? c.role.en : c.role.id}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* 4. Modern Dialogue Card with Exact Per-Segment Voice Highlight */}
      <div
        key={`card-${scene.id}-${cycleKey}`}
        className="rounded-xl border border-white/15 bg-[#0C1322]/95 p-4 sm:p-5 space-y-3.5 animate-bubble-enter"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: speaker.color }}
            />
            <span className="font-display text-sm font-bold text-white">
              {speaker.name}
            </span>
            <span className="text-slate-600">·</span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 truncate">
              {isEn ? speaker.role.en : speaker.role.id}
            </span>
            <span className="font-mono text-[10px] text-slate-500">{scene.time}</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className="rounded border px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest"
              style={{
                color: emotionMeta.color,
                borderColor: `${emotionMeta.color}44`,
                backgroundColor: `${emotionMeta.color}18`,
              }}
            >
              {isEn ? emotionMeta.en : emotionMeta.id}
            </span>
            <VoiceEqualizer
              color={speaker.color}
              active={isSpeaking || (playing && !soundEnabled)}
            />
          </div>
        </div>

        <p className="text-[13px] sm:text-sm leading-relaxed text-slate-300 min-h-[48px]">
          “
          {segments.map((seg, idx) => {
            const isCurrent = idx === activeSegmentIdx;
            const isDone = idx < activeSegmentIdx;
            return (
              <span
                key={idx}
                className={cn(
                  'transition-colors duration-200 rounded px-0.5',
                  isCurrent && 'text-white font-medium bg-white/[0.09]',
                  isDone && 'text-slate-200',
                  !isCurrent && !isDone && 'text-slate-500'
                )}
              >
                {seg.text}
                {idx < segments.length - 1 ? ' ' : ''}
              </span>
            );
          })}
          ”
        </p>

        <div className="flex items-center justify-between gap-3 pt-0.5">
          <span
            className="inline-flex items-center rounded border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest"
            style={{
              backgroundColor: `${scene.accent}18`,
              borderColor: `${scene.accent}55`,
              color: scene.accent,
            }}
          >
            {isEn ? scene.stamp.en : scene.stamp.id}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                goToScene((activeIndex - 1 + STORY_SCENES.length) % STORY_SCENES.length)
              }
              aria-label="Previous scene"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/[0.03] text-slate-300 hover:border-white/30 hover:text-white transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goToScene((activeIndex + 1) % STORY_SCENES.length)}
              aria-label="Next scene"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-white/15 bg-white/[0.03] px-2.5 font-mono text-[10px] uppercase tracking-wider text-slate-200 hover:border-white/30 hover:text-white transition-colors"
            >
              <span>{isEn ? 'Next' : 'Lanjut'}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 5. Claude-Style Detailed Step-by-Step System Guide */}
      <WalkthroughStepsPanel
        scene={scene}
        activeStepIdx={activeSegmentIdx}
        language={language}
      />

      {/* 6. Chapter Selector Strip */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {STORY_SCENES.map((s, idx) => {
          const Icon = SCENE_ICONS[s.id] || Database;
          const active = idx === activeIndex;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => goToScene(idx)}
              className={cn(
                'flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-left transition-all min-w-0',
                active
                  ? 'border-blue-400/60 bg-white/[0.09] text-white'
                  : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:border-white/25 hover:text-slate-200'
              )}
            >
              <Icon className="h-3 w-3 shrink-0" style={active ? { color: s.accent } : undefined} />
              <span className="truncate font-mono text-[10px] font-medium">
                {s.index} {isEn ? s.label.en : s.label.id}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
