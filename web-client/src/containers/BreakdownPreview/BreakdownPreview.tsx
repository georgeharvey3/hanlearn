import React, { useEffect, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import { Box, TextField } from '@mui/material';

import ComponentReview from '../../components/Test/ComponentReview/ComponentReview';
import { copy } from '../../copy';
import { readMeaningTrees } from '../../services/breakdownService';

/** PROTOTYPE (#610): the characters of the meaning tree walkthroughs. */
const START = '木好他照酒這鸡汉学德鳥来中謝礙';

/**
 * A page of the dev server only, at /dev/breakdown: the reveal after a miss
 * for any characters, with no study session (#530). The production build
 * leaves it out. It needs the files of `npm run build:dict` in
 * web-client/public/breakdowns/, and the glosses need the emulators.
 *
 * PROTOTYPE (meaning tree, #610): the page draws variant A (the part card)
 * from the meaning tree files of `node migration/meaningTree.prototype.js`.
 */
const BreakdownPreview: React.FC = () => {
  // Before the first fetch of a breakdown: this page reads the meaning trees.
  useState(() => readMeaningTrees());
  const [text, setText] = useState(START);
  const [open, setOpen] = useState(true);
  const history = useHistory();
  const location = useLocation();
  useEffect(() => {
    if (new URLSearchParams(location.search).get('variant') !== 'A') {
      history.replace({ ...location, search: 'variant=A' });
    }
  }, [history, location]);
  // The breakdown files cover the Basic Multilingual Plane, so a split on
  // UTF-16 units is enough.
  const chars = Array.from(new Set(text.split('').filter((char) => /[㐀-鿿]/.test(char))));

  return (
    <Box sx={{ maxWidth: 480, mx: 'auto', p: 2, textAlign: 'left' }}>
      <TextField
        fullWidth
        label={copy.test.characters}
        value={text}
        onChange={(event) => setText(event.target.value)}
        sx={{ mb: 2 }}
      />
      <ComponentReview
        chars={chars}
        charSet="trad"
        open={open}
        onToggle={() => setOpen((value) => !value)}
      />
    </Box>
  );
};

export default BreakdownPreview;
