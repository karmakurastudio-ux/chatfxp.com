import { useCallback, useEffect, useRef, useState } from 'react';

export type SpeechLang = 'he-IL' | 'en-US';
export type TtsRate = 1 | 1.25 | 1.5;

export interface TtsState {
  supported: boolean;
  activeId: string | null;
  title: string;
  status: 'idle' | 'speaking' | 'paused';
  rate: TtsRate;
  lang: SpeechLang;
  chunkIndex: number;
  chunkCount: number;
}

type TtsListener = (state: TtsState) => void;

const listeners = new Set<TtsListener>();

let currentState: TtsState = {
  supported: typeof window !== 'undefined' && 'speechSynthesis' in window,
  activeId: null,
  title: '',
  status: 'idle',
  rate: 1,
  lang: 'he-IL',
  chunkIndex: 0,
  chunkCount: 0,
};

let activeChunks: string[] = [];
let activeSourceText = '';
let playbackToken = 0;

function emit() {
  const snapshot = { ...currentState };
  listeners.forEach((fn) => fn(snapshot));
}

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function detectSpeechLang(text: string): SpeechLang {
  const hebrewChars = (text.match(/[\u0590-\u05FF]/g) || []).length;
  const latinChars = (text.match(/[A-Za-z]/g) || []).length;
  if (latinChars > 0 && hebrewChars === 0) return 'en-US';
  return 'he-IL';
}

function sanitizeTextForSpeech(raw: string): string {
  return raw
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\[gif:[^\]]+\]/gi, ' ')
    .replace(/[#*_`~>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitIntoSpeechChunks(text: string, maxLen = 220): string[] {
  const cleaned = sanitizeTextForSpeech(text);
  if (!cleaned) return [];
  const sentences = cleaned.split(/(?<=[.!?\n׃])\s+/);
  const chunks: string[] = [];
  let buffer = '';

  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;
    if ((buffer + ' ' + trimmed).trim().length <= maxLen) {
      buffer = buffer ? `${buffer} ${trimmed}` : trimmed;
    } else {
      if (buffer) chunks.push(buffer);
      if (trimmed.length <= maxLen) {
        buffer = trimmed;
      } else {
        const words = trimmed.split(/\s+/);
        let sub = '';
        for (const w of words) {
          if ((sub + ' ' + w).trim().length <= maxLen) {
            sub = sub ? `${sub} ${w}` : w;
          } else {
            if (sub) chunks.push(sub);
            sub = w;
          }
        }
        buffer = sub;
      }
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

function pickBestVoice(lang: SpeechLang): SpeechSynthesisVoice | null {
  if (!isTtsSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const prefix = lang.slice(0, 2).toLowerCase();
  const exact = voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase());
  if (exact) return exact;
  const byPrefix = voices.find((v) => {
    const code = v.lang.toLowerCase();
    return code.startsWith(prefix) || (prefix === 'he' && code.startsWith('iw'));
  });
  return byPrefix || null;
}

export function getHebrewVoiceStatus(): 'available' | 'missing' | 'loading' | 'unsupported' {
  if (!isTtsSupported()) return 'unsupported';
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return 'loading';
    const hasHe = voices.some((v) => {
      const code = v.lang.toLowerCase();
      return code.startsWith('he') || code.startsWith('iw');
    });
    return hasHe ? 'available' : 'missing';
  } catch {
    return 'unsupported';
  }
}

export function speakChamberReply(options: {
  id: string;
  text: string;
  lang?: SpeechLang;
}): { spoken: boolean; fallbackNoticeHe?: string } {
  if (!isTtsSupported()) {
    return {
      spoken: false,
      fallbackNoticeHe: 'הדפדפן לא תומך בהקראה קולית — ממשיכים בטקסט.',
    };
  }
  const clean = sanitizeTextForSpeech(options.text);
  if (!clean) return { spoken: false };

  const lang = options.lang || detectSpeechLang(clean);
  const heStatus = lang === 'he-IL' ? getHebrewVoiceStatus() : 'available';
  if (lang === 'he-IL' && heStatus === 'missing') {
    return {
      spoken: false,
      fallbackNoticeHe: 'אין קול עברי טבעי במכשיר — מוצג מענה בטקסט בלבד.',
    };
  }

  const started = speakText({
    id: options.id,
    title: '',
    text: clean,
    lang,
  });
  return { spoken: started };
}

function speakChunkAt(index: number, token: number) {
  if (!isTtsSupported() || token !== playbackToken) return;
  if (index >= activeChunks.length) {
    currentState = {
      ...currentState,
      activeId: null,
      title: '',
      status: 'idle',
      chunkIndex: 0,
      chunkCount: 0,
    };
    activeChunks = [];
    emit();
    return;
  }

  const chunk = activeChunks[index];
  const utterance = new SpeechSynthesisUtterance(chunk);
  utterance.lang = currentState.lang;
  utterance.rate = currentState.rate;
  const voice = pickBestVoice(currentState.lang);
  if (voice) utterance.voice = voice;

  currentState = {
    ...currentState,
    status: 'speaking',
    chunkIndex: index,
    chunkCount: activeChunks.length,
  };
  emit();

  utterance.onend = () => {
    if (token !== playbackToken) return;
    speakChunkAt(index + 1, token);
  };

  utterance.onerror = (ev) => {
    if (token !== playbackToken) return;
    if (ev.error === 'interrupted' || ev.error === 'canceled') return;
    currentState = {
      ...currentState,
      activeId: null,
      title: '',
      status: 'idle',
      chunkIndex: 0,
      chunkCount: 0,
    };
    emit();
  };

  window.speechSynthesis.speak(utterance);
}

export function stopTts() {
  playbackToken += 1;
  if (isTtsSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore browser cancel errors
    }
  }
  activeChunks = [];
  activeSourceText = '';
  currentState = {
    ...currentState,
    activeId: null,
    title: '',
    status: 'idle',
    chunkIndex: 0,
    chunkCount: 0,
  };
  emit();
}

export function speakText(options: {
  id: string;
  title: string;
  text: string;
  lang?: SpeechLang;
}) {
  if (!isTtsSupported()) return false;

  // Toggle pause/resume if tapping the currently active item
  if (currentState.activeId === options.id) {
    if (currentState.status === 'speaking') {
      pauseTts();
      return true;
    }
    if (currentState.status === 'paused') {
      resumeTts();
      return true;
    }
  }

  const combined = `${options.title}. ${options.text}`;
  const chunks = splitIntoSpeechChunks(combined);
  if (!chunks.length) return false;

  playbackToken += 1;
  const myToken = playbackToken;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }

  const resolvedLang = options.lang || detectSpeechLang(combined);
  activeChunks = chunks;
  activeSourceText = combined;

  currentState = {
    ...currentState,
    supported: true,
    activeId: options.id,
    title: options.title.trim().slice(0, 80) || 'קריינות',
    status: 'speaking',
    lang: resolvedLang,
    chunkIndex: 0,
    chunkCount: chunks.length,
  };
  emit();

  // Slight micro-delay avoids Chrome/Safari skipping the first utterance after cancel()
  window.setTimeout(() => speakChunkAt(0, myToken), 35);
  return true;
}

export function pauseTts() {
  if (!isTtsSupported() || currentState.status !== 'speaking') return;
  try {
    window.speechSynthesis.pause();
  } catch {
    // fallback: stop cleanly
  }
  currentState = { ...currentState, status: 'paused' };
  emit();
}

export function resumeTts() {
  if (!isTtsSupported() || currentState.status !== 'paused') return;
  try {
    window.speechSynthesis.resume();
    // Some mobile browsers fail to resume paused utterances; restart current chunk if not speaking
    window.setTimeout(() => {
      if (currentState.status === 'speaking' && !window.speechSynthesis.speaking && activeChunks.length > 0) {
        const restartToken = ++playbackToken;
        window.speechSynthesis.cancel();
        speakChunkAt(currentState.chunkIndex, restartToken);
      }
    }, 120);
  } catch {
    // ignore
  }
  currentState = { ...currentState, status: 'speaking' };
  emit();
}

export function cycleTtsRate(): TtsRate {
  const next: TtsRate = currentState.rate === 1 ? 1.25 : currentState.rate === 1.25 ? 1.5 : 1;
  setTtsRate(next);
  return next;
}

export function setTtsRate(rate: TtsRate) {
  currentState = { ...currentState, rate };
  if (currentState.activeId && activeChunks.length > 0 && currentState.status !== 'idle') {
    const resumeIndex = currentState.chunkIndex;
    const myToken = ++playbackToken;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
    if (currentState.status === 'speaking') {
      window.setTimeout(() => speakChunkAt(resumeIndex, myToken), 35);
    }
  }
  emit();
}

export function toggleTtsLang() {
  const nextLang: SpeechLang = currentState.lang === 'he-IL' ? 'en-US' : 'he-IL';
  currentState = { ...currentState, lang: nextLang };
  if (currentState.activeId && activeSourceText && currentState.status === 'speaking') {
    const resumeIndex = currentState.chunkIndex;
    const myToken = ++playbackToken;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
    window.setTimeout(() => speakChunkAt(resumeIndex, myToken), 35);
  }
  emit();
}

export function useTtsPlayer(): TtsState {
  const [state, setState] = useState<TtsState>(() => ({ ...currentState }));

  useEffect(() => {
    const handler: TtsListener = (next) => setState(next);
    listeners.add(handler);
    setState({ ...currentState });
    return () => {
      listeners.delete(handler);
    };
  }, []);

  return state;
}

/* ============================================================================
   Zero-API Native Browser Speech-to-Text (Web Speech API SpeechRecognition)
   ============================================================================ */

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  readonly resultIndex: number;
  readonly results: {
    readonly length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  readonly error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((ev: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSttSupported(): boolean {
  return Boolean(getSpeechRecognitionCtor());
}

export interface UseVoiceDictationOptions {
  lang?: SpeechLang;
  onFinalTranscript: (transcript: string) => void;
  onInterimTranscript?: (interim: string) => void;
}

export function useVoiceDictation({
  lang = 'he-IL',
  onFinalTranscript,
  onInterimTranscript,
}: UseVoiceDictationOptions) {
  const [supported] = useState<boolean>(() => isSttSupported());
  const [listening, setListening] = useState<boolean>(false);
  const [interimText, setInterimText] = useState<string>('');
  const [errorNotice, setErrorNotice] = useState<string>('');
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const onFinalRef = useRef(onFinalTranscript);
  const onInterimRef = useRef(onInterimTranscript);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
    onInterimRef.current = onInterimTranscript;
  }, [onFinalTranscript, onInterimTranscript]);

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      try {
        rec.onend = null;
        rec.stop();
      } catch {
        // ignore
      }
    }
    setListening(false);
    setInterimText('');
    onInterimRef.current?.('');
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorNotice('הכתבה קולית אינה זמינה בדפדפן זה');
      window.setTimeout(() => setErrorNotice(''), 3200);
      return;
    }

    stopListening();
    setErrorNotice('');

    try {
      const rec = new Ctor();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        setListening(true);
      };

      rec.onresult = (event) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const res = event.results[i];
          const text = res[0]?.transcript || '';
          if (res.isFinal) {
            finalChunk += text;
          } else {
            interimChunk += text;
          }
        }
        setInterimText(interimChunk.trim());
        onInterimRef.current?.(interimChunk.trim());
        if (finalChunk.trim()) {
          onFinalRef.current(finalChunk.trim());
        }
      };

      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorNotice('נדרשת הרשאת מיקרופון בדפדפן להכתבה קולית');
        } else if (event.error === 'no-speech') {
          setErrorNotice('לא זוהה קול — נסה שוב');
        } else if (event.error !== 'aborted') {
          setErrorNotice('הכתבה קולית הופסקה זמנית');
        }
        window.setTimeout(() => setErrorNotice(''), 3400);
        setListening(false);
        setInterimText('');
        onInterimRef.current?.('');
      };

      rec.onend = () => {
        setListening(false);
        setInterimText('');
        onInterimRef.current?.('');
        recognitionRef.current = null;
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      setErrorNotice('לא ניתן להפעיל מיקרופון בדפדפן זה');
      window.setTimeout(() => setErrorNotice(''), 3200);
      setListening(false);
    }
  }, [lang, stopListening]);

  const toggleListening = useCallback(() => {
    if (listening) {
      stopListening();
    } else {
      startListening();
    }
  }, [listening, startListening, stopListening]);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return {
    supported,
    listening,
    interimText,
    errorNotice,
    startListening,
    stopListening,
    toggleListening,
  };
}
