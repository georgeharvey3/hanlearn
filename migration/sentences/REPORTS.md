# Triage the sentence reports

This file is the prompt for a Claude Code session that handles the learners'
reports of bad example sentences. A learner reports a sentence from the
Comprehend tab, the Compose tab or the word page (#469). A learner can also
report one option of the Comprehend tab (#601).

The triage ends only when each word that lost a sentence has 3 again. A
blocked sentence leaves its word short, and the session writes the new
sentence in the same pull request.

The triage writes these files:

- `blocked.json`: the blocked Tatoeba sentences and credits.
- `generated.json`: a bad generated sentence leaves it, and the new sentences
  join it.
- `blocked-distractors.json`: the blocked options of the Comprehend tab.
- `gloss-overrides.json`: a fixed gloss, which the session writes itself.
- `handled-reports.json`: each handled report, with its action, its reason
  and the time. Only the triage script reads it. A report comes back when a
  learner reports the sentence again after its triage.

## Start the session

1. Save the service account key of production as
   `migration/service-account.json`.
2. Run `node migration/sentence-reports.js` from the repository root.
3. Give Claude Code this file and `migration/sentences/scratch/report-batch.json`.
4. When the batch is done, run `node migration/sentence-reports.js --done`.
5. If the script wrote `sentences/scratch/refill.json`, write a new sentence
   for each word of it, with the rules of `GENERATE.md`. The refill file has
   the format of `gaps.json`.
6. Run `node migration/sentence-reports.js --check`. It fails while a word
   of the refill is short. Do step 5 again until it passes.
7. If the script asked for it, run `node migration/write-distractors.js`. It
   downloads a model, so it runs on a developer machine.
8. Run `npm run build:dict`.
9. Commit the changed files of `migration/sentences/`, with `coverage.md`.

The developer reviews each new block and each new sentence in the pull
request.

## The batch

Each line of `report-batch.json` is one reported sentence, or one reported
option.

| Field | Meaning |
|---|---|
| `sentenceId` | The id of the sentence: a hash of its text |
| `distractorId` | The id of the reported option, only on the report of an option |
| `word` | The word that the learner practised |
| `stages` | Where the learners reported it: `read`, `write` or `option` |
| `reports` | The number of learners who reported it |
| `source` | `tatoeba` or `generated` |
| `built` | Whether the build ships the sentence now |
| `words` | The HSK words that the build gives the sentence to |
| `simp`, `english` | The sentence and its English |
| `option` | The English of the reported option |

## Give each line an action

Add two fields to each line: `"action"` and `"reason"`. The reason is one
short sentence that gives the fault, or why there is none. Do not change the
other fields, and do not remove a line.

| Action | When |
|---|---|
| `sentence` | The sentence is bad for every word. A Tatoeba sentence is blocked, and a generated sentence leaves `generated.json`. |
| `credit` | A Tatoeba sentence is good, but bad for the reported word. |
| `option` | The reported option is also a true reading of the sentence. |
| `gloss` | The pinyin or the gloss of one segment is wrong. Fix it in `gloss-overrides.json` yourself. |
| `keep` | The report finds no fault. |

A line with `"built": false` needs no action. The sentence is gone, and the
script keeps the report.

## The faults

Use `sentence` when:

1. The English is wrong.
2. The English does not show a word of the Chinese, so the Compose tab asks
   for a word that nothing points to. For example, the English "publicly"
   for 揭示通衢 hides 通衢, a classical word for a main road.
3. The sentence holds a name that CC-CEDICT does not know.
4. The sentence is rude or sexual.
5. The sentence is a fragment, or it has no meaning without its context.

Use `credit` when the sentence does not really hold the word, or the gloss
gives the wrong sense of the word in this sentence. See `CHECK.md` for
examples.

Use `keep` when the sentence is only difficult. The grader of the build
controls the length and the HSK level. Read a report with care all the same:
a learner reports a sentence because something was wrong for them.
