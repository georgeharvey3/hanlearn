/**
 * The landing page as a signed-out visitor sees and uses it (#647). The whole
 * page renders. The fakes are the clock, the intersection observer, the
 * motion preference and the stroke data.
 */
import React from 'react';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../firebase/config', () => ({ auth: {}, db: {}, functions: {} }));
vi.mock('firebase/firestore/lite');
vi.mock('firebase/functions');
vi.mock('../../../utils/charDataLoader', () => ({
  loadCharData: (_char: string, onLoad: (d: object) => void, onError: (e: unknown) => void) =>
    strokeData.available ? onLoad(strokeData.of()) : onError(new Error('offline')),
  onCharDataError: () => undefined,
}));

import * as firestore from 'firebase/firestore/lite';
import * as functions from 'firebase/functions';
import { copy } from '../../../copy';
import { createTestStore, renderWithProviders } from '../../../test/utils';
import Landing from './Landing';

const strokeData = vi.hoisted(() => ({
  available: true,
  // 13 strokes: as many as 想, the character of the demo with the most.
  of: () => ({
    strokes: Array.from({ length: 13 }, (_, i) => `M ${i} 0 L ${i} 10`),
    medians: Array.from({ length: 13 }, (_, i) => [
      [i, 0],
      [i, 10],
    ]),
  }),
}));

const TITLES = ['Test', 'Character breakdown', 'Comprehend and compose'] as const;
type Title = (typeof TITLES)[number];

/** Each element that the page observes, with the callback that hears of it. */
let observed: Map<Element, (visible: boolean) => void>;
let reducedMotion: boolean;

beforeEach(() => {
  vi.useFakeTimers();
  observed = new Map();
  reducedMotion = false;
  strokeData.available = true;
  localStorage.clear();
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private callback: IntersectionObserverCallback) {}
      observe(el: Element) {
        observed.set(el, (visible) =>
          this.callback(
            [
              { target: el, isIntersecting: visible, intersectionRatio: visible ? 1 : 0 },
            ] as unknown as IntersectionObserverEntry[],
            this as unknown as IntersectionObserver,
          ),
        );
      }
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion') && reducedMotion,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
  }));
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const renderLanding = () => renderWithProviders(<Landing />, { store: createTestStore() });

// By its heading, because a query by role reads the style of the whole page.
const section = (title: Title) =>
  screen.getByText(title, { selector: 'h2' }).closest('section') as HTMLElement;
const inSection = (title: Title) => within(section(title));
// `hidden` skips the check of the computed style of each ancestor, which makes
// a query on this page slow enough to time out on a busy machine.
const button = (title: Title, name: string | RegExp) =>
  inSection(title).getByRole('button', { name, hidden: true });
const noButton = (title: Title, name: string) =>
  expect(inSection(title).queryByRole('button', { name, hidden: true })).toBeNull();
const tap = (el: HTMLElement) => fireEvent.click(el);

/** Scroll the phone of a section into or out of view. */
const show = (title: Title, visible = true) =>
  act(() => {
    observed.forEach((notify, el) => {
      if (section(title).contains(el)) notify(visible);
    });
  });

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

/** Run the script until `found`, one tenth of a second at a time. */
const waitUntil = (found: () => unknown, limit = 30_000) => {
  for (let t = 0; t < limit; t += 100) {
    if (found()) return;
    wait(100);
  }
  throw new Error('The script did not get there.');
};

const takeOver = (title: Title) => tap(button(title, 'Tap to take over'));

describe('Landing page', () => {
  it('shows the hero, one section for each main feature, and the finale', () => {
    renderLanding();
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual([
      copy.landing.headline,
      ...TITLES,
      `學而時習之${copy.landing.proverbGloss}`,
    ]);
    expect(screen.getAllByRole('region').map((el) => el.id)).toEqual(
      TITLES.map((title) => section(title).id),
    );
    expect(section('Test')).toHaveTextContent('Each word, tested in five directions.');
    expect(section('Character breakdown')).toHaveTextContent('Tap a part to see what it means.');
    expect(section('Comprehend and compose')).toHaveTextContent('Read and write sentences.');
  });

  it.each(TITLES)('scrolls to the section "%s" from its phone in the hero', (title) => {
    renderLanding();
    tap(screen.getByRole('button', { name: title }));
    const { instances, calls } = vi.mocked(Element.prototype.scrollIntoView).mock;
    expect(instances).toEqual([section(title)]);
    expect(calls).toEqual([[{ behavior: 'smooth' }]]);
  });

  it('jumps to a section with no smooth scroll when the visitor prefers reduced motion', () => {
    reducedMotion = true;
    renderLanding();
    tap(screen.getByRole('button', { name: 'Test' }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto' });
  });

  it('lists the five directions, with the speaker or the microphone at the sound', () => {
    renderLanding();
    const speaker = 'VolumeUpRoundedIcon';
    const mic = 'MicNoneOutlinedIcon';
    const rows = within(inSection('Test').getByRole('list')).getAllByRole('listitem');
    expect(
      rows.map((row) => [
        row.textContent,
        within(row)
          .queryAllByTestId(new RegExp(`${speaker}|${mic}`))
          .map((icon) => icon.dataset.testid),
      ]),
    ).toEqual([
      ['Understand the charactersCharactersMeaning', []],
      ['Recognise the soundSoundMeaning', [speaker]],
      ['Speak the wordMeaningSound', [mic]],
      ['Read it aloudCharactersSound', [mic]],
      ['Write it by handMeaningCharacters', []],
    ]);
  });
});

describe('A demo phone', () => {
  it.each(TITLES)('plays "%s" by itself only while it is in view', (title) => {
    renderLanding();
    const atStart = section(title).textContent;
    wait(10_000);
    expect(section(title).textContent).toBe(atStart);

    show(title);
    waitUntil(() => section(title).textContent !== atStart);
    show(title, false);
    expect(section(title).textContent).toBe(atStart);
    wait(10_000);
    expect(section(title).textContent).toBe(atStart);
  });

  it('stops its script at the tap that takes over, which answers nothing', () => {
    renderLanding();
    show('Test');
    tap(button('Test', 'Show answer'));
    noButton('Test', 'Tap to take over');
    wait(10_000);
    // The first card still waits for the visitor.
    expect(inSection('Test').getByText('學習')).toBeInTheDocument();
    tap(button('Test', 'Show answer'));
    expect(inSection('Test').getByText('to study')).toBeInTheDocument();
  });

  it('keeps its script when a swipe starts on it', () => {
    renderLanding();
    show('Test');
    const target = inSection('Test').getByText('學習');
    // A browser that pans the page cancels the pointer and sends no click.
    fireEvent.pointerDown(target, { clientY: 300 });
    fireEvent.touchStart(target);
    fireEvent.pointerMove(target, { clientY: 200 });
    fireEvent.pointerCancel(target);
    fireEvent.touchEnd(target);
    expect(button('Test', 'Tap to take over')).toBeInTheDocument();
    waitUntil(() => inSection('Test').queryByText('to study'));
  });

  it.each([
    ['Test', 'End session'],
    ['Character breakdown', 'Watch the demo'],
    ['Comprehend and compose', 'Watch the demo'],
  ] as const)('goes back to its script from the section "%s"', (title, control) => {
    renderLanding();
    show(title);
    takeOver(title);
    tap(button(title, control));
    expect(button(title, 'Tap to take over')).toBeInTheDocument();
  });

  it('goes back to its script when it scrolls out of view', () => {
    renderLanding();
    show('Test');
    takeOver('Test');
    show('Test', false);
    expect(button('Test', 'Tap to take over')).toBeInTheDocument();
  });

  it.each(TITLES)('plays no script in "%s" when the visitor prefers reduced motion', (title) => {
    reducedMotion = true;
    renderLanding();
    show(title);
    const before = section(title).textContent;
    wait(20_000);
    expect(section(title).textContent).toBe(before);
    takeOver(title);
    noButton(title, 'Tap to take over');
  });
});

/** Answer the three cards of the Test phone, from the takeover to the end screen. */
const playTest = () => {
  takeOver('Test');
  tap(button('Test', 'Show answer'));
  tap(button('Test', 'Yes'));
  tap(button('Test', 'Continue'));
  expect(inSection('Test').getByText('電腦')).toBeInTheDocument();
  fireEvent.change(inSection('Test').getByRole('textbox'), { target: { value: 'dian4 nao3' } });
  tap(button('Test', 'Check'));
  expect(inSection('Test').getByText('Correct')).toBeInTheDocument();
  tap(button('Test', 'Continue'));
  tap(button('Test', "I don't know"));
  tap(button('Test', 'Continue'));
};

describe('The Test phone', () => {
  it('takes a flashcard, a pinyin answer and handwriting, then offers the register form', () => {
    const { store } = renderLanding();
    show('Test');
    playTest();
    expect(inSection('Test').getByText('3 words reviewed')).toBeInTheDocument();
    tap(button('Test', 'Start learning'));
    expect(store.getState().auth).toMatchObject({ modalOpen: true, modalMode: 'register' });
  });
});

/** Tap through the breakdown phone: pick 想, then its part 心. */
const playBreakdown = () => {
  const title = 'Character breakdown';
  takeOver(title);
  tap(button(title, '想'));
  tap(button(title, '心'));
};

describe('The breakdown phone', () => {
  const title = 'Character breakdown';
  const text = () => inSection(title);

  it('lights up each part with its meaning, then shows the next character', () => {
    renderLanding();
    show(title);
    expect(button(title, '明')).toHaveAttribute('aria-pressed', 'true');
    expect(text().queryByText('sun')).toBeNull();
    waitUntil(() => text().queryByText('sun'));
    waitUntil(() => text().queryByText('moon'));
    expect(text().queryByText('sun')).toBeNull();
    waitUntil(() => text().queryByText('woman'));
    expect(button(title, '好')).toHaveAttribute('aria-pressed', 'true');
    waitUntil(() => text().queryByText('child'));
    waitUntil(() => text().queryByText('heart'));
    waitUntil(() => text().queryByText('tree'));
    waitUntil(() => text().queryByText('sun'));
  });

  it('stops on the character that shows at the takeover', () => {
    renderLanding();
    show(title);
    waitUntil(() => text().queryByText('woman'));
    takeOver(title);
    wait(10_000);
    expect(button(title, '好')).toHaveAttribute('aria-pressed', 'true');
  });

  it('gives the meaning of a tapped part and the story of the character', () => {
    renderLanding();
    show(title);
    playBreakdown();
    expect(text().getByText('heart')).toBeInTheDocument();
    expect(text().getByText('xīn')).toBeInTheDocument();
    expect(section(title)).toHaveTextContent('The heart 心 for the meaning; 相 gave the sound.');
    tap(button(title, '休'));
    expect(section(title)).toHaveTextContent('A person 亻 leaning on a tree 木 to rest.');
    expect(text().queryByText('heart')).toBeNull();
  });

  it('stays usable when the stroke data does not load', () => {
    strokeData.available = false;
    renderLanding();
    show(title);
    playBreakdown();
    expect(text().getByText('heart')).toBeInTheDocument();
    expect(text().getByTestId('character-text')).toHaveTextContent('想');
  });
});

const SENTENCES = 'Comprehend and compose';
const RIGHT_OPTION = 'He studies Chinese as well.';
const place = (...tiles: string[]) => tiles.forEach((tile) => tap(button(SENTENCES, tile)));
/** The tiles in the answer, in order. */
const answer = () =>
  inSection(SENTENCES)
    .queryAllByRole('button', { name: /^Remove /, hidden: true })
    .map((tile) => tile.textContent);

/** Solve both sentence tasks, from the takeover to the end screen. */
const playSentences = () => {
  takeOver(SENTENCES);
  tap(button(SENTENCES, RIGHT_OPTION));
  tap(button(SENTENCES, 'Continue'));
  place('你', '在', '哪裡', '學', '習');
  tap(button(SENTENCES, 'Check'));
  tap(button(SENTENCES, 'Continue'));
};

describe('The sentence phone', () => {
  const text = () => inSection(SENTENCES);

  it('picks the English, builds the Chinese from the tiles, and starts again', () => {
    renderLanding();
    show(SENTENCES);
    expect(section(SENTENCES)).toHaveTextContent('他也學習漢語。');
    waitUntil(() => text().queryByText('Right'));
    expect(button(SENTENCES, RIGHT_OPTION)).toHaveAccessibleDescription('Answer');
    waitUntil(() => text().queryByText('Where did you study?'));
    expect(button(SENTENCES, 'Compose')).toHaveAttribute('aria-pressed', 'true');
    waitUntil(() => answer().join('') === '你在哪裡學習');
    waitUntil(() => text().queryByText('Right'));
    waitUntil(() => text().queryByText(RIGHT_OPTION));
    expect(text().queryByText('Right')).toBeNull();
  });

  it('shows the picked option and the right one after a wrong pick', () => {
    renderLanding();
    show(SENTENCES);
    takeOver(SENTENCES);
    tap(button(SENTENCES, 'He knows Chinese kung fu.'));
    expect(text().getByText('Wrong')).toBeInTheDocument();
    expect(button(SENTENCES, 'He knows Chinese kung fu.')).toHaveAccessibleDescription('Your pick');
    expect(button(SENTENCES, RIGHT_OPTION)).toHaveAccessibleDescription('Answer');
  });

  it('marks a wrong sentence, keeps its tiles, and takes the corrected one', () => {
    renderLanding();
    show(SENTENCES);
    takeOver(SENTENCES);
    tap(button(SENTENCES, 'Compose'));
    place('你', '再', '哪裡', '學');
    tap(button(SENTENCES, 'Check'));
    const marks = within(text().getByRole('group', { name: 'Last attempt' }));
    expect(marks.getAllByRole('img').map((mark) => mark.getAttribute('aria-label'))).toEqual([
      '你: placed',
      '再: extra',
      '哪: placed',
      '裡: placed',
      '學: placed',
      'Missing',
    ]);
    expect(answer()).toEqual(['你', '再', '哪裡', '學']);

    ['學', '哪裡', '再'].forEach((tile) => tap(button(SENTENCES, `Remove ${tile}`)));
    place('在', '哪裡', '學', '習');
    tap(button(SENTENCES, 'Check'));
    expect(text().getByText('Right')).toBeInTheDocument();
    expect(text().queryByRole('group', { name: 'Last attempt' })).toBeNull();
  });

  it('keeps the tab at the takeover, and starts its task again', () => {
    renderLanding();
    show(SENTENCES);
    waitUntil(() => answer().length === 2);
    takeOver(SENTENCES);
    wait(10_000);
    expect(button(SENTENCES, 'Compose')).toHaveAttribute('aria-pressed', 'true');
    expect(answer()).toEqual([]);
  });

  it('offers the register form after both tasks, and plays again', () => {
    const { store } = renderLanding();
    show(SENTENCES);
    playSentences();
    tap(button(SENTENCES, 'Start learning'));
    expect(store.getState().auth).toMatchObject({ modalOpen: true, modalMode: 'register' });
    tap(button(SENTENCES, 'Start over'));
    expect(button(SENTENCES, RIGHT_OPTION)).not.toHaveAccessibleDescription();
    noButton(SENTENCES, 'Tap to take over');
  });

  it('goes to Comprehend after Compose when the visitor starts there', () => {
    renderLanding();
    show(SENTENCES);
    takeOver(SENTENCES);
    tap(button(SENTENCES, 'Compose'));
    place('你', '在', '哪裡', '學', '習');
    tap(button(SENTENCES, 'Check'));
    tap(button(SENTENCES, 'Continue'));
    tap(button(SENTENCES, RIGHT_OPTION));
    tap(button(SENTENCES, 'Continue'));
    expect(button(SENTENCES, 'Start over')).toBeInTheDocument();
  });
});

describe('The demos of the landing page', () => {
  it('call no Firebase service, and neither read nor write localStorage', () => {
    // A returning learner with settings that differ from the landing page.
    localStorage.setItem('charSet', 'simp');
    localStorage.setItem('pinyinStyle', 'numbers');
    // The store reads the active list as it starts, which is no demo.
    const store = createTestStore();
    const read = vi.spyOn(Storage.prototype, 'getItem');
    const write = vi.spyOn(Storage.prototype, 'setItem');
    const calls = () =>
      [...Object.values(firestore), ...Object.values(functions)].reduce(
        (sum: number, fn) => sum + (vi.isMockFunction(fn) ? fn.mock.calls.length : 0),
        0,
      );
    const before = calls();
    renderWithProviders(<Landing />, { store });
    TITLES.forEach((title) => show(title));
    wait(20_000);
    // Out of view and back, so that each script is at its start.
    TITLES.forEach((title) => show(title, false));
    TITLES.forEach((title) => show(title));
    playTest();
    playBreakdown();
    playSentences();
    expect(calls()).toBe(before);
    expect(read).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
    expect({ ...localStorage }).toEqual({ charSet: 'simp', pinyinStyle: 'numbers' });
    read.mockRestore();
    write.mockRestore();
  });
});
