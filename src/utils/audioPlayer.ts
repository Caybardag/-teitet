import type { DialogueLine } from '../types/itep';

export function playBase64Wav(base64Audio: string): HTMLAudioElement {
  const binary = atob(base64Audio);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  audio.addEventListener('ended', () => URL.revokeObjectURL(url), { once: true });
  return audio;
}

export function speakViaWebSpeech(
  lines: DialogueLine[],
  onEnd?: () => void,
  onProgress?: (lineIndex: number) => void
): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return () => {};
  }

  window.speechSynthesis.cancel();
  let cancelled = false;
  const voices = window.speechSynthesis.getVoices();
  const englishVoices = voices.filter((v) => v.lang.startsWith('en'));

  const speakNext = (index: number) => {
    if (cancelled || index >= lines.length) {
      if (!cancelled) onEnd?.();
      return;
    }
    onProgress?.(index);
    const line = lines[index];
    const utterance = new SpeechSynthesisUtterance(line.text);
    utterance.lang = 'en-US';
    utterance.rate = 0.96;
    if (englishVoices.length > 0) {
      const speakerOffset = line.voice === 'Puck' || line.voice === 'Charon' ? 1 : 0;
      utterance.voice = englishVoices[speakerOffset % englishVoices.length];
    }
    utterance.onend = () => speakNext(index + 1);
    utterance.onerror = () => speakNext(index + 1);
    window.speechSynthesis.speak(utterance);
  };

  speakNext(0);

  return () => {
    cancelled = true;
    window.speechSynthesis.cancel();
  };
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read audio blob'));
    reader.readAsDataURL(blob);
  });
}
