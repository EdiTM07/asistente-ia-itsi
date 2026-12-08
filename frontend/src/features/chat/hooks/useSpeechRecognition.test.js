import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSpeechRecognition } from './useSpeechRecognition.js';

describe('useSpeechRecognition', () => {
  const originalSpeech = window.SpeechRecognition;
  const originalWebkit = window.webkitSpeechRecognition;

  afterEach(() => {
    window.SpeechRecognition = originalSpeech;
    window.webkitSpeechRecognition = originalWebkit;
  });

  it('degrades gracefully when browser does not support Web Speech API', () => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;

    const onTranscript = vi.fn();
    const { result } = renderHook(() => useSpeechRecognition({ onTranscript }));

    expect(result.current.isSupported).toBe(false);
    expect(result.current.isListening).toBe(false);

    act(() => {
      result.current.start();
    });

    expect(result.current.errorMessage).toMatch(/no está disponible/i);
  });

  it('captures transcript and handles not-allowed permission errors', () => {
    let activeInstance = null;
    class FakeSpeechRecognition {
      constructor() {
        this.lang = '';
        this.interimResults = false;
        this.continuous = false;
        activeInstance = this;
      }
      start() {
        this.onstart?.();
      }
      stop() {
        this.onend?.();
      }
    }

    window.SpeechRecognition = FakeSpeechRecognition;

    const onTranscript = vi.fn();
    const { result } = renderHook(() => useSpeechRecognition({ onTranscript }));

    expect(result.current.isSupported).toBe(true);

    act(() => {
      result.current.toggle();
    });
    expect(result.current.isListening).toBe(true);
    expect(activeInstance.lang).toBe('es-EC');

    act(() => {
      activeInstance.onresult({
        results: [[{ transcript: 'requisitos de matrícula' }]],
      });
    });
    expect(onTranscript).toHaveBeenCalledWith('requisitos de matrícula');

    act(() => {
      activeInstance.onerror({ error: 'not-allowed' });
    });
    expect(result.current.isListening).toBe(false);
    expect(result.current.errorMessage).toMatch(/permiso de micrófono/i);
  });
});
