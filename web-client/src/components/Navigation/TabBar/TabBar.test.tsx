import React from 'react';
import { screen, within, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// The auth actions transitively initialize Firebase. Mock the config module
// to prevent that in this unit test.
vi.mock('../../../firebase/config', () => ({
  auth: {},
  db: {},
  functions: {},
}));

const { sentenceTabs } = vi.hoisted(() => ({
  sentenceTabs: {
    current: null as TabStatuses | null,
  },
}));
vi.mock('../../../hooks/useSentenceTabs', () => ({
  useSentenceTabs: () => sentenceTabs.current,
}));

import TabBar from './TabBar';
import type { TabStatuses } from '../../../services/sentenceTabsService';
import { createTestStore, renderWithProviders } from '../../../test/utils';
import { setListStats } from '../../../store/actions/word';

const renderAt = (path: string) => {
  window.history.pushState({}, '', path);
  return renderWithProviders(<TabBar onOpenShortcuts={vi.fn()} />);
};

const tabBar = () => screen.getByRole('navigation', { name: 'Main' });

const statuses = (comprehend: number, compose: number): TabStatuses => ({
  comprehend: { ready: comprehend > 0, count: comprehend },
  compose: { ready: compose > 0, count: compose },
});

describe('TabBar', () => {
  beforeEach(() => {
    sentenceTabs.current = null;
  });

  it('shows Home, Add, Study, Sentences and More, in that order', () => {
    renderAt('/');
    const labels = Array.from(tabBar().children).map((tab) => tab.textContent);
    expect(labels).toEqual(['Home', 'Add', 'Study', 'Sentences', 'More']);
  });

  it('shows the questions of the Everything session on Study, not the due words', () => {
    window.history.pushState({}, '', '/');
    const store = createTestStore();
    store.dispatch(setListStats({ __all__: { due: 62, total: 300, questions: 49 } }));
    renderWithProviders(<TabBar onOpenShortcuts={vi.fn()} />, { store });
    expect(within(tabBar()).getByRole('link', { name: 'Study, 49 due' })).toBeInTheDocument();
  });

  it('opens a menu of Comprehend and Compose from Sentences, and a row goes to its tab', async () => {
    renderAt('/');
    fireEvent.click(within(tabBar()).getByRole('button', { name: 'Sentences' }));

    const menu = screen.getByRole('menu');
    const rows = within(menu).getAllByRole('menuitem');
    expect(rows.map((row) => row.textContent)).toEqual(['Comprehend', 'Compose']);

    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Compose' }));
    expect(window.location.pathname).toBe('/compose');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });

  it('closes the menu on Escape', async () => {
    renderAt('/');
    fireEvent.click(within(tabBar()).getByRole('button', { name: 'Sentences' }));
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(window.location.pathname).toBe('/');
  });

  it('closes the menu on a tap outside it', async () => {
    renderAt('/');
    fireEvent.click(within(tabBar()).getByRole('button', { name: 'Sentences' }));
    // The backdrop of the menu covers the rest of the screen.
    const backdrop = document.querySelector('.MuiBackdrop-root');
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop!);
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(window.location.pathname).toBe('/');
  });

  it('puts the total count on Sentences, and its own count on each row that has one', () => {
    sentenceTabs.current = statuses(0, 4);
    renderAt('/');

    const sentences = within(tabBar()).getByRole('button', { name: 'Sentences, 4 to practise' });
    expect(within(sentences).getByTestId('tab-count')).toHaveTextContent('4');
    expect(within(tabBar()).queryAllByTestId('tab-count')).toHaveLength(1);

    fireEvent.click(sentences);
    const menu = screen.getByRole('menu');
    expect(within(menu).getByRole('menuitem', { name: 'Comprehend' })).not.toContainElement(
      within(menu).queryByTestId('tab-count'),
    );
    const compose = within(menu).getByRole('menuitem', { name: 'Compose, 4 to practise' });
    expect(within(compose).getByTestId('tab-count')).toHaveTextContent('4');
    expect(within(menu).getAllByTestId('tab-count')).toHaveLength(1);
  });

  it('adds the counts of the two tabs on Sentences, and caps the badge at 99+', () => {
    sentenceTabs.current = statuses(60, 50);
    renderAt('/');
    const sentences = within(tabBar()).getByRole('button', { name: 'Sentences, 110 to practise' });
    expect(within(sentences).getByTestId('tab-count')).toHaveTextContent('99+');
  });

  it.each(['/comprehend', '/compose'])('marks Sentences as the current page on %s', (path) => {
    renderAt(path);
    const sentences = within(tabBar()).getByRole('button', { name: 'Sentences' });
    expect(sentences).toHaveAttribute('aria-current', 'page');
    expect(within(tabBar()).getByRole('button', { name: 'More' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('marks More as the current page on Settings', () => {
    renderAt('/settings');
    expect(within(tabBar()).getByRole('button', { name: 'More' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(tabBar()).getByRole('button', { name: 'Sentences' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('shows no count when neither sentence tab has a word to practise', () => {
    sentenceTabs.current = statuses(0, 0);
    renderAt('/');
    expect(within(tabBar()).getByRole('button', { name: 'Sentences' })).toBeInTheDocument();
    expect(within(tabBar()).queryAllByTestId('tab-count')).toHaveLength(0);
  });
});
