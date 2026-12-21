import { describe, it, expect, vi, beforeEach } from 'vitest';

const { play } = vi.hoisted(() => ({ play: vi.fn() }));
vi.mock('howler', () => ({
  Howl: vi.fn(function () {
    return { play };
  }),
}));

import { playSuccess } from './soundEffects';

beforeEach(() => {
  localStorage.clear();
  play.mockClear();
});

describe('playSuccess', () => {
  it('plays the success sound by default', () => {
    playSuccess();
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('plays nothing with Sound effects off', () => {
    localStorage.setItem('useSoundEffects', 'false');
    playSuccess();
    expect(play).not.toHaveBeenCalled();
  });
});
