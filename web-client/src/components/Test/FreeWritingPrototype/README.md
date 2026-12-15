# PROTOTYPE: free writing mode (#660)

Throwaway. A hidden route of the app, `/prototype/free-writing`, with no link.
It answers one question: does the order-free matcher of #660, with the top-8
rule and the stroke faults, give fair grades on real drawings?

It uses the app's modules: the templates of `handwritingService`, the gloss
hint of `breakdownService` and `charHint`, Hanzi Writer, the HSK 1-3 premade
lists and the study screen parts. The grade rules are in
`utils/freeWriting.prototype.ts`. Nothing is saved.

Run it:

```bash
npm run build:dict        # once: templates, breakdowns, premade lists
npm run dev:client        # then open http://localhost:3000/prototype/free-writing
```

Findings from the scripted cases of the issue:

- The issue cases (swap, remove, add, reverse a long stroke, another
  character) grade as specified.
- A dot measures 0.15-0.21 of the unit box, so the dot length must be near 0.3.
- A look-alike passes for its twin: 末 drawn for 未 ranks 2, 己 for 已 ranks 2,
  土 for 士 ranks 3. The top-8 rule cannot tell them apart. The Rules panel has
  an opt-in look-alike check (off by default) to try a fix.
- The order-free ranking takes 4-31 ms on a desktop.
