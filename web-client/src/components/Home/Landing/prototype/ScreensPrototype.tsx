// PROTOTYPE — throwaway. The landing page as the app's three main screens,
// each live and playable, then the ink painting finale.
// On `/` (signed out): `?variant=sections` shows it, `?variant=current` the
// landing page as it is today.
import React from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';

import { copy } from '../../../../copy';
import { colors, fonts } from '../../../../theme';
import { Word } from '../../../../types/models';
import CharacterPanel from '../../../Characters/CharacterPanel';
import ComprehendTask from '../../../Sentences/ComprehendTask';
import ComposeTask from '../../../Sentences/ComposeTask';
import HeroPhone from '../HeroPhone';
import { CELADON, FullBleed, LandingGlobals } from '../layout';
import { easeInOut, easeOut, span, useGutter, useSectionProgress, useStageScale } from '../motion';
import { CharStrokes, StrokeChar, useStrokeData } from '../StrokeChar';

const text = copy.landing.screens;

// Demo data: a learner's own word and the sentences the build gave it.
const demoWord: Word = {
  id: 31577,
  simp: '学习',
  trad: '學習',
  pinyin: 'xue2 xi2',
  meaning: 'to learn/to study',
};
const COMPREHEND_ID = '4c36a88b7e';
const COMPOSE_ID = 'b2f15be7a5';
const breakdownChars = ['明', '好', '想', '休', '语'];

const noop = () => undefined;

// ---------------------------------------------------------------------------
// The phone and the three screens in it.

const phoneHeight = (w: number) => Math.round(w * (w > 300 ? 1.85 : 2.05));

const PhoneFrame: React.FC<{ width: number; children: React.ReactNode }> = ({
  width,
  children,
}) => (
  <Box
    sx={{
      position: 'relative',
      flexShrink: 0,
      width,
      height: phoneHeight(width),
      boxSizing: 'border-box',
      p: '10px',
      borderRadius: '44px',
      bgcolor: '#1d1a17',
      boxShadow: '0 40px 80px -30px rgba(43, 38, 34, 0.55), 0 0 0 1px rgba(0,0,0,0.4)',
    }}
  >
    <Box
      sx={{
        position: 'relative',
        height: '100%',
        borderRadius: '34px',
        overflow: 'hidden',
        bgcolor: colors.paper,
        color: colors.text,
        fontFamily: fonts.body,
        display: 'flex',
        flexDirection: 'column',
        px: 2,
        pt: '44px',
        pb: 2,
        boxSizing: 'border-box',
        textAlign: 'left',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: 10,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 86,
          height: 24,
          borderRadius: 12,
          bgcolor: '#1d1a17',
        }}
      />
      {children}
    </Box>
  </Box>
);

const Chip: React.FC<{ on: boolean; onClick: () => void; children: React.ReactNode }> = ({
  on,
  onClick,
  children,
}) => (
  <ButtonBase
    onClick={onClick}
    sx={{
      height: 36,
      px: 1.5,
      borderRadius: '18px',
      border: `1px solid ${on ? colors.primaryDark : colors.borderStrong}`,
      bgcolor: on ? colors.primaryDark : colors.card,
      color: on ? colors.white : colors.text,
      fontFamily: fonts.body,
      fontSize: 14,
      fontWeight: 600,
    }}
  >
    {children}
  </ButtonBase>
);

const TestScreen: React.FC<{ width: number }> = ({ width }) => <HeroPhone width={width} />;

const BreakdownScreen: React.FC<{ width: number }> = ({ width }) => {
  const [char, setChar] = React.useState(breakdownChars[0]);
  return (
    <PhoneFrame width={width}>
      <Box sx={{ display: 'flex', gap: 0.75, justifyContent: 'center', flexWrap: 'wrap' }}>
        {breakdownChars.map((c) => (
          <Chip key={c} on={c === char} onClick={() => setChar(c)}>
            <Box component="span" lang="zh" sx={{ fontFamily: fonts.hanzi, fontSize: 18 }}>
              {c}
            </Box>
          </Chip>
        ))}
      </Box>
      <Box sx={{ flex: 1, overflowY: 'auto', mt: 2, mx: -2, px: 2 }}>
        <CharacterPanel key={char} char={char} />
      </Box>
    </PhoneFrame>
  );
};

const SentenceScreen: React.FC<{ width: number }> = ({ width }) => {
  const [tab, setTab] = React.useState<'comprehend' | 'compose'>('comprehend');
  const [round, setRound] = React.useState(0);
  const again = () => setRound((n) => n + 1);
  return (
    <PhoneFrame width={width}>
      <Box sx={{ display: 'flex', gap: 0.75, justifyContent: 'center', mb: 1 }}>
        <Chip on={tab === 'comprehend'} onClick={() => setTab('comprehend')}>
          {text.comprehend}
        </Chip>
        <Chip on={tab === 'compose'} onClick={() => setTab('compose')}>
          {text.compose}
        </Chip>
      </Box>
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
          // The tasks are built for a full screen: shrink them into the phone.
          zoom: 0.9,
        }}
      >
        {tab === 'comprehend' ? (
          <ComprehendTask
            key={`c${round}`}
            word={demoWord}
            sentenceId={COMPREHEND_ID}
            onCheck={noop}
            onNext={again}
            onSkip={noop}
          />
        ) : (
          <ComposeTask
            key={`w${round}`}
            word={demoWord}
            sentenceId={COMPOSE_ID}
            onCheck={noop}
            onNext={again}
            onSkip={noop}
          />
        )}
      </Box>
    </PhoneFrame>
  );
};

const screens: React.FC<{ width: number }>[] = [TestScreen, BreakdownScreen, SentenceScreen];

// ---------------------------------------------------------------------------
// One full-screen section for each screen, pinned while the scroll plays it,
// as the five-ways and features sections do today: its character is traced,
// its words come in, then the live phone rises into place and holds.

const TRACE = [0.0, 0.28] as const;
const WORDS_IN = [0.18, 0.34] as const;
const PHONE_IN = [0.3, 0.5] as const;

const sectionBg = [CELADON, colors.paper, CELADON];

const ScreenSection: React.FC<{ i: number; strokes: CharStrokes | null }> = ({ i, strokes }) => {
  const { phone, topBar } = useGutter();
  const scale = useStageScale();
  const { ref, progress: p } = useSectionProgress(topBar);
  const item = text.items[i];
  const Screen = screens[i];
  const wordsIn = easeOut(span(p, WORDS_IN[0], WORDS_IN[1]));
  const phoneIn = easeOut(span(p, PHONE_IN[0], PHONE_IN[1]));
  // Phone first on a phone; on a wide screen the phone alternates sides.
  const reverse = i % 2 === 1;

  return (
    <Box ref={ref} sx={{ height: '220vh', position: 'relative', bgcolor: sectionBg[i] }}>
      <Box
        sx={{
          position: 'sticky',
          top: topBar,
          height: `calc(100svh - ${topBar}px)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: 2,
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: reverse ? 'row-reverse' : 'row' },
            alignItems: 'center',
            justifyContent: 'center',
            gap: { xs: 2, md: 10 },
            width: { xs: '100%', md: 'auto' },
          }}
          style={{ zoom: scale }}
        >
          <Box
            sx={{
              width: { xs: 'min(100%, 340px)', md: 400 },
              display: 'flex',
              flexDirection: { xs: 'row', md: 'column' },
              alignItems: { xs: 'center', md: 'flex-start' },
              gap: { xs: 2, md: 3 },
              textAlign: 'left',
            }}
          >
            <StrokeChar
              char={item.glyph}
              data={strokes}
              id={`screen-${i}`}
              size={phone ? 64 : 180}
              ink={colors.primaryLight}
              progress={easeInOut(span(p, TRACE[0], TRACE[1]))}
            />
            <Box style={{ opacity: wordsIn, transform: `translateY(${(1 - wordsIn) * 10}px)` }}>
              <Box
                component="h2"
                sx={{
                  m: 0,
                  fontSize: { xs: 22, sm: 44 },
                  lineHeight: 1.1,
                  fontWeight: 700,
                  color: colors.text,
                }}
              >
                {item.title}
              </Box>
              <Box
                sx={{
                  mt: { xs: 0.5, sm: 1.5 },
                  fontSize: { xs: 15, sm: 18 },
                  color: colors.textSecondary,
                }}
              >
                {item.body}
              </Box>
            </Box>
          </Box>
          <Box
            sx={{ zoom: phone ? 0.78 : 1 }}
            style={{
              opacity: phoneIn,
              transform: `translateY(${(1 - phoneIn) * 80}px)`,
              pointerEvents: phoneIn > 0.5 ? 'auto' : 'none',
            }}
          >
            <Screen width={phone ? 290 : 330} />
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

// ---------------------------------------------------------------------------

export const prototypeVariants = [
  { key: 'sections', name: 'Screen sections' },
  { key: 'current', name: 'Today' },
];

/** The three screen sections, then the same painting finale as today. */
const ScreensPrototype: React.FC<{ finale: React.ReactNode }> = ({ finale }) => {
  const { gutter } = useGutter();
  const strokes = useStrokeData(text.items.map((item) => item.glyph));
  return (
    <>
      <LandingGlobals />
      {text.items.map((item, i) => (
        <FullBleed key={item.glyph} cancelTop={i === 0}>
          <ScreenSection i={i} strokes={strokes[i]} />
        </FullBleed>
      ))}
      <FullBleed sx={{ mb: `-${gutter}px` }}>{finale}</FullBleed>
    </>
  );
};

export default ScreensPrototype;
