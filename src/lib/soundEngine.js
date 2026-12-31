// Gapless per-segment studio neural MP3 player + subtle Web Audio API SFX.
// Each phrase segment plays its own expressive MP3 clip (/audio/story/{lang}-{sceneId}-{idx}.mp3)
// so intonation, emotion, facial expression, and text highlight stay 100% millisecond-synced.

let audioCtx = null;
let activeAudio = null;
let activeRunId = 0;
let activePauseTimer = null;
const preloadedMap = new Map();

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio() {
  getAudioContext();
}

export function playTone({
  frequency = 520,
  endFrequency = null,
  duration = 0.08,
  type = 'sine',
  volume = 0.04,
  delay = 0,
} = {}) {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, startTime);
    if (endFrequency !== null) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, endFrequency),
        startTime + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  } catch {
    // Ignore autoplay restrictions
  }
}

export function playEmotionCue(emotion = 'calm') {
  switch (emotion) {
    case 'urgent':
      playTone({ frequency: 540, endFrequency: 640, duration: 0.075, type: 'triangle', volume: 0.032, delay: 0 });
      playTone({ frequency: 680, endFrequency: 780, duration: 0.085, type: 'triangle', volume: 0.03, delay: 0.08 });
      break;
    case 'excited':
    case 'proud':
      playTone({ frequency: 523.25, duration: 0.09, type: 'triangle', volume: 0.028, delay: 0 });
      playTone({ frequency: 659.25, duration: 0.09, type: 'triangle', volume: 0.028, delay: 0.06 });
      playTone({ frequency: 783.99, duration: 0.14, type: 'triangle', volume: 0.032, delay: 0.12 });
      break;
    case 'clever':
      playTone({ frequency: 440, endFrequency: 660, duration: 0.085, type: 'sine', volume: 0.028, delay: 0 });
      break;
    case 'confident':
      playTone({ frequency: 392, duration: 0.08, type: 'triangle', volume: 0.026, delay: 0 });
      playTone({ frequency: 523.25, duration: 0.12, type: 'triangle', volume: 0.028, delay: 0.06 });
      break;
    case 'relieved':
      playTone({ frequency: 493.88, duration: 0.11, type: 'sine', volume: 0.025, delay: 0 });
      playTone({ frequency: 659.25, duration: 0.18, type: 'sine', volume: 0.028, delay: 0.08 });
      break;
    default:
      playTone({ frequency: 460, endFrequency: 560, duration: 0.065, type: 'sine', volume: 0.022 });
  }
}

export function playStamp() {
  playTone({ frequency: 587.33, duration: 0.1, type: 'triangle', volume: 0.028, delay: 0 });
  playTone({ frequency: 880, duration: 0.16, type: 'triangle', volume: 0.026, delay: 0.065 });
}

export function playWhoosh() {
  playTone({ frequency: 240, endFrequency: 460, duration: 0.11, type: 'sine', volume: 0.02 });
}

export function preloadSceneAudio(sceneId, language = 'id', segmentCount = 3) {
  if (typeof window === 'undefined' || typeof window.Audio !== 'function' || !sceneId) return;
  const langPrefix = language === 'en' ? 'en' : 'id';
  for (let i = 0; i < segmentCount; i += 1) {
    const src = `/audio/story/${langPrefix}-${sceneId}-${i}.mp3`;
    if (!preloadedMap.has(src)) {
      const audio = new window.Audio(src);
      audio.preload = 'auto';
      preloadedMap.set(src, audio);
    }
  }
}

export function stopSpeaking() {
  activeRunId += 1;
  if (activePauseTimer) {
    window.clearTimeout(activePauseTimer);
    activePauseTimer = null;
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore cleanup errors
    }
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel quirks
    }
  }
}

function getVoicesSafely() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return [];
  try {
    return window.speechSynthesis.getVoices?.() || [];
  } catch {
    return [];
  }
}

function pickVoice(language = 'id', preferredGender = 'male') {
  const voices = getVoicesSafely();
  if (voices.length === 0) return null;

  const prefix = language === 'en' ? 'en' : 'id';
  const exactPool = voices.filter((v) =>
    String(v.lang || '').toLowerCase().startsWith(prefix)
  );
  const pool = exactPool.length > 0 ? exactPool : voices;

  const femaleRegex = /gadis|siti|female|zira|samantha|aria|ava|emma|google bahasa indonesia/i;
  const maleRegex = /ardi|male|david|andrew|brian|guy|daniel|alex/i;
  const naturalRegex = /natural|neural|online|google/i;

  const genderMatches = pool.filter((v) =>
    preferredGender === 'female' ? femaleRegex.test(v.name) : maleRegex.test(v.name)
  );
  if (genderMatches.length > 0) {
    return genderMatches.find((v) => naturalRegex.test(v.name)) || genderMatches[0];
  }
  return pool.find((v) => naturalRegex.test(v.name)) || pool[0];
}

function playSingleFallbackTts({ seg, language, basePitch, baseRate, gender, runId, onDone }) {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    onDone?.();
    return;
  }
  try {
    const utterance = new SpeechSynthesisUtterance(seg.spoken || seg.text);
    utterance.lang = language === 'en' ? 'en-US' : 'id-ID';
    utterance.pitch = Math.min(1.4, Math.max(0.65, basePitch + (seg.pitchHz ?? 0) * 0.015));
    utterance.rate = Math.min(1.3, Math.max(0.8, baseRate + (seg.ratePct ?? 0) * 0.008));
    utterance.volume = 0.95;
    const voice = pickVoice(language, gender);
    if (voice) utterance.voice = voice;

    let finished = false;
    const finish = () => {
      if (finished || runId !== activeRunId) return;
      finished = true;
      onDone?.();
    };
    utterance.onend = finish;
    utterance.onerror = finish;
    window.speechSynthesis.speak(utterance);
  } catch {
    onDone?.();
  }
}

// Plays each segment's dedicated neural MP3 clip in exact sequence with natural dramatic pauses.
export function speakScriptSegments({
  sceneId,
  segments = [],
  language = 'id',
  basePitch = 1,
  baseRate = 1,
  gender = 'male',
  onSegmentStart,
  onSpeakingChange,
  onComplete,
} = {}) {
  if (!Array.isArray(segments) || segments.length === 0) return false;

  stopSpeaking();
  const runId = activeRunId;
  const langPrefix = language === 'en' ? 'en' : 'id';

  // Warm cache for this scene immediately
  preloadSceneAudio(sceneId, language, segments.length);

  const playSegmentAt = (idx) => {
    if (runId !== activeRunId) return;

    if (idx >= segments.length) {
      onSpeakingChange?.(false);
      onComplete?.();
      return;
    }

    const seg = segments[idx];
    onSegmentStart?.(idx, seg);

    const scheduleNext = () => {
      if (runId !== activeRunId) return;
      onSpeakingChange?.(false);
      const pause = idx < segments.length - 1 ? (seg.pauseAfter ?? 220) : 0;
      activePauseTimer = window.setTimeout(() => playSegmentAt(idx + 1), pause);
    };

    if (typeof window === 'undefined' || typeof window.Audio !== 'function' || !sceneId) {
      onSpeakingChange?.(true);
      playSingleFallbackTts({
        seg,
        language,
        basePitch,
        baseRate,
        gender,
        runId,
        onDone: scheduleNext,
      });
      return;
    }

    const src = `/audio/story/${langPrefix}-${sceneId}-${idx}.mp3`;
    const cached = preloadedMap.get(src);
    const audio = cached || new window.Audio(src);
    audio.currentTime = 0;
    audio.volume = 0.98;
    activeAudio = audio;

    let settled = false;
    const handleEnded = () => {
      if (settled || runId !== activeRunId) return;
      settled = true;
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('playing', handlePlaying);
      activeAudio = null;
      scheduleNext();
    };

    const handlePlaying = () => {
      if (runId !== activeRunId) return;
      onSpeakingChange?.(true);
    };

    const handleError = () => {
      if (settled || runId !== activeRunId) return;
      settled = true;
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('playing', handlePlaying);
      activeAudio = null;
      onSpeakingChange?.(true);
      playSingleFallbackTts({
        seg,
        language,
        basePitch,
        baseRate,
        gender,
        runId,
        onDone: scheduleNext,
      });
    };

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    audio.addEventListener('playing', handlePlaying);

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(handleError);
    }
  };

  playSegmentAt(0);
  return true;
}
