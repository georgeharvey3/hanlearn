// The section of one main feature: its glyph, its title and its live phone.
import React from 'react';
import Box from '@mui/material/Box';
import useMediaQuery from '@mui/material/useMediaQuery';

import { copy } from '../../../copy';
import { colors } from '../../../theme';
import DirectionList from './DirectionList';
import { Feature, sectionId } from './features';
import { easeInOut, useEntrance, useGutter, useStageScale } from './motion';
import { StrokeChar, useStrokeData } from './StrokeChar';

/** The height of a pinned section. What is over 100vh is how long it holds. */
const PINNED_HEIGHT = '125vh';

/**
 * The pin needs the two columns and a screen that is as tall as the phone. On
 * any other screen the section is as tall as its content and scrolls by.
 */
const PIN = '(min-width: 900px) and (min-height: 690px)';

/** Where the glyph is complete with no pin: its top this far down the screen. */
const TRACED_AT = 0.45;

const FeatureSection: React.FC<{ feature: Feature; reverse: boolean }> = ({
  feature: { id, Phone, bg },
  reverse,
}) => {
  const { phone, topBar } = useGutter();
  const pinned = useMediaQuery(PIN, { noSsr: true });
  const scale = useStageScale();
  const sectionRef = React.useRef<HTMLElement>(null);
  const glyphRef = React.useRef<HTMLDivElement>(null);
  const entrance = useEntrance(pinned ? sectionRef : glyphRef, topBar, pinned ? 0 : TRACED_AT);
  const { glyph, title, body } = copy.landing.sections[id];
  const [strokes] = useStrokeData([glyph]);
  const titleId = `${sectionId(id)}-title`;
  const textColumn = reverse ? 2 : 1;

  return (
    <Box
      component="section"
      ref={sectionRef}
      id={sectionId(id)}
      aria-labelledby={titleId}
      tabIndex={-1}
      sx={{
        height: pinned ? PINNED_HEIGHT : 'auto',
        bgcolor: bg,
        // The top bar covers the top of the page.
        scrollMarginTop: topBar,
        outline: 'none',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: 2,
          ...(pinned
            ? { position: 'sticky', top: topBar, height: `calc(100svh - ${topBar}px)` }
            : { py: { xs: 7, sm: 9 } }),
        }}
      >
        <Box
          sx={{
            display: 'grid',
            justifyItems: { xs: 'center', md: 'start' },
            alignItems: 'center',
            gridTemplateColumns: { xs: 'minmax(0, 340px)', md: '380px auto' },
            gridTemplateRows: { md: '1fr auto auto 1fr' },
            columnGap: 10,
            ...(reverse && { gridTemplateColumns: { xs: 'minmax(0, 340px)', md: 'auto 380px' } }),
          }}
          style={{ zoom: scale }}
        >
          <Box
            sx={{
              gridColumn: { md: textColumn },
              gridRow: { md: 2 },
              display: 'flex',
              flexDirection: 'column',
              alignItems: { xs: 'center', md: 'flex-start' },
              textAlign: { xs: 'center', md: 'left' },
              mb: { xs: 4, md: 0 },
            }}
          >
            <Box ref={glyphRef}>
              <StrokeChar
                char={glyph}
                data={strokes}
                id={sectionId(id)}
                size={phone ? 112 : 150}
                ink={colors.primaryLight}
                progress={easeInOut(entrance)}
              />
            </Box>
            <Box
              component="h2"
              id={titleId}
              sx={{
                m: 0,
                mt: { xs: 2, md: 3 },
                fontSize: { xs: 28, sm: 42 },
                lineHeight: 1.1,
                fontWeight: 700,
                color: colors.text,
              }}
            >
              {title}
            </Box>
            <Box sx={{ mt: 1, fontSize: { xs: 16, sm: 18 }, color: colors.textSecondary }}>
              {body}
            </Box>
          </Box>
          <Box
            sx={{
              gridColumn: { md: 3 - textColumn },
              gridRow: { md: '1 / -1' },
              // The room of the button that stands out under the phone.
              pb: '18px',
            }}
          >
            <Phone width={phone ? 280 : 310} />
          </Box>
          {id === 'test' && (
            <DirectionList
              sx={{
                gridColumn: { md: textColumn },
                gridRow: { md: 3 },
                width: '100%',
                maxWidth: { xs: 280, md: 'none' },
                mt: { xs: 4, md: 1.5 },
              }}
            />
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default FeatureSection;
