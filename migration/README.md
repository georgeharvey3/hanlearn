# HanLearn Data Migration

Build static dictionary file from CC-CEDICT for client-side lookups.

## Why Static Dictionary?

Instead of storing ~124K dictionary entries in Firestore (which incurs read costs), the dictionary is served as a static JSON file. This eliminates database costs while keeping user-specific data (word banks, progress) in Firestore.

## Prerequisites

1. Node.js installed
2. CC-CEDICT dictionary file

## Steps

### 1. CC-CEDICT Dictionary

The repository holds `cedict_ts.u8`, the CC-CEDICT release of 2026-01-02. Do not replace it with a newer release.

The ID of an entry is its position in the file, and each `userWords` document uses this ID as its document ID. A newer release moves the IDs. For this reason, `build-dictionary.js` stops if the SHA-256 of the file changes. Before you change the file, migrate the `userWords` IDs. See issue #427.

### 2. Build the Dictionary

```bash
cd migration
node build-dictionary.js
```

This generates `web-client/public/dictionary.json` (~15 MB, 124K entries).

### 3. Deploy

The dictionary file will be served from `/dictionary.json` when the frontend is deployed.

## What's in the Dictionary

Each entry contains:
- `id`: The position of the entry in `cedict_ts.u8`, starting at 1
- `simp`: Simplified Chinese
- `trad`: Traditional Chinese
- `pinyin`: Romanization
- `meaning`: English definitions, divided by "/". Each meaning is a clean meaning (#488)

## Clean Meanings

The build cleans each CC-CEDICT meaning once, with the pure rule of `cleanMeaning.js` (#488). The dictionary, `char-definitions.json`, the premade lists, the sentence glosses and the chengyu character table all read the clean meaning.

- A pointer sense ("variant of", "abbr. for", "used in", "see") becomes the clean senses of its target. The rule follows a pointer to a pointer once at most.
- A parenthesis that holds Chinese goes: examples, measure words and pronunciations.
- A Chinese reference in the text goes, and the English around it stays.
- Labels such as `(fig.)` and classifier senses stay.

An entry with no sense left is not in the dictionary. The build writes these entries to `dictionary/emptied-entries.md`, sorted by HSK level and rank. The build fails when a meaning holds a Chinese character or a pinyin reference.

After a change to the chengyu characters or to the clean rule, run `node build-chengyu-char-meanings.mjs`. Then run Prettier on `web-client/src/data/chengyuCharMeanings.ts`.

### Saved Words

A saved word keeps the meaning that it had when the learner added it. To give the saved words the clean meaning, do these steps:

1. Run `npm run build:dict` at the repo root.
2. Run `node clean-saved-meanings.js --key <file>`. This dry run writes nothing. It prints the count of changed words, a sample, and the words with no entry.
3. If the result is correct, run the same command with `--write`.

The script changes only `wordData.meaning`. It never changes `amendedMeaning`. A second run changes nothing. Run it on staging first, and on production only after the maintainer approves.

## Legacy Word Backfill

Until #664 the app backfilled `listIds` and the per-direction `directions` map on each load of the words. To find nothing to change, it read the whole word collection each time. `backfill-user-words.js` does the same backfill once, for every user. `wordBackfill.js` holds the rule.

1. Run `node backfill-user-words.js --key <file>`. This dry run writes nothing. It prints the count of documents to change.
2. If the count is not 0, run the same command with `--write`. It prints the count of documents that it wrote.
3. Run the dry run again. It must report 0.

Run it on staging first, then on production.

## Architecture

- **Static dictionary** (`/dictionary.json`): Served from web host, loaded lazily on first search
- **User data** (Firestore): Auth, word banks, spaced repetition progress
- **Chengyus**: Still loaded from the chengyus.txt file (small dataset)

## Legacy: Firestore Import (Not Recommended)

The `import_firestore.ts` script can import the dictionary to Firestore, but this incurs costs:
- ~124K write operations to populate
- Read costs every time users search

Use the static dictionary approach instead.

## Example Sentence Build

`npm run build:dict` builds the example sentence files of #465 from two committed sources, after the premade lists (ADR 0020):

- `sentences/tatoeba.json`: the Tatoeba sentences of native Mandarin writers, with their English translations. `npm run fetch:tatoeba` downloads the file again. The rules are in `tatoeba.js`.
- `sentences/generated.json`: the sentences that Claude Code wrote (see Generated Sentences).

The build uses no network and no AI. The rules are in `exampleSentences.js`, and `build-dictionary.js` reads and writes the files.

Each sentence goes to every HSK word that it holds and passes the grader for. A generated sentence must pass the grader for its `headword`, or the build stops. The build drops a Tatoeba sentence with fewer than 6 Han characters or with a name. A word outside HSK gets no sentences. Each word keeps 3 sentences at most (#482).

The build gives each sentence of a word one pool in the field `pool`: `intro`, `comprehend` or `compose` (#581). The intro pool serves the word page, the new word introduction and the hint. A shuffle orders the picked sentences, and the pools take them in the order intro, Comprehend, Compose. The word and the ids of its picked sentences seed the shuffle, so each build gives the same pools. A word with 2 sentences has no Compose pool, and a word with 1 sentence has only an intro pool. The client then borrows a sentence for each empty pool.

Each segment shows the pinyin and the gloss of one CC-CEDICT entry (#479). An override always wins. Without one, an HSK word shows the entry of the premade-list resolver. A single character outside HSK shows the entry that the HSK words with this character read most often, so 居 is *jū* as in 居住. The gloss is the first 3 useful senses of the entry, divided by "; ".

`sentences/gloss-overrides.json` sets the entry and the gloss of one segment text. Each override names the entry by its pinyin with tone numbers, and by `trad` when two entries have the same pinyin. If a person finds a wrong pinyin or gloss in use, add an override for it. The build stops on an override that names no entry.

`sentences/near-miss-lists.json` holds the measure word list and the aspect word list of the tile mode of the Compose tab (#386). Each sentence of a word gets its tiles, as a list of `{ s, t, kind }` (#645). First come the answer tiles: each segment of the sentence as one tile, and the target word as one tile for each character. Then come the distractor tiles:

1. Three for each character of the target: a homophone, a look-alike and a common character. If a kind has no candidate, another kind fills its place.
2. One for each other segment, up to 8: another word of a list that holds the segment, else a homophone word, else a common HSK word of the same length.

A homophone is a character of an HSK word with the same syllable, in any tone. A look-alike is an HSK character that shares a first-level part of the breakdown and has another syllable. A part of one stroke does not count. So the build writes the breakdowns before the sentences. A common character or word comes from HSK 1–3, by a seeded pick.

No target distractor makes a word, with the other target characters, that has the pinyin and the gloss of the target. No distractor word shares a sense with a segment of the sentence. A board holds at most 24 tiles. The build stops on a list word that is not one character.

`sentences/blocked.json` blocks a bad Tatoeba sentence for every word, or one credit of a sentence to one word (#485). Each entry has a sentence id, an optional `word`, a `reason` and the sentence text `simp` for the review. The build stops on an entry with no Tatoeba sentence of its id, with no reason, or with a word outside HSK. It also stops on a credit entry for a word that the sentence does not hold. See Checked Tatoeba Credits.

The build writes these files to `web-client/public/sentences/`. They are build output, and git ignores them:

| File | Contents |
|---|---|
| `<code point>.json` | The sentences of each word that starts with this character. `56fe.json` holds 图书馆. |
| `ATTRIBUTION.txt` | The source of each part of the files, and one line for each Tatoeba sentence with its id and its owners |
| `LICENSE.txt` | The licence of the files: CC BY-SA 4.0, because the segment glosses come from CC-CEDICT. The Tatoeba sentences are also CC BY 2.0 FR |

The build also prints a coverage report. The report lists each HSK word that has fewer than 3 sentences. A local run writes the report to `sentences/coverage.md`. CI only prints it. Commit `coverage.md` when it changes, so that a pull request shows the change in coverage.

The build stops on a gloss override that names no entry, on a bad block entry, on a malformed record, on a generated sentence that fails the grader, and on a sentence file over 2 MB. It does not stop on low coverage.

### Distractors

The Comprehend tab shows the English of each sentence with the English of 3 **distractors** (#601). `sentences/distractors.json` holds the distractor ids of each built sentence. The build writes the id and the English of each distractor into the sentence files, in the field `distractors`. Thus a corrected English translation needs no new run.

`node write-distractors.js` writes the file again. Run it after a change to the sentences, for example after `sentence-accept.js` or a new block in `sentences/blocked.json`. The script runs the sentence build in memory and embeds the English of each sentence with `Alibaba-NLP/gte-modernbert-base`, at a pinned revision (`embedder.js`). The first run downloads the model, about 600 MB. A run takes about 15 minutes on a laptop CPU. Run `npm install` in this directory first.

A candidate has an English cosine to the sentence of 0.60 to 0.83. It is not a sentence of the same word, and no segment of it has a gloss word of the target segment. Its English is not the English of the sentence or of another option. Its toneless pinyin is not the toneless pinyin of the sentence. The candidates rank by the Chinese content words that they share with the sentence, then by the cosine. If the band gives fewer than 3, the candidates with a cosine of 0.45 to 0.60 give the rest. The values are in `distractors.js`, and the rules are pure.

`sentences/blocked-distractors.json` blocks one pair of a sentence `id` and a `distractor`, with a `reason`. The script skips a blocked pair.

The build stops in these conditions:

- The sentence that the Comprehend tab shows has fewer than 3 distractors. Run `node write-distractors.js`.
- A distractor is not a built sentence, or `sentences/blocked.json` blocks it.
- The file holds a pair of the block list of distractors.

## Component Breakdown Build

`npm run build:dict` writes one component breakdown file for each character of the HSK words (#528). The file holds the tree of the parts of the character. Each part has its strokes and a label. The file also holds the origin of the character when the data has one (#569).

The build does not find a part by its shape, and it has no tolerance to tune. It reads definitions. A definition gives one character, drawn with a known number of strokes, as a list of parts. It gives each part its strokes.

### Sources

The committed sources are in `components/`:

- `components/source/animcjk.json`: the "acjk" text of each character of AnimCJK, at one pinned commit. The four sets are simplified Chinese (`hans`), traditional Chinese (`hant`), Japanese (`ja`) and Korean (`ko`). `animcjk-COPYING.txt` is the AnimCJK notice. The dictionary files of AnimCJK are LGPL 3.0 or later.
- `components/source/dictionary.txt`, `COPYING` and `LGPL`: Make Me a Hanzi at one pinned commit. `dictionary.txt` is LGPL 3.0 or later.
- `components/source/GPL`: the GPL 3.0 text, which the LGPL adds to.
- `components/source/stroke-counts.json` and `stroke-medians.json`: the stroke count of each character in `hanzi-writer-data@2.0.1`, and the median line of each stroke. The app draws this stroke data. The median lines are simplified with a tolerance of 16 units of the 1024 box, and the first and last point of each stroke stay exact ([strokeMedians.js](strokeMedians.js)). `hanzi-writer-ARPHICPL.txt` is the licence of this data.
- `components/source/wiktionary.json`: the Wiktionary composition of each character entry, from the Translingual dictionary of Wiktextract on kaikki.org. The file gives the date of the Wiktionary dump. `wiktionary-NOTICE.txt` gives the credit. The text is CC BY-SA 4.0. The build uses it only for the comparison below.
- `components/definitions.json`: the definitions file. It holds the acjk text of each form that the two sources do not have.
- `components/labels.json`: the labels file.

`npm --prefix migration run fetch:makemeahanzi` downloads the Make Me a Hanzi and Hanzi Writer files again. Then `npm --prefix migration run fetch:animcjk` downloads the AnimCJK file again. `npm --prefix migration run fetch:wiktionary` downloads the Wiktionary file again. kaikki.org keeps only its latest extraction, so a new download gives the data of a new dump. The build uses no network. The rules are pure, in `componentBreakdown.js`.

### Tranches beyond HSK

The build writes a breakdown for the HSK characters and for the characters of the finished **tranches** of `components/tranches.json` (#685). A tranche is the next 500 characters by SUBTLEX-CH character frequency (`components/source/subtlex-ch-chr.tsv`, CC BY, see `subtlex-ch-NOTICE.txt`) that have Hanzi Writer stroke data (`stroke-counts.json`; the build draws no character from AnimCJK alone), have a one-character CC-CEDICT entry that is more than a radical note, and have no breakdown. Each one brings its CC-CEDICT traditional forms that have stroke data. The rules are pure, in [breakdownTranches.js](breakdownTranches.js).

A character joins the build only when its tranche is finished, so the final gate stays valid. For each tranche:

1. `node migration/next-tranche.js --write` adds the next tranche as the open tranche. `review-meanings.js` reads the open tranche, and `build:dict` does not.
2. `node migration/fetch-glyph-origins.js --chars <chars>`, then `node migration/fetch-glyph-sections.js --chars <chars>`, with the `chars` of the tranche. Then run the two scripts again for each new part that has no entry (㲃 in 廄) and for each traditional form with no stroke data (鐸 of 铎). Do not add an entry for a part that only HSK characters use, because it changes their reviewed trees. Before you finish the tranche, compare the breakdown files with those of `develop`: a part that gets a file of its own can change the characters that draw an older form of it (朕 in 勝).
3. Add the definitions that the new named parts need. A label in `labels` changes every tree: a label on a group keeps the group whole (𦣻 in 夏). Use `inOrigin` for a label that one character needs.
4. Write the stories and review the new nodes (`review-meanings.js`, `components/REVIEW.md`).
5. `node migration/next-tranche.js --finish` (it fails when a character of the tranche has no definition in any source), then `npm run build:dict`, and diff `wiktionary-differences.md`.

### The acjk text

An acjk text gives the parts of one character in stroke order, with the stroke count of each part: `續⿰糹.6賣15`. The first 6 strokes of 續 are 糹, and the next 15 are 賣. A count is the number of strokes that this character gives the part. AnimCJK names a part by the form that the character draws. The right side of 聯 is `𢇇11`, not 絲.

A text can give the parts of a part in place: `賣⿱士3買⿱罒5貝.7`. A group with no character has no name: `難⿰⿱廿4⿻口3夫4隹.8`. These marks follow a character:

| Mark | Meaning |
|---|---|
| `.` | The radical. The build does not use this mark. |
| `:` | The part is split, and other strokes come between its pieces: `可⿹丁:1口.3丁:1`. A letter after the mark tells two such parts apart. |
| `::` | Two parts share the strokes: `臼.⿱𠀉:3彐:2𠀉::彐:1`. |
| `~` | Two characters name one part: `舌~𠮷.6`. The build uses the second one. |

Some texts of AnimCJK do not have the operand count of their operator: `党⿳龸5兄⿱口3儿.2`. The strokes of each named part are still exact, because the counts are in stroke order. The build reads such a text and prints the number of these texts in use.

### The definition of a character

An acjk text counts the strokes of the AnimCJK drawing, and the app draws the Hanzi Writer data. `fetch:animcjk` compares the two drawings of each character and writes the result to `order` in `animcjk.json`. The two drawings agree when each stroke of one is the nearest stroke of its partner in the other. `order` has no entry for a character with the same strokes in the same order. It has a list for the same strokes in another order, and `null` for other strokes.

A top character takes the first of these definitions that has its Hanzi Writer stroke count:

1. A text of the definitions file.
2. The text of an AnimCJK set whose drawing has the strokes of Hanzi Writer: `hans`, `hant`, `ja`, then `ko`.
3. The Make Me a Hanzi entry. The entry gives one level of parts, and it counts the strokes of Hanzi Writer.

### The tree

The tree follows six rules:

- Every part splits until it is one stroke. A label never stops a split. So 賣 in 續 splits into 士 + 買, 買 into 罒 + 貝, and 口 into its 3 strokes.
- A part takes the definition of its character that has the same number of strokes. A definition with another number of strokes is another form, and the part never takes it. 朗 draws 良 with 6 strokes, and 良 alone has 7.
- The strokes of a part pair with the strokes of its definition in stroke order.
- A group with no name is not a step. Its pieces join the split directly, so 覽 is 臣 + 𠂉 + 一 + 皿 + 見. `groups` in the labels file can name a group: `⿱廿⿻口夫` is 𦰩, the left side of 難.
- A part with no definition splits into its strokes. The strokes have no name.
- A character never holds itself. A decomposition of Make Me a Hanzi names a group only when it holds every stroke of its character: 求 is `⿻一氺`, and the dot is in no piece. The build stops when a part has the name of a character above it.

A part looks for a definition in this order: the parts that its parent gives it in place, a text of the definitions file, the AnimCJK sets, then Make Me a Hanzi. The AnimCJK set of the parent comes first. Make Me a Hanzi is last, because it names a part by a form that has an entry. That form is not always the form drawn.

### Stroke order

A top character can draw a part in another stroke order than the part alone. 里 draws the 田 at its top as 丨 𠃍 一 一 丨, and 田 alone is 丨 𠃍 一 丨 一. The build reads the direction of each stroke from the first and last point of each line of `stroke-medians.json`. Four names give a direction: 一 runs across, 丨 and 亅 run down, and 丿 runs down to the left.

Two strokes change places only on a proof that both are in the wrong place. Neither stroke fits its own name, and each stroke fits the name of the other. The nearest pairs go first. A pair inside one part of the definition does not change places at that level, because that part pairs its own strokes later.

One stroke that does not fit its name proves nothing. A source can name a stroke loosely: AnimCJK calls the dot in 監 一. Such a stroke stays in its place. This rule has no tolerance. It compares the width of a stroke with its height.

### The meaning tree

The tree above is the **stroke index**. It finds the strokes of each part, and the app never shows it. Each breakdown file holds the **meaning tree** of its character instead (#610, #613). The rules are pure, in `meaningTree.js`.

A part splits only when its own character origin names its parts. So 照 splits into 灬 and 昭, 昭 into 日 and 召, and 召 into 口 and 刀. Every other part is an **atom**: 木 stays whole, with the story "A tree". The stroke match finds the strokes of each part of an origin in the stroke index. A side form matches its full form (亻 and 人).

These rules give the origin of a character:

- Wiktionary decides the type of an origin and gives its parts, from `components/source/wiktionary-glyphs.json`. Make Me a Hanzi gives an origin only when Wiktionary has no entry.
- A simplified form takes the origin of its traditional form. The note "Simplified from 鷄 (奚 → 又 and 鳥 → 鸟)" gives the replaced parts. A part that a mark replaced is an **empty part** (又 in 鸡).
- When Wiktionary gives more than one type, the character is contested. It does not split, unless its line in `origins.json` names the parts: `semantic` for a part that gives the meaning in every reading, and `disputed` for a part whose role the readings do not agree on (拋).
- A loan is an atom. Its story is its line in `components/loans.json`.
- A part of the origin that matches no strokes makes the character an atom. Its visible parts show with the role "shape".
- Strokes that the origin does not name form one **unexplained part**.

Each part has a **role** in its parent: `meaning`, `sound`, `shape`, `disputed`, `empty` or `unexplained`. A disputed part shows no label and no pinyin. A part with no label carries its ordinary label as `h`, the hint name. Only the gloss hint of a handwriting question reads it.

The files hold no Wiktionary text. The story of a character comes from `components/stories.json`, for every type of origin. With no line there, it comes from Make Me a Hanzi when its type agrees with Wiktionary. A meaning-and-sound character shows a story only from `stories.json`. A Claude Code session writes each line of `stories.json` in its own words from the Wiktionary glyph origin, as for `loans.json`. The build stops when a line of `stories.json` is in no meaning tree.

A node shows pinyin only when its character is a word, or when its role is sound. A word is a character with a one-character CC-CEDICT entry, and a sense that is more than a radical note. So a side form (氵 扌 辶) shows no pinyin.

A line of `stories.json`, `labels.json`, `origins.json` or `definitions.json` can carry a `reason`: `{ "story": "…", "reason": "…" }`. The build reads only the text. See `components/REVIEW.md` for each shape.

`components/origins.json` overrides the origin of a character that Wiktionary does not tag. It has the shape of a Make Me a Hanzi etymology, or `null` for no origin. A line with a reason gives no origin as `{ "type": "none", "reason": "…" }`. The build stops when an override names a character with no breakdown file.

The build writes `components/origin-gaps.md`. Each row is one gap, with the HSK characters that it touches, and the rows that touch the most characters come first. No gap stops the build. The gaps are:

- **no strokes**: a part of an origin matches no strokes.
- **too few strokes**: the parts of an origin hold too few of the strokes.
- **no parts**: Wiktionary gives a compound, but names its parts in words, not with "+".
- **sound far**: a sound part shares neither its initial nor its final with the character.
- **no story**: Wiktionary and Make Me a Hanzi do not agree on the type, and `stories.json` has no line. Add one.
- **simplification**: a "Simplified from" note does not parse.

In CI, the build prints only the count. `node migration/meaningTree.audit.js` checks the invariants of the built trees.

### The definitions file

`definitions.json` holds a list of acjk texts. A text for a top character counts the strokes in the order of Hanzi Writer. The file has three uses:

- A form that no source has. The 艮 of 即 has 5 strokes: `艮⿰⿰𫜹3𠄌1丶1`.
- A text of AnimCJK that is wrong or does not parse. `𧘇⿰⿱丿1𠄌1⿺丿1㇏1` replaces a text with no stroke counts.
- A top character that only Make Me a Hanzi has, when its entry names another form or has a piece with no name. `嘆⿰口3⿱廿4⿻口3夫4` replaces an entry that calls the right side 堇.

The build stops when a named part of 2 or more strokes has no definition. The message names the part as `top > part/strokes`, for example `朗 > 良/6`. To correct it, add the acjk text of that form to the file. The build also stops when the file holds a text that no breakdown uses.

### Labels

`labels` in the labels file gives the label of a part. `names` gives a label and pinyin to a part that has no entry of its own (㐫 in 脑). The tree also reads it for a form that a part is written for (𦎫 in 孰). An empty file is legal.

`shapes` in the labels file lists the parts that a source names only for their shape. Such a part shows its label and no pinyin. AnimCJK uses 丅 only for the shape of the top of 敢, 斤 and 華, so 丅 is "T shape", not "below", xià. A part in `shapes` has no meaning in any character, so do not add a part that has its meaning in other characters (扌, 厂).

A part with no entry in the labels file takes the first sense of its Make Me a Hanzi definition, then of its AnimCJK definition. The build prints each part character with no label from any source. It also prints the number of parts that still use this fallback label.

The labels file holds the learner label of the most frequent parts in HSK 1–7 (#531), and of every part of the HSK 1–3 trees of that time (#532). It also holds a label for each stroke and for the frequent forms that AnimCJK names. A side form takes its learner name (亻 is "person", not "man"). A character takes the sense that a learner needs inside other characters (凶 is "fierce", not "culprit").

`byForm` in the labels file gives a label for each form of a part with two origins: `"月": { "月": "moon", "⺼": "flesh", "肉": "flesh" }`. When the origin of the parent names one of these forms (semantic ⺼ in 肝), the part takes its label and its story, and `w` names the form. A shape part, or a part that no origin names, keeps its label from `labels` ("moon or flesh"). The build stops when a form of `byForm` is in no tree.

A part drawn as another form is the form that the origin names: 可 names 丂, and its strokes draw 丁. The part takes the label, the story and the type of 丂, `w` names it, and it shows no parts of 丁. Only a sound part shows pinyin, the sound of 丂. The part is a level of the review node of 丂. The build finds such a part only when it is the one part that is missing. When more parts changed, a line of `origins.json` names each drawn form: `{ "c": "木", "as": "圥" }` in 埶, or `"phonetic": { "c": "𦎫", "as": "享" }` in 孰.

A sound part can lose strokes: 余 has 6 of its 7 strokes in 茶. A text of the definitions file then groups the strokes that are left under the name of the part: `茶⿱艹3余⿱𠆢2朩4`. The part has the role sound, and `x` marks it. If the group splits only into shapes, it shows no parts. Name the group only when a source gives the sound part and each stroke of the group belongs to it. If the strokes are mixed with another part (尚), keep the shapes.

`inOrigin` in the labels file gives the label of a part in the origin of one parent: `"月": { "明": "moon", "肝": "flesh" }`. It comes before `labels`.

The build stops when the labels file gives a label, or a shape, to a part that is in no meaning tree. A label also counts when it keeps a group of the stroke index whole in a meaning tree. The build also stops when a label of `inOrigin` is in no tree.

### The Wiktionary comparison

A source can name a part wrongly, and the tree rules cannot find this error (#563). So the build compares the parts of each named part with the Wiktionary composition of that part. It does this at every level of each tree, and the top character is a named part too. In 續, it compares 續 = 糹 + 賣, then 賣 = 士 + 買, then 買 = 罒 + 貝. A piece with no name and a stroke are not compared. Wiktionary does not replace a source, because it has no stroke data, so the comparison cannot find a part with the right name and the wrong strokes.

The comparison uses these rules:

- The parts match when they match one alternative of the composition. A composition can give an alternative for each region: `⿱亽㇇(G) or ⿱亼㇇(HTJKV)`.
- A group of the composition is not a step, the same rule as the tree.
- The order of the parts does not count.
- A side form and its full form are the same part (亻 and 人). The forms of one part are in `SAME_PART` in `componentBreakdown.js`. Two characters that both stand alone are never the same part, so 月 and 肉, and 王 and 玉, stay apart.
- A `㇯` group takes one part away from another. It is one part with no name, and it matches no part.
- A part that one side splits matches when its own composition gives the parts of the other side. 劳 is 艹 + 冖 + 力 in the breakdown and `⿱𫇦力` in Wiktionary, and 𫇦 is `⿱艹冖`.

A local run writes the differences to `components/wiktionary-differences.md`. CI only prints their number. A difference does not stop the build.

The report gives one row for each split of a part, with the HSK characters that hold it. The rows in the most characters come first, because one correction fixes all of them. The report has two tables:

- **Parts**: the breakdown splits the part into other parts than Wiktionary. A wrong part name is in this table.
- **Strokes**: the breakdown splits the part into strokes. Such a split names no wrong part, and Wiktionary often writes the strokes as other forms (口 is 丨 𠃍 一, and `⿱冂一`).

For each row, correct `definitions.json`, or accept the source.

The breakdown files hold Wiktionary facts (types and parts), and no Wiktionary text. So their `LICENSE.txt` does not change. `ATTRIBUTION.txt` credits Wiktionary as a source.

### Output

The build writes these files to `web-client/public/breakdowns/`. They are build output, and git ignores them:

| File | Contents |
|---|---|
| `<code point>.json` | The breakdown of one character. `7919.json` holds 礙. |
| `ATTRIBUTION.txt` | The source of the files, the AnimCJK notice and the Make Me a Hanzi notice |
| `LICENSE.txt` | The licence of the files: LGPL 3.0, with the Unihan notice |
| `GPL.txt` | The GPL 3.0, which the LGPL adds to |

Each file is `{ c, p, k?, t? }`: the character, its parts, the type of its origin and its story. `p` is `null` for an atom. Each part is `{ c, s, l, y?, r?, k?, t?, w?, x?, p? }`. `c` is the character (`null` for a piece with no name), `s` the stroke indices in the top character, and `l` the label. `y` is the pinyin, `r` the role in the parent, `k` and `t` the type and the story of the part itself, and `p` the parts of the part. `w` names the older form that the part is written for (巳 for 己 in 改), and `x` marks a part that its parent draws with other strokes (才 in 在), or a sound part that lost strokes (余 in 茶). Two parts can share a stroke.

`k` is one of `pictographic`, `ideographic`, `pictophonetic`, `loan`, `contested` and `unclear`. The app shows each character of a story that is a part in the ink of that part.

### Review

The build prints these lists for a person to review:

- The number of top characters that each source defines.
- The pieces with no name that split into strokes.
- The number of parts that a top character draws in another stroke order.
- The number of AnimCJK texts in use with another operand count.

The build prints the counts of the review pass of the meaning trees: the reviewed, stale and unreviewed nodes. No count stops the build.

`node migration/review-breakdowns.js <characters> [output file]` writes a page that draws the breakdown of the characters. Each picture shows one part that splits, with its own parts in colors. The page reads the breakdown files of the last build, and the browser downloads the stroke outlines from the CDN.

### The review pass

Claude Code sessions review each node of the meaning trees one time (#618). `components/REVIEW.md` is the prompt of a session: the steps and the rubric. `node migration/review-meanings.js` writes the next batch, with the evidence and one picture of each node, to `components/scratch/`. `--done` records the verdicts in `components/reviews.json` and writes the page of the trees before and after the batch. The rules of the queue and the record are pure, in `meaningReview.js`.

`components/reviews.json` maps each node to the hash of its level, its verdict and the date. A change to the node changes its hash, and the node goes back to the queue.

`FINAL_GATE` in `build-dictionary.js` is `true` since #701. A story comes only from `stories.json`, and a node with no line there stops the build. A shape with no origin type needs no line. A node that no source settles has the line "Not explained: our sources do not settle how this was formed."

## Handwriting Template Build

`build:dict` writes `web-client/public/handwriting/templates.json`, the template file of the handwriting pad of Add Words (#476). The source is `components/source/stroke-medians.json`. A character that it does not have takes the medians of `components/source/animcjk-medians.json`: `fetch-animcjk.js` writes them from the AnimCJK graphics files, and takes the first of the traditional, simplified, Japanese and Korean sets that draws the character. The AnimCJK graphics are under the Arphic Public License too. The file holds each character that has a CC-CEDICT entry of its own, simplified and traditional, and the best HSK rank `q` of those entries. The points are bytes in a box of 256, with y down. `ATTRIBUTION.txt` and `LICENSE.txt` (the Arphic Public License) go beside the file.

The matcher of the app is our own code, in `web-client/src/utils/handwriting.ts`. HanziLookupJS is GPL v3, so the app does not use it.

## Reported Part Meanings

A learner can report a wrong part meaning from the line of a tapped part in the breakdown (#533). Each report goes to `users/{userId}/partReports/{reportId}`. The report holds the character, the parent, the part, the stroke indices of the part and the label that the line showed. The parent is the character directly above the part. The part and the label are null for a piece with no name of its own.

1. Run `node export-part-reports.js`. It writes `part-reports.csv`, with one row for each report. The rows of one part are together.
2. For a wrong label, set the label of the part in `labels` in `components/labels.json`. Many labels come from Make Me a Hanzi and are not in the file yet.
3. For a piece with no name of its own, add the piece to `pieces` in `components/labels.json`, under the parent. The `strokes` column finds the piece in `char`.
4. Run `npm run build:dict`.

The script needs `service-account.json`, the same as `export-review-log.js`. Git ignores the CSV file. The rows are pure, in `partReportCsv.js`.

## Reported Sentences

A learner can report a bad sentence from the sentence stages (#469). Each report goes to `users/{userId}/sentenceReports/{sentenceId}`. A learner can also report one option of the Comprehend tab (#601). This report has the stage `option` and goes to `users/{userId}/sentenceReports/{sentenceId}-{distractorId}`.

A Claude Code session handles the reports. `sentences/REPORTS.md` is the prompt and the procedure.

1. Run `node sentence-reports.js`. It writes the reports that `sentences/handled-reports.json` does not record to `sentences/scratch/report-batch.json`. A report comes back when a learner reports the sentence again after its triage.
2. The session gives each line an action: block the sentence, block the credit, block the option, fix the gloss, or keep.
3. Run `node sentence-reports.js --done`. It writes the blocks and the handled reports. A bad generated sentence leaves `sentences/generated.json`. Each word that the blocks leave short goes to `sentences/scratch/refill.json`, with 3 new rounds of the accept script.
4. The session writes the new sentences with `sentences/GENERATE.md`.
5. Run `node sentence-reports.js --check`. It fails while a word of the refill is short.
6. After a blocked option, run `node write-distractors.js`. Then run `npm run build:dict`.

The rules are pure, in `sentenceReports.js`. `node export-sentence-reports.js` still writes all the reports to `sentence-reports.csv`, the most reported first. Both scripts need `service-account.json`, the same as `export-review-log.js`. Git ignores the CSV file.

## Review Log Report

The review log report shows the calibration of FSRS and the results of the study design for one learner (#446). It reads the CSV file of `export-review-log.js` and writes one Markdown file. It reads no Firestore, so it can run again on an old export.

1. Run `node export-review-log.js --uid <userId>`.
2. Run `npm run build:dict`, if `functions/data/dictionary.json` does not exist. Without the dictionary, the report shows word ids.
3. Run `node review-report.js review-log-<userId>.csv`. It writes `review-log-<userId>.md`.
4. Read the report. Open one issue for each finding that needs a change.

The id of a `userWords` document is the id of its dictionary entry. `build:dict` gives the ids in the order of CC-CEDICT. Thus a new CC-CEDICT file can move the ids, and an old export then shows wrong words. The CSV file holds no characters, so the script cannot find this error.

The options are `--out <file>`, `--since YYYY-MM-DD`, `--until YYYY-MM-DD` and `--scheduler <name>`. The dates are UTC days, and both days are in the range. With no `--scheduler`, the report uses the scheduler of the newest row.

The report has eight sections: calibration, directions, answer modes, hints, reveals, fatigue and sibling directions, repeated errors, and leeches. A group with fewer than 20 reviews is in italics and has the mark "too few". The rules are pure, in `reviewReport.js`. Git ignores the report, because it holds typed answers.

## Checked Tatoeba Credits

A Claude Code session checks each shipped Tatoeba credit, and the developer reviews the flagged credits (#485). `sentences/CHECK.md` is the prompt and the procedure.

`node sentence-check.js` prints the number of credits that are not checked, and writes the next batch to `sentences/scratch/check-batch.json`. The credits inside a longer CC-CEDICT word come first. `--list` prints every credit that is not checked. `--done` adds the blocks of the batch to `sentences/blocked.json` and marks its credits in `sentences/checked.json`. Only this script reads `checked.json`. The rules are pure, in `sentenceCheck.js`.

## Generated Sentences

Claude Code writes the sentences for the HSK words that have fewer than 3 (#468). A developer starts the session. `sentences/GENERATE.md` is the prompt and the procedure.

| Script | What it does |
|---|---|
| `sentence-gaps.js` | Writes `sentences/scratch/gaps.json`: each HSK word with fewer than 3 sentences, with its HSK level, its length cap and the number that it needs. The words of the learners' word lists come first, then HSK 1–3, then the other HSK words. The script reads the learners' words from Firestore, and `--no-learners` skips the read |
| `sentence-accept.js <file>` | Grades the candidates in the file with the rules of the build. Adds the passes to `sentences/generated.json` and prints each reject with its reason |

Both scripts run the build in memory, so they use the same rules as `npm run build:dict`. Git ignores `sentences/scratch/`.

Each run of the accept script is one round for each word of its candidates. `generated.json` counts the failed rounds of each word. A word that is still short after 3 rounds is unfilled. The gaps script leaves it out, and `coverage.md` lists it. A second session gets only the words that are still short.
