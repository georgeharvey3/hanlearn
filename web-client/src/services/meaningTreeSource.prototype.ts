/**
 * PROTOTYPE, throw away (#610). Whether this page reads the meaning tree
 * files in place of the breakdown files. Only /dev/breakdown turns it on. It
 * is a module of its own, so the tests that mock breakdownService still see it.
 */
let on = true;

export const readsMeaningTrees = () => on;

export const turnOnMeaningTrees = () => {
  const was = on;
  on = true;
  return !was;
};
