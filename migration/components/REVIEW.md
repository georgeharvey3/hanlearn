# Review the meaning trees

This file is the prompt for a Claude Code session that reviews one batch of
nodes of the meaning trees (#618). It holds the steps and the rubric. Read it
all before the first node.

A **node** is one character of a meaning tree, at its own level: its type, its
parts with their roles and strokes, its label, its pinyin and its story. Each
node gets one review, because one character holds one node in every tree. A
**review** is one verdict on one node, with the hash of the node. A later
change to the node makes the review stale, and the node goes back to the
queue. The **reach** of a node is the number of HSK characters whose meaning
tree holds it.

The pass makes no API call. All work runs in Claude Code sessions.

## Start the session

1. Run `node migration/review-meanings.js` from the repository root. For the
   pilot batch, run `node migration/review-meanings.js --limit 30`.
2. Read `migration/components/scratch/review-batch.json` and the pictures in
   `migration/components/scratch/pictures/`.
3. Review each node of the batch with the rubric below.
4. Write the verdict of each node in its `verdict` field.
5. Run `npm run build:dict`.
6. Run `node migration/review-meanings.js --done`. The script records the
   verdicts in `reviews.json` and writes
   `migration/components/scratch/review-page.html`.
7. Publish the page as an artifact.
8. Open one pull request for the batch. Link the page in the body.

If `--done` gives problems, correct them and run it again. It records nothing
while one problem stays.

If a file of the part reports exists at `migration/part-reports.csv`, the
script reads it. `--reports <file.csv>` reads another file. `--chars <characters>` gives a
batch of these nodes only: use it to review the flagged nodes of a pattern
again after its build correction. Make the file with
`node migration/export-part-reports.js`.

## The queue

The script gives the nodes in this order:

1. The nodes of open part reports. A report is open when no review of the
   current node is on or after the date of the report.
2. The other nodes with no review or with a stale review, in bands of reach
   (1, 2-3, 4-7, 8-15 and more). The band with the most reach comes first.
3. In each band, the nodes with a row in `origin-gaps.md` come first.

A flagged node does not come back until its hash changes.

## The batch

Each line of `review-batch.json` is one node.

| Field | Meaning |
|---|---|
| `verdict` | Your verdict: `ok`, `changed` or `flagged`. The script writes `null` |
| `c`, `reach` | The character of the node, and its reach |
| `levels` | Each distinct level of the node, as the learner sees it. `k` type, `t` story, `l` label, `y` pinyin, `p` parts. The strokes of a part count from the start of the node |
| `wiktionary` | The Wiktionary glyph origin, or `null` |
| `makeMeAHanzi` | The Make Me a Hanzi entry, or `null`. It is evidence only |
| `animcjk` | The AnimCJK split of each set |
| `gaps` | The rows of `origin-gaps.md` for this node |
| `reports` | The open part reports of this node |
| `examples` | 3 HSK characters that hold the node |
| `pictures` | One picture for each level. The parts have the inks of `partInk`. Black strokes are in no part. Pale strokes are outside the node |

Do not change the other fields. Do not remove a line.

## The verdicts

- `ok`: the node is correct as it is. A node with this verdict needs a line in
  `stories.json` already.
- `changed`: you changed a committed file, and the node is now correct.
- `flagged`: you have a doubt about the origin and no source, or you cannot
  find a sourced part in the picture. Add an entry to
  `breakdown-issues.md` and change nothing. The node stays unreviewed: the
  record keeps the flag, and the node does not come back until its hash
  changes.

## The rubric

### Sources

1. Read the evidence of the batch. Do not use your recall for an origin.
2. Wiktionary decides the type and the parts of an origin. This keeps ADR 0022.
3. To override Wiktionary, you need a named scholarly source that the
   maintainer can fetch. Add the override to `origins.json`. Its `reason`
   quotes the source and gives its URL.
   When Wiktionary has no text, the Shuowen is such a source. Quote its line
   and its URL, for example `https://www.shuowen.org/view/6728` for 惟. The
   repository `shuowenjiezi/shuowen` on GitHub holds the text of each entry
   in `data/<number>.json`.
4. If you have a doubt and no source, flag the node.
5. If the origin is contested, keep "Not explained". The story names each
   theory in 15 words or fewer and takes no side (#610, #629).
   When Wiktionary tags an entry as a meaning compound and a sound compound,
   the build cannot see the dispute. Add a `contested` line to `origins.json`.
   Its `semantic` names a part that gives the meaning in every reading, and its
   `disputed` names each other part. Two stroke groups that only together give
   the sound are one part (𡯄 in 拋), not two sounds.

### Changed forms

6. A part that survives only in a changed form (止 in 辶, 生 in 青) is an atom.
   Its story gives the old form: "From 辵: a foot 止 on a road 彳."
   The same holds for a node with a named part that is not drawn (唐, 夜):
   the build keeps it whole, and its strokes show as shapes. Accept it with a
   story that tells the old form, and that says what each drawn shape was:
   "From 歬: a foot 止, now 䒑, on a boat 舟, now 月; a knife 刂 added later."
   The learner sees the shapes, not the old parts, so a story that names
   only the old parts does not explain the picture. The build fails on a
   reviewed node whose story names a part that is not drawn and leaves a
   shape unnamed (`unmappedShapes`). The node itself and the form that the
   story comes from ("Simplified from 見") do not count. If a shape holds the
   strokes of two old parts (刖 for 月 and 刂), correct the split in
   `definitions.json` (rule 18).

   An origin needs a source. The match of a sourced part to its strokes does
   not: it is your visual judgement. If the source names a part (局: 尸 + 句),
   open the picture and find the strokes that draw it (𠃌 and 口 are 句 with
   one stroke less). Then write the split in `definitions.json`
   (`局⿸尸3句4`, and `句⿹𠃌1口3` for the changed form), or name the shapes
   in the story. Start the reason with the quote of the source, and call the
   match "Our reading of the strokes". Do not flag a node only because no
   source describes its strokes. Flag it only when you looked at the picture
   and cannot find the part. If you cannot open the picture, stop the review.

### Stories

7. Every node gets one line in `stories.json`, in your own words. A shape
   with no origin type is the only exception (rule 16). Make Me a
   Hanzi is evidence only. Do not copy its text or the text of Wiktionary.
8. A story is one sentence of 15 words or fewer, in plain English. The limit
   is provisional: the pilot batch tests it.
9. Each part that a story names shows its character: "Water 氵 for a river".
10. Use the template of the type of the node:

| Type | The story tells | Example |
|---|---|---|
| Picture | What the shape shows | A tree: trunk, branches and roots. |
| Meaning compound | How the parts make the meaning | |
| Meaning and sound | Why the meaning part fits. The sound only when the link is not clear | Water 氵 for a river; 可 gave the old sound. |
| Simplified | What the simplification replaced | Simplified from 鷄; 又 replaces 奚. |
| Loan | The picture, then the borrowing | |
| Changed form | What the shape was | From 辵: a foot 止 on a road 彳. |

11. If Wiktionary is silent on a detail, and Make Me a Hanzi gives a
    concrete image that does not contradict Wiktionary, the story can keep
    the image in your own words. The reason says so. The pilot dropped the
    potter's wheel of 土, and the maintainer objected.
    If Wiktionary gives no parts at all, the meaning part and the sound part
    of Make Me a Hanzi are enough for a story (抖: 扌 and 斗). The reason names
    Make Me a Hanzi as the only source.
12. If a sound part sounds far from its character, and the source gives its
    role, keep the role. The story tells the old sound.

### Labels

13. A label gives the meaning of the part as a component, in one to three
    words: 氵 "water", 辶 "walk". 了 is not "done".
14. If a form has two origins, give each origin a label in `byForm` of
    `labels.json`. The build gives a part the label of the form that the
    origin of its parent names: 月 is "moon" in 明 and "flesh" ⺼ in 肝. A
    named form (⺼) is a node of its own, with its own story line.
15. If no source names the origin in a tree, the part keeps a label that
    names both ("hill or town"). Its story tells both origins in 15 words or
    fewer. Use `inOrigin` only to correct one parent.

### Pinyin

16. The build gives the pinyin. A node shows pinyin only when it is a
    character that is a word, or when its role is sound. A side form (氵 扌 辶)
    and a shape that is not a character show no pinyin. A part with the role
    shape or empty shows no label and no pinyin, even when a character names
    its strokes (友 in 爰). Do not flag a node for the label or the pinyin of
    such a part: the build correction removes them (#629). A shape with no
    origin type (乛 䒑) gets no line in `stories.json`: the story of its
    parent says what the shape was (rule 6). A shape never opens into its own
    parts, and shows no story of a compound: 幸 in 執 is handcuffs, so its own
    origin 犬 + 羊 is no part of that tree. When the source says what each
    drawn part was, do not leave a shape: give the parts in `origins.json`,
    with `as` for the drawn form (埶: 木, now 圥).

### Strokes

17. Read each picture. Make sure that each part has the strokes of its name.
    A wrong stroke under a right name (酉, 丅) passes the Wiktionary check, so
    the picture is the only check.
18. Correct a wrong stroke assignment in `definitions.json`.

### Repeated faults

19. If a second node has the same cause as an earlier node, stop. Add the
    cause to the section "Patterns" of `breakdown-issues.md`, with both nodes.
    Make no more overrides for that cause.
20. Flag the nodes of a pattern. The build correction is its own pull request.
    The hash sends the nodes that it changes back to the queue.
21. A pattern whose status in `breakdown-issues.md` says "one node at a time"
    gets no build correction. Correct each of its nodes with one line in
    `origins.json` or `labels.json` (`inOrigin` or `labels`). The line quotes
    its source in the `reason`.

## Reasons

Each new or changed line of `stories.json`, `labels.json`, `origins.json` and
`definitions.json` carries a `reason`. The diff is the review. Use these
shapes:

| File | A line with a reason |
|---|---|
| `stories.json` | `"木": { "story": "A tree: trunk, branches and roots.", "reason": "…" }` |
| `labels.json` `labels` | `"氵": { "label": "water", "reason": "…" }` |
| `labels.json` `byForm` | `"月": { "⺼": { "label": "flesh", "reason": "…" } }` |
| `labels.json` `inOrigin` | `"月": { "肝": { "label": "flesh", "reason": "…" } }` |
| `origins.json` | `"了": { "type": "pictographic", "hint": "…", "reason": "…" }`. For no origin: `{ "type": "none", "reason": "…" }` |
| `origins.json`, a part drawn as another form | `"埶": { "type": "ideographic", "parts": [{ "c": "木", "as": "圥" }, "土", { "c": "丮", "as": "丸" }], "reason": "…" }` |
| `origins.json`, a meaning or sound part drawn as another form | `"孰": { "type": "pictophonetic", "semantic": { "c": "丮", "as": "丸" }, "phonetic": { "c": "𦎫", "as": "享" }, "reason": "…" }` |
| `origins.json`, a disputed origin | `"拋": { "type": "contested", "semantic": "扌", "disputed": "𡯄", "reason": "…" }` |
| `definitions.json` | `{ "text": "酉⿻兀:1日:2兀:2日:2", "reason": "…" }` |
| `definitions.json`, no group names | `{ "text": "前⿱䒑3⿰月4刂2", "groups": false, "reason": "…" }`. The build then names no group of the line: ⿰月刂 stays 月 and 刂, not 刖 |

The build reads only the text. A line with no reason stays legal: the lines
before the pass have none.

## The pull request of a batch

- Open one pull request for each batch.
- Commit `reviews.json` and the changed files. Do not commit `scratch/`.
- Link the page of `--done` in the body. The page shows each changed node
  before and after, and 10 random nodes with the verdict `ok`.
- In the body, list 20 random nodes of the batch, each with a link to a word
  page that holds it: on staging (before) and on the preview of the pull
  request (after). The maintainer checks only these 20 nodes, in the app.

## The pilot

The first batch is the 30 nodes with the most reach. The maintainer reviews
each node on the page. Each correction of the maintainer becomes a rule of
this file before batch 2. Batches after the pilot have 500 nodes. A session
can split a batch between reviewers that write no committed file, then apply
their changes in one place.

## The story check

Batches 7, 8 and 9 did not open the pictures, and their template stories
took the meaning word from earlier stories (#698). Run
`node migration/check-stories.js --date 2026-12-18` to list the accepted
nodes of that date that need a second look:

- strokes: the nodes whose AnimCJK split and Make Me a Hanzi split disagree
  (rule 17);
- meaning: the template stories whose meaning word is not in the Wiktionary
  gloss of the semantic part, or whose line glosses no part.

Record the verdict of each listed node in `story-checks.json`: `corrected`,
`kept` or `flagged`, with a reason. A corrected or flagged node goes through
`review-meanings.js --chars` and `--done` again. The check is done when the
script lists no pending node.

## The final gate

`FINAL_GATE` is `true` in `build-dictionary.js` since #701. A story comes
only from `stories.json`, with no fallback to Make Me a Hanzi. A node with no
line in `stories.json` fails the build. A shape with no origin type (rule 16)
is the only exception.

A flag is not a result. Before the pass ends, each flagged node gets a second
look. A label, a pinyin or a split that is wrong is a correction to make, not
a reason to say that the origin is unknown.

A node takes the line of an unsolved node only when no committed source gives
its origin, and its verdict stays `flagged`:

`"宏": { "story": "Not explained: our sources do not settle how this was formed.", "reason": "…" }`

The reason gives the doubt of the flag. A later source that settles the node
replaces the line with a real story, and the verdict becomes `changed`.

`build:dict` fails when a node has this line though Wiktionary names its parts
or says that it is a picture or a sign. The line is false there: give the node
a real story. If the source
itself doubts the origin, tell each reading in the story (rule 5). If that
does not fit, add `"disputed"` to the line, with the quote of the doubt.
