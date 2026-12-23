// The sentence phone: the Comprehend and Compose tasks with one sentence
// each, built from the visual parts of the real tasks. It reads fixed data,
// so it needs no word, no sentence file and no setting.
import React from 'react';
import { Box } from '@mui/material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';

import { copy } from '../../../copy';
import { colors, fonts } from '../../../theme';
import {
  AttemptMark,
  alignAttempt,
  groupMarks,
  normalizeAnswer,
} from '../../../utils/answerCompare';
import { Highlight } from '../../Sentences/shared';
import { AttemptMarks, Options, tileRowSx, tileSx } from '../../Sentences/TaskParts';
import { Overline, StudyButton, StudyCard, hanziSx } from '../../Test/Study/parts';
import { composeDemo as compose, comprehendDemo as comprehend } from './demoData';
import { DemoChoice, DemoHeader } from './DemoHeader';
import DemoPhone, { DemoEnd, DemoPhoneProps, useDemo, useScript } from './DemoPhone';

type Tab = 'comprehend' | 'compose';
const TABS: Tab[] = ['comprehend', 'compose'];

/**
 * The marks of an answer, or null when it matches. The demo has one character
 * set, so it skips `checkAttempt`, which converts both texts.
 */
const checkTiles = (placed: number[]): AttemptMark[][] | null => {
  const normalize = (text: string) => normalizeAnswer(text, compose.chinese);
  const tiles = placed.map((i) => normalize(compose.tiles[i]));
  const reference = normalize(compose.chinese);
  const attempt = tiles.join('');
  if (attempt === reference) return null;
  return groupMarks(
    alignAttempt(attempt, reference),
    tiles.map((tile) => Array.from(tile).length),
  );
};

const pinyinSx = { m: 0, fontSize: 14, color: colors.textSecondary };

const SentencePhone: React.FC<DemoPhoneProps> = ({ width, still }) => {
  const [tab, setTab] = React.useState<Tab>('comprehend');
  const [picked, setPicked] = React.useState<string | null>(still ? comprehend.answer : null);
  /** The placed tiles, as indices into the tiles, in answer order. */
  const [placed, setPlaced] = React.useState<number[]>([]);
  const [marks, setMarks] = React.useState<AttemptMark[][] | null>(null);
  const [composed, setComposed] = React.useState(false);
  const [finished, setFinished] = React.useState(false);

  const start = (at: Tab) => {
    setTab(at);
    setPicked(null);
    setPlaced([]);
    setMarks(null);
    setComposed(false);
    setFinished(false);
  };
  const restart = () => start('comprehend');
  const demo = useDemo({ still, onTakeOver: () => start(tab), onRestart: restart });

  useScript(
    demo.playing,
    (at) => {
      if (tab === 'comprehend') {
        at(2200, () => setPicked(comprehend.answer));
        at(4800, () => setTab('compose'));
        return;
      }
      const { solution } = compose;
      solution.forEach((_, i) => at(1200 + i * 550, () => setPlaced(solution.slice(0, i + 1))));
      const builtAt = 1200 + solution.length * 550;
      at(builtAt + 400, () => setComposed(true));
      at(builtAt + 3000, restart);
    },
    [tab],
  );

  const done: Record<Tab, boolean> = { comprehend: picked !== null, compose: composed };

  const onContinue = () => {
    const other = tab === 'comprehend' ? 'compose' : 'comprehend';
    if (done[other]) setFinished(true);
    else setTab(other);
  };

  const onCheck = () => {
    const found = checkTiles(placed);
    setMarks(found);
    setComposed(found === null);
  };

  const comprehendTask = (
    <>
      <StudyCard sx={{ p: 1.5, gap: 0.5 }}>
        <Box component="p" lang="zh" sx={hanziSx(27, { m: 0, lineHeight: 1.5 })}>
          {comprehend.before}
          <Highlight>{comprehend.target}</Highlight>
          {comprehend.after}
        </Box>
        {picked !== null && (
          <Box component="p" lang="zh-Latn" sx={pinyinSx}>
            {comprehend.pinyin}
          </Box>
        )}
      </StudyCard>
      <Options
        options={comprehend.options}
        answer={comprehend.answer}
        picked={picked}
        onPick={(option) => picked === null && setPicked(option.id)}
        optionSx={{ px: 1.25, py: 1, fontSize: 14 }}
      />
    </>
  );

  const composeTask = (
    <>
      <StudyCard sx={{ p: 1.5 }}>
        <Box component="p" sx={{ m: 0, fontSize: 19, lineHeight: 1.4 }}>
          {compose.english}
        </Box>
      </StudyCard>
      {composed ? (
        <StudyCard sx={{ mt: 2, p: 1.5, gap: 0.5 }}>
          <Box component="p" lang="zh" sx={hanziSx(27, { m: 0, lineHeight: 1.5 })}>
            {compose.chinese}
          </Box>
          <Box component="p" lang="zh-Latn" sx={pinyinSx}>
            {compose.pinyin}
          </Box>
          <Box
            role="status"
            sx={{
              mt: 0.5,
              display: 'flex',
              alignItems: 'center',
              gap: 0.75,
              color: colors.success,
              fontSize: 15,
              fontWeight: 600,
            }}
          >
            <CheckRoundedIcon sx={{ fontSize: 18 }} />
            {copy.sentenceTabs.right}
          </Box>
        </StudyCard>
      ) : (
        <>
          {marks && (
            <Box sx={{ zoom: 0.8 }}>
              <AttemptMarks marks={marks} />
            </Box>
          )}
          <Overline sx={{ mt: 1.5 }}>{copy.sentence.yourAnswer}</Overline>
          <Box
            lang="zh"
            sx={{
              ...tileRowSx,
              mt: 0.5,
              minHeight: 58,
              boxSizing: 'border-box',
              p: 0.75,
              border: `1px solid ${colors.borderStrong}`,
              borderRadius: 1,
              bgcolor: colors.card,
            }}
          >
            {placed.map((index) => (
              <Box
                key={index}
                component="button"
                type="button"
                aria-label={copy.sentence.removeTile(compose.tiles[index])}
                onClick={() => setPlaced((prev) => prev.filter((i) => i !== index))}
                sx={tileSx}
              >
                {compose.tiles[index]}
              </Box>
            ))}
          </Box>
          <Box
            role="group"
            aria-label={copy.sentence.tilesLeft}
            lang="zh"
            sx={{ ...tileRowSx, mt: 1.5, justifyContent: 'center' }}
          >
            {compose.tiles.map((tile, index) =>
              placed.includes(index) ? null : (
                <Box
                  key={index}
                  component="button"
                  type="button"
                  onClick={() => setPlaced((prev) => [...prev, index])}
                  sx={tileSx}
                >
                  {tile}
                </Box>
              ),
            )}
          </Box>
        </>
      )}
    </>
  );

  return (
    <DemoPhone demo={demo} width={width}>
      {finished ? (
        <DemoEnd onAgain={restart}>{copy.landing.phone.doneSentences}</DemoEnd>
      ) : (
        <>
          <DemoHeader demo={demo}>
            {TABS.map((value) => (
              <DemoChoice
                key={value}
                on={value === tab}
                onClick={() => setTab(value)}
                sx={{ fontFamily: fonts.body }}
              >
                {copy.sentenceTabs[value]}
              </DemoChoice>
            ))}
          </DemoHeader>
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              pt: 0.5,
              pb: 1,
            }}
          >
            {tab === 'comprehend' ? comprehendTask : composeTask}
          </Box>
          {done[tab] ? (
            <StudyButton variant="primary" onClick={onContinue}>
              {copy.test.continue}
            </StudyButton>
          ) : (
            tab === 'compose' && (
              <StudyButton variant="primary" disabled={placed.length === 0} onClick={onCheck}>
                {copy.test.check}
              </StudyButton>
            )
          )}
        </>
      )}
    </DemoPhone>
  );
};

export default SentencePhone;
