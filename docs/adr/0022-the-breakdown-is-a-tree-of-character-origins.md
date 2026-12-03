# 22. The breakdown is a tree of character origins

- Status: accepted
- Date: 2026-12-03
- Issue: #610, #613

## Context

The component breakdown showed every split down to single strokes, with a
dictionary label on each piece. Most pieces below the first level were shapes,
and their labels gave false origins: 木 as "ten + person".

## Decision

The breakdown now shows only character origins. A part splits only when its own
character origin names its parts. Every other part is an atom, and the app shows
its story, not its strokes. Wiktionary decides the type of a character origin
over Make Me a Hanzi, because its glyph origins cite scholarship and Make Me a
Hanzi gives folk stories. The breakdown files hold Wiktionary facts and our own
words, not Wiktionary prose.

## Consequences

We considered memory aids (Heisig-style made-up names) and a shape-only tree.
We gave up depth and coverage for truth: more levels show "Not explained". The
full stroke tree stays inside the build as the stroke index.
