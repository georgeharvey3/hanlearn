# CONTEXT

Working vocabulary for HanLearn. `CLAUDE.md` describes the repository; this file
fixes the words the code and the issues use for the domain, so that one concept
does not collect four names.

## Direction

A **direction** is a pair of an answer category and a question category, written
answer-first. There are five:

| Direction | Question shown | Answer given | Skill                  |
| --------- | -------------- | ------------ | ---------------------- |
| `MC`      | Character      | Meaning      | Receptive recognition  |
| `MP`      | Pinyin         | Meaning      | Receptive recognition  |
| `PM`      | Meaning        | Pinyin       | Productive recall      |
| `PC`      | Character      | Pinyin       | Productive recall      |
| `CM`      | Meaning        | Character    | Handwriting production |

The listed order has no effect on the session queue. When more than one
direction of a word is due, the queue asks the direction with the oldest due
date, if its direction share has room. If the share is full, the word goes to
its oldest due direction that has room. Directions that share the oldest date
go to the `priority` setting, or to a random choice. See
[docs/adr/0003-direction-choice-by-oldest-due.md](docs/adr/0003-direction-choice-by-oldest-due.md)
and
[docs/adr/0017-balance-the-directions-in-each-session.md](docs/adr/0017-balance-the-directions-in-each-session.md).

Each direction of each word carries its own bank and due date. See
[docs/adr/0002-direction-level-scheduling.md](docs/adr/0002-direction-level-scheduling.md).

**Direction is the canonical name.** The code used four older names for the
same concept, and issue #328 removed them all. Older issues and pull requests
still hold them:

| Older name       | Current name                                      |
| ---------------- | ------------------------------------------------- |
| `TestPerm`       | `QueuePair`                                       |
| `permList`       | `queue`                                           |
| `perm`           | `pair`, and `currentPair` for the one being asked |
| `initNumPerms`   | `initialQueueLength`                              |
| `qaCombinations` | `DIRECTIONS`                                      |
| "QA combination" | Direction                                         |

## Word list and premade list

A **word list** is a named group of the learner's words. The learner owns it:
they can rename it, delete it, and put words in and take them out. A word can
be in more than one list. The schedule belongs to the word and not to the list,
so a word in two lists has one memory, and a review from either list moves it.
**General** is the built-in list. It is a list like any other, and a word is in
it only when the learner, or the app on their behalf, puts it there. The one
difference is that the learner cannot delete General.

Every word is in at least one list. A word that leaves its last list is deleted
with its memory, whether the learner takes it out or deletes the list. Deleting
a list takes it off each of its words, and a word that is still in another list
stays, with its schedule.

A **premade list** is an entry in a catalogue that the app ships, for example
a set of words for one exam level. When the learner **adds** a premade list,
the app makes an ordinary word list from it. After that, the word list belongs
to the learner, and nothing links it back to the catalogue: a change to the
catalogue does not change the learner's list.

A word of the premade list that the learner already has keeps its schedule and
goes into the new list too. Every other word enters as a new word, due at once,
like a word the learner adds by hand. The cap on new words per session sets the
pace, and the words of one import come in a random order.

Each word of a premade list is one dictionary entry. A word of the source that
has more than one entry takes the one a person chose for it, and the choice is
recorded with the catalogue.

## Word page

The **word page** shows one dictionary entry. When the entry is one of the
learner's words, it also shows the progress of the learner. The word page
manages nothing. The word row does that.

## Search mode

The **search mode** of the Add Words search is Chinese or English. It decides
how the dictionary reads a query in Latin letters. In Chinese mode, the query
is pinyin. In English mode, the query is an English meaning. A hanzi query
reads the same in both modes. The device keeps the last search mode, and the
first one is Chinese (#577).

## Handwriting pad and candidate

The **handwriting pad** is the input method of Add Words that turns the
strokes of one drawn character into candidates. It always gives hanzi. It is
not a search mode, but it sets the search mode to Chinese while it is open
(#476). Do not call it a "handwriting mode" or a "drawing search".

A **candidate** is one character that the pad offers for the strokes so far.
A tap puts it into the search field. Do not call it a "suggestion", a
"guess" or a "recognizer result".

## HSK coverage

The **HSK coverage** of one HSK level is how the words of that level split across the learner's whole collection: the words not added, and the words at each level from 1 to 5. It has no threshold and no single percent. A word that the learner added by hand counts the same as one from a premade list. Each HSK word is in exactly one HSK level, so no word counts twice.

The **HSK level** of a word is the HSK 3.0 list that holds it: HSK 1 to HSK 6, or HSK 7–9. A word matches an HSK word by the same dictionary entry, or by the same simplified characters and pinyin, so a word added by hand has the HSK level of its entry. A word outside the HSK lists has no HSK level. Always write "HSK level" in full: a bare **level** is the band of an interval.

## Stability, difficulty and interval

FSRS schedules the reviews. It holds two numbers for the memory of one
direction. The **stability** is the number of days after which the learner
recalls the answer with a probability of 0.9. The **difficulty**, from 1 to 10,
is how much one review moves the stability.

The **interval** is the number of days between one review of a direction and the
next. It is the day on which the predicted recall probability falls to the
**target retention**, which is 0.9 for every learner.

An interval of 0 days is a direction that the learner has never answered
correctly, or one that a failure reset. The schedule asks it again the next day.

A failed retrieval **demotes** a direction and never resets it: the stability it
keeps is never more than the stability it held. The first interval after a lapse
is one to three days, and after a failure it is the next day. See
[docs/adr/0010-partial-demotion-and-leeches.md](docs/adr/0010-partial-demotion-and-leeches.md).

The maximum interval is 365 days. The due date takes a fuzz of up to 5% of the
interval, so that the words a learner adds on one day do not come back on one
day for ever. An interval of less than 3 days takes no fuzz.

The **ease** was the multiplier of the calculation that FSRS replaced. It is
read and not written: a direction that holds an ease seeds its difficulty from
it. The interval also seeds the stability, because both are the number of days
at which recall is 0.9.

The calculation is in `utils/scheduling.ts`, and `finishTest` holds the write.
See [docs/adr/0009-fsrs.md](docs/adr/0009-fsrs.md).

## Burying

When a session asks a word, the directions it did not ask are **buried**: each one due within the next few days moves its due date to
the end of that window, so the word does not come back the next day for each
direction in turn. The window is the shortest interval the session gave the word,
held between 2 and 7 days. Only the due date moves. A lapse or a failure buries
too, so a missed word does not come back the same day in another direction. See
[docs/adr/0016-bury-sibling-directions.md](docs/adr/0016-bury-sibling-directions.md).

## Lapse count and leech

Each direction counts the retrievals it has lost, in a `lapses` field. A `lapse`
and a `fail` both count, because both mean the learner did not recall the
answer. A failure on a direction that has never been passed does not count: the
learner has not forgotten a word they have never recalled.

A **leech** is a direction with 8 or more lapses. It is a direction the schedule
is not fixing on its own. The app **flags** a leech and does not suspend it: the
direction stays in the queue, and the word list shows a "Hard to recall" chip
naming each direction that has reached the threshold. The count is never
cleared, so a pass does not remove the flag.

The counter is separate from the **tone errors**, which count incorrect tones on
pinyin answers and say nothing about whether the learner recalled the word.

## Review log

The **review log** records each graded question of a session: the word, the
direction, the grade, the answer mode, and the memory of the direction before
and after the review. It exists to measure the scheduler, not to show the
learner anything. It answers two questions that the daily rollup cannot:

- **Calibration**: whether the reviews that FSRS predicted at a recall
  probability of, for example, 0.7 pass at about that rate.
- **Personal weights**: whether FSRS weights fitted to the learner's own history
  predict better than the default weights.

One **review** is one graded question. A buried direction is not reviewed, so it
has no entry. Practice mode is not a review, so it has no entry. The new word
introduction has no grade, so the first entry of a direction is its first graded
question.

Each entry names the **scheduler** that made it, that is, the weights in use.
Calibration compares only entries of one scheduler.

The log starts empty from its release and is not backfilled. Calibration can use
every entry. A fit of personal weights can use only the directions whose first
review is in the log, because a fit reads the whole history of a direction.

## Bank and level

The band of the interval of a word or of one direction, an integer from 1 to 5.
Firestore stores the field as `bank`; the client model calls it `level`. Both
names are current, and a rename needs its own pull request.

| Interval        | Bank |
| --------------- | ---- |
| 0 days          | 1    |
| 1 to 6 days     | 2    |
| 7 to 29 days    | 3    |
| 30 to 59 days   | 4    |
| 60 days or more | 5    |

Bank 1 is a word that has not been answered correctly yet. Bank 5 is a word
with an interval of 60 days or more, and the dashboard calls it mastered.

The five bands are the five steps of the fixed table that the interval replaced,
which was 1, 3, 7, 30 and 60 days. A direction that holds a bank and no interval
therefore keeps the schedule it had, and no migration runs.

## Derived fields

The top-level `bank` and `dueDate` on a `userWords` document are **derived**:
the lowest bank and the earliest due date across the five directions. They exist
because Firestore cannot range-query five map fields. Every write of a direction
also writes both, in the same batch.

The `bank` of one direction is derived too. The grade moves the memory, the
memory gives the interval, and the interval gives the bank.

## Session, queue and pair

A **session** is one run of the test flow. Its **queue** is an ordered list of
**(word, direction) pairs**, and one pair is one question. A word appears at most
once in a session. There is no exception.

Every due pair is a candidate, and the due date of its own direction gives the
order, oldest first. Pairs that share a day are shuffled. The session takes
pairs in that order until the **budget** is full, and each direction takes no
more than its **direction share**. If a direction has too few due pairs, the
other directions fill its questions. See
[docs/adr/0017-balance-the-directions-in-each-session.md](docs/adr/0017-balance-the-directions-in-each-session.md).

The code calls one pair a `QueuePair`, and it holds the index of the word plus
the two categories of the direction. `TestState` holds the queue as `queue`, and
the pair the learner answers now as `currentPair`.

## Budget

How many questions one session may ask. The learner sets it with the "Questions
per session" slider, which runs from 5 to 50 in steps of 5 and defaults to 25.
The setting is stored as `questionsPerSession`.

The slider counted words before the queue existed, and one word gave five
questions. A learner who has the old `numWords` value keeps the session length
they had: `readQuestionsPerSession` reads it one time, multiplies it by five,
and caps the result at 50.

## Direction share

The part of the budget that one direction can fill in one session. It is the
budget divided by the number of directions that the session asks, rounded down.
With a budget of 25 and all five directions, each direction share is 5.

A direction share is a limit, not a target. A direction with fewer due pairs
than its share leaves the free questions to the other directions. A direction
with more due pairs than its share stays due, and a later session reaches it.

## New word

A word whose five directions are all at bank 1, that is, one that has never been
answered correctly in any direction.

The session teaches a new word in the **new word introduction**, then asks it
once, in one direction like any other word. The five directions of a new word share one due
date, so the queue treats them as tied. The four directions that the session
does not ask stay at bank 1, buried for a few days, and a later session reaches
them. See
[docs/adr/0005-new-words-take-one-direction.md](docs/adr/0005-new-words-take-one-direction.md).

The introduction comes before the test. Each new word goes through three
**steps**: Understand (the meaning of each character), Speak (the learner says
the word) and Write (the learner traces each character, then sees its parts). The steps
record no result, and the learner can skip each one. The Write step is not the
Compose tab.

A new word holds no place of its own in the queue. Its due date ranks it against
every other word, within the direction shares, and a word with no due date is
not due. See
[docs/adr/0006-the-due-date-is-the-only-rank.md](docs/adr/0006-the-due-date-is-the-only-rank.md).

At most five new words enter one session, and the due date picks which five: the
five that have waited longest. A new word passed over that way gives its
question to the next word in the ranking, so the session is no shorter while
there is anything left to review. See
[docs/adr/0015-a-cap-on-new-words-per-session.md](docs/adr/0015-a-cap-on-new-words-per-session.md).

## Comprehend tab and Compose tab

The sentence tasks are two tabs of their own, directly below Study. They are not
part of a session, and a session ends when its cards end.

- In the **Comprehend tab**, the learner reads or hears an example sentence,
  and picks its English from four **options**. The first pick sets the grade:
  right for the sentence's own English, wrong for a distractor (#601).
- In the **Compose tab**, the learner says or types a Chinese sentence for an
  English prompt. The learner retries until the attempt matches the reference
  sentence, and the app sets the grade.

The input of each follows `useSound`. With sound on, Comprehend plays the
sentence and hides the Chinese, and Compose takes the mic and the keyboard. With
sound off, Comprehend shows the Chinese, and Compose takes the keyboard.

In **tile mode**, the learner builds the Compose answer from **tiles**. A
switch on the Compose screen selects the **free answer** (keyboard or mic) or
tile mode, and `localStorage` keeps the choice. A **tile** is one segment of
the sentence or one character of the target word, in the character set of the
learner. The build writes the tiles of each sentence. A sentence with more than
20 characters, not counting punctuation, has no tile mode. A board holds at most
24 tiles.

An **answer tile** is a tile that the answer uses: one segment of the sentence,
as the splitter cuts it, or one character of the target word. A **distractor
tile** is a tile that the answer does not use. Each one has a kind:

- A target character gets a `homophone` (the same syllable in any tone), a
  `lookalike` (an HSK character that shares a part of the breakdown and has
  another syllable) and a `common` character (from HSK 1–3).
- Each other segment gets a `list` word (from the measure word list or the
  aspect word list), or a `word` (a homophone word or a common HSK word).

The **cue** names the target word on the Compose task: its pinyin and the first
sense of the meaning of the learner. The hanzi of the target shows only after
the task ends. The **hint panel** of the Compose tab never shows the target
word.

An **attempt** is one answer that the learner checks in the Compose tab: a free
answer or a tile answer.
The app compares it with the reference sentence. The compare ignores
punctuation and spaces, reads digits as hanzi, and uses the character set of
the learner. Only the reference sentence matches, so a valid paraphrase does
not. The first attempt sets the grade: a match is right, and anything else is
wrong.

A wrong attempt stays in the input or on the placed tiles, and its **marks**
show above it:

- A **placed** character aligns with the reference sentence.
- A **misplaced** character is in the reference sentence, at another position.
- An **extra** character is not in the reference sentence.
- A **gap** sits where reference characters are missing. It does not show them.

**Give Up** ends a Compose task after the first attempt and shows the reference
sentence. The grade is then wrong. "Right" and "wrong" name a grade only. A mark
is never right or wrong.

A **set** is the tasks of one visit to a tab. Each tab has a setting for its
size: "Comprehend set size" and "Compose set size".

A word is **eligible** for a tab when it has an example sentence, passes the
gate of the tab, and has no direction due within 2 days, today included. A
sentence primes the answer of a card review. A `fail` from today is due
tomorrow, so the 2-day rule also keeps today's misses out. When the two tabs
share a sentence, a word is also not eligible when the other tab showed that
sentence today. It is eligible again on the next day.

Each tab shows the sentence of its pool.

| Tab        | Gate                                             |
| ---------- | ------------------------------------------------ |
| Comprehend | `MC`, `MP`, `PC` and `PM` are all at **bank 2+** |
| Compose    | `MC`, `MP`, `PC` and `PM` are all at **bank 3+** |

`readyForComprehend` and `readyForCompose` are the predicates. Every Compose
word is a Comprehend word too. Writing a sentence with a word the learner has
only just met impedes the encoding of the word form, so Compose waits for
partial mastery. `CM` is left out of both gates, because handwriting is itself
production. See
[docs/adr/0011-gate-the-write-stage-on-partial-mastery.md](docs/adr/0011-gate-the-write-stage-on-partial-mastery.md)
and
[docs/adr/0021-sentence-tasks-are-a-separate-practice.md](docs/adr/0021-sentence-tasks-are-a-separate-practice.md).

A **weak** result is a grade of wrong. A set of a tab mixes **unpractised**
words, never graded in the tab, with **practised** words: the weak words, then
the words that came back after a lapse. Two places in five go to practised
words, and at least one in a set of two or more. The unpractised words come
first in the set. A word that
the tab graded today waits until the next day. A word with a right grade
**retires** from the tab. It comes back only after a lapse of a **trigger
direction** of the tab: `MC` or `MP` for Comprehend, `PM` or `CM` for Compose.
Each grade stores the lapse count of these directions, and a higher count
brings the word back. A sentence grade orders the queue of its tab and goes to
`sentenceLog`. It never changes the schedule of a word.

The Write step of the new word introduction is a different thing from the
Compose tab.

## Example sentence

An **example sentence** is one Chinese sentence that holds a word, with its
English translation. An example sentence comes from a native Mandarin writer
on Tatoeba, or Claude Code generates it (ADR 0020). Each sentence goes to every
HSK word that it holds and passes the grader for. The word page, the new word
introduction, the Comprehend tab, the Compose tab and the hint show example
sentences. Do not call the set of them a "sentence bank": a **bank** is the
band of an interval.

A word's example sentences split into three **pools**: the **intro pool** (word
page, new word introduction, hint), the **Comprehend pool** and the **Compose
pool**. Each sentence of a word is in one pool. A pool with no sentence
**borrows** the sentence of its nearest pool. The intro pool borrows from the
Comprehend pool, then the Compose pool. Each tab pool borrows from the pool of
the other tab, then the intro pool.

A **segment** is one word of an example sentence, as the splitter cuts it. The
**target segment** is the segment that is the word under study. A sentence
matches a word only through a segment, so 生 does not match a sentence that
holds 学生.

The **HSK level** of a sentence is the highest HSK level of its counted
segments, other than the target segment. Names and numbers do not count.
Always write "HSK level" in full, because a bare **level** is the band of an
interval.

The **grader** admits a sentence for a word when it has no counted segment
above the HSK level of the word, and when it is within the length cap of that
level. An HSK 7–9 word has a cap and no level rule.

A word is **filled** when it has 3 sentences. A filled word has one sentence in
each pool. The **coverage report** lists the HSK words that are not filled.

A **distractor** is another built example sentence whose English is a false
reading of the sentence. Each sentence has 3 distractors, and the Comprehend
tab shows their English with the English of the sentence as the four
**options**. A distractor shares Chinese words with the sentence, so one known
word does not give the answer. It is never a sentence of the same word, a
synonym of the target segment, or a sentence with the same sound.

`node migration/write-distractors.js` chooses the distractors with a sentence
embedding model, and writes their ids to `sentences/distractors.json`.
`sentences/blocked-distractors.json` is the **block list of distractors**:
pairs of a sentence and a distractor that are also true readings. The build
writes the English of each distractor into the sentence files.

The **origin** of a sentence says whether a person or a machine wrote its
Chinese and its English. A Tatoeba sentence has the origin `human` for both,
and a generated sentence has `machine` for both.

## Practice

**Practice mode** is the unscored run that ignores due dates. The Comprehend
and Compose tabs are not practice mode: their grades are saved, but they do not
change the schedule of a word.

## Grade

A **grade** is how one question went. The grade comes from the **first attempt**
at that question, and one question gets one grade. There are three:

| Grade   | The learner                                                      | Rating | Interval                        |
| ------- | ---------------------------------------------------------------- | ------ | ------------------------------- |
| `pass`  | answered correctly on the first attempt                          | Good   | the day FSRS gives              |
| `lapse` | answered wrongly first, then answered correctly without a reveal | Again  | the day FSRS gives, capped at 3 |
| `fail`  | selected "I don't know", or a reveal ran                         | Again  | 0, so the next day              |

The rating is what the app sends to FSRS. A lapse did not retrieve the answer on
the graded attempt, so FSRS reads it as Again. A lapse and a failure give the
same memory state, and the due date separates them. FSRS has a fourth rating,
Easy, and this app has no button for it. See
[docs/adr/0009-fsrs.md](docs/adr/0009-fsrs.md).

The retries stay. A wrong answer gives "Try again", and the learner can answer
again as many times as they want. The retries give feedback and learning value.
They do not change the grade of the question.

An alternative answer is not a graded attempt. The first attempt that grades the
question is the first one that is not an alternative answer.

`fail` keeps the meaning it always had: the learner did not retrieve the answer.
`lapse` is the middle grade for a retrieval that succeeded late. See
[docs/adr/0007-grade-the-first-attempt.md](docs/adr/0007-grade-the-first-attempt.md).

The grade of a question comes from what the learner did, and each answer mode
gives it in a different way:

| Answer mode | `pass`                                  | `lapse`                                                              | `fail`                                                                                        |
| ----------- | --------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Input       | correct on first attempt                | wrong first, then correct                                            | "I don't know"                                                                                |
| Flashcard   | the learner reports it                  | the learner reports it                                               | the learner reports it                                                                        |
| Handwriting | drawn with no stroke highlight, no hint | drawn with the stroke highlight on 1 stroke, or after the gloss hint | the reveal ran, the outline was asked for, or the stroke highlight fired on 2 or more strokes |

Flashcard is a recognition task with no attempt to read, so the learner grades
the question. This is why the reveal shows three buttons and not two. After a
hint, the learner can report only `lapse` or `fail`.

The handwriting quiz counts the misses on each stroke. After five misses on one
stroke, it shows the **stroke highlight**: the stroke that Hanzi Writer draws
for the learner. The learner did not ask for it, so it is not a hint. The
highlight on one stroke of a character caps that character at `lapse`. The
highlight on 2 or more strokes of one character grades it `fail`, because the
highlights drew the character. A word of more than one character takes the
worst grade of its characters. See
[docs/adr/0022-the-character-outline-is-a-reveal.md](docs/adr/0022-the-character-outline-is-a-reveal.md).

## Aid

An **aid** is help that the learner gets during a question: the learner asks for
it, or the app gives it after an alternative answer. There are two
kinds: the hint and the disambiguator. The kind is what the aid does for the
question, not what it shows, so the same text can be a hint in one place and a
disambiguator in another.

A **hint** gives one step of the answer. A learner who needed it did not recall
the answer alone, so a hint caps the question at `lapse`. Each answer category
has one hint:

| Answer    | Hint                                       |
| --------- | ------------------------------------------ |
| Pinyin    | the initial of each syllable               |
| Meaning   | the pinyin of an example sentence          |
| Character | the glosses of the parts, then the outline |

A hint of pinyin or meaning has no second step. The hint of a character has two
steps for each character of the word. The first step is the **gloss hint**: the
names of the bottom parts of the character, in stroke order. It names every part
that the learner draws, and shows "?" for a part with no name. The **hint name**
of a part with no label (九 "nine" in 抛) is a cue for its strokes, not a claim
about the origin, so the component breakdown never shows it. The gloss hint caps the
character at `lapse`. The second step flashes the stroke outline. The outline is
the whole answer, so it is a reveal and grades the character `fail`. A
character with no parts starts at the outline. See
[docs/adr/0022-the-character-outline-is-a-reveal.md](docs/adr/0022-the-character-outline-is-a-reveal.md).

A hint that does not load shows nothing, so it costs nothing.

A **disambiguator** narrows the question to its own word. It does not change the
grade, because it measures the question and not the memory of the learner. Each
direction has one:

| Direction | Disambiguator                          | Available                     |
| --------- | -------------------------------------- | ----------------------------- |
| `PM`      | the initial of each syllable           | after an alternative answer   |
| `MP`      | the character                          | after an alternative answer   |
| `MC`      | the pinyin of the reading asked        | after an alternative answer   |
| `PC`      | the meaning of the reading asked       | after an alternative answer   |
| `CM`      | the initial of each syllable           | on request, on every question |

In `PM` the initials are a hint until the learner gives an alternative answer,
and a disambiguator after it. In `CM` the answer is the character and the
learner is expected to know the pinyin, so the initials give no step of the
answer.

The pinyin of a spoken `MP` question is not an aid. It is the same question in
text, as the learner sees it with the sound off.

## Origin

The **origin** of a character tells how its form came to carry its meaning. A
**story origin** is one sentence: "A person 亻 leaning against a tree 木". A
**meaning-and-sound origin** names the part that gives the meaning and the part
that gives the sound: 女 gives the meaning of 妈, and 马 gives its sound. The
origin gives the meaning away, so it stays under the cover of a word that is due
soon. An origin is not a hint: **hint** is the name of the session aid only.

**Character origin** is the name to use where a sentence origin can also be
meant.

The **meaning tree** of a character is the tree of its character origins. A part
splits only when its own character origin names its parts. The component
breakdown shows the meaning tree.

An **atom** is a part that the meaning tree does not split. A tap on an atom
shows its own story, not its strokes.

The **role** of a part is what the part does in its parent: meaning part, sound
part, shape part, disputed part, empty part or unexplained part.

A **disputed part** has a role that the sources do not agree on. In 拋, one
reading gives 𡯄 the sound, and the other splits it into two meaning parts. A
**shape part** is there by its form, and the app claims no role for it.

An **empty part** has no meaning and no sound by design, for example a
simplification mark (又 in 汉).

An **unexplained part** is a group of strokes that the data does not explain.

The **stroke index** is the full tree of strokes that the build uses to find the
strokes of each part. The app never shows it.

A **node** is one character of a meaning tree at its own level: its type, its
parts with their roles and strokes, its label, its pinyin and its story.

A **review** is one verdict on one node, recorded with the hash of the node. A
change to the node makes the review stale.

The **reach** of a node is the number of HSK characters whose meaning tree
holds it.

## Alternative answer

An **alternative answer** is an answer that fits the question shown but belongs
to a word other than the one the question asks. For a meaning question, the
other word shares at least one gloss with the glosses shown. For a pinyin
question, the other word has the same pinyin. For a character question, the
other word has the same characters, as a character with two readings does.

The other word can be one the learner holds or one they do not. Either way, an
alternative answer is not wrong and not right. It costs the learner nothing: the
grade does not drop, and the learner answers again. The question still asks its
own word, and only an answer for that word passes it.

After an alternative answer, the app shows the disambiguator of the direction.
See [Aid](#aid).

## Attempt

An **attempt** is one answer that the learner sends. The learner sends it with
the Submit button, or with the Enter key.

Speech recognition does not send an attempt. A pinyin transcript goes into the
tone picker. Another transcript goes into the input. The learner reads it and
sends it. A transcript that the learner did not send
has no grade, because the grade would be a measure of the recognizer.

## Tone picker

The **tone picker** is the control that a speech transcript fills on a pinyin
answer. It shows each heard syllable without a tone. The learner taps one of
five tones on each syllable, the neutral tone included, before the answer can
be sent. The recognizer hears characters, not tones, so the tones of a spoken
answer come only from the learner.

## Tone error

A **tone error** is an attempt at a pinyin answer that gives the correct
syllables with one or more incorrect tones. A tone error is an incorrect answer,
and it takes the same grade as any other incorrect answer.

The direction counts the tone errors that it collects, so that a later feature
can show the learner which words hold the tones that they do not know.

## Neutral tone

The **neutral tone** is the tone of a syllable that has no tone of its own,
such as the 的 in 我的. An answer can write it in three ways: `0`, `5`, or no
number. The three forms are the same answer.

A syllable that the answer gives a neutral tone takes only the neutral tone. A
full tone on it is a tone error, because 东西 dōngxi and 东西 dōngxī are two
different words.

## Clean meaning

The **clean meaning** of a dictionary entry is its CC-CEDICT meaning without
Chinese characters, pinyin references, examples or pronunciation notes. A
**pointer sense** ("variant of X", "abbr. for X", "used in X") gives the
senses of its target X. The build writes only clean meanings, so every screen
reads them (#488). A learner's `amendedMeaning` is not a clean meaning, and it
never changes.
