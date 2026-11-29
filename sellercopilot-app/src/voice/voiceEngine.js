/**
 * voiceEngine.js
 * Speech-to-Text (STT) and Text-to-Speech (TTS) for SellerCopilot AI.
 * 
 * Strictly restricted to English and Major Indian Languages:
 * - English (en-IN)
 * - Hindi (hi-IN)
 * - Hinglish (auto-handled)
 * - Punjabi (pa-IN)
 * - Bengali (bn-IN)
 * - Tamil (ta-IN)
 * - Telugu (te-IN)
 * - Marathi (mr-IN)
 * - Gujarati (gu-IN)
 * - Kannada (kn-IN)
 * - Malayalam (ml-IN)
 * 
 * Includes 1.4s low-latency silence auto-submit, robust regional voice fallback,
 * safety reset timers against browser TTS hangs, and continuous speech buffering.
 */

export const SUPPORTED_LANGUAGES = [
  { code: 'auto', label: 'Auto Detect (India)', bcp47: 'en-IN' },
  { code: 'en-IN', label: 'English (India)', bcp47: 'en-IN' },
  { code: 'hi-IN', label: 'Hindi (हिंदी)', bcp47: 'hi-IN' },
  { code: 'hinglish', label: 'Hinglish', bcp47: 'en-IN' },
  { code: 'pa-IN', label: 'Punjabi (ਪੰਜਾਬੀ)', bcp47: 'pa-IN' },
  { code: 'bn-IN', label: 'Bengali (বাংলা)', bcp47: 'bn-IN' },
  { code: 'ta-IN', label: 'Tamil (தமிழ்)', bcp47: 'ta-IN' },
  { code: 'te-IN', label: 'Telugu (తెలుగు)', bcp47: 'te-IN' },
  { code: 'mr-IN', label: 'Marathi (मराठी)', bcp47: 'mr-IN' },
  { code: 'gu-IN', label: 'Gujarati (ગુજરાતી)', bcp47: 'gu-IN' },
  { code: 'kn-IN', label: 'Kannada (ಕನ್ನಡ)', bcp47: 'kn-IN' },
  { code: 'ml-IN', label: 'Malayalam (മലയാളം)', bcp47: 'ml-IN' },
];

/**
 * Detect Indian script or Hinglish markers from text input.
 */
export function detectLanguageFromText(text) {
  if (!text || typeof text !== 'string') return 'en-IN';

  // 1. Script checks
  if (/[\u0900-\u097F]/.test(text)) {
    const lower = text.toLowerCase();
    if (lower.includes('आहे') || lower.includes('नाही') || lower.includes('माझे') || lower.includes('करा')) {
      return 'mr-IN';
    }
    return 'hi-IN';
  }
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa-IN'; // Gurmukhi (Punjabi)
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN'; // Bengali
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN'; // Tamil
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN'; // Telugu
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu-IN'; // Gujarati
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN'; // Kannada
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml-IN'; // Malayalam

  // 2. Romanized Indian markers (Hinglish / Romanized Indic)
  const lower = text.toLowerCase().trim();
  const words = lower.split(/\s+/);

  const hinglishMarkers = [
    'kya', 'kaise', 'batao', 'kitna', 'kitni', 'bikri', 'bik', 'mera', 'meri',
    'apna', 'apni', 'dukaan', 'bikega', 'karo', 'karna', 'chahiye', 'hain',
    'nahin', 'nahi', 'accha', 'achha', 'samaan', 'namaste', 'bataiye', 'zyaada',
    'kam', 'paisa', 'paise', 'karen', 'karein', 'humara', 'hamara', 'ye', 'yeh', 'woh'
  ];
  if (words.some((w) => hinglishMarkers.includes(w))) {
    return 'hi-IN';
  }

  const punjabiMarkers = ['ki', 'kiddan', 'daso', 'saada', 'apna', 'dukan', 'vecho', 'chahida'];
  if (words.some((w) => punjabiMarkers.includes(w))) {
    return 'pa-IN';
  }

  const bengaliMarkers = ['kemon', 'koto', 'amader', 'bikri', 'bhalo', 'bolun', 'chai'];
  if (words.some((w) => bengaliMarkers.includes(w))) {
    return 'bn-IN';
  }

  const tamilMarkers = ['enna', 'eppadi', 'enga', 'vilai', 'nalla', 'solunga', 'kudunga'];
  if (words.some((w) => tamilMarkers.includes(w))) {
    return 'ta-IN';
  }

  const teluguMarkers = ['ela', 'enti', 'mana', 'ammukolu', 'cheppandi', 'kavali'];
  if (words.some((w) => teluguMarkers.includes(w))) {
    return 'te-IN';
  }

  return 'en-IN';
}

/**
 * Splits text into natural sentence chunks to prevent browser TTS cutoffs.
 */
function chunkText(text, maxChars = 150) {
  if (!text) return [];
  const rawParts = text.match(/[^.!?\n|।]+[.!?\n|।]?/g) || [text];
  const chunks = [];

  for (const part of rawParts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.length <= maxChars) {
      chunks.push(trimmed);
    } else {
      const words = trimmed.split(/\s+/);
      let current = '';
      for (const word of words) {
        const next = current ? current + ' ' + word : word;
        if (next.length <= maxChars) {
          current = next;
        } else {
          if (current) chunks.push(current);
          current = word;
        }
      }
      if (current) chunks.push(current);
    }
  }

  return chunks.length > 0 ? chunks : [text];
}

/**
 * Pre-warm browser voices on initial script evaluation
 */
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  try {
    window.speechSynthesis.getVoices();
    if ('onvoiceschanged' in window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = () => {
        try {
          window.speechSynthesis.getVoices();
        } catch (e) {}
      };
    }
  } catch (e) {}
}

/**
 * Speech Synthesizer: Matches native voice with immediate English fallback
 * and safety timer so voiceStatus never hangs on missing Indian language voice packs.
 */
let currentSpeechId = 0;
let activeAudioElement = null;

/**
 * Stop any active SpeechSynthesis or Audio stream playback.
 */
export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (e) {}
  }
  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
      activeAudioElement.currentTime = 0;
      activeAudioElement.src = '';
    } catch (e) {}
    activeAudioElement = null;
  }
}

/**
 * Speech Synthesizer:
 * - Uses native window.speechSynthesis when a browser voice is installed.
 * - Automatically falls back to high-quality regional Google TTS audio stream for
 *   Punjabi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, and Malayalam
 *   when user OS lacks offline Indic voice packs.
 */
export function speakText(text, langCode = 'en-IN', callbacks = {}) {
  const { onStart, onEnd, onError, audioMuted = false } = callbacks;

  stopSpeaking();

  if (typeof window === 'undefined') {
    if (onStart) onStart();
    setTimeout(() => onEnd && onEnd(), 500);
    return () => {};
  }

  if (audioMuted || !text || !text.trim()) {
    if (onStart) onStart();
    setTimeout(() => onEnd && onEnd(), 400);
    return () => {};
  }

  const speechId = ++currentSpeechId;
  const cleanStr = text.replace(/[*#_~`"']/g, '').trim();

  let activeCode = langCode;
  if (!activeCode || activeCode === 'auto') {
    activeCode = detectLanguageFromText(cleanStr);
  }
  const targetTag = activeCode.toLowerCase();
  const targetPrefix = targetTag === 'hinglish' ? 'hi' : targetTag.split('-')[0];

  const voices = ('speechSynthesis' in window) ? (window.speechSynthesis.getVoices() || []) : [];

  // 1. Check if a native voice is installed for this specific language
  let matchedVoice = voices.find((v) => v.lang.toLowerCase() === targetTag);
  if (!matchedVoice) {
    matchedVoice = voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix));
  }

  // English fallback matching
  if (!matchedVoice && targetPrefix === 'en') {
    matchedVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
      voices.find((v) => v.default) ||
      voices[0] ||
      null;
  }

  let isCancelled = false;
  let hasTriggeredEnd = false;

  const triggerEnd = () => {
    if (!hasTriggeredEnd) {
      hasTriggeredEnd = true;
      if (onEnd) onEnd();
    }
  };

  // IF NO native browser voice exists for that regional language:
  // Automatically play audio chunks via lightweight /api/tts proxy audio stream
  if (!matchedVoice) {
    const audioChunks = chunkText(cleanStr, 150);
    let currentIdx = 0;
    let hasStarted = false;

    // Safety timeout in case audio network loading stalls
    const estimatedDurationMs = Math.max(3000, cleanStr.length * 90 + 2500);
    const safetyTimeout = setTimeout(() => {
      if (!isCancelled && currentSpeechId === speechId) {
        triggerEnd();
      }
    }, estimatedDurationMs);

    const playNextAudioChunk = () => {
      if (isCancelled || currentSpeechId !== speechId) {
        clearTimeout(safetyTimeout);
        if (activeAudioElement) {
          try {
            activeAudioElement.pause();
            activeAudioElement.currentTime = 0;
            activeAudioElement.src = '';
          } catch (e) {}
          activeAudioElement = null;
        }
        return;
      }

      if (currentIdx >= audioChunks.length) {
        clearTimeout(safetyTimeout);
        activeAudioElement = null;
        triggerEnd();
        return;
      }

      const chunk = audioChunks[currentIdx];
      currentIdx++;

      const tl = targetPrefix; // e.g. 'pa', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'hi'
      const url = `/api/tts?lang=${encodeURIComponent(tl)}&q=${encodeURIComponent(chunk)}`;

      const audio = new Audio();
      activeAudioElement = audio;

      audio.onplay = () => {
        if (!hasStarted) {
          hasStarted = true;
          if (onStart) onStart();
        }
      };

      audio.onended = () => {
        if (!isCancelled && currentSpeechId === speechId) {
          playNextAudioChunk();
        }
      };

      audio.onerror = (e) => {
        console.warn('Regional audio TTS stream error:', e);
        if (!isCancelled && currentSpeechId === speechId) {
          if (currentIdx >= audioChunks.length) {
            clearTimeout(safetyTimeout);
            activeAudioElement = null;
            if (onError) onError(e);
            triggerEnd();
          } else {
            playNextAudioChunk();
          }
        }
      };

      audio.src = url;
      audio.play().catch((playErr) => {
        console.warn('Audio play() stream blocked or failed:', playErr);
        if (!hasStarted && onStart) onStart();
        if (onError) onError(playErr);
        triggerEnd();
      });
    };

    playNextAudioChunk();

    return () => {
      isCancelled = true;
      clearTimeout(safetyTimeout);
      stopSpeaking();
      triggerEnd();
    };
  }

  // IF native browser voice exists: use window.speechSynthesis as usual
  const chunks = chunkText(cleanStr, 140);
  let currentChunkIdx = 0;

  const estimatedDurationMs = Math.max(3000, cleanStr.length * 90 + 2500);
  const safetyTimeout = setTimeout(() => {
    if (!isCancelled && currentSpeechId === speechId) {
      triggerEnd();
    }
  }, estimatedDurationMs);

  const speakNextChunk = () => {
    if (isCancelled || currentSpeechId !== speechId) {
      clearTimeout(safetyTimeout);
      return;
    }

    if (currentChunkIdx >= chunks.length) {
      clearTimeout(safetyTimeout);
      triggerEnd();
      return;
    }

    const chunk = chunks[currentChunkIdx];
    currentChunkIdx++;

    const utterance = new SpeechSynthesisUtterance(chunk);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
    utterance.lang = matchedVoice ? matchedVoice.lang : (langCode || 'en-IN');
    utterance.rate = 1.05;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      if (currentChunkIdx === 1 && onStart) {
        onStart();
      }
    };

    utterance.onend = () => {
      speakNextChunk();
    };

    utterance.onerror = (e) => {
      if (e.error === 'interrupted' || e.error === 'canceled') {
        return;
      }
      if (onError) onError(e);
      speakNextChunk();
    };

    try {
      window.speechSynthesis.resume();
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('SpeechSynthesis speak error:', err);
      speakNextChunk();
    }
  };

  let started = false;
  const kickOff = () => {
    if (started) return;
    started = true;
    speakNextChunk();
  };

  if (voices.length === 0 && 'onvoiceschanged' in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.onvoiceschanged = null;
      kickOff();
    };
    setTimeout(kickOff, 60);
  } else {
    kickOff();
  }

  return () => {
    isCancelled = true;
    clearTimeout(safetyTimeout);
    stopSpeaking();
    triggerEnd();
  };
}

/**
 * Speech Recognition Wrapper (STT) for Indian Languages + English
 * 
 * Features:
 * - Ultra-responsive 1.4-second silence auto-submit delay
 * - Continuous sentence accumulation across brief pauses
 * - Live interim text preview callback for the input box
 * - Auto-restart in onend when Chrome cuts off speech prematurely
 * - Exact BCP-47 locale re-assertion before each start()
 * - Single-submission guarantee per session
 */
export class SpeechRecognitionSession {
  constructor({
    onResult,
    onInterimPreview,
    onError,
    onEnd,
    onStart,
    selectedLang = 'auto',
    silenceTimeoutMs = 1400,
  }) {
    this.onResult = onResult;
    this.onInterimPreview = onInterimPreview;
    this.onError = onError;
    this.onEnd = onEnd;
    this.onStart = onStart;
    this.selectedLang = selectedLang;
    // Allow natural pauses so Indian regional sentences accumulate fully without cutting off early
    this.silenceTimeoutMs = silenceTimeoutMs || 2500;

    this.recognition = null;
    this.isListening = false;
    this.isUserStillListening = false;
    this.silenceTimer = null;
    this.finalTranscript = '';
    this.hasSubmitted = false;

    const SpeechRec = typeof window !== 'undefined'
      ? (window.SpeechRecognition || window.webkitSpeechRecognition)
      : null;

    if (SpeechRec) {
      this.recognition = new SpeechRec();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.setLanguage(selectedLang);

      this.recognition.onstart = () => {
        this.isListening = true;
        if (this.onStart) this.onStart();
      };

      this.recognition.onresult = (event) => {
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const item = event.results[i];
          const text = item[0]?.transcript || '';
          if (item.isFinal) {
            this.finalTranscript += (this.finalTranscript ? ' ' : '') + text.trim();
          } else {
            interimTranscript += text;
          }
        }

        const combinedPreview = (this.finalTranscript + (interimTranscript ? ' ' + interimTranscript : '')).trim();

        // 1. Live partial preview in text input box
        if (this.onInterimPreview) {
          this.onInterimPreview(combinedPreview);
        }

        // 2. Reset 1.4-second silence debounce timer
        this.resetSilenceTimer();
      };

      this.recognition.onerror = (error) => {
        if (error.error === 'no-speech') {
          return;
        }
        this.clearSilenceTimer();
        if (this.onError) this.onError(error);
      };

      this.recognition.onend = () => {
        // If Chrome cut off the session prematurely but user hasn't stopped speaking yet, auto-restart
        if (this.isUserStillListening) {
          try {
            this.recognition.start();
            return;
          } catch (e) {
            // Safe ignore
          }
        }

        this.clearSilenceTimer();
        this.isListening = false;
        this.isUserStillListening = false;
        this.commitIfAvailable();
        if (this.onEnd) this.onEnd();
      };
    }
  }

  resetSilenceTimer() {
    this.clearSilenceTimer();
    this.silenceTimer = setTimeout(() => {
      this.stop();
    }, this.silenceTimeoutMs);
  }

  clearSilenceTimer() {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
  }

  commitIfAvailable() {
    const textToCommit = this.finalTranscript.trim();
    if (textToCommit && !this.hasSubmitted) {
      this.hasSubmitted = true;
      if (this.onResult) {
        const detected = detectLanguageFromText(textToCommit);
        this.onResult(textToCommit, detected);
      }
    }
  }

  setLanguage(langCode) {
    this.selectedLang = langCode;
    if (this.recognition) {
      const found = SUPPORTED_LANGUAGES.find((l) => l.code === langCode);
      this.recognition.lang = found ? found.bcp47 : (langCode === 'auto' ? 'en-IN' : langCode);
    }
  }

  isSupported() {
    return !!this.recognition;
  }

  start() {
    if (!this.recognition) {
      throw new Error('SpeechRecognition is not supported in this environment.');
    }
    this.hasSubmitted = false;
    this.finalTranscript = '';
    this.isUserStillListening = true;
    this.clearSilenceTimer();

    // Re-assert exact language before each start
    this.setLanguage(this.selectedLang);

    try {
      this.recognition.start();
    } catch (err) {
      if (err.name !== 'InvalidStateError') {
        throw err;
      }
    }
  }

  stop() {
    this.isUserStillListening = false;
    this.clearSilenceTimer();

    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch {
        // Safe ignore
      }
    }
    this.isListening = false;
    this.commitIfAvailable();
  }

  abort() {
    this.isUserStillListening = false;
    this.clearSilenceTimer();
    this.hasSubmitted = true; // Prevent any commit on abort
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {
        // Safe ignore
      }
    }
    this.isListening = false;
  }
}
