// Studio neural voice player (local MP3 in /audio/story/) + crisp Web Audio API SFX.
// Falls back to Web Speech API only if an audio file fails to load (e.g. missing asset).
// Safely no-ops in environments without audio support (SSR / jsdom tests).

let audioCtx = null;
let activeAudio = null;
let activeRunId = 0;
let activePauseTimer = null;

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
  volume = 0.05,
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
      playTone({ frequency: 540, endFrequency: 640, duration: 0.08, type: 'triangle', volume: 0.04, delay: 0 });
      playTone({ frequency: 680, endFrequency: 780, duration: 0.09, type: 'triangle', volume: 0.036, delay: 0.09 });
      break;
    case 'excited':
    case 'proud':
      playTone({ frequency: 523.25, duration: 0.1, type: 'triangle', volume: 0.036, delay: 0 });
      playTone({ frequency: 659.25, duration: 0.1, type: 'triangle', volume: 0.036, delay: 0.07 });
      playTone({ frequency: 783.99, duration: 0.16, type: 'triangle', volume: 0.04, delay: 0.14 });
      break;
    case 'clever':
      playTone({ frequency: 440, endFrequency: 660, duration: 0.09, type: 'sine', volume: 0.035, delay: 0 });
      break;
    case 'confident':
      playTone({ frequency: 392, duration: 0.09, type: 'triangle', volume: 0.032, delay: 0 });
      playTone({ frequency: 523.25, duration: 0.14, type: 'triangle', volume: 0.034, delay: 0.07 });
      break;
    case 'relieved':
      playTone({ frequency: 493.88, duration: 0.12, type: 'sine', volume: 0.03, delay: 0 });
      playTone({ frequency: 659.25, duration: 0.2, type: 'sine', volume: 0.034, delay: 0.09 });
      break;
    default:
      playTone({ frequency: 460, endFrequency: 560, duration: 0.07, type: 'sine', volume: 0.028 });
  }
}

export function playPop() {
  playTone({ frequency: 420, endFrequency: 620, duration: 0.075, type: 'triangle', volume: 0.03 });
}

export function playStamp() {
  playTone({ frequency: 587.33, duration: 0.12, type: 'triangle', volume: 0.035, delay: 0 });
  playTone({ frequency: 880, duration: 0.18, type: 'triangle', volume: 0.032, delay: 0.07 });
}

export function playWhoosh() {
  playTone({ frequency: 240, endFrequency: 460, duration: 0.12, type: 'sine', volume: 0.022 });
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
      activeAudio.src = '';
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

// Compute weighted segment boundaries by character length so phrase highlights track natural speech timing.
function computeSegmentBounds(segments) {
  const weights = segments.map((s) => Math.max(6, (s.spoken || s.text || '').length));
  const total = weights.reduce((a, b) => a + b, 0);
  let cursor = 0;
  return weights.map((w) => {
    const start = cursor / total;
    cursor += w;
    return { start, end: cursor / total };
  });
}

function playNeuralAudioClip({
  sceneId,
  language,
  segments,
  onSegmentStart,
  onSpeakingChange,
  onComplete,
  onFallback,
}) {
  if (typeof window === 'undefined' || typeof window.Audio !== 'function') {
    onFallback?.();
    return false;
  }

  const runId = activeRunId;
  const langPrefix = language === 'en' ? 'en' : 'id';
  const src = `/audio/story/${langPrefix}-${sceneId}.mp3`;
  const bounds = computeSegmentBounds(segments);
  let lastSegIdx = -1;

  const audio = new window.Audio(src);
  audio.preload = 'auto';
  audio.volume = 0.98;
  activeAudio = audio;

  const notifySegment = () => {
    if (runId !== activeRunId || !audio.duration || Number.isNaN(audio.duration)) return;
    const ratio = Math.min(0.999, Math.max(0, audio.currentTime / audio.duration));
    const idx = bounds.findIndex((b) => ratio >= b.start && ratio <= b.end);
    const resolvedIdx = idx >= 0 ? idx : bounds.length - 1;
    if (resolvedIdx !== lastSegIdx) {
      lastSegIdx = resolvedIdx;
      onSegmentStart?.(resolvedIdx, segments[resolvedIdx]);
    }
  };

  audio.addEventListener('timeupdate', notifySegment);
  audio.addEventListener('playing', () => {
    if (runId !== activeRunId) return;
    onSpeakingChange?.(true);
    if (lastSegIdx === -1) {
      lastSegIdx = 0;
      onSegmentStart?.(0, segments[0]);
    }
  });
  audio.addEventListener('ended', () => {
    if (runId !== activeRunId) return;
    onSpeakingChange?.(false);
    activeAudio = null;
    onComplete?.();
  });
  audio.addEventListener('error', () => {
    if (runId !== activeRunId) return;
    activeAudio = null;
    onFallback?.();
  });

  const playPromise = audio.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(() => {
      if (runId !== activeRunId) return;
      activeAudio = null;
      onFallback?.();
    });
  }

  return true;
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

function playFallbackTts({
  segments,
  language,
  basePitch,
  baseRate,
  gender,
  onSegmentStart,
  onSpeakingChange,
  onComplete,
}) {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    onSpeakingChange?.(false);
    return false;
  }

  const runId = activeRunId;
  const voice = pickVoice(language, gender);

  const playSegment = (idx) => {
    if (runId !== activeRunId) return;
    if (idx >= segments.length) {
      onSpeakingChange?.(false);
      onComplete?.();
      return;
    }

    const seg = segments[idx];
    const spoken = seg.spoken || seg.text;
    onSegmentStart?.(idx, seg);
    onSpeakingChange?.(true);

    try {
      const utterance = new SpeechSynthesisUtterance(spoken);
      utterance.lang = language === 'en' ? 'en-US' : 'id-ID';
      utterance.pitch = Math.min(1.4, Math.max(0.65, basePitch + (seg.pitchShift ?? 0)));
      utterance.rate = Math.min(1.3, Math.max(0.8, baseRate + (seg.rateShift ?? 0)));
      utterance.volume = 0.95;
      if (voice) utterance.voice = voice;

      let settled = false;
      const advance = () => {
        if (settled || runId !== activeRunId) return;
        settled = true;
        onSpeakingChange?.(false);
        activePauseTimer = window.setTimeout(() => playSegment(idx + 1), seg.pauseAfter ?? 200);
      };
      utterance.onend = advance;
      utterance.onerror = advance;
      window.speechSynthesis.speak(utterance);
    } catch {
      onSpeakingChange?.(false);
      onComplete?.();
    }
  };

  playSegment(0);
  return true;
}

// Plays studio-grade neural MP3 voice-over matching the exact scene script, with automatic Web Speech fallback.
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

  const fallback = () =>
    playFallbackTts({
      segments,
      language,
      basePitch,
      baseRate,
      gender,
      onSegmentStart,
      onSpeakingChange,
      onComplete,
    });

  if (sceneId) {
    return playNeuralAudioClip({
      sceneId,
      language,
      segments,
      onSegmentStart,
      onSpeakingChange,
      onComplete,
      onFallback: fallback,
    });
  }

  return fallback();
}
