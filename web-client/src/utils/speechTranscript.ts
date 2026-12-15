/**
 * The quiet time after the last interim result, after which the interim
 * transcript is the answer. The iOS recognizer updates a word about once a
 * second while the learner speaks.
 */
export const SPEECH_SILENCE_MS = 1500;

/**
 * Gives `onTranscript` the transcript of one recognizer, one time.
 *
 * Safari on iOS 18.7.9 and later never marks a result final: it sends only
 * interim results, also after stop(). A recognizer with interimResults off
 * then gives nothing, so speech "listened" and no answer came (Dec 2026).
 * So the recognizer sends interim results, and the latest transcript is the
 * answer when the first of these occurs:
 * - a final result arrives (the browsers that still send one),
 * - SPEECH_SILENCE_MS passes with no new result (the recognizer then stops),
 * - the recognizer ends.
 *
 * abort() means "discard": after it, no transcript is given. So this
 * wraps the abort of the instance.
 *
 * Register it before the caller's own 'end' listener: the transcript is
 * given before that listener runs.
 */
export function onFinalTranscript(
  recognizer: SpeechRecognition,
  onTranscript: (transcript: string) => void,
  silenceMs = SPEECH_SILENCE_MS,
): void {
  recognizer.interimResults = true;
  let latest = '';
  let done = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const give = () => {
    clearTimeout(timer);
    if (done || !latest) return;
    done = true;
    onTranscript(latest);
  };

  const abort = recognizer.abort.bind(recognizer);
  recognizer.abort = () => {
    done = true;
    clearTimeout(timer);
    abort();
  };

  recognizer.addEventListener('result', (event: SpeechRecognitionEvent) => {
    if (done) return;
    const first = event.results[0];
    if (!first?.[0]) return;
    latest = first[0].transcript;
    if (first.isFinal) {
      give();
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      give();
      recognizer.stop();
    }, silenceMs);
  });

  recognizer.addEventListener('end', give);
}
