# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

HanLearn is a Chinese language learning application with spaced repetition for vocabulary and daily chengyu (成语) challenges. It uses a React/TypeScript frontend with Firebase backend services.

[CONTEXT.md](CONTEXT.md) holds the domain glossary — read it for the words the code uses (direction, bank/level, session queue, new word).

## Development Commands

### Full Development Environment

```bash
npm run dev              # Start Firebase emulators + Vite dev server
npm run dev:client       # Just Vite dev server (localhost:3000)
npm run emulators        # Just Firebase emulators
```

### Build & Deploy

```bash
npm run build            # Build dictionary + frontend
npm run build:dict       # Build static dictionary JSON from CC-CEDICT
npm run deploy           # Build and deploy to Firebase Hosting
npm run deploy:functions # Build and deploy Cloud Functions only
npm run deploy:all       # Build and deploy everything (hosting, functions, rules, indexes)
```

### Frontend (web-client/)

```bash
cd web-client
npm install
npm start                # Vite dev server on localhost:3000
npm test                 # Run tests
npm run build            # Production build to dist/
```

### Cloud Functions (functions/)

```bash
cd functions
npm install
npm run build            # Compile TypeScript
npm run serve            # Run functions locally
```

## Architecture

### Frontend (React + TypeScript + Redux)

The frontend uses **Vite**, **TypeScript**, and **Redux with thunks**:

- **Entry Point**: [web-client/src/index.tsx](web-client/src/index.tsx) - Redux store setup with three reducers
- **Routing**: [web-client/src/App.tsx](web-client/src/App.tsx) - React Router v5, speech API initialization
- **Styling**: MUI component library (`@mui/material`) with the `sx` prop for inline styles; no CSS Modules are used

#### State Management

Redux state structure in [web-client/src/types/store.ts](web-client/src/types/store.ts):

- `addWords` - User's word list and loading state
- `auth` - Firebase user ID, loading, initialization status
- `settings` - Speech synthesis/recognition availability and voice selection

Actions in [web-client/src/store/actions/](web-client/src/store/actions/) use thunks that call service layer functions.

#### Service Layer

- [web-client/src/services/wordService.ts](web-client/src/services/wordService.ts) - All Firestore operations for word management
- [web-client/src/services/dictionaryService.ts](web-client/src/services/dictionaryService.ts) - Dictionary search and lookups, through Cloud Functions callables. It keeps the last 50 searches in memory. Add Words keeps its query and its open row in the URL (`?q=…&open=…`). Back from the word page then draws the same search at once, at the same scroll position
- [web-client/src/services/premadeListService.ts](web-client/src/services/premadeListService.ts) - Loads the catalogue of premade lists and the entries of one list from `/premade-lists/`; `wordService.addPremadeList` writes the import
- [web-client/src/services/streakService.ts](web-client/src/services/streakService.ts) - Read/write `testCompletions` subcollection; calculates streak from completion dates
- [web-client/src/services/dashboardService.ts](web-client/src/services/dashboardService.ts) - Aggregates the Dashboard's data: the session sizes, per-direction bank counts, the words due ahead and the `reviewStats` history. The counting rules are pure, in [web-client/src/utils/dashboard.ts](web-client/src/utils/dashboard.ts). It also gives the HSK coverage of the whole collection, from the HSK index of the premade lists; the rules are pure, in [web-client/src/utils/hskCoverage.ts](web-client/src/utils/hskCoverage.ts) (#271)
- [web-client/src/services/retentionService.ts](web-client/src/services/retentionService.ts) - Read/write the `reviewStats` daily rollup; the session's write joins the `finishTest` batch, and the level snapshot follows it
- [web-client/src/services/reviewLogService.ts](web-client/src/services/reviewLogService.ts) - Builds the `reviewLog` entry of each graded question. `finishTest` writes the document after its batch, and a failed write does not lose the session. `node migration/export-review-log.js --uid <userId>` exports the log of one learner to a CSV file for the FSRS optimizer, and `node migration/review-report.js <file.csv>` turns that file into a Markdown report on the calibration and the study design (#446)
- [web-client/src/services/sentenceService.ts](web-client/src/services/sentenceService.ts) - Reads the example sentences from the files in `/sentences/` on Hosting, and keeps each file in memory for the session. It makes no AI call, no Firestore read and no dictionary call (#469). The pure rule `poolSentences` gives one sentence for each pool of a word. The word page, the new word introduction and the hint show the intro sentence, and each tab shows the sentence of its pool. An empty pool borrows the sentence of its nearest pool (#581)
- [web-client/src/services/sentenceReportService.ts](web-client/src/services/sentenceReportService.ts) - Saves the report of a bad example sentence, or of one option of the Comprehend tab (#601), to `sentenceReports`. The sentence service then leaves that sentence out on the same device. `node migration/sentence-reports.js` gives the open reports to a Claude Code session, which blocks the bad sentences and writes a new sentence for each word that a block leaves short ([migration/sentences/REPORTS.md](migration/sentences/REPORTS.md))
- [web-client/src/services/partReportService.ts](web-client/src/services/partReportService.ts) - Saves the report of a wrong breakdown, with an optional reason, to `partReports`. `node migration/export-part-reports.js` exports the reports of all learners to a CSV file, one row for each report (#533)
- [web-client/src/services/sentencePracticeService.ts](web-client/src/services/sentencePracticeService.ts) - Saves each grade of the Comprehend and Compose tabs: first the queue state in `sentencePractice`, then a write-once entry in `sentenceLog`. A failed log write does not reject the grade (#489)
- [web-client/src/services/sentenceTabsService.ts](web-client/src/services/sentenceTabsService.ts) - Loads the words, the `sentencePractice` documents and the sentence ids that the two tabs need, and gives the status of each tab for the count on each tab and the finish screen. The queue rules are pure, in [web-client/src/utils/sentenceQueue.ts](web-client/src/utils/sentenceQueue.ts). The Compose tab compares each attempt with the reference sentence and marks its characters, with the pure rules of [web-client/src/utils/answerCompare.ts](web-client/src/utils/answerCompare.ts) (#597)
- [web-client/src/services/chengyuSentenceService.ts](web-client/src/services/chengyuSentenceService.ts) - Gives the example sentence of a chengyu from the committed file [web-client/src/data/chengyuSentences.json](web-client/src/data/chengyuSentences.json), one sentence for each chengyu. It makes no AI call and no Firestore read, and the app has no Gemini call (#387)
- [web-client/src/services/breakdownService.ts](web-client/src/services/breakdownService.ts) - Reads the component breakdown of a character, its meaning tree, from `/breakdowns/` on Hosting. The reveal after a `CM` lapse draws the character in place, split into its parts in the inks of `partInk` (#529). The breakdown parts are in `components/Characters/`, because the word page uses them too. `CharacterPanel` shows the parts or the character in one ink, and animates the strokes in the inks of the view (#562)
- [web-client/src/services/handwritingService.ts](web-client/src/services/handwritingService.ts) - Gives the **candidates** of the **handwriting pad** of Add Words. The pen button of `SearchField` opens `HandwritingPad`, and the pad sets the search mode to Chinese while it is open. The matcher is our own and runs on the device, in [web-client/src/utils/handwriting.ts](web-client/src/utils/handwriting.ts). It reads `/handwriting/templates.json` on Hosting, loaded on the first open. The order rule (matcher distance, then HSK rank inside a band) is pure, in [web-client/src/utils/candidateOrder.ts](web-client/src/utils/candidateOrder.ts). HanziLookupJS is GPL v3, so the app does not use it (#476)
- [web-client/src/services/loadTracker.ts](web-client/src/services/loadTracker.ts) - One time limit for each load that a screen waits on. `trackLoad` runs the load as named steps; after `LOAD_SLOW_MS` (8 s) the screen shows "Still loading…" (`SlowLoadHint`), and after `LOAD_TIMEOUT_MS` (20 s) the load fails with a `LoadTimeoutError` and the screen shows its error with Retry. A timeout sends a Sentry warning that names the open step and the conditions around it ([web-client/src/services/loadConditions.ts](web-client/src/services/loadConditions.ts)); a step that settles later is discarded and reported with its duration. Awaited writes stay outside it (#664). Firestore has no stream to reset: the app uses the lite SDK (see the Firestore note below), but a `fetch` has no time limit of its own, so the limit stays (#691)
- [web-client/src/services/ttsService.ts](web-client/src/services/ttsService.ts) - Text-to-speech via Howler.js; called directly from components (not via Redux)

Note: `ttsService`, `handwritingService`, `sentenceService`, `sentenceReportService`, `partReportService`, `sentencePracticeService`, `sentenceTabsService`, `breakdownService`, `dictionaryService`, and `premadeListService` are called directly from components (not via Redux thunks) — this is intentional for operations that are UI-local and do not need shared global state. `TestWords` also calls `wordService.getUserWords` directly: the store holds only the active list, and the session needs the whole collection for its alternative answers (#348). For the same reason, the word page calls `wordService.getUserWord` when the active list does not hold the word (#562).

#### Component Pattern

Components use `connect()` with `ConnectedProps<typeof connector>` for type-safe Redux connections. Hooks (`useState`, `useEffect`, `useCallback`, `useRef`) are used within components.

### Firebase Services

Configuration in [web-client/src/firebase/config.ts](web-client/src/firebase/config.ts) with emulator detection.

The app reads and writes Firestore with the lite SDK, `firebase/firestore/lite`, and an ESLint rule refuses an import of `firebase/firestore` (#691). Each read and each write is one `fetch` that holds no stream open: on an iPhone, the Listen stream of the full SDK went silent, or a network held its replies for about 30 s. Lite has no cache and no offline queue, so a read always asks the server, and a write when the device is offline fails at once. The two SDKs have different `Timestamp` classes, and a lite write rejects a `Timestamp` of the full SDK. The rules tests use the full SDK of `@firebase/rules-unit-testing`, which is correct there.

#### Firestore Data Model

```
users/{userId}/
  ├── email, username, createdAt
  ├── wordLists/{listId}
  │   └── name, order, createdAt
  ├── userWords/{wordId}
  │   ├── wordData: { simp, trad, pinyin, meaning }
  │   ├── amendedMeaning: string | null
  │   ├── level: 1-5             # Derived: lowest bank across directions (stored as `bank`)
  │   ├── dueDate: Timestamp     # Derived: earliest dueDate across directions
  │   ├── directions: {          # Per-direction scheduling state (see ADR 0002)
  │   │     MC | MP | PM | PC | CM: {
  │   │       bank: 1-5, dueDate: Timestamp,
  │   │       stability: number, difficulty: 1-10, interval: number,
  │   │       lastReview: Timestamp, toneErrors?: number, lapses?: number
  │   │     }
  │   │   }
  │   └── listIds: string[]      # The word lists that hold the word, never empty. A word
  │                              # that leaves its last list is deleted. Replaces `listId`
  ├── testCompletions/{dateId}   # Streak tracking (dateId = YYYY-MM-DD)
  │   ├── testsCount: number
  │   └── completedAt: Timestamp
  ├── sessionSaves/{sessionId}   # One guard per saved session, created in its batch,
  │   └── savedAt: Timestamp     # never overwritten: a second commit fails (#691)
  ├── reviewStats/{dateId}       # Scheduler measurement (dateId = YYYY-MM-DD)
      ├── date: string           # Same value as the doc id, so the range query needs no index
      ├── updatedAt: Timestamp
      └── directions: {          # Counters per direction, written as increments
            MC | MP | PM | PC | CM: {
              attempts, reviews, reviewPasses,
              promoted, held, demoted: number
            }
          }
      └── levels?: { 1..5: number } # Words of the whole collection at each level,
                                    # as the day's last session left them (Dashboard progress chart)
  ├── sentencePractice/{wordId}  # Queue state of the Comprehend and Compose tabs (#489)
  │   └── comprehend?, compose?: { lastPractised: Timestamp,
  │         lastResult: 'right' | 'wrong', seen: { [sentenceId]: Timestamp },
  │         lapses?: { [direction]: number } }  # Lapse counts of the trigger directions
  │                                # at the grade. A right word comes back only when one rises
  ├── sentenceLog/{autoId}       # One write-once entry per sentence grade (#489)
  │   ├── version: 4 (Comprehend; #601): date, reviewedAt, wordId, sentenceId,
  │   │   tab: 'comprehend', grade, mode: 'audio' | 'text', answerMs, revealed, lookups,
  │   │   options (the sentence ids in screen order, its own included), picked
  │   │   (version 2, before #601, has no options and no picked: the rules still accept it)
  │   └── version: 4 (Compose; #597, #645): date, reviewedAt, wordId, sentenceId,
  │       tab: 'compose', grade, mode, gaveUp: bool, lookups,
  │       attempts: [{ answer, answerMs, lookups }] (at most 10: the first 9 and the last),
  │       input?: 'tiles', tiles?: [{ text, kind }] (the tiles shown of a tile answer,
  │       in screen order, at most 24; #386). Version 3 logged the tiles as strings
  ├── sentenceReports/{sentenceId} # One report of a bad example sentence (#469)
  │   └── sentenceId, word, stage: 'read' | 'write' | 'option', sentence, english, reportedAt,
  │       distractorId (stage 'option' only, under the id `{sentenceId}-{distractorId}`; #601)
  ├── partReports/{reportId}     # One report of a wrong part meaning (#533). The id is
  │   │                          # the hex code point of the character, then the strokes
  │   └── char, parent, part: string | null, strokes: number[], label: string | null,
  │       reason?: string | null (#563), reportedAt
  └── reviewLog/{autoId}         # One document per saved session, write-once (#397)
      ├── version: 3, date: string, reviewedAt: Timestamp  # 1 before #396: `hint` was free
      │                          # 2 before #631: the CM hint was the outline
      ├── scheduler: string      # The weights in use: 'fsrs-6-default'
      └── reviews: [{            # One entry per graded question, no UI
            wordId, direction, grade, mode?,
            before: { stability, difficulty, lastReview, retrievability } | null,
            after: { stability, difficulty, interval },
            position?, toneErrors, misses?, hint?, revealed?, answerMs?, answer?,
            outline?,            # CM: the learner asked for the outline, a reveal (#631)
            strokeHints?,        # CM: strokes on which the stroke highlight fired (#631)
            alternatives?,       # The alternative answers sent, in order (#348)
            disambiguator?,      # Whether the cue that names the word showed; free (#396)
            overridden?          # A stroke-check lapse or fail counted as known: grade 'pass' (#475)
            spoken?              # A pinyin answer that started in the tone picker; free (#630)
          }]

words/{wordId}                   # Read-only shared dictionary (admin-managed)
chengyus/{chengyuId}             # Read-only (admin-managed)
  └── characters, pinyin, meaning
dailyChengyu/{dateKey}           # Written by cloud function, read-only to clients
rateLimits/{userId}/...          # Cloud Functions only (Admin SDK); client access denied
```

Security rules in [firestore.rules](firestore.rules): users can only access their own data.

#### Cloud Functions

[functions/src/index.ts](functions/src/index.ts) - Callable functions for server-side operations:

- `getDailyChengyu` - Rotates through chengyus daily
- `dictionarySearch` - The search of the Add Words screen: hanzi, pinyin or English, ranked in tiers, at most 30 entries. The **search mode** reads a Latin query as pinyin (Chinese) or as English, and only an English call builds the English index (#577). The rules are pure, in [functions/src/dictionarySearch.ts](functions/src/dictionarySearch.ts) (#425)
- `dictionarySearchWord` - The exact lookup of an entry by its characters
- `dictionaryEntry` - One entry by its id, for the word page of an entry that the learner does not have. The rule is pure, in [functions/src/dictionaryEntry.ts](functions/src/dictionaryEntry.ts) (#562)
- `dictionaryAlternatives` - The alternative answers of the questions of one session, from all of CC-CEDICT. The rules are pure, in [functions/src/alternativeAnswers.ts](functions/src/alternativeAnswers.ts) (#348)
- `lookupChengyuChar` - Character details for chengyu quiz

Each callable writes a `callable latency` log line for each call. Each `dictionary*` function builds only the indexes that it reads, on its first call. See the section "Latency log" of [functions/monitoring/README.md](functions/monitoring/README.md) (#498).

#### Authentication

[web-client/src/firebase/auth.ts](web-client/src/firebase/auth.ts) - Firebase Auth wrappers for register/login/logout. User documents created in Firestore on signup.

### Static Dictionary

The CC-CEDICT dictionary (~124K entries) is built via `npm run build:dict`, which parses the source file and writes `functions/data/dictionary.json`. The Cloud Functions in [functions/src/dictionary.ts](functions/src/dictionary.ts) load it and answer the client's searches, so the client never downloads it. The build also writes a copy to `web-client/public/dictionary.json`.

The build cleans each meaning before it writes the dictionary, with the pure rule of [migration/cleanMeaning.js](migration/cleanMeaning.js). A clean meaning has no Chinese characters and no pinyin references, and each pointer sense gives the senses of its target. An entry with no sense left goes out of the dictionary and into `migration/dictionary/emptied-entries.md`. The build fails when a meaning that the app shows holds Chinese (#488). `node migration/clean-saved-meanings.js` gives the saved words the clean meaning.

The same build writes the catalogue of **premade lists** (HSK 3.0) to `web-client/public/premade-lists/`. A pure resolver, [migration/premadeCatalogue.js](migration/premadeCatalogue.js), gives each source word one dictionary entry, and [migration/hsk/overrides.json](migration/hsk/overrides.json) settles the ambiguous words. If a word does not resolve, the build fails. The build also writes `hsk-index.json`, one row for each catalogue word, for the HSK coverage card of the Dashboard and the **HSK level** chip of the word page header (`hskLevelOf`, #686). If the index does not agree with the list files, the build fails ([migration/hskIndex.js](migration/hskIndex.js)). See [migration/hsk/README.md](migration/hsk/README.md). The build also writes the HSK frequency rank `q` onto each HSK entry of `dictionary.json`, and `dictionarySearch` ranks by it, because CC-CEDICT has no frequency field.

The example sentences of #465 have two committed sources. `migration/sentences/tatoeba.json` holds the Tatoeba sentences of native Mandarin writers (`npm --prefix migration run fetch:tatoeba` downloads it again). `migration/sentences/generated.json` holds the sentences that Claude Code sessions wrote. One grader admits both. Each sentence goes to every HSK word that it holds and passes the grader for. A word outside HSK gets none (#482).

`build:dict` writes the example sentence files to `web-client/public/sentences/`, one file for each first character of a word (the hex code point, for example `5b66.json`). The word page, the new word introduction, the Comprehend tab, the Compose tab and the hint read only these files, with `ATTRIBUTION.txt` (one credit line for each Tatoeba sentence) and `LICENSE.txt`. Each segment shows the pinyin and the first 3 useful senses of one CC-CEDICT entry (#479).

Each sentence of a word also carries the tiles of the tile mode of the Compose tab (#386). The target word is one tile for each character, and each other segment is one tile. The distractor tiles come from the homophones and the look-alikes of the HSK characters, the common HSK words and `migration/sentences/near-miss-lists.json` (#645). `migration/sentences/gloss-overrides.json` sets the entry and the gloss of one segment text. `migration/sentences/blocked.json` blocks a bad Tatoeba sentence, or the credit of a sentence to one word (#485). `node migration/sentence-check.js` gives the credits that no session checked ([migration/sentences/CHECK.md](migration/sentences/CHECK.md)). The build also writes a coverage report to `migration/sentences/coverage.md`, which lists the HSK words with fewer than 3 sentences. The build gives each sentence of a word one pool (`intro`, `comprehend` or `compose`), with a shuffle that the word and its sentence ids seed (#581). The build also writes the 3 **distractors** of each sentence, the false English options of the Comprehend tab, from the committed ids of `migration/sentences/distractors.json`. `node migration/write-distractors.js` writes that file again with a pinned sentence embedding model, and skips the pairs of `migration/sentences/blocked-distractors.json`. The rules are pure, in [migration/distractors.js](migration/distractors.js). The build fails when the sentence that the tab shows has fewer than 3 distractors, or when a distractor is missing or blocked (#601). The rules (splitter, entry choice, gloss, grader, pick, pools) are pure, in [migration/exampleSentences.js](migration/exampleSentences.js). To add more sentences, follow [migration/sentences/GENERATE.md](migration/sentences/GENERATE.md) (#468). See [docs/adr/0019-example-sentences-are-a-committed-build.md](docs/adr/0019-example-sentences-are-a-committed-build.md), [docs/adr/0020-every-example-sentence-is-generated.md](docs/adr/0020-every-example-sentence-is-generated.md) and [migration/README.md](migration/README.md).

`build:dict` also writes one component breakdown file for each HSK character to `web-client/public/breakdowns/`, and for each character of the finished tranches of `migration/components/tranches.json`: the next characters by SUBTLEX-CH frequency, 500 at a time, that `node migration/next-tranche.js` gives (#685). The build first makes the **stroke index**, the full tree of strokes of each character, which the app never shows. The sources are the committed AnimCJK and Make Me a Hanzi data, the definitions file and the labels file in `migration/components/`. In the stroke index, every part splits until it is one stroke. The build finds no part by its shape: a part takes the definition of its character with the same stroke count. If a named part has no definition, the build fails, and `definitions.json` needs the form. The tree rules are pure, in [migration/componentBreakdown.js](migration/componentBreakdown.js) (#528). The build also compares the parts of each named part, at every level, with the committed Wiktionary compositions and writes the differences to `migration/components/wiktionary-differences.md`. A difference does not fail the build (#563). The labels file keeps only the labels that a meaning tree uses. See the section "Component Breakdown Build" of [migration/README.md](migration/README.md).

Each breakdown file holds the **meaning tree** of its character, from the pure rules of [migration/meaningTree.js](migration/meaningTree.js). A part splits only when its own character origin names its parts, and each part carries its role (meaning, sound, shape, disputed, empty or unexplained), and the type and the story of its own origin. Wiktionary decides the type and the parts of an origin, from `migration/components/source/wiktionary-glyphs.json` (`node migration/fetch-glyph-origins.js`, then `node migration/fetch-glyph-sections.js`). The files hold no Wiktionary text. A story comes from `migration/components/stories.json`, one line in our own words for each character. Claude Code sessions write it. The next source is Make Me a Hanzi, when its type agrees with Wiktionary. `loans.json` gives the story of a loan, and `origins.json` overrides one origin. So the files keep the LGPL licence, and `ATTRIBUTION.txt` credits Wiktionary as a source. The build writes the gaps of the data to `migration/components/origin-gaps.md`, the rows that touch the most HSK characters first. No gap fails the build. `node migration/meaningTree.audit.js` checks the built trees. A variant with no file of its own shows the tree of its standard form, from `breakdowns/variants.json` (#610, #613). See [docs/adr/0022-the-breakdown-is-a-tree-of-character-origins.md](docs/adr/0022-the-breakdown-is-a-tree-of-character-origins.md).

Claude Code sessions review each **node** of the meaning trees one time (#618). `node migration/review-meanings.js` gives the next batch, with the evidence and one picture of each node. `migration/components/REVIEW.md` is the prompt and the rubric, and `migration/components/reviews.json` records each verdict with the hash of the node. The queue rules are pure, in [migration/meaningReview.js](migration/meaningReview.js). `build:dict` prints the counts of reviewed, stale and unreviewed nodes, and no count fails the build. The **final gate** is on (#701): a story comes only from `stories.json`. A node with no line there fails the build. A shape with no origin type needs no line. A node that no source settles has the line "Not explained". A node shows pinyin only when it is a word or a sound part, and `labels.json` `inOrigin` gives a label for one parent (月 "flesh" in 肝).

`build:dict` also writes the template file of the handwriting pad to `web-client/public/handwriting/templates.json`. It holds the strokes of each character of `migration/components/source/stroke-medians.json` that has a CC-CEDICT entry of its own, simplified and traditional. A character that Make Me a Hanzi does not draw, such as the traditional 椏, takes the AnimCJK medians of `migration/components/source/animcjk-medians.json`, which `fetch-animcjk.js` writes (about 10,700 characters in all). The committed medians are simplified, and the first and last point of each stroke stay exact for the breakdown build. The rules are pure, in [migration/handwritingTemplates.js](migration/handwritingTemplates.js) and [migration/strokeMedians.js](migration/strokeMedians.js) (#476).

### Spaced Repetition Algorithm

The calculation is in [web-client/src/utils/scheduling.ts](web-client/src/utils/scheduling.ts), and `finishTest` in [web-client/src/services/wordService.ts](web-client/src/services/wordService.ts) holds the Firestore write:

- The scheduler is **FSRS** (`ts-fsrs`), with a target retention of 0.9, no learning steps, and the FSRS-6 default weights
- Each direction carries a **stability** (days at which recall is 0.9), a **difficulty** (1 to 10), an **interval** in days, and the date of its **last review**
- `pass` sends the Good rating; `lapse` and `fail` both send Again, and a `fail` also resets the interval to 0, which asks the direction again the next day
- A failed retrieval **demotes** a direction and never resets it: the stability after it never exceeds the stability before it, and a `lapse` comes back in 1 to 3 days. Each direction counts its lapses, and one with 8 or more is a **leech**, flagged in the word list. See [docs/adr/0010-partial-demotion-and-leeches.md](docs/adr/0010-partial-demotion-and-leeches.md)
- A review **buries** the directions the session did not ask: each one due within the window (the word's new interval, held to 2-7 days) moves its due date to the end of it, so a word does not come back daily for each direction in turn. Only the due date moves, and a `lapse` or `fail` buries too, so a missed word is not seen again the same day in another direction. See [docs/adr/0016-bury-sibling-directions.md](docs/adr/0016-bury-sibling-directions.md)
- FSRS reads the elapsed days since the last review, so a late correct answer gives a longer interval
- The maximum interval is 365 days, and the due date takes a fuzz of up to 5%
- **5 levels** are bands of the interval: 1 (0 days), 2 (1-6), 3 (7-29), 4 (30-59), 5 (60+). See [docs/adr/0009-fsrs.md](docs/adr/0009-fsrs.md)
- The scheduler is **measured** by a daily rollup in `reviewStats`. The Dashboard reads it for the recall of each direction, the calendar and the progress chart. The app has no `/stats` page (#406). The counting rules are pure, in [web-client/src/utils/retention.ts](web-client/src/utils/retention.ts). See [docs/adr/0013-retention-metrics.md](docs/adr/0013-retention-metrics.md)
- Each word carries its own level and due date **per direction** (`MC`, `MP`, `PM`, `PC`, `CM`); the top-level `bank`/`dueDate` are derived so Firestore can still range-query them. See [docs/adr/0002-direction-level-scheduling.md](docs/adr/0002-direction-level-scheduling.md)

## Firebase Emulators

Development uses local emulators (configured in [firebase.json](firebase.json)):

- Auth: localhost:9099
- Firestore: localhost:8082
- Functions: localhost:5001
- Emulator UI: localhost:4000

## Important Notes

- The `api/` directory contains a legacy Flask backend that is no longer used
- Type definitions are in [web-client/src/types/](web-client/src/types/)
- The `amendedMeaning` field allows users to override dictionary definitions
- Pinyin shows in tone marks or tone numbers, as the **Pinyin tones** setting says (`pinyinStyle` in `localStorage`). Every pinyin the app shows goes through `formatPinyin` in [web-client/src/utils/pinyinMarks.ts](web-client/src/utils/pinyinMarks.ts), which reads either form: the numbered pinyin of the dictionary, or the marked pinyin of a sentence or a chengyu
- The build stamps its commit into the bundle and into `/version.json`; the app compares the two on load and on returning to the foreground, and reloads itself when a newer build is deployed ([web-client/src/utils/appVersion.ts](web-client/src/utils/appVersion.ts)). Without it a cached `index.html` — an iOS home-screen app keeps one — pins the app to an old bundle indefinitely
- The **word page** (`/word/:id`) shows one dictionary entry or one custom word: a header, a character set switch, and the Meaning, Characters and Progress tabs. A search result and the Details link of a word row open it. It manages nothing, and a word that is due soon stays covered until the learner taps it (#562)
- The finish of a session waits for its save before the summary: a "Saving your results…" screen, then Retry or "Leave without saving" if the save fails or takes over 20 s. Retry never writes twice: it waits again for a save that is still open, and a failed save runs again with the same session id. The batch of the save creates the guard document `sessionSaves/{sessionId}`, which the rules never let a client overwrite. So when a commit reached the server but its answer was lost, the second commit fails as a whole, and `finishTest` reads the guard and counts the save as done ([web-client/src/containers/TestWords/useResultsSave.ts](web-client/src/containers/TestWords/useResultsSave.ts), #670, #691)
- An unfinished session is saved to `localStorage` (`web-client/src/utils/savedSession.ts`) and offered back on the next visit, because nothing reaches Firestore until a session ends. See [docs/adr/0014-resume-an-unfinished-session.md](docs/adr/0014-resume-an-unfinished-session.md)
- A study session ends when its cards end. The sentence tasks are the **Comprehend** and **Compose** tabs (`/comprehend`, `/compose`), directly below Study. A sentence grade orders the queue of its tab and never changes the schedule of a word. See [docs/adr/0021-sentence-tasks-are-a-separate-practice.md](docs/adr/0021-sentence-tasks-are-a-separate-practice.md)
- Chengyu challenges rotate daily based on days since May 24, 2021

## Design Principles

- **Mobile-first**: The app is primarily used on mobile devices during study sessions
- **Minimal friction**: Getting into a study session should require as few taps as possible
- **Chinese-centric UI**: Hanzi should be large and legible; pinyin is secondary
- **Progressive disclosure**: Advanced settings and stats are available but not in the way
- **Offline-tolerant**: Core study flows should degrade gracefully without a network connection
- **No dark patterns**: No streaks that punish missing a day, no notification spam

## Known Issues & Tech Debt

- Testing libraries upgraded to RTL v16, user-event v14, Vitest — 40 tests passing as of 2026-02-26
- Redux `connect()` pattern is used throughout; consider migrating to hooks (`useSelector`/`useDispatch`) over time
- React Router v5 is used; v6 migration would be beneficial but is a large refactor
- `ammended_meaning` field on the `Word` model has a typo (double-m); threaded through models, service, and tests — fix requires coordinated rename
- Error boundaries exist (`components/ErrorBoundary/`) but coverage is incomplete
- Speech synthesis/recognition is browser-dependent with no consistent fallback UI
- `Chengyu` interface defined twice: `types/models.ts` (has `story?`) and `data/chengyus.ts` (has `trad`) — shapes differ; should consolidate
- `data/chengyus.ts` mixes 900+ lines of static data with a service-dependent helper (`lookupCharMeanings`); should split into data + utility

## Prioritised Roadmap

### Now (current focus)

- Autonomous development workflow: testing infrastructure, CI/CD, PR-based review

### Next

- Improve spaced repetition: show due-date countdown, allow manual level adjustment
- Dashboard improvements: streak and the per-direction strength bars are implemented; progress charts still TODO
- Better chengyu UX: example sentences added; stroke order hints still TODO

### Later

- Offline support via service worker + IndexedDB caching
- React Router v6 migration
- Redux hooks migration
- Sentence mining: save sentences alongside words

### Deferred / Won't do soon

- Mobile native app (web app is sufficient for now)
- Social/multiplayer features

## Testing Conventions

### Unit / Integration Tests (Vitest + React Testing Library)

- Test files live alongside source: `ComponentName.test.tsx`
- Use `src/test/utils.tsx` for render helpers that wrap with Redux store and Router
- Firebase calls should be mocked at the service layer (not at the Firebase SDK level)
- Test scripts: `npm test` (watch), `npm run test:run` (CI, single run), `npm run test:coverage`
- The same run covers two more Vitest projects in `web-client/vite.config.ts`: `migration` (`migration/*.test.js`) and `functions` (`functions/src/**/*.test.ts`, the pure modules of the Cloud Functions). Neither directory has a test run of its own

### Firestore Rules Tests (Vitest + the Firestore emulator)

- Tests live in `tests/rules/`, run from the repo root, and read `firestore.rules` as the repository has it
- `npm run test:rules` — `firebase emulators:exec` starts and stops the Firestore emulator around the suite, so it needs Java
- Every case writes the shape the app actually writes. A rule that allows a shape no caller sends proves nothing, and a field missing from the rules is how ADR 0010's `lapses` silently broke every reschedule after a lapse

### End-to-End Tests (Playwright)

- Tests live in `web-client/e2e/`
- Always use Firebase emulators — never hit production
- Seed test users via `web-client/e2e/fixtures/seed.ts` before each test
- Test script: `npm run test:e2e`

### Firebase Emulators for Tests

- Start emulators before e2e tests: `npm run emulators` from repo root
- Emulator data is ephemeral — tests must seed their own data

## Architecture Decision Records

`docs/adr/` holds only the decisions that pass all three tests in the `domain-modeling` skill: hard to reverse, surprising without context, and a real trade-off.

- Before you offer an ADR, give a one-line verdict on each of the three tests.
- If one test fails, write the reason in the PR body, or in a code comment where the rule lives.
- A product rule that you can tune (a cap, a threshold, a tie-break) usually fails the first test. ADRs 0005, 0006 and 0015 changed one cap three times in one week.

## Git Conventions

### Branching Model

```
feature/xyz ──PR──▸ develop ──PR──▸ main ──▸ production deploy + GitHub Release
```

- `develop` — integration branch; all feature PRs target this
- `main` — production branch; only updated via PRs from `develop`

### Branch Rules

- Always create a new branch from `develop`: `claude/{task-description}` (e.g. `claude/fix-auth-redirect`)
- Commit messages should summarise what was done and why, not just what files changed
- Never push directly to `main` or `develop`
- All Claude-authored changes go through a PR for review
- Pull the latest `develop` before starting any task: `git checkout develop && git pull`

### Release Process

1. Feature branches are merged into `develop` via PR (CI runs automatically). Each PR gets a preview channel of the staging project and deploys its Cloud Functions to staging, and each merge to `develop` deploys staging (`deploy-staging.yml`). No build other than production uses production data. See [docs/environments.md](docs/environments.md) for the staging setup, its seed, and the rollback procedure
2. When ready to release, create a PR from `develop` → `main`
3. On merge to `main`, the deploy workflow automatically:
   - Builds web-client and Cloud Functions
   - Deploys hosting, functions, Firestore rules, and indexes to Firebase
4. After a successful deploy, the release workflow automatically:
   - Creates a date-based git tag (e.g. `v1.2026.0316`)
   - Creates a GitHub Release with auto-generated changelog

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `georgeharvey3/hanlearn`, through the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` is the glossary, and `docs/adr/` holds the ADRs. See `docs/agents/domain.md`.
