// Browser-native sound effects (Web Audio API) & emotion-aware character TTS (Web Speech API).
// Uses phrase-level prosody (pitch, rate, natural pauses) so each line sounds expressive and matches the script.
// Safely no-ops in environments without audio support (e.g. SSR or jsdom tests).

let audioCtx = null;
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
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    // Prime voice list asynchronously on Chrome/Edge
    try {
      window.speechSynthesis.getVoices();
    } catch {
      // Ignore
    }
  }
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
      playTone({ frequency: 540, endFrequency: 640, duration: 0.08, type: 'triangle', volume: 0.045, delay: 0 });
      playTone({ frequency: 680, endFrequency: 780, duration: 0.09, type: 'triangle', volume: 0.04, delay: 0.09 });
      break;
    case 'excited':
    case 'proud':
      playTone({ frequency: 523.25, duration: 0.11, type: 'triangle', volume: 0.04, delay: 0 });
      playTone({ frequency: 659.25, duration: 0.11, type: 'triangle', volume: 0.04, delay: 0.07 });
      playTone({ frequency: 783.99, duration: 0.18, type: 'triangle', volume: 0.045, delay: 0.14 });
      break;
    case 'clever':
      playTone({ frequency: 440, endFrequency: 660, duration: 0.1, type: 'sine', volume: 0.04, delay: 0 });
      break;
    case 'confident':
      playTone({ frequency: 392, duration: 0.1, type: 'triangle', volume: 0.038, delay: 0 });
      playTone({ frequency: 523.25, duration: 0.16, type: 'triangle', volume: 0.04, delay: 0.07 });
      break;
    case 'relieved':
      playTone({ frequency: 493.88, duration: 0.14, type: 'sine', volume: 0.035, delay: 0 });
      playTone({ frequency: 659.25, duration: 0.22, type: 'sine', volume: 0.038, delay: 0.1 });
      break;
    default:
      playTone({ frequency: 460, endFrequency: 560, duration: 0.08, type: 'sine', volume: 0.03 });
  }
}

export function playPop() {
  playTone({ frequency: 420, endFrequency: 620, duration: 0.075, type: 'triangle', volume: 0.035 });
}

export function playStamp() {
  playTone({ frequency: 587.33, duration: 0.12, type: 'triangle', volume: 0.038, delay: 0 });
  playTone({ frequency: 880, duration: 0.2, type: 'triangle', volume: 0.036, delay: 0.07 });
}

export function playWhoosh() {
  playTone({ frequency: 240, endFrequency: 460, duration: 0.13, type: 'sine', volume: 0.025 });
}

export function stopSpeaking() {
  activeRunId += 1;
  if (activePauseTimer) {
    window.clearTimeout(activePauseTimer);
    activePauseTimer = null;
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

  // Prefer natural/neural online voices when available in Edge/Chrome
  const femaleRegex = /gadis|siti|female|zira|samantha|aria|jenny|sonia|natasha|google bahasa indonesia/i;
  const maleRegex = /ardi|male|david|guy|ryan|daniel|alex|mark/i;
  const naturalRegex = /natural|neural|online|google/i;

  const genderMatches = pool.filter((v) =>
    preferredGender === 'female' ? femaleRegex.test(v.name) : maleRegex.test(v.name)
  );

  if (genderMatches.length > 0) {
    const natural = genderMatches.find((v) => naturalRegex.test(v.name));
    return natural || genderMatches[0];
  }

  const naturalAny = pool.find((v) => naturalRegex.test(v.name));
  return naturalAny || pool[0];
}

// Plays an ordered list of script segments with emotion-driven pitch, rate, and dramatic pauses.
export function speakScriptSegments({
  segments = [],
  language = 'id',
  basePitch = 1,
  baseRate = 1,
  gender = 'male',
  onSegmentStart,
  onSpeakingChange,
  onComplete,
} = {}) {
  if (
    typeof window === 'undefined' ||
    !window.speechSynthesis ||
    !Array.isArray(segments) ||
    segments.length === 0
  ) {
    return false;
  }

  stopSpeaking();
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
      utterance.pitch = Math.min(1.5, Math.max(0.6, basePitch + (seg.pitchShift ?? 0)));
      utterance.rate = Math.min(1.35, Math.max(0.75, baseRate + (seg.rateShift ?? 0)));
      utterance.volume = 0.96;
      if (voice) utterance.voice = voice;

      let settled = false;
      const advance = () => {
        if (settled || runId !== activeRunId) return;
        settled = true;
        onSpeakingChange?.(false);
        const pause = seg.pauseAfter ?? 220;
        activePauseTimer = window.setTimeout(() => playSegment(idx + 1), pause);
      };

      utterance.onend = advance;
      utterance.onerror = advance;

      // Safety fallback in case a browser silently drops onend for a chunk
      const estimatedMs = Math.max(1800, spoken.length * 95 + 1200);
      activePauseTimer = window.setTimeout(() => {
        if (!settled && runId === activeRunId) {
          advance();
        }
      }, estimatedMs);

      window.speechSynthesis.speak(utterance);
    } catch {
      onSpeakingChange?.(false);
      onComplete?.();
    }
  };

  playSegment(0);
  return true;
}
