import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { connect, ConnectedProps } from 'react-redux';
import { Redirect, useHistory, useLocation } from 'react-router-dom';
import {
  Box,
  ButtonBase,
  IconButton,
  Menu,
  MenuItem,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded';

import SearchField from '../../components/AddWords/SearchField';
import HandwritingPad from '../../components/AddWords/HandwritingPad';
import { PAD_HEIGHT } from '../../components/AddWords/padSize';
import ListChips, { Chip } from '../../components/AddWords/ListChips';
import WordRow from '../../components/AddWords/WordRow';
import SearchResults, { EntryState, SearchStatus } from '../../components/AddWords/SearchResults';
import {
  DeleteListDialog,
  DeleteWordDialog,
  ListNameDialog,
  ListsOfWordDialog,
} from '../../components/AddWords/ListDialogs';
import PageTabs from '../../components/AddWords/PageTabs';
import { useStickyTop } from '../../components/Layout/stickyTop';
import { BankEmpty, BankLoadError, BankLoading } from '../../components/AddWords/BankStates';
import { Overline } from '../../components/Test/Study/parts';
import Spinner from '../../components/UI/Spinner/Spinner';
import * as wordActions from '../../store/actions/index';
import * as wordService from '../../services/wordService';
import { reportError } from '../../services/errorReporting';
import { copy } from '../../copy';
import { colors, fonts } from '../../theme';
import { RootState } from '../../types/store';
import { Word } from '../../types/models';
import {
  findInBank,
  isCovered,
  listIdsOf,
  indexBank,
  searchBank,
  removalDeletes,
} from '../../utils/wordBank';
import { premadePath } from '../../components/Navigation/navLinks';
import { ALL_LISTS_ID, DEFAULT_LIST_ID } from '../../utils/activeList';
import { searchKind } from '../../utils/searchQuery';
import { addWordsSearch, readAddWordsView } from '../../utils/addWordsUrl';
import { useRestoredScroll } from './useRestoredScroll';
import { getSearchMode, SearchMode, setSearchMode } from '../../utils/searchMode';
import {
  customWordMeaningSchema,
  customWordTextSchema,
  searchInputSchema,
} from '../../validation/schemas';

type DialogKind = 'new' | 'rename' | 'delete' | 'lists' | 'deleteWord';

// The pause after typing before the dictionary is asked. Enter asks at once.
const SEARCH_DELAY_MS = 400;

// The longest query the field takes: its maxLength.
const MAX_QUERY = 100;

const mapStateToProps = (state: RootState) => ({
  words: state.addWords.words,
  error: state.addWords.error,
  loading: state.addWords.loading,
  userId: state.auth.userId,
  authInitialized: state.auth.initialized,
  lists: state.addWords.lists,
  activeListId: state.addWords.activeListId,
  listStats: state.addWords.listStats,
});

const mapDispatchToProps = {
  onPostWord: wordActions.postWord,
  onPostCustomWord: wordActions.postCustomWord,
  onDeleteWord: wordActions.deleteWord,
  onInitWords: wordActions.initWords,
  onPostMeaningUpdate: wordActions.postUpdateMeaning,
  onSetListsOfWord: wordActions.postListsOfWord,
  onSwitchList: wordActions.switchActiveList,
  onCreateList: wordActions.postCreateWordList,
  onRenameList: wordActions.postRenameWordList,
  onDeleteList: wordActions.postDeleteWordList,
};

const connector = connect(mapStateToProps, mapDispatchToProps);
type Props = ConnectedProps<typeof connector>;

/**
 * The word bank. One search field filters the bank and asks the dictionary;
 * its results take the place of the word list. The lists are chips under the
 * field, and a word row opens in place.
 */
const AddWords: React.FC<Props> = ({
  words,
  error,
  loading,
  userId,
  authInitialized,
  lists,
  activeListId,
  listStats,
  onPostWord,
  onPostCustomWord,
  onDeleteWord,
  onInitWords,
  onPostMeaningUpdate,
  onSetListsOfWord,
  onSwitchList,
  onCreateList,
  onRenameList,
  onDeleteList,
}) => {
  const history = useHistory();
  const location = useLocation();
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('sm'), { noSsr: true });
  const stickyTop = useStickyTop();
  const [charSet] = useState<'simp' | 'trad'>(
    () => (localStorage.getItem('charSet') as 'simp' | 'trad') || 'trad',
  );

  const [mode, setMode] = useState<SearchMode>(getSearchMode);
  // The search reads the mode from a ref, so a switch can search the same
  // query again at once in the new mode.
  const modeRef = useRef(mode);

  // The search and the open row live in the URL too, so back from the word
  // page gives them back. A kept answer draws the results on the first render,
  // so the scroll position can come back at once.
  const [initial] = useState(() => {
    const view = readAddWordsView(location.search);
    const kept = searchKind(view.query)
      ? wordService.cachedSearchWord(view.query, charSet, mode)
      : undefined;
    return { ...view, kept };
  });
  const [query, setQueryText] = useState(initial.query);
  const [status, setStatus] = useState<SearchStatus>(
    !searchKind(initial.query) ? 'idle' : initial.kept ? 'done' : 'searching',
  );
  const [results, setResults] = useState<Word[]>(initial.kept ?? []);
  const [openId, setOpenId] = useState<number | null>(initial.open);
  // The kind of dialog stays set while it closes, so its title and fields do
  // not change during the exit transition.
  const [dialogKind, setDialogKind] = useState<DialogKind>('new');
  const [dialogOpen, setDialogOpen] = useState(false);
  // The word of the lists dialog or the delete-word dialog.
  const [dialogWord, setDialogWord] = useState<Word | null>(null);
  const openDialog = useCallback((kind: DialogKind, word: Word | null = null) => {
    setDialogKind(kind);
    setDialogWord(word);
    setDialogOpen(true);
  }, []);
  const closeDialog = useCallback(() => setDialogOpen(false), []);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  // Each search takes a number, so an answer that comes back after a newer
  // search started is dropped.
  const searchSeq = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (userId !== null) onInitWords();
  }, [onInitWords, userId]);

  useEffect(() => () => clearTimeout(timer.current), []);

  // A page that opens in English mode warms the English search, as a switch does.
  useEffect(() => {
    if (modeRef.current === 'english') wordService.warmEnglishSearch();
  }, []);

  const runSearch = useCallback(
    async (text: string) => {
      clearTimeout(timer.current);
      const seq = ++searchSeq.current;
      const parsed = searchInputSchema.safeParse(text);
      if (!parsed.success || !searchKind(parsed.data)) {
        setStatus('idle');
        setResults([]);
        return;
      }
      setStatus('searching');
      try {
        const found = await wordService.searchWord(parsed.data, charSet, modeRef.current);
        if (seq !== searchSeq.current) return;
        setResults(found);
        setStatus('done');
      } catch (err) {
        if (seq !== searchSeq.current) return;
        console.error('Failed to search for word:', err);
        reportError(err, { feature: 'add-words-search' });
        setStatus('error');
      }
    },
    [charSet],
  );

  // A search from the URL that is not kept asks the dictionary again. The
  // effect syncs with the dictionary, an outside system, on mount only.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (searchKind(initial.query) && !initial.kept) runSearch(initial.query);
  }, [initial, runSearch]);

  const search = addWordsSearch({ query, open: openId });
  useEffect(() => {
    if (history.location.search === search) return;
    history.replace({ pathname: history.location.pathname, search, state: history.location.state });
  }, [history, search]);

  const setQuery = useCallback(
    (text: string) => {
      setQueryText(text);
      clearTimeout(timer.current);
      // A query too short to ask the dictionary filters the bank only.
      if (searchKind(text)) {
        setStatus('searching');
        timer.current = setTimeout(() => runSearch(text), SEARCH_DELAY_MS);
      } else {
        searchSeq.current++;
        setStatus('idle');
        setResults([]);
      }
    },
    [runSearch],
  );

  const switchMode = useCallback(
    (next: SearchMode) => {
      modeRef.current = next;
      setMode(next);
      setSearchMode(next);
      if (next === 'english') wordService.warmEnglishSearch();
      if (searchKind(query) === 'latin') runSearch(query);
    },
    [query, runSearch],
  );

  // The handwriting pad (#476). It always gives hanzi, so it sets the search
  // mode to Chinese while it is open, and gives back the mode it found.
  const [padOpen, setPadOpen] = useState(false);
  const modeBeforePad = useRef<SearchMode | null>(null);

  const openPad = useCallback(() => {
    modeBeforePad.current = modeRef.current;
    if (modeRef.current !== 'chinese') switchMode('chinese');
    setPadOpen(true);
    // On a phone the field must not show the keyboard under the pad. A focused
    // field keeps its keyboard when its inputMode changes, so it blurs now and
    // takes the focus back after the render that sets inputMode to none.
    const input = document.getElementById('addInput');
    if (!desktop) input?.blur();
    requestAnimationFrame(() => input?.focus());
  }, [switchMode, desktop]);

  const closePad = useCallback(() => {
    setPadOpen(false);
    const before = modeBeforePad.current;
    modeBeforePad.current = null;
    if (before && before !== modeRef.current) switchMode(before);
  }, [switchMode]);

  // The keyboard button: the field asks for the keyboard again. A phone shows
  // it only on a new focus, so the field blurs, then takes the focus back.
  const padToKeyboard = useCallback(() => {
    closePad();
    requestAnimationFrame(() => {
      const input = document.getElementById('addInput');
      input?.blur();
      input?.focus();
    });
  }, [closePad]);

  // A candidate or a backspace of the pad searches at once, with no pause.
  const setPadQuery = useCallback(
    (text: string) => {
      setQueryText(text);
      runSearch(text);
    },
    [runSearch],
  );

  const clearSearch = useCallback(() => {
    clearTimeout(timer.current);
    searchSeq.current++;
    setQueryText('');
    setStatus('idle');
    setResults([]);
    document.getElementById('addInput')?.focus();
  }, []);

  const trySuggestion = useCallback(
    (text: string) => {
      setQueryText(text);
      runSearch(text);
    },
    [runSearch],
  );

  const addOwnWord = useCallback(
    (meaning: string) => {
      const text = customWordTextSchema.safeParse(query);
      const parsedMeaning = customWordMeaningSchema.safeParse(meaning);
      if (!text.success || !parsedMeaning.success) return;
      onPostCustomWord({ text: text.data, meaning: parsedMeaning.data, charSet });
      clearSearch();
    },
    [query, charSet, onPostCustomWord, clearSearch],
  );

  const toggle = useCallback((id: number) => setOpenId((open) => (open === id ? null : id)), []);

  const editLists = useCallback((word: Word) => openDialog('lists', word), [openDialog]);

  const removeWord = useCallback(
    (word: Word) => {
      // A removal that deletes the word asks first; one that keeps it in
      // another list does not.
      if (removalDeletes(word, activeListId)) {
        openDialog('deleteWord', word);
        return;
      }
      onDeleteWord(word.id);
      setOpenId(null);
    },
    [activeListId, onDeleteWord, openDialog],
  );

  // A word in two lists counts one time here.
  const totalWords = listStats[ALL_LISTS_ID]?.total ?? 0;
  const totalDue = listStats[ALL_LISTS_ID]?.due ?? 0;

  const bank = useMemo(() => indexBank(words), [words]);
  const chips: Chip[] = useMemo(() => {
    // The active list counts its loaded words, which are fresher than the
    // stats after an add or a remove.
    const count = (id: string) =>
      id === activeListId && !loading ? words.length : (listStats[id]?.total ?? 0);
    const own = lists.map((l) => ({ id: l.id, name: l.name, count: count(l.id) }));
    if (lists.length < 2) return own;
    const all = activeListId === ALL_LISTS_ID && !loading ? words.length : totalWords;
    return [{ id: ALL_LISTS_ID, name: copy.wordBank.allLists, count: all }, ...own];
  }, [lists, listStats, activeListId, words.length, loading, totalWords]);

  const searching = query.trim().length > 0;

  // The words of every list, so a result that another list holds says so.
  // The store holds the active list only. A search loads them again, because
  // the rows on this page can move a word between lists.
  const [collection, setCollection] = useState<Word[] | null>(null);
  const needsCollection = searching && activeListId !== ALL_LISTS_ID && !!userId;
  useEffect(() => {
    if (!needsCollection) return;
    let live = true;
    wordService
      .getUserWords(userId!)
      .then((all) => live && setCollection(all))
      .catch((err) => reportError(err, { feature: 'add-words-collection' }));
    return () => {
      live = false;
    };
  }, [needsCollection, userId, activeListId]);
  // Each visit loads the words again, and the list shows grey rows while it
  // loads. The scroll position comes back after that load, not before it.
  const [loadSeen, setLoadSeen] = useState(loading);
  if (loading && !loadSeen) setLoadSeen(true);
  const listReady = loadSeen && !loading;
  useRestoredScroll(search, searching ? status !== 'searching' : listReady);

  // Wait for auth to initialize before redirecting.
  if (!authInitialized) return <Spinner />;
  if (userId === null) return <Redirect to="/" />;

  const kind = searchKind(query);
  // A Latin search with no entry says No match; the own-word form is for hanzi.
  const noEntry = status === 'done' && results.length === 0;
  // The bank section above shows the words the learner holds, so the
  // dictionary leaves them out. When it holds every entry, the dictionary
  // shows nothing, and offers no own-word form.
  const newResults = results.filter((entry) => !findInBank(entry, words));
  const allInBank = status === 'done' && results.length > 0 && newResults.length === 0;
  // The dictionary shows nothing: no search yet, no entry for a query that
  // offers no own-word form, or only entries the bank holds.
  const nothingAbove = status === 'idle' || (noEntry && kind !== 'hanzi') || allInBank;
  const bankMatches = searching ? searchBank(bank, query, charSet, mode) : [];
  const activeList = lists.find((l) => l.id === activeListId);
  const listName =
    activeListId === ALL_LISTS_ID ? copy.wordBank.allLists : (activeList?.name ?? '');
  const canEditList =
    activeListId !== ALL_LISTS_ID && activeListId !== DEFAULT_LIST_ID && !!activeList;
  const due = activeListId === ALL_LISTS_ID ? totalDue : (listStats[activeListId]?.due ?? 0);
  // The first load has no stats yet, so the chips are grey blocks too.
  const firstLoad = loading && Object.keys(listStats).length === 0;

  const row = (w: Word) => (
    <WordRow
      key={w.id}
      word={w}
      charSet={charSet}
      lists={lists}
      activeListId={activeListId}
      open={openId === w.id}
      onToggle={() => toggle(w.id)}
      onMeaningChange={onPostMeaningUpdate}
      onEditLists={editLists}
      onRemove={removeWord}
    />
  );

  let body: React.ReactNode;
  if (searching) {
    body = (
      <Box sx={{ mt: 0.5 }}>
        {/* The learner's own words come first, then the dictionary. */}
        {bankMatches.length > 0 && (
          <>
            <Overline component="h2" sx={{ m: 0, mb: 0.5 }}>
              {copy.wordBank.inBank}
            </Overline>
            {bankMatches.map(row)}
          </>
        )}
        {bankMatches.length > 0 && !nothingAbove && (
          <Overline component="h2" sx={{ m: 0, mt: 3, mb: 0.5 }}>
            {copy.wordBank.inDictionary}
          </Overline>
        )}
        {!allInBank && (
          <SearchResults
            query={query.trim()}
            status={status}
            results={newResults}
            charSet={charSet}
            stateOf={(entry): EntryState => {
              const other = collection && findInBank(entry, collection);
              return other && isCovered(other) ? 'coveredElsewhere' : 'new';
            }}
            listsOf={(entry) => {
              if (activeListId === ALL_LISTS_ID) return [];
              const other = collection && findInBank(entry, collection);
              const ids = other?.listIds ?? [];
              return lists.filter((l) => ids.includes(l.id)).map((l) => l.name);
            }}
            onAdd={onPostWord}
            onAddOwn={kind === 'hanzi' ? addOwnWord : undefined}
            onRetry={() => runSearch(query)}
          />
        )}
        {nothingAbove && bankMatches.length === 0 && (
          <Box component="p" sx={{ my: 1, fontSize: 15, color: colors.textSecondary }}>
            {copy.wordBank.noMatch}
          </Box>
        )}
      </Box>
    );
  } else if (loading) {
    body = <BankLoading chips={firstLoad} />;
  } else if (error) {
    body = <BankLoadError onRetry={onInitWords} />;
  } else if (words.length === 0) {
    body = (
      <BankEmpty
        title={totalWords === 0 ? copy.wordBank.noWords : copy.wordBank.emptyList}
        onTry={trySuggestion}
      >
        {totalWords === 0 && (
          <ButtonBase
            onClick={() => history.push(premadePath())}
            sx={{
              mt: 2,
              height: 44,
              px: 2.5,
              borderRadius: 1,
              border: `1px solid ${colors.borderStrong}`,
              fontFamily: fonts.body,
              fontSize: 15,
              fontWeight: 600,
              color: colors.text,
            }}
          >
            {copy.premadeLists.browse}
          </ButtonBase>
        )}
      </BankEmpty>
    );
  } else {
    body = (
      <Box>
        <Box sx={{ minHeight: 44, display: 'flex', alignItems: 'center', gap: 1 }}>
          <Overline component="h1" sx={{ flex: 1, m: 0, fontWeight: 400 }}>
            {copy.wordBank.heading(listName, words.length)}
          </Overline>
          {desktop && (
            <ButtonBase
              onClick={() => history.push('/test-words')}
              sx={{
                height: 44,
                px: 2.5,
                borderRadius: 1,
                bgcolor: colors.primaryDark,
                color: colors.white,
                fontFamily: fonts.body,
                fontSize: 15,
                fontWeight: 600,
                '&:hover': { bgcolor: colors.primaryDarkHover },
              }}
            >
              {due > 0 ? copy.wordBank.studyDue(due) : copy.wordBank.study}
            </ButtonBase>
          )}
          {canEditList && (
            <IconButton
              aria-label={copy.wordBank.listActions}
              aria-haspopup="menu"
              aria-expanded={!!menuAnchor}
              onClick={(e) => setMenuAnchor(e.currentTarget)}
              sx={{
                width: 44,
                height: 44,
                mr: '-10px',
                borderRadius: 1,
                color: colors.text,
                bgcolor: menuAnchor ? colors.skeleton : 'transparent',
              }}
            >
              <MoreHorizRoundedIcon />
            </IconButton>
          )}
        </Box>
        {words.map(row)}
      </Box>
    );
  }

  const pad = (
    <HandwritingPad
      docked={desktop}
      onCandidate={(char) => Array.from(query).length < MAX_QUERY && setPadQuery(query + char)}
      onDeleteChar={() => setPadQuery(Array.from(query).slice(0, -1).join(''))}
      onKeyboard={padToKeyboard}
    />
  );

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 720,
        mx: 'auto',
        pb: 4,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        fontFamily: fonts.body,
        color: colors.text,
      }}
    >
      <PageTabs tab="mine" onTab={(t) => t === 'premade' && history.push(premadePath())} />
      {/* The search field and the list chips stay in view while a long list
          scrolls under them (#477). The page tabs and the list heading scroll
          away. The negative margins give the pinned group a band of paper
          above and below without moving it when it is not stuck. Its z-index
          keeps it over the word rows and under the top bar
          (`theme.zIndex.appBar`), the menus and the dialogs. */}
      <Box
        data-testid="pinned-rows"
        sx={{
          position: 'sticky',
          top: stickyTop,
          zIndex: 1,
          my: -1,
          py: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          bgcolor: colors.paper,
        }}
      >
        <SearchField
          query={query}
          busy={status === 'searching'}
          mode={mode}
          onMode={(next) => {
            // The learner's own choice stays when the pad closes.
            modeBeforePad.current = null;
            switchMode(next);
          }}
          onChange={setQuery}
          onSubmit={() => runSearch(query)}
          onClear={clearSearch}
          padOpen={padOpen}
          onPen={() => (padOpen ? closePad() : openPad())}
          noKeyboard={padOpen && !desktop}
        />
        {padOpen && desktop && pad}
        {!searching && !firstLoad && (
          <ListChips
            chips={chips}
            activeId={activeListId}
            onSwitch={(id) => {
              setOpenId(null);
              onSwitchList(id);
            }}
            onNew={() => openDialog('new')}
          />
        )}
      </Box>
      {body}

      <Menu
        anchorEl={menuAnchor}
        open={!!menuAnchor}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 180, borderRadius: 1 } } }}
      >
        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            openDialog('rename');
          }}
          sx={{ height: 44, fontFamily: fonts.body, fontSize: 15 }}
        >
          {copy.wordBank.rename}
        </MenuItem>
        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            openDialog('delete');
          }}
          sx={{ height: 44, fontFamily: fonts.body, fontSize: 15, color: colors.primaryLight }}
        >
          {copy.wordBank.delete}
        </MenuItem>
      </Menu>
      <ListNameDialog
        open={dialogOpen && dialogKind === 'new'}
        title={copy.wordBank.newList}
        initial=""
        action={copy.wordBank.create}
        onClose={() => closeDialog()}
        onSave={(name) => {
          onCreateList(name);
          closeDialog();
        }}
      />
      <ListNameDialog
        open={dialogOpen && dialogKind === 'rename'}
        title={copy.wordBank.renameTitle(listName)}
        initial={listName}
        action={copy.wordBank.save}
        onClose={() => closeDialog()}
        onSave={(name) => {
          onRenameList(activeListId, name);
          closeDialog();
        }}
      />
      <DeleteListDialog
        open={dialogOpen && dialogKind === 'delete'}
        name={listName}
        words={words.filter((w) => removalDeletes(w, activeListId)).length}
        onClose={() => closeDialog()}
        onDelete={() => {
          onDeleteList(activeListId);
          closeDialog();
        }}
      />
      <ListsOfWordDialog
        open={dialogOpen && dialogKind === 'lists'}
        label={dialogWord?.[charSet] ?? ''}
        lists={lists}
        initial={dialogWord ? listIdsOf(dialogWord) : []}
        onClose={() => closeDialog()}
        onSave={(listIds) => {
          if (dialogWord) onSetListsOfWord(dialogWord.id, listIds);
          closeDialog();
        }}
      />
      <DeleteWordDialog
        open={dialogOpen && dialogKind === 'deleteWord'}
        label={dialogWord?.[charSet] ?? ''}
        onClose={() => closeDialog()}
        onDelete={() => {
          if (dialogWord) onDeleteWord(dialogWord.id);
          setOpenId(null);
          closeDialog();
        }}
      />
      {padOpen && !desktop && (
        <>
          {/* Room at the foot of the page, so the pad covers no word. */}
          <Box
            aria-hidden="true"
            sx={{ height: `calc(${PAD_HEIGHT}px + env(safe-area-inset-bottom))` }}
          />
          {pad}
        </>
      )}
    </Box>
  );
};

export default connector(AddWords);
