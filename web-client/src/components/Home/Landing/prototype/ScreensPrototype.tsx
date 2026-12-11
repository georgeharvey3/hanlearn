// PROTOTYPE — throwaway. The landing page as the app's three main screens,
// each live and playable, then the ink painting finale.
// On `/` (signed out), `?variant=` picks the hero visual: `fan` (three
// phones fanned out) or `progress` (one phone with the level bars).
// `?variant=current` shows the landing page as it is today.
import React from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';

import { copy } from '../../../../copy';
import { colors, fonts, levelInk, partInk } from '../../../../theme';
import { BANK_LABELS } from '../../../../utils/scheduling';
import { Word } from '../../../../types/models';
import CharacterPanel from '../../../Characters/CharacterPanel';
import ComprehendTask from '../../../Sentences/ComprehendTask';
import ComposeTask from '../../../Sentences/ComposeTask';
import HeroPhone from '../HeroPhone';
import { CELADON, FullBleed, LandingGlobals } from '../layout';
import { easeInOut, span, useGutter, useSectionProgress, useStageScale } from '../motion';
import ProductHero from '../ProductHero';
import { Direction, steps } from '../FiveWays';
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
// as the five-ways and features sections do today. The scroll traces only the
// character; the phone is live from the start and plays on its own clock.

/**
 * How far a section has come up into view: 0 when its top meets the bottom
 * of the screen, 1 when its top meets the top bar and it fills the screen.
 */
const useEntrance = (ref: React.RefObject<HTMLDivElement | null>, topBar: number) => {
  const [t, setT] = React.useState(0);
  React.useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      const h = window.innerHeight;
      setT(Math.min(1, Math.max(0, (h - top) / (h - topBar))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, topBar]);
  return t;
};

// The trace starts once the glyph is a little way onto the screen.
const TRACE = [0.15, 1] as const;

const sectionBg = [CELADON, colors.paper, CELADON];

const ScreenSection: React.FC<{ i: number; strokes: CharStrokes | null }> = ({ i, strokes }) => {
  const { phone, topBar } = useGutter();
  const scale = useStageScale();
  const { ref } = useSectionProgress(topBar);
  const p = useEntrance(ref, topBar);
  const item = text.items[i];
  const Screen = screens[i];
  // Phone first on a phone; on a wide screen the phone alternates sides.
  const reverse = i % 2 === 1;

  return (
    <Box
      ref={ref}
      id={`screen-${i}`}
      sx={{ height: '160vh', position: 'relative', bgcolor: sectionBg[i] }}
    >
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
            <Box>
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
              {i === 0 && <DirectionList />}
            </Box>
          </Box>
          <Box sx={{ zoom: phone ? (i === 0 ? 0.68 : 0.78) : 1 }}>
            <Screen width={phone ? 290 : 330} />
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

// ---------------------------------------------------------------------------
// The five directions, next to the Test phone.

const DirectionList: React.FC = () => {
  const { phone } = useGutter();
  return (
    <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0, mt: { xs: 1, md: 3 } }}>
      {steps.map((s, i) => (
        <Box
          component="li"
          key={s.label}
          sx={{
            py: { xs: 0.25, sm: 1 },
            borderBottom: i < steps.length - 1 ? `1px solid ${colors.divider}` : 'none',
          }}
        >
          <Box sx={{ fontSize: { xs: 13, sm: 17 }, fontWeight: 600, color: colors.text }}>
            {s.label}
          </Box>
          {!phone && (
            <Box sx={{ fontSize: 13, color: colors.textSecondary }}>
              <Direction q={s.q} a={s.a} />
            </Box>
          )}
        </Box>
      ))}
    </Box>
  );
};

// ---------------------------------------------------------------------------
// Hero visual 1: three phones fanned out, one per section. Pictures, not
// demos: a tap scrolls to the live one.

const MiniPhone: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <PhoneFrame width={230}>
    <Box sx={{ pointerEvents: 'none', display: 'flex', flexDirection: 'column', gap: 1.25 }}>
      {children}
    </Box>
  </PhoneFrame>
);

const MiniCard: React.FC<{ children: React.ReactNode; sx?: object }> = ({ children, sx }) => (
  <Box
    sx={{
      bgcolor: colors.card,
      border: `1px solid ${colors.divider}`,
      borderRadius: 1,
      p: 1.5,
      textAlign: 'center',
      ...sx,
    }}
  >
    {children}
  </Box>
);

const hanzi = (size: number) => ({ fontFamily: fonts.hanzi, fontSize: size, lineHeight: 1.1 });

const MiniTest: React.FC = () => (
  <MiniPhone>
    <Box sx={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em' }}>
      {text.items[0].title.toUpperCase()}
    </Box>
    <Box sx={{ height: 3, bgcolor: colors.divider, borderRadius: 2 }}>
      <Box sx={{ width: '33%', height: '100%', bgcolor: colors.primaryDark, borderRadius: 2 }} />
    </Box>
    <Box sx={{ mt: 2, fontSize: 12, textAlign: 'center', color: colors.textSecondary }}>
      {copy.test.promptBefore}
      <Box component="span" sx={{ color: colors.primaryLight, fontWeight: 600 }}>
        {copy.landing.phone.category.flash}
      </Box>
      {copy.test.promptFor}
    </Box>
    <MiniCard sx={{ py: 3 }}>
      <Box lang="zh" sx={hanzi(48)}>
        学习
      </Box>
    </MiniCard>
    <Box sx={{ flex: 1, minHeight: 90 }} />
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0.75 }}>
      {[copy.test.gradeFail, copy.test.gradeLapse, copy.test.gradePass].map((g) => (
        <MiniCard key={g} sx={{ p: 0.75, fontSize: 12, fontWeight: 600 }}>
          {g}
        </MiniCard>
      ))}
    </Box>
  </MiniPhone>
);

const MiniBreakdown: React.FC = () => (
  <MiniPhone>
    <Box lang="zh" sx={{ ...hanzi(110), textAlign: 'center', mt: 3 }}>
      <Box component="span" sx={{ color: partInk[0] }}>
        日
      </Box>
      <Box component="span" sx={{ color: partInk[1] }}>
        月
      </Box>
    </Box>
    <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, mt: 1 }}>
      {[
        ['日', 'sun', partInk[0]],
        ['月', 'moon', partInk[1]],
      ].map(([c, m, ink]) => (
        <Box key={c} sx={{ textAlign: 'center' }}>
          <MiniCard sx={{ p: 0.5, width: 34, color: ink }}>
            <Box lang="zh" sx={hanzi(22)}>
              {c}
            </Box>
          </MiniCard>
          <Box sx={{ fontSize: 11, color: colors.textSecondary, mt: 0.25 }}>{m}</Box>
        </Box>
      ))}
    </Box>
    <Box sx={{ mt: 1.5, fontSize: 11, color: colors.textSecondary }}>
      The sun 日 rising while the moon 月 is still up: dawn.
    </Box>
  </MiniPhone>
);

const MiniSentence: React.FC = () => (
  <MiniPhone>
    <MiniCard sx={{ mt: 2, py: 2.5 }}>
      <Box lang="zh" sx={hanzi(22)}>
        他也
        <Box component="span" sx={{ color: colors.primaryLight }}>
          学习
        </Box>
        汉语。
      </Box>
    </MiniCard>
    {[
      'He knows Chinese kung fu.',
      'He studies Chinese as well.',
      'He writes Chinese characters very well.',
    ].map((o, i) => (
      <MiniCard
        key={o}
        sx={{
          p: 1,
          fontSize: 11,
          textAlign: 'left',
          ...(i === 1 && { borderColor: colors.success, bgcolor: colors.successSurface }),
        }}
      >
        {o}
      </MiniCard>
    ))}
  </MiniPhone>
);

const FanVisual: React.FC = () => {
  const { phone } = useGutter();
  // The phone under the pointer, or null. Hovering the fan spreads it; the
  // hovered phone lifts and straightens a little, the others dim. No phone
  // changes its place in the stack.
  const [hover, setHover] = React.useState<number | null>(null);
  const jump = (i: number) =>
    document.getElementById(`screen-${i}`)?.scrollIntoView({ behavior: 'smooth' });
  // Back to front: breakdown left, sentences right, test in front.
  const fan = [
    { i: 1, El: MiniBreakdown, x: -140, r: -9, z: 1 },
    { i: 2, El: MiniSentence, x: 140, r: 9, z: 1 },
    { i: 0, El: MiniTest, x: 0, r: 0, z: 2 },
  ];
  const open = hover !== null;
  return (
    <Box
      onMouseLeave={() => setHover(null)}
      sx={{
        position: 'relative',
        width: 470,
        height: phoneHeight(230) + 70,
        flexShrink: 0,
        zoom: phone ? 0.72 : 1,
      }}
    >
      {fan.map(({ i, El, x, r, z }) => {
        const on = hover === i;
        const spread = open ? 1.18 : 1;
        const tilt = on ? r * 0.4 : open ? r * 1.25 : r;
        const lift = on ? -18 : 0;
        return (
          <ButtonBase
            key={i}
            onClick={() => jump(i)}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            aria-label={text.items[i].title}
            sx={{
              position: 'absolute',
              left: '50%',
              top: z === 2 ? 0 : 30,
              zIndex: z,
              borderRadius: '44px',
              flexDirection: 'column',
              transition: 'transform 350ms cubic-bezier(.2,.8,.2,1), filter 250ms',
              '@keyframes fanIn': {
                from: { transform: 'translateX(-50%) rotate(0deg)', opacity: z === 2 ? 1 : 0 },
              },
              animation: 'fanIn 700ms cubic-bezier(.2,.8,.2,1) 200ms backwards',
            }}
            style={{
              transform: `translateX(calc(-50% + ${x * spread}px)) translateY(${lift}px) rotate(${tilt}deg)`,
              filter: open && !on ? 'saturate(0.6) brightness(0.96)' : 'none',
            }}
          >
            <El />
            <Box
              sx={{
                mt: 1.5,
                px: 1.5,
                py: 0.5,
                borderRadius: '14px',
                bgcolor: colors.primaryDark,
                color: colors.white,
                fontFamily: fonts.body,
                fontSize: 13,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                transition: 'opacity 200ms, transform 200ms',
              }}
              style={{ opacity: on ? 1 : 0, transform: `translateY(${on ? 0 : -6}px)` }}
            >
              {text.items[i].title}
            </Box>
          </ButtonBase>
        );
      })}
    </Box>
  );
};

// ---------------------------------------------------------------------------
// Hero visual 2: one phone with the learner's words climbing the levels.

const levelCounts = [18, 34, 52, 41, 27];

const ProgressVisual: React.FC = () => {
  const { phone } = useGutter();
  const [grown, setGrown] = React.useState(false);
  React.useEffect(() => {
    const t = setTimeout(() => setGrown(true), 300);
    return () => clearTimeout(t);
  }, []);
  const max = Math.max(...levelCounts);
  const total = levelCounts.reduce((a, b) => a + b, 0);
  return (
    <PhoneFrame width={phone ? 280 : 310}>
      <Box sx={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', mt: 1 }}>
        {text.progressTitle.toUpperCase()}
      </Box>
      <Box sx={{ mt: 0.5, fontSize: 32, fontWeight: 700 }}>{text.words(total)}</Box>
      <Box sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 1.75 }}>
        {[5, 4, 3, 2, 1].map((level) => {
          const n = levelCounts[level - 1];
          return (
            <Box key={level}>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  color: colors.textSecondary,
                  mb: 0.5,
                }}
              >
                <span>{BANK_LABELS[level]}</span>
                <span>{n}</span>
              </Box>
              <Box sx={{ height: 12, borderRadius: 6, bgcolor: colors.skeleton }}>
                <Box
                  sx={{
                    height: '100%',
                    borderRadius: 6,
                    bgcolor: levelInk[level - 1],
                    transition: `width 900ms cubic-bezier(.2,.8,.2,1) ${(5 - level) * 90}ms`,
                  }}
                  style={{ width: grown ? `${(n / max) * 100}%` : '0%' }}
                />
              </Box>
            </Box>
          );
        })}
      </Box>
      <Box sx={{ flex: 1 }} />
      <Box
        sx={{
          p: 1.5,
          borderRadius: 1,
          bgcolor: colors.successSurface,
          color: colors.primaryDark,
          fontWeight: 600,
          textAlign: 'center',
        }}
      >
        {text.dueTomorrow(12)}
      </Box>
    </PhoneFrame>
  );
};

// ---------------------------------------------------------------------------

export const prototypeVariants = [
  { key: 'fan', name: 'Hero: fanned phones' },
  { key: 'progress', name: 'Hero: progress phone' },
  { key: 'current', name: 'Today' },
];

const heroVisual: Record<string, React.FC> = { fan: FanVisual, progress: ProgressVisual };

/** The hero with a new visual, the three screen sections, then today's finale. */
const ScreensPrototype: React.FC<{ variant: string; finale: React.ReactNode }> = ({
  variant,
  finale,
}) => {
  const { gutter } = useGutter();
  const strokes = useStrokeData(text.items.map((item) => item.glyph));
  const Visual = heroVisual[variant] ?? FanVisual;
  return (
    <>
      <LandingGlobals />
      <ProductHero visual={<Visual />} />
      {text.items.map((item, i) => (
        <FullBleed key={item.glyph}>
          <ScreenSection i={i} strokes={strokes[i]} />
        </FullBleed>
      ))}
      <FullBleed sx={{ mb: `-${gutter}px` }}>{finale}</FullBleed>
    </>
  );
};

export default ScreensPrototype;
