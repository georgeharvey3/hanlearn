// The three phones of the hero, one for each main feature. They are pictures
// of the demo phones below, and a tap scrolls to the live one.
import React from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';

import { copy } from '../../../copy';
import { colors, fonts } from '../../../theme';
import { phoneHeight } from './DemoPhone';
import { Feature, features, sectionId } from './features';
import { REDUCED_MOTION, prefersReducedMotion } from './motion';

const WIDTH = 280;
/** The space under the front phone for the name of the feature. */
const LABEL = 52;
/** How far a side phone stands from the middle, on a phone and on a wide screen. */
const SPREAD = { xs: 120, md: 165 };
/** Half the width that a tilted side phone takes. */
const HALF = 184;

// The place of each phone: the Test phone in front, the others behind it.
const places: Record<Feature['id'], { side: -1 | 0 | 1; top: number; z: number }> = {
  test: { side: 0, top: 0, z: 2 },
  breakdown: { side: -1, top: 36, z: 1 },
  sentences: { side: 1, top: 36, z: 1 },
};
const TILT = 9;

const jumpTo = (id: Feature['id']) => {
  const section = document.getElementById(sectionId(id));
  section?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  // The keyboard and the screen reader go on from the section too.
  section?.focus({ preventScroll: true });
};

const FanPhone: React.FC<{ feature: Feature }> = ({ feature: { id, Phone } }) => {
  const { side, top, z } = places[id];
  const pictureRef = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    // React 18 has no `inert` prop.
    pictureRef.current?.toggleAttribute('inert', true);
  }, []);

  // Only this phone moves: up, and a little further out. The box that takes
  // the pointer stays in place, so the phone does not flicker at its edge.
  const raised = {
    '& .fan-picture': { transform: `translate(${side * 12}px, -8px)` },
    '& .fan-label': { opacity: 1, transform: 'none' },
  };

  return (
    <Box
      sx={{
        position: 'absolute',
        left: '50%',
        top,
        zIndex: z,
        width: WIDTH,
        height: phoneHeight(WIDTH) + LABEL,
        ml: `${-WIDTH / 2}px`,
        transform: {
          xs: `translateX(${side * SPREAD.xs}px) rotate(${side * TILT}deg)`,
          md: `translateX(${side * SPREAD.md}px) rotate(${side * TILT}deg)`,
        },
        '@keyframes fanIn': { from: { transform: 'none', opacity: side === 0 ? 1 : 0 } },
        animation: 'fanIn 700ms cubic-bezier(.2,.8,.2,1) 200ms backwards',
        '& .fan-picture': { transition: 'transform 250ms ease-out' },
        '& .fan-label': { transition: 'opacity 200ms, transform 200ms' },
        '@media (hover: hover)': { '&:hover': raised },
        '&:has(:focus-visible)': {
          ...raised,
          '& .fan-picture': {
            ...raised['& .fan-picture'],
            borderRadius: '44px',
            outline: `3px solid ${colors.primaryDark}`,
            outlineOffset: 3,
          },
        },
        [REDUCED_MOTION]: {
          animation: 'none',
          // The name still shows, and nothing moves.
          '& .fan-picture, &:hover .fan-picture, &:has(:focus-visible) .fan-picture': {
            transform: 'none',
            transition: 'none',
          },
          '& .fan-label': { transition: 'none', transform: 'none' },
        },
      }}
    >
      <Box ref={pictureRef} className="fan-picture" aria-hidden sx={{ height: phoneHeight(WIDTH) }}>
        <Phone width={WIDTH} still />
      </Box>
      <Box
        className="fan-label"
        aria-hidden
        sx={{
          width: 'fit-content',
          mt: 1.5,
          mx: 'auto',
          px: 2,
          py: 0.75,
          borderRadius: '18px',
          bgcolor: colors.primaryDark,
          color: colors.white,
          fontFamily: fonts.body,
          fontSize: 17,
          fontWeight: 600,
          whiteSpace: 'nowrap',
          opacity: 0,
          transform: 'translateY(-6px)',
        }}
      >
        {copy.landing.sections[id].title}
      </Box>
      <ButtonBase
        aria-label={copy.landing.sections[id].title}
        onClick={() => jumpTo(id)}
        disableRipple
        // The picture draws the focus ring, because it moves away from this box.
        sx={{
          position: 'absolute',
          inset: 0,
          borderRadius: '44px',
          '&:focus-visible': { outline: 'none' },
        }}
      />
    </Box>
  );
};

const PhoneFan: React.FC = () => (
  <Box
    sx={{
      position: 'relative',
      flexShrink: 0,
      width: { xs: 2 * (SPREAD.xs + HALF), md: 2 * (SPREAD.md + HALF) },
      height: phoneHeight(WIDTH) + LABEL,
      // The fan keeps its shape and scales to the room it has.
      zoom: 0.48,
      '@media (min-width: 360px)': { zoom: 0.54 },
      '@media (min-width: 390px)': { zoom: 0.6 },
      '@media (min-width: 600px)': { zoom: 0.8 },
      '@media (min-width: 900px)': { zoom: 0.62 },
      '@media (min-width: 1100px)': { zoom: 0.8 },
    }}
  >
    {features.map((feature) => (
      <FanPhone key={feature.id} feature={feature} />
    ))}
  </Box>
);

export default PhoneFan;
