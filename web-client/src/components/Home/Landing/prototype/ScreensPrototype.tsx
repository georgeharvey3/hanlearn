// PROTOTYPE — throwaway. The landing page as the app's three main screens,
// each live and playable, then the ink painting finale.
// Three layouts on `/` (signed out), switchable via `?variant=`:
//   A  Stacked: one section per screen, phone and caption side by side.
//   B  Pinned: one phone stays on screen; the scroll (or a tab) swaps its screen.
//   C  Gallery: the three phones in one row, swipeable on a phone.
// `?variant=current` shows the landing page as it is today.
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
import { Ctas, FullBleed, LandingGlobals } from '../layout';
import { useGutter, useSectionProgress } from '../motion';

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

const usePhoneWidth = () => {
  const { phone } = useGutter();
  return phone ? 290 : 330;
};

// ---------------------------------------------------------------------------
// Captions.

const Glyph: React.FC<{ children: React.ReactNode; size?: number }> = ({ children, size = 96 }) => (
  <Box
    lang="zh"
    aria-hidden
    sx={{ fontFamily: fonts.hanzi, fontSize: size, lineHeight: 1, color: colors.primaryLight }}
  >
    {children}
  </Box>
);

const Caption: React.FC<{ i: number; align?: 'left' | 'center' }> = ({ i, align = 'left' }) => (
  <Box sx={{ maxWidth: 380, textAlign: { xs: 'center', md: align } }}>
    <Box
      sx={{
        display: 'flex',
        justifyContent: { xs: 'center', md: align === 'left' ? 'flex-start' : 'center' },
      }}
    >
      <Glyph>{text.items[i].glyph}</Glyph>
    </Box>
    <Box
      component="h2"
      sx={{ m: 0, mt: 2, fontSize: { xs: 28, sm: 40 }, fontWeight: 700, color: colors.text }}
    >
      {text.items[i].title}
    </Box>
    <Box sx={{ mt: 1, fontSize: { xs: 16, sm: 19 }, color: colors.textSecondary }}>
      {text.items[i].body}
    </Box>
  </Box>
);

const Intro: React.FC = () => (
  <Box sx={{ textAlign: 'center', px: 2, pt: { xs: 4, md: 8 }, pb: { xs: 2, md: 4 } }}>
    <Box
      component="h1"
      sx={{
        m: 0,
        fontSize: { xs: 34, sm: 56 },
        lineHeight: 1.05,
        fontWeight: 700,
        letterSpacing: '-0.02em',
        color: colors.text,
      }}
    >
      {copy.landing.headline}
    </Box>
    <Box sx={{ mt: 3 }}>
      <Ctas />
    </Box>
  </Box>
);

// ---------------------------------------------------------------------------
// A: stacked sections.

const VariantA: React.FC = () => {
  const w = usePhoneWidth();
  return (
    <>
      <Intro />
      {screens.map((Screen, i) => (
        <Box
          key={i}
          sx={{
            minHeight: '90vh',
            maxWidth: 1000,
            mx: 'auto',
            px: 2,
            py: { xs: 6, md: 8 },
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: { xs: 'column', md: i % 2 ? 'row-reverse' : 'row' },
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: { xs: 5, md: 8 },
          }}
        >
          <Caption i={i} />
          <Screen width={w} />
        </Box>
      ))}
    </>
  );
};

// ---------------------------------------------------------------------------
// B: one pinned phone; the scroll or a tab picks its screen.

const VariantB: React.FC = () => {
  const w = usePhoneWidth();
  const { topBar, phone } = useGutter();
  const { ref, progress } = useSectionProgress(topBar);
  const active = Math.min(2, Math.floor(progress * 3));
  const jump = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - topBar;
    const distance = el.offsetHeight - (window.innerHeight - topBar);
    window.scrollTo({ top: top + distance * ((i + 0.5) / 3), behavior: 'smooth' });
  };
  const Screen = screens[active];
  return (
    <>
      <Intro />
      <Box ref={ref} sx={{ height: '300vh', position: 'relative' }}>
        <Box
          sx={{
            position: 'sticky',
            top: topBar,
            height: `calc(100svh - ${topBar}px)`,
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: 'center',
            justifyContent: 'center',
            gap: { xs: 2, md: 8 },
            px: 2,
            boxSizing: 'border-box',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'row', md: 'column' },
              gap: { xs: 1, md: 3 },
              maxWidth: 380,
            }}
          >
            {text.items.map((item, i) => (
              <ButtonBase
                key={item.title}
                onClick={() => jump(i)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  textAlign: 'left',
                  justifyContent: 'flex-start',
                  opacity: i === active ? 1 : 0.4,
                  transition: 'opacity 300ms',
                  fontFamily: fonts.body,
                  p: { xs: 0.5, md: 0 },
                }}
              >
                <Glyph size={phone ? 32 : 56}>{item.glyph}</Glyph>
                <Box sx={{ display: { xs: 'none', md: 'block' } }}>
                  <Box sx={{ fontSize: 24, fontWeight: 700, color: colors.text }}>{item.title}</Box>
                  <Box sx={{ fontSize: 16, color: colors.textSecondary }}>{item.body}</Box>
                </Box>
              </ButtonBase>
            ))}
          </Box>
          <Box sx={{ zoom: phone ? 0.82 : 1 }}>
            <Screen key={active} width={w} />
          </Box>
          <Box sx={{ display: { xs: 'block', md: 'none' }, fontWeight: 700, fontSize: 18 }}>
            {text.items[active].title}
          </Box>
        </Box>
      </Box>
    </>
  );
};

// ---------------------------------------------------------------------------
// C: the three phones in one row.

const VariantC: React.FC = () => {
  const w = usePhoneWidth();
  return (
    <Box sx={{ pb: 8 }}>
      <Box sx={{ textAlign: 'center', px: 2, pt: { xs: 4, md: 8 } }}>
        <Box
          component="h1"
          sx={{ m: 0, fontSize: { xs: 34, sm: 56 }, fontWeight: 700, color: colors.text }}
        >
          {text.headline}
        </Box>
      </Box>
      <Box
        sx={{
          mt: { xs: 4, md: 6 },
          display: 'flex',
          gap: { xs: 3, md: 5 },
          justifyContent: { xs: 'flex-start', lg: 'center' },
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
          px: { xs: `calc(50vw - ${w / 2}px)`, lg: 4 },
          pb: 4,
        }}
      >
        {screens.map((Screen, i) => (
          <Box
            key={i}
            sx={{
              scrollSnapAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 3,
            }}
          >
            <Screen width={w} />
            <Box sx={{ mt: 2, textAlign: 'center', maxWidth: w }}>
              <Box sx={{ fontSize: 22, fontWeight: 700, color: colors.text }}>
                <Box
                  component="span"
                  lang="zh"
                  sx={{ fontFamily: fonts.hanzi, color: colors.primaryLight, mr: 1 }}
                >
                  {text.items[i].glyph}
                </Box>
                {text.items[i].title}
              </Box>
              <Box sx={{ mt: 0.5, fontSize: 15, color: colors.textSecondary }}>
                {text.items[i].body}
              </Box>
            </Box>
          </Box>
        ))}
      </Box>
      <Box sx={{ mt: 2 }}>
        <Ctas />
      </Box>
    </Box>
  );
};

// ---------------------------------------------------------------------------

export const prototypeVariants = [
  { key: 'A', name: 'Stacked' },
  { key: 'B', name: 'Pinned phone' },
  { key: 'C', name: 'Gallery' },
  { key: 'current', name: 'Today' },
];

const bodies: Record<string, React.FC> = { A: VariantA, B: VariantB, C: VariantC };

/** One variant, then the same painting finale as today. */
const ScreensPrototype: React.FC<{ variant: string; finale: React.ReactNode }> = ({
  variant,
  finale,
}) => {
  const { gutter } = useGutter();
  const Body = bodies[variant] ?? VariantA;
  return (
    <>
      <LandingGlobals />
      <FullBleed cancelTop bg={colors.paper}>
        <Body />
      </FullBleed>
      <FullBleed sx={{ mb: `-${gutter}px` }}>{finale}</FullBleed>
    </>
  );
};

export default ScreensPrototype;
