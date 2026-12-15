# PROTOTYPE: free writing mode (#660)

Throwaway. Not part of the app. It answers one question: does the order-free
matcher of #660, with the top-8 rule and the stroke faults, give fair grades
on real drawings?

Run it:

```bash
node web-client/src/components/Test/FreeWritingPrototype/build-data.cjs "$PWD" \
  web-client/src/components/Test/FreeWritingPrototype/data.js functions/data/dictionary.json
# then open index.html in a browser
```

`data.js` holds the handwriting templates (from the committed stroke medians)
and the first 600 HSK words. It is not committed.

Findings from the scripted cases of the issue:

- The issue cases (swap, remove, add, reverse long stroke, other character)
  grade as specified.
- A dot measures 0.15-0.21 of the unit box, so the dot length must be near 0.3.
- A look-alike passes for its twin: 末 drawn for 未 ranks 2, 己 for 已 ranks 2,
  土 for 士 ranks 3. The top-8 rule cannot tell them apart. The prototype has
  an opt-in look-alike check (off by default) to try a fix.
- The order-free ranking takes 4-31 ms on a desktop (Node, no eval).
