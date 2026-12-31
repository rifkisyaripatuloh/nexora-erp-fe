// Browser-native sound effects (Web Audio API) & character voice-over (Web Speech API).
// Safely no-ops in environments without audio support (e.g. SSR or jsdom tests).

let audioCtx = null;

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
  volume = 0.06,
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
    // Ignore autoplay or restricted-context errors
  }
}

export function playPop() {
  playTone({ frequency: 420, endFrequency: 660, duration: 0.09, type: 'triangle', volume: 0.055 });
}

export function playTick() {
  playTone({ frequency: 980, endFrequency: 720, duration: 0.022, type: 'sine', volume: 0.012 });
}

export function playStamp() {
  // Subtle positive architectural chime (two-note fifth)
  playTone({ frequency: 523.25, duration: 0.14, type: 'triangle', volume: 0.045, delay: 0 });
  playTone({ frequency: 783.99, duration: 0.22, type: 'triangle', volume: 0.045, delay: 0.08 });
}

export function playWhoosh() {
  playTone({ frequency: 240, endFrequency: 480, duration: 0.16, type: 'sine', volume: 0.03 });
}

export function stopSpeaking() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech cancel quirks
  }
}

function pickVoice(langCode, preferredGender = 'male') {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices?.() || [];
  if (voices.length === 0) return null;

  const prefix = langCode === 'en' ? 'en' : 'id';
  const langVoices = voices.filter((v) =>
    String(v.lang || '').toLowerCase().startsWith(prefix)
  );
  if (langVoices.length === 0) return null;

  if (preferredGender === 'female') {
    const match = langVoices.find((v) =>
      /female|gadis|siti|zira|samantha|victoria|google.*id/i.test(v.name)
    );
    if (match) return match;
  }
  if (preferredGender === 'male') {
    const match = langVoices.find((v) =>
      /male|ardi|david|alex|daniel|mark/i.test(v.name)
    );
    if (match) return match;
  }
  return langVoices[0];
}

export function speakLine({
  text,
  language = 'id',
  pitch = 1,
  rate = 1.04,
  gender = 'male',
  onEnd,
} = {}) {
  if (typeof window === 'undefined' || !window.speechSynthesis || !text) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'en' ? 'en-US' : 'id-ID';
    utterance.pitch = pitch;
    utterance.rate = rate;
    utterance.volume = 0.92;

    const voice = pickVoice(language, gender);
    if (voice) utterance.voice = voice;

    if (onEnd) {
      utterance.onend = () => onEnd();
      utterance.onerror = () => onEnd();
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
