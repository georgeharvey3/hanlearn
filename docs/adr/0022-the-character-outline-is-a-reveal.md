# 22. The character outline is a reveal

- Status: accepted
- Date: 2026-12-04
- Issue: #631
- Related: [0018-a-hint-caps-the-grade.md](0018-a-hint-caps-the-grade.md),
  [0012-components-after-a-missed-character.md](0012-components-after-a-missed-character.md)
- Supersedes: in part, the character hint and the rule "a hint has no second
  step" of [0018-a-hint-caps-the-grade.md](0018-a-hint-caps-the-grade.md)

## Context

ADR 0018 made the stroke outline the hint of a character answer, and capped it
at `lapse`. The outline shows every stroke. A learner who recalls nothing can
flash it, trace the character, and get a `lapse`. Thus a `CM` question grades
`fail` only after "I don't know".

The stroke check has the same weakness. It highlights a stroke after 5 misses
on it, and a learner can get every stroke this way.

## Decision

On a `CM` question, the outline that the learner asks for is a reveal. It
grades the character `fail`.

The hint of a `CM` question is the gloss hint: the labels of the top-level
parts of the character, in stroke order. It caps the character at `lapse`.

The Hint button of a `CM` question has two steps for each character: the gloss
hint, then the outline. A character with no parts starts at the outline. The
button label shows the next step, so the learner knows the cost first.

The other directions keep one hint with one step.

## Consequences

More `CM` questions grade `fail` and come back the next day. The FSRS memory
state does not change, because `lapse` and `fail` both send Again.

The review log changes to version 3, with `outline` and `strokeHints`. The
calibration report can then tell a `fail` from the outline, from the stroke
highlight and from "I don't know".

A character outside HSK has no breakdown file. Its first press is the outline.
