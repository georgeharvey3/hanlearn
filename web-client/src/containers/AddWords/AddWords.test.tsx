/**
 * Tests for the word bank on /add-words: one search field that filters the
 * bank and asks the dictionary, the list chips, and the word rows.
 * Firebase is mocked at the service layer (not the Firebase SDK).
 */
import { vi, describe, it, expect, beforeEach } from 'vitest';

vi.mock('../../firebase/config', () => ({
  auth: {},
  db: {},
  functions: {},
  analytics: null,
}));
vi.mock('../../services/wordService');
vi.mock('../../services/ttsService', () => ({
  speak: vi.fn(() => ({ play: vi.fn(), stop: vi.fn() })),
  prefetch: vi.fn(),
  stopAll: vi.fn(),
}));
vi.mock('../../services/handwritingService', () => ({
  loadTemplates: vi.fn().mockResolvedValue([]),
  candidatesFor: vi.fn(),
}));
vi.mock('../../services/streakService', () => ({
  recordTestCompletion: vi.fn(),
  getStreakData: vi.fn().mockResolvedValue([]),
  calculateStreak: vi.fn().mockReturnValue(0),
}));

import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { Route, Router, Switch } from 'react-router-dom';
import { createMemoryHistory, MemoryHistory } from 'history';
import userEvent from '@testing-library/user-event';

import AddWords from './AddWords';
import { renderWithProviders, authenticatedState, createTestStore } from '../../test/utils';
import * as wordService from '../../services/wordService';
import * as ttsService from '../../services/ttsService';
import * as handwritingService from '../../services/handwritingService';
import { Word, WordList } from '../../types/models';
import { ListStats } from '../../types/store';
import { makeDirections } from '../../utils/directions';
import { resetScrollPositions } from './useRestoredScroll';
import { LOAD_SLOW_MS, LOAD_TIMEOUT_MS } from '../../services/loadTracker';

const mockedWordService = vi.mocked(wordService);

const ymd = (offset: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
};

let nextId = 1;
const word = (
  simp: string,
  pinyin: string,
  meaning: string,
  level: number,
  dueIn: number,
  listIds = ['default'],
): Word => ({
  id: nextId++,
  simp,
  trad: simp,
  pinyin,
  meaning,
  level,
  due_date: ymd(dueIn),
  listIds,
  directions: makeDirections(level, ymd(dueIn)),
});

const LISTS: WordList[] = [
  { id: 'default', name: 'General', createdAt: '', order: 0 },
  { id: 'hsk3', name: 'HSK 3', createdAt: '', order: 1 },
];

const farWord = word('附近', 'fù jìn', 'nearby', 3, 9);
const dueWord = word('认识', 'rèn shi', 'to know', 2, 0);
const newWord = word('天气', 'tiān qì', 'weather', 1, 0);

/** Render the bank with the words the service returns for the active list. */
function renderBank(
  words: Word[] = [farWord],
  stats: Record<string, ListStats> = {
    default: { due: 1, total: words.length },
    __all__: { due: 1, total: words.length },
  },
) {
  mockedWordService.getUserWords.mockResolvedValue(words);
  mockedWordService.getListStats.mockResolvedValue(stats);
  const store = createTestStore({ ...authenticatedState() });
  renderWithProviders(<AddWords />, { store });
  return store;
}

const searchFor = async (text: string) => {
  const input = screen.getByRole('textbox', { name: 'Search a Chinese word' });
  await userEvent.clear(input);
  await userEvent.type(input, `${text}{enter}`);
};

beforeEach(() => {
  vi.clearAllMocks();
  // The page keeps its search in the URL, so each test starts at a clean one.
  window.history.replaceState(null, '', '/');
  resetScrollPositions();
  localStorage.removeItem('searchMode');
  mockedWordService.getUserWordLists.mockResolvedValue(LISTS);
  mockedWordService.searchWord.mockResolvedValue([]);
  mockedWordService.addWordToList.mockResolvedValue(null);
  mockedWordService.removeWordFromList.mockResolvedValue(true);
  mockedWordService.setListsOfWord.mockResolvedValue(undefined);
});

describe('AddWords — the word rows', () => {
  it('shows a word that is not due soon', async () => {
    renderBank([farWord]);
    expect(await screen.findByText('附近')).toBeInTheDocument();
    expect(screen.getByText('fù jìn')).toBeInTheDocument();
    expect(screen.getByText('nearby')).toBeInTheDocument();
  });

  it('heads the list with its name and word count', async () => {
    renderBank([farWord, newWord]);
    expect(await screen.findByRole('heading', { name: 'General · 2 words' })).toBeInTheDocument();
  });

  it('covers a word due soon until the learner taps it', async () => {
    renderBank([dueWord]);
    const cover = await screen.findByRole('button', { name: 'Due soon. Show the word' });
    expect(screen.queryByText('认识')).not.toBeInTheDocument();
    expect(screen.queryByText('to know')).not.toBeInTheDocument();

    await userEvent.click(cover);
    expect(screen.getByText('认识')).toBeInTheDocument();
    expect(screen.getByText('to know')).toBeInTheDocument();
  });

  it('never covers a new word', async () => {
    renderBank([newWord]);
    expect(await screen.findByText('天气')).toBeInTheDocument();
  });

  it('flags a leech, and names its directions when opened', async () => {
    const leech = word('已经', 'yǐ jīng', 'already', 3, 5);
    leech.directions!.MC = { ...leech.directions!.MC, lapses: 9 };
    renderBank([leech]);

    expect(await screen.findByText('Hard to recall')).toBeInTheDocument();
    await userEvent.click(screen.getByText('已经'));
    expect(screen.getByText('Hard to recall: Character → Meaning')).toBeInTheDocument();
  });

  it('opens a row to play the word and to put it into a second list', async () => {
    renderBank([farWord]);
    await userEvent.click(await screen.findByText('附近'));

    await userEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(ttsService.speak).toHaveBeenCalledWith('附近', expect.anything());

    await userEvent.click(screen.getByRole('button', { name: 'Edit lists' }));
    const menu = await screen.findByRole('menu');
    await userEvent.click(within(menu).getByRole('menuitemcheckbox', { name: 'HSK 3' }));
    expect(mockedWordService.setListsOfWord).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(mockedWordService.setListsOfWord).toHaveBeenCalledWith('test-user-123', farWord.id, [
        'default',
        'hsk3',
      ]),
    );
    expect(mockedWordService.setListsOfWord).toHaveBeenCalledTimes(1);
  });

  it('saves nothing when the lists dropdown closes unchanged', async () => {
    renderBank([farWord]);
    await userEvent.click(await screen.findByText('附近'));
    await userEvent.click(screen.getByRole('button', { name: 'Edit lists' }));
    const menu = await screen.findByRole('menu');
    const hsk = within(menu).getByRole('menuitemcheckbox', { name: 'HSK 3' });
    await userEvent.click(hsk);
    await userEvent.click(hsk);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(mockedWordService.setListsOfWord).not.toHaveBeenCalled();
  });

  it('links an open row to its word page', async () => {
    renderBank([farWord]);
    await userEvent.click(await screen.findByText('附近'));

    await userEvent.click(screen.getByRole('link', { name: 'Open word page' }));

    expect(window.location.pathname).toBe(`/word/${farWord.id}`);
    expect(window.history.state.state).toEqual({ shown: false });
  });

  it('passes "shown" from a row that the learner uncovered', async () => {
    renderBank([dueWord]);
    await userEvent.click(await screen.findByRole('button', { name: 'Due soon. Show the word' }));
    await userEvent.click(screen.getByText('认识'));

    await userEvent.click(screen.getByRole('link', { name: 'Open word page' }));

    expect(window.location.pathname).toBe(`/word/${dueWord.id}`);
    expect(window.history.state.state).toEqual({ shown: true });
  });

  it('does not let the learner clear the last list of a word', async () => {
    renderBank([farWord]);
    await userEvent.click(await screen.findByText('附近'));
    await userEvent.click(screen.getByRole('button', { name: 'Edit lists' }));
    const menu = await screen.findByRole('menu');
    expect(within(menu).getByRole('menuitemcheckbox', { name: 'General' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('asks before it deletes a word that no other list holds', async () => {
    renderBank([farWord]);
    await userEvent.click(await screen.findByText('附近'));
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(mockedWordService.removeWordFromList).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog', { name: 'Delete 附近?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(mockedWordService.removeWordFromList).toHaveBeenCalledWith(
        'test-user-123',
        farWord.id,
        'default',
      ),
    );
  });

  it('takes a word in two lists out of the active list without asking', async () => {
    const shared = word('朋友', 'péng you', 'friend', 3, 9, ['default', 'hsk3']);
    mockedWordService.removeWordFromList.mockResolvedValue(false);
    renderBank([shared]);
    await userEvent.click(await screen.findByText('朋友'));

    expect(screen.getByText('General, HSK 3')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove from General' }));
    await waitFor(() =>
      expect(mockedWordService.removeWordFromList).toHaveBeenCalledWith(
        'test-user-123',
        shared.id,
        'default',
      ),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('AddWords — the search', () => {
  const hao = word('好', 'hǎo', 'good; well', 1, 0);
  const hao4 = word('好', 'hào', 'to be fond of', 1, 0);

  it('lists the dictionary entries, with an Add button on each', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    mockedWordService.searchWord.mockResolvedValue([hao, hao4]);

    await searchFor('好');
    expect(await screen.findByRole('button', { name: 'Add 好, hǎo' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add 好, hào' })).toBeInTheDocument();
    // The results take the place of the word list.
    expect(screen.queryByText('附近')).not.toBeInTheDocument();
  });

  it('names the other list that holds a result, and still offers Add', async () => {
    const elsewhere = { ...hao, listIds: ['hsk3'] };
    renderBank([farWord]);
    await screen.findByText('附近');
    // The active list holds 附近 only; the whole collection also holds 好.
    mockedWordService.getUserWords.mockImplementation(async (_uid, listId) =>
      listId ? [farWord] : [farWord, elsewhere],
    );
    mockedWordService.searchWord.mockResolvedValue([hao, hao4]);

    await searchFor('好');
    expect(await screen.findByText('In HSK 3')).toBeInTheDocument();
    expect(screen.getAllByText(/^In /)).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Add 好, hǎo' })).toBeInTheDocument();
  });

  it('turns off the keyboard fixes that change pinyin', async () => {
    renderBank([farWord]);
    const input = await screen.findByRole('textbox', { name: 'Search a Chinese word' });
    expect(input).toHaveAttribute('autocorrect', 'off');
    expect(input).toHaveAttribute('autocapitalize', 'off');
    expect(input).toHaveAttribute('autocomplete', 'off');
    expect(input).toHaveAttribute('spellcheck', 'false');
  });

  it('sends hanzi mixed with pinyin to the dictionary, with no own-word form', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    mockedWordService.searchWord.mockResolvedValue([]);

    await searchFor('好xue');
    await waitFor(() =>
      expect(mockedWordService.searchWord).toHaveBeenCalledWith(
        '好xue',
        expect.anything(),
        'chinese',
      ),
    );
    expect(screen.queryByRole('textbox', { name: 'Add as your own word' })).not.toBeInTheDocument();
  });

  it('opens the word page of an entry on a tap of its text, with the entry', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    mockedWordService.searchWord.mockResolvedValue([hao, hao4]);

    await searchFor('好');
    await userEvent.click(await screen.findByText('to be fond of'));

    expect(window.location.pathname).toBe(`/word/${hao4.id}`);
    expect(window.history.state.state).toEqual({ entry: hao4 });
  });

  it('adds an entry in one tap and moves it to the bank', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    mockedWordService.searchWord.mockResolvedValue([hao, hao4]);

    await searchFor('好');
    await userEvent.click(await screen.findByRole('button', { name: 'Add 好, hǎo' }));

    await waitFor(() =>
      expect(mockedWordService.addWordToList).toHaveBeenCalledWith('test-user-123', hao, 'default'),
    );
    expect(await screen.findByText('In your bank')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add 好, hǎo' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add 好, hào' })).toBeInTheDocument();
  });

  it('leaves out of the dictionary an entry the bank already holds', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    mockedWordService.searchWord.mockResolvedValue([{ ...farWord, id: 999 }]);

    await searchFor('附近');
    await waitFor(() => expect(mockedWordService.searchWord).toHaveBeenCalled());
    expect(await screen.findByText('In your bank')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Add 附近/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Dictionary' })).not.toBeInTheDocument();
    expect(screen.queryByText(/No entry for/)).not.toBeInTheDocument();
    expect(screen.getAllByText('附近')).toHaveLength(1);
  });

  it('keeps a word due soon covered when the search finds it', async () => {
    renderBank([dueWord]);
    await screen.findByRole('button', { name: 'Due soon. Show the word' });
    mockedWordService.searchWord.mockResolvedValue([{ ...dueWord, id: 999 }]);

    await searchFor('认识');
    await waitFor(() => expect(mockedWordService.searchWord).toHaveBeenCalled());
    expect(
      await screen.findByRole('button', { name: 'Due soon. Show the word' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/No entry for/)).not.toBeInTheDocument();
    expect(screen.queryByText('rèn shi')).not.toBeInTheDocument();
    expect(screen.queryByText('to know')).not.toBeInTheDocument();
  });

  it('finds a word due soon by its pinyin, and keeps it covered', async () => {
    renderBank([dueWord, farWord]);
    await screen.findByText('附近');

    await searchFor('renshi');
    expect(await screen.findByText('In your bank')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Due soon. Show the word' })).toBeInTheDocument();
    expect(screen.queryByText('to know')).not.toBeInTheDocument();
    expect(screen.queryByText('No match')).not.toBeInTheDocument();
  });

  it('does not find a word due soon by its meaning', async () => {
    renderBank([dueWord, farWord]);
    await screen.findByText('附近');

    await searchFor('know');
    expect(screen.queryByText('In your bank')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Due soon. Show the word' }),
    ).not.toBeInTheDocument();
  });

  it('says No match, with no own-word form, when a search in pinyin or English finds nothing', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');

    await searchFor('zzz');
    expect(await screen.findByText('No match')).toBeInTheDocument();
    expect(mockedWordService.searchWord).toHaveBeenCalledWith('zzz', 'trad', 'chinese');
    expect(screen.queryByText(/No entry for/)).not.toBeInTheDocument();
  });

  it('asks the dictionary for a search in pinyin or English', async () => {
    const hao = word('好', 'hǎo', 'good; well', 1, 9);
    renderBank([farWord]);
    await screen.findByText('附近');
    mockedWordService.searchWord.mockResolvedValue([hao]);

    await searchFor('hao');
    expect(await screen.findByRole('button', { name: 'Add 好, hǎo' })).toBeInTheDocument();
  });

  it('filters the bank only for one Latin letter', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');

    await searchFor('f');
    expect(await screen.findByText('In your bank')).toBeInTheDocument();
    expect(mockedWordService.searchWord).not.toHaveBeenCalled();
  });

  it('searches in Chinese mode first, with no warm-up call', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');

    expect(screen.getByRole('button', { name: 'Chinese' })).toHaveAttribute('aria-pressed', 'true');
    expect(mockedWordService.warmEnglishSearch).not.toHaveBeenCalled();
  });

  it('sends one warm-up call on a switch to English, and searches the same query in English', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    await searchFor('fan');
    expect(mockedWordService.searchWord).toHaveBeenLastCalledWith('fan', 'trad', 'chinese');

    await userEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(mockedWordService.warmEnglishSearch).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('textbox', { name: 'Search an English word' })).toHaveValue('fan');
    await waitFor(() =>
      expect(mockedWordService.searchWord).toHaveBeenLastCalledWith('fan', 'trad', 'english'),
    );
  });

  it('keeps the search mode on the device', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    await userEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(localStorage.getItem('searchMode')).toBe('english');

    await userEvent.click(screen.getByRole('button', { name: 'Chinese' }));
    expect(localStorage.getItem('searchMode')).toBe('chinese');
  });

  it('starts in the kept English mode, and warms the English search', async () => {
    localStorage.setItem('searchMode', 'english');
    renderBank([farWord]);
    await screen.findByText('附近');

    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
    expect(mockedWordService.warmEnglishSearch).toHaveBeenCalledTimes(1);
  });

  it('focuses the search field on Ctrl+B', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    await userEvent.keyboard('{Control>}b{/Control}');
    expect(screen.getByRole('textbox', { name: 'Search a Chinese word' })).toHaveFocus();
  });

  it('shows the bank words that match under "In your bank"', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');

    await searchFor('附');
    expect(await screen.findByText('In your bank')).toBeInTheDocument();
    expect(screen.getByText('附近')).toBeInTheDocument();
  });

  it('puts the bank words above the dictionary entries', async () => {
    const entry = word('附', 'fù', 'to attach', 1, 0);
    renderBank([farWord]);
    await screen.findByText('附近');
    mockedWordService.searchWord.mockResolvedValue([entry]);

    await searchFor('附');
    const dictionary = await screen.findByRole('heading', { name: 'Dictionary' });
    const bank = screen.getByRole('heading', { name: 'In your bank' });
    expect(
      bank.compareDocumentPosition(dictionary) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('offers a meaning field when the dictionary has no entry', async () => {
    mockedWordService.addCustomWord.mockResolvedValue(word('囧', '', 'awkward', 1, 0));
    renderBank([farWord]);
    await screen.findByText('附近');

    await searchFor('囧');
    expect(await screen.findByText(/No entry for/)).toBeInTheDocument();
    const add = screen.getByRole('button', { name: 'Add' });
    expect(add).toBeDisabled();

    await userEvent.type(screen.getByRole('textbox', { name: 'Add as your own word' }), 'awkward');
    await userEvent.click(add);
    await waitFor(() =>
      expect(mockedWordService.addCustomWord).toHaveBeenCalledWith(
        'test-user-123',
        '囧',
        'awkward',
        expect.any(String),
        'default',
      ),
    );
  });

  it('says the search failed and retries it', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    mockedWordService.searchWord.mockRejectedValue(new Error('offline'));

    await searchFor('好');
    expect(await screen.findByText('Search failed')).toBeInTheDocument();

    mockedWordService.searchWord.mockResolvedValue([hao]);
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('button', { name: 'Add 好, hǎo' })).toBeInTheDocument();
  });

  it('clears the search and brings the list back', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    mockedWordService.searchWord.mockResolvedValue([hao]);

    await searchFor('好');
    await screen.findByRole('button', { name: 'Add 好, hǎo' });
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('textbox', { name: 'Search a Chinese word' })).toHaveValue('');
    expect(screen.getByRole('heading', { name: 'General · 1 word' })).toBeInTheDocument();
  });
});

describe('AddWords — the lists', () => {
  it('shows a chip for each list, with its word count', async () => {
    // farWord is in both lists, so All lists counts it one time.
    renderBank([farWord], {
      default: { due: 0, total: 1 },
      hsk3: { due: 2, total: 5 },
      __all__: { due: 2, total: 5 },
    });
    const tabs = await screen.findByRole('tablist', { name: 'Lists' });
    await waitFor(() =>
      expect(within(tabs).getByRole('tab', { name: 'HSK 3 5' })).toBeInTheDocument(),
    );
    expect(within(tabs).getByRole('tab', { name: 'All lists 5' })).toBeInTheDocument();
    expect(within(tabs).getByRole('tab', { name: 'General 1' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('switches the list on a tap of its chip', async () => {
    renderBank([farWord]);
    await userEvent.click(await screen.findByRole('tab', { name: /HSK 3/ }));
    await waitFor(() =>
      expect(mockedWordService.getUserWords).toHaveBeenCalledWith('test-user-123', 'hsk3'),
    );
  });

  it('creates a list', async () => {
    mockedWordService.createWordList.mockResolvedValue({
      id: 'food',
      name: 'Food',
      createdAt: '',
      order: 2,
    });
    renderBank([farWord]);
    await userEvent.click(await screen.findByRole('button', { name: 'New list' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'List name' }), 'Food');
    await userEvent.click(screen.getByRole('button', { name: 'Create' }));
    await waitFor(() =>
      expect(mockedWordService.createWordList).toHaveBeenCalledWith('test-user-123', 'Food'),
    );
  });

  it('opens the premade lists from their tab', async () => {
    renderBank([farWord]);
    expect(await screen.findByRole('tab', { name: 'My words' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await userEvent.click(screen.getByRole('tab', { name: 'Premade lists' }));

    expect(window.location.pathname).toBe('/add-words/premade');
  });

  it('has no list menu on General', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    expect(screen.queryByRole('button', { name: 'List actions' })).not.toBeInTheDocument();
  });

  it('renames and deletes a list from its menu', async () => {
    mockedWordService.renameWordList.mockResolvedValue(undefined);
    mockedWordService.deleteWordList.mockResolvedValue(undefined);
    const hskWord = word('检查', 'jiǎn chá', 'to check', 4, 30, ['hsk3']);
    const shared = word('朋友', 'péng you', 'friend', 3, 9, ['default', 'hsk3']);
    renderBank([hskWord, shared]);
    await userEvent.click(await screen.findByRole('tab', { name: /HSK 3/ }));

    await userEvent.click(await screen.findByRole('button', { name: 'List actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
    const name = screen.getByRole('textbox', { name: 'List name' });
    await userEvent.clear(name);
    await userEvent.type(name, 'HSK 4');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(mockedWordService.renameWordList).toHaveBeenCalledWith(
        'test-user-123',
        'hsk3',
        'HSK 4',
      ),
    );

    // The rename dialog hides the page until its exit transition ends.
    await userEvent.click(await screen.findByRole('button', { name: 'List actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    // The shared word stays in General, so the delete counts one word.
    expect(screen.getByText('Deletes 1 word.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(mockedWordService.deleteWordList).toHaveBeenCalledWith('test-user-123', 'hsk3'),
    );
  });
});

describe('AddWords — empty, loading and error', () => {
  it('says there are no words yet, and a suggestion searches for itself', async () => {
    renderBank([], {});
    expect(await screen.findByText('No words yet')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '你好' }));
    await waitFor(() =>
      expect(mockedWordService.searchWord).toHaveBeenCalledWith('你好', 'trad', 'chinese'),
    );
  });

  it('links an empty bank to the premade lists', async () => {
    renderBank([], {});

    await userEvent.click(await screen.findByRole('button', { name: 'Browse premade lists' }));

    expect(window.location.pathname).toBe('/add-words/premade');
  });

  it('says a list is empty when other lists hold words', async () => {
    renderBank([], {
      default: { due: 0, total: 0 },
      hsk3: { due: 0, total: 4 },
      __all__: { due: 0, total: 4 },
    });
    expect(await screen.findByText('This list is empty')).toBeInTheDocument();
  });

  it('says the words did not load, and retries', async () => {
    mockedWordService.getUserWords.mockRejectedValueOnce(new Error('offline'));
    mockedWordService.getListStats.mockResolvedValue({});
    const store = createTestStore({ ...authenticatedState() });
    mockedWordService.getUserWords.mockResolvedValue([farWord]);
    renderWithProviders(<AddWords />, { store });

    expect(await screen.findByText('Your words didn’t load')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('附近')).toBeInTheDocument();
  });

  it('says "Still loading…" at 8 seconds, then that the words did not load at 20', async () => {
    vi.useFakeTimers();
    try {
      mockedWordService.getUserWords.mockReturnValue(new Promise(() => {}));
      mockedWordService.getListStats.mockResolvedValue({});
      renderWithProviders(<AddWords />, { store: createTestStore({ ...authenticatedState() }) });

      await act(() => vi.advanceTimersByTimeAsync(LOAD_SLOW_MS));
      expect(screen.getByText('Still loading…')).toBeInTheDocument();

      await act(() => vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS - LOAD_SLOW_MS));
      expect(screen.getByText('Your words didn’t load')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows a spinner while auth is initializing', () => {
    const store = createTestStore({
      ...authenticatedState(),
      auth: {
        userId: null,
        loading: false,
        error: null,
        newSignUp: false,
        initialized: false,
        modalOpen: false,
        modalMode: 'login' as const,
      },
    });
    renderWithProviders(<AddWords />, { store });
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });
});

describe('AddWords — the pinned rows', () => {
  /** The nearest ancestor that sticks when the page scrolls. */
  const stickyGroup = (el: HTMLElement): HTMLElement | null => {
    let node: HTMLElement | null = el;
    while (node && getComputedStyle(node).position !== 'sticky') node = node.parentElement;
    return node;
  };

  it('pins the search field and the list chips in one group, and not the page tabs', async () => {
    renderBank([farWord]);
    const chips = await screen.findByRole('tablist', { name: 'Lists' });
    const group = stickyGroup(chips);
    expect(group).not.toBeNull();
    expect(group).toContainElement(screen.getByRole('textbox', { name: 'Search a Chinese word' }));
    expect(group).not.toContainElement(screen.getByRole('tablist', { name: 'Add words' }));
    expect(group).not.toContainElement(screen.getByRole('heading', { name: 'General · 1 word' }));
  });

  it('keeps the search field pinned while a search hides the list chips', async () => {
    renderBank([farWord]);
    await screen.findByRole('tablist', { name: 'Lists' });
    await userEvent.type(screen.getByRole('textbox', { name: 'Search a Chinese word' }), '附');
    expect(screen.queryByRole('tablist', { name: 'Lists' })).not.toBeInTheDocument();
    expect(
      stickyGroup(screen.getByRole('textbox', { name: 'Search a Chinese word' })),
    ).not.toBeNull();
  });
});

describe('AddWords — the handwriting pad', () => {
  const candidatesFor = vi.mocked(handwritingService.candidatesFor);

  beforeEach(() => {
    candidatesFor.mockResolvedValue(['生', '字']);
  });

  const field = () => screen.getByRole('textbox', { name: 'Search a Chinese word' });

  /** Open the pad and wait for its templates. */
  const openPad = async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Draw a character' }));
    await waitFor(() => expect(screen.queryByLabelText('Loading…')).not.toBeInTheDocument());
  };

  /** One stroke on the pad, from the top left to the bottom right. */
  const stroke = () => {
    const canvas = screen.getByTestId('handwriting-canvas');
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 50, clientY: 50 });
    fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 90, clientY: 90 });
  };

  const strip = () => screen.getByRole('list', { name: 'Candidates' });

  it('opens in Chinese mode, and gives back the English mode when it closes', async () => {
    localStorage.setItem('searchMode', 'english');
    renderBank([farWord]);
    await screen.findByText('附近');

    await openPad();
    expect(screen.getByRole('button', { name: 'Chinese' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('group', { name: 'Handwriting pad' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Draw a character' }));
    expect(screen.queryByRole('group', { name: 'Handwriting pad' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers candidates after a stroke, and puts nothing in the field by itself', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    await openPad();

    stroke();
    expect(await within(strip()).findByRole('button', { name: '生' })).toBeInTheDocument();
    expect(candidatesFor).toHaveBeenLastCalledWith([expect.any(Array)]);
    expect(field()).toHaveValue('');
  });

  it('appends a tapped candidate to the field, searches at once, and clears the pad', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    await searchFor('学');
    await openPad();

    stroke();
    await userEvent.click(await within(strip()).findByRole('button', { name: '生' }));
    expect(field()).toHaveValue('学生');
    expect(mockedWordService.searchWord).toHaveBeenLastCalledWith('学生', 'trad', 'chinese');
    expect(within(strip()).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear strokes' })).toBeDisabled();
  });

  it('takes away the last stroke on backspace, then the last character of the field', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    await searchFor('学生');
    await openPad();

    stroke();
    stroke();
    await waitFor(() =>
      expect(candidatesFor).toHaveBeenLastCalledWith([expect.any(Array), expect.any(Array)]),
    );

    const backspace = screen.getByRole('button', { name: 'Backspace' });
    await userEvent.click(backspace);
    expect(candidatesFor).toHaveBeenLastCalledWith([expect.any(Array)]);
    await userEvent.click(backspace);
    expect(within(strip()).queryByRole('button')).not.toBeInTheDocument();
    expect(field()).toHaveValue('学生');

    await userEvent.click(backspace);
    expect(field()).toHaveValue('学');
    expect(mockedWordService.searchWord).toHaveBeenLastCalledWith('学', 'trad', 'chinese');
  });

  it('empties the pad on clear, and leaves the field as it was', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    await searchFor('学');
    await openPad();

    stroke();
    await within(strip()).findByRole('button', { name: '生' });
    await userEvent.click(screen.getByRole('button', { name: 'Clear strokes' }));
    expect(within(strip()).queryByRole('button')).not.toBeInTheDocument();
    expect(field()).toHaveValue('学');

    // The pad is empty, so the next backspace takes a character.
    await userEvent.click(screen.getByRole('button', { name: 'Backspace' }));
    expect(field()).toHaveValue('');
  });

  it('closes on the keyboard button', async () => {
    renderBank([farWord]);
    await screen.findByText('附近');
    await openPad();

    await userEvent.click(screen.getByRole('button', { name: 'Keyboard' }));
    expect(screen.queryByRole('group', { name: 'Handwriting pad' })).not.toBeInTheDocument();
  });
});

describe('AddWords — back from the word page', () => {
  const xue = word('学', 'xué', 'to study', 1, 30);
  const xuexi = word('学习', 'xué xí', 'to learn', 1, 30);

  /** The bank and a stub word page, on a memory history that test can step back on. */
  function renderWithHistory(words: Word[], path = '/add-words') {
    mockedWordService.getUserWords.mockResolvedValue(words);
    mockedWordService.getListStats.mockResolvedValue({
      default: { due: 0, total: words.length },
      __all__: { due: 0, total: words.length },
    });
    const store = createTestStore({ ...authenticatedState() });
    const history: MemoryHistory = createMemoryHistory({ initialEntries: [path] });
    render(
      <Provider store={store}>
        <Router history={history}>
          <Switch>
            <Route path="/word/:id">
              <p>Word page</p>
            </Route>
            <Route path="/add-words">
              <AddWords />
            </Route>
          </Switch>
        </Router>
      </Provider>,
    );
    return history;
  }

  it('keeps the search in the URL as the learner types', async () => {
    const history = renderWithHistory([farWord]);
    await screen.findByText('附近');
    mockedWordService.searchWord.mockResolvedValue([xue]);

    await searchFor('xue');
    await waitFor(() => expect(history.location.search).toBe('?q=xue'));
    // Typing replaces the entry, so back does not step through each letter.
    expect(history.length).toBe(1);
  });

  it('gives back the query and the results, from memory', async () => {
    const history = renderWithHistory([farWord]);
    await screen.findByText('附近');
    mockedWordService.searchWord.mockResolvedValue([xue, xuexi]);

    await searchFor('xue');
    await userEvent.click(await screen.findByText('to learn'));
    expect(await screen.findByText('Word page')).toBeInTheDocument();

    mockedWordService.cachedSearchWord.mockReturnValue([xue, xuexi]);
    mockedWordService.searchWord.mockClear();
    history.goBack();

    expect(await screen.findByRole('textbox', { name: 'Search a Chinese word' })).toHaveValue(
      'xue',
    );
    expect(screen.getByText('to learn')).toBeInTheDocument();
    expect(screen.getByText('to study')).toBeInTheDocument();
    expect(mockedWordService.searchWord).not.toHaveBeenCalled();
  });

  it('searches again when the answer is not kept', async () => {
    mockedWordService.cachedSearchWord.mockReturnValue(undefined);
    mockedWordService.searchWord.mockResolvedValue([xuexi]);
    renderWithHistory([farWord], '/add-words?q=xue');

    expect(await screen.findByText('to learn')).toBeInTheDocument();
    expect(mockedWordService.searchWord).toHaveBeenCalledWith('xue', 'trad', 'chinese');
  });

  it('gives back the open word row', async () => {
    const history = renderWithHistory([farWord, xuexi]);
    await userEvent.click(await screen.findByText('附近'));
    await waitFor(() => expect(history.location.search).toBe(`?open=${farWord.id}`));

    history.push(`/word/${farWord.id}`);
    expect(await screen.findByText('Word page')).toBeInTheDocument();
    history.goBack();

    const row = await screen.findByRole('button', { name: /附近/, expanded: true });
    expect(row).toBeInTheDocument();
  });

  it('gives back the scroll position once the list is drawn', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const history = renderWithHistory([farWord, xuexi]);
    await screen.findByText('附近');

    Object.defineProperty(window, 'scrollY', { value: 640, configurable: true });
    window.dispatchEvent(new Event('scroll'));
    history.push(`/word/${farWord.id}`);
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    window.dispatchEvent(new Event('scroll'));
    await screen.findByText('Word page');

    history.goBack();
    await screen.findByText('附近');
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(0, 640));
    scrollTo.mockRestore();
  });

  it('starts clean when the learner comes from the nav', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const history = renderWithHistory([farWord]);
    await screen.findByText('附近');
    mockedWordService.searchWord.mockResolvedValue([xue]);
    await searchFor('xue');

    history.push(`/word/${xue.id}`);
    await screen.findByText('Word page');
    history.push('/add-words');

    expect(await screen.findByRole('textbox', { name: 'Search a Chinese word' })).toHaveValue('');
    expect(scrollTo).not.toHaveBeenCalled();
    scrollTo.mockRestore();
  });
});
