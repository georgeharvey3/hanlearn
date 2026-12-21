import { Howl } from 'howler';

import successSound from '../assets/sounds/success1.wav';
import failSound from '../assets/sounds/failure1.wav';
import { getAudioSettings } from './audioSettings';

export const beep = new Howl({
  src: [successSound],
  volume: 0.5,
});

export const fail = new Howl({
  src: [failSound],
  volume: 0.7,
});

/**
 * Play the success sound when the Sound effects setting is on. For the screens
 * outside the test, which keep no copy of the setting in their state.
 */
export const playSuccess = (): void => {
  if (getAudioSettings().useSoundEffects) beep.play();
};
