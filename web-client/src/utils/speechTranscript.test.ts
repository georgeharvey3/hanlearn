import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { onFinalTranscript, SPEECH_SILENCE_MS } from './speechTranscript';

// A recognizer that the test plays events into, as a real one is an EventTarget.
const fakeRecognizer = () => {
  const target = new EventTarget();
  return Object.assign(target, {
    interimResults: false,
    stop: vi.fn(),
    abort: vi.fn(),
  }) as unknown as SpeechRecognition & { stop: ReturnType<typeof vi.fn> };
};

const result = (transcript: string, isFinal: boolean) =>
  Object.assign(new Event('result'), {
    results: [Object.assign([{ transcript, confidence: 1 }], { isFinal })],
  });

describe('onFinalTranscript', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('turns on interim results', () => {
    const r = fakeRecognizer();
    onFinalTranscript(r, vi.fn());
    expect(r.interimResults).toBe(true);
  });

  // The events of the iPhone log of 15 Dec 2026 (iOS 18.7.12): interim results only.
  it('gives the last interim transcript after a quiet time, and stops the recognizer', () => {
    const r = fakeRecognizer();
    const heard = vi.fn();
    onFinalTranscript(r, heard);
    r.dispatchEvent(result('你', false));
    vi.advanceTimersByTime(250);
    r.dispatchEvent(result('你好', false));
    vi.advanceTimersByTime(SPEECH_SILENCE_MS - 1);
    expect(heard).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(heard).toHaveBeenCalledExactlyOnceWith('你好');
    expect(r.stop).toHaveBeenCalled();
    r.dispatchEvent(result('你好', false));
    r.dispatchEvent(new Event('end'));
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('gives the last interim transcript when the recognizer ends first', () => {
    const r = fakeRecognizer();
    const heard = vi.fn();
    onFinalTranscript(r, heard);
    r.dispatchEvent(result('你好', false));
    r.dispatchEvent(new Event('end'));
    expect(heard).toHaveBeenCalledExactlyOnceWith('你好');
    vi.advanceTimersByTime(SPEECH_SILENCE_MS);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('gives a final result at once', () => {
    const r = fakeRecognizer();
    const heard = vi.fn();
    onFinalTranscript(r, heard);
    r.dispatchEvent(result('hello', true));
    expect(heard).toHaveBeenCalledExactlyOnceWith('hello');
  });

  it('gives the transcript before a later end listener runs', () => {
    const r = fakeRecognizer();
    const order: string[] = [];
    onFinalTranscript(r, () => order.push('transcript'));
    r.addEventListener('end', () => order.push('end'));
    r.dispatchEvent(result('你好', false));
    r.dispatchEvent(new Event('end'));
    expect(order).toEqual(['transcript', 'end']);
  });

  it('gives nothing after abort', () => {
    const r = fakeRecognizer();
    const abort = r.abort;
    const heard = vi.fn();
    onFinalTranscript(r, heard);
    r.dispatchEvent(result('你好', false));
    r.abort();
    expect(abort).toHaveBeenCalled();
    vi.advanceTimersByTime(SPEECH_SILENCE_MS);
    r.dispatchEvent(new Event('end'));
    expect(heard).not.toHaveBeenCalled();
  });

  it('gives nothing when nothing was heard', () => {
    const r = fakeRecognizer();
    const heard = vi.fn();
    onFinalTranscript(r, heard);
    r.dispatchEvent(new Event('end'));
    expect(heard).not.toHaveBeenCalled();
  });
});
