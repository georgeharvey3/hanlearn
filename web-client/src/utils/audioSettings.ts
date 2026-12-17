export type QuizType = 'input' | 'flashcard';

export type QuizCategory = 'meaning' | 'pinyin';

const quizTypeKey = (category: QuizCategory): string =>
  category === 'meaning' ? 'meaningQuizType' : 'pinyinQuizType';

export const getQuizType = (category: QuizCategory): QuizType => {
  const stored = localStorage.getItem(quizTypeKey(category));
  if (stored === 'flashcard') return 'flashcard';
  // 'text' and 'speech' are legacy values from when input mode was split in two
  if (stored === 'input' || stored === 'text' || stored === 'speech') return 'input';

  // Fall back to the legacy boolean setting so preferences saved before the
  // per-answer-type quiz setting existed (and e2e fixtures) carry over.
  if (category === 'meaning' && localStorage.getItem('useFlashcards') !== 'false') {
    return 'flashcard';
  }
  return 'input';
};

export const setQuizType = (category: QuizCategory, value: QuizType): void => {
  localStorage.setItem(quizTypeKey(category), value);
};

export interface AudioSettings {
  useSound: boolean;
  useSoundEffects: boolean;
  useAutoRecord: boolean;
  meaningQuizType: QuizType;
  pinyinQuizType: QuizType;
}

export type AudioSettingKey = 'useSound' | 'useSoundEffects' | 'useAutoRecord';

export const getAudioSettings = (): AudioSettings => ({
  useSound: localStorage.getItem('useSound') !== 'false',
  useSoundEffects: localStorage.getItem('useSoundEffects') !== 'false',
  useAutoRecord: localStorage.getItem('useAutoRecord') !== 'false',
  meaningQuizType: getQuizType('meaning'),
  pinyinQuizType: getQuizType('pinyin'),
});

export type AudioSessionType = 'playback' | 'ambient';

// iOS mutes the 'ambient' category with the silent switch, and Web Audio gets
// it by default. 'playback' plays through the switch but pauses other apps'
// audio, so it is used only while a sound setting is on.
export const audioSessionType = (
  settings: Pick<AudioSettings, 'useSound' | 'useSoundEffects'>,
): AudioSessionType => (settings.useSound || settings.useSoundEffects ? 'playback' : 'ambient');

// navigator.audioSession is Safari 17+ only, and lib.dom does not declare it.
interface AudioSessionNavigator {
  audioSession?: { type: AudioSessionType | 'auto' };
}

// The recognizers that have started and not yet ended.
let openRecognizers = 0;

export const applyAudioSession = (): void => {
  const { audioSession } = navigator as AudioSessionNavigator;
  if (!audioSession) return;
  // While the mic is open the session stays 'auto' (see startRecognition).
  if (openRecognizers > 0) return;
  audioSession.type = audioSessionType(getAudioSettings());
};

// Starts a speech recognizer with the audio session on 'auto' until it ends.
// With a 'playback' session, iOS plays the dictation start and stop tones
// each time the mic opens, because the session must change to record. With
// 'auto', Safari picks the record category itself, as it did before #439,
// and the tones do not play. An aborted recognizer ends after the next one
// starts, so the count keeps the session on 'auto' until the last one ends.
export const startRecognition = (recognizer: SpeechRecognition): void => {
  const { audioSession } = navigator as AudioSessionNavigator;
  if (audioSession) {
    openRecognizers += 1;
    audioSession.type = 'auto';
    let ended = false;
    recognizer.addEventListener('end', () => {
      if (ended) return;
      ended = true;
      openRecognizers -= 1;
      applyAudioSession();
    });
  }
  recognizer.start();
};

export const setAudioSetting = (key: AudioSettingKey, value: boolean): AudioSettings => {
  localStorage.setItem(key, String(value));
  applyAudioSession();

  return getAudioSettings();
};
