// The frame and the contract that the demo phones of the landing page share.
// A script plays the screen until the visitor taps the phone. The visitor then
// uses it, and can hand it back to its script.
import React from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';

import { copy } from '../../../copy';
import { colors, fonts } from '../../../theme';
import { StudyButton, hanziSx } from '../../Test/Study/parts';
import { useLandingActions } from './layout';
import { REDUCED_MOTION, prefersReducedMotion } from './motion';

/** Take an element out of the tab order, the accessibility tree and the pointer's reach. */
export const useInert = (ref: React.RefObject<HTMLElement | null>, inert: boolean) =>
  // React 18 has no `inert` prop.
  React.useLayoutEffect(() => {
    ref.current?.toggleAttribute('inert', inert);
  }, [ref, inert]);

/** The props of each demo phone. */
export interface DemoPhoneProps {
  width: number;
  /** A picture of the screen for the hero: no script, no takeover, one fixed state. */
  still?: boolean;
}

/** The share of a phone that must be on screen before its script starts. */
const START_RATIO = 0.4;

export const phoneHeight = (width: number) => Math.round(width * (width > 300 ? 1.85 : 2.05));

/**
 * Who has control of a demo phone. `onTakeOver` prepares the screen for the
 * visitor, and `onRestart` puts it back at the start of its script. A phone
 * that scrolls out of view restarts, so the visitor who comes back sees the
 * demo from the start.
 */
export const useDemo = ({
  still = false,
  onTakeOver,
  onRestart,
}: {
  still?: boolean;
  onTakeOver?: () => void;
  onRestart: () => void;
}) => {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [auto, setAuto] = React.useState(true);
  const [inView, setInView] = React.useState(false);
  // Whether the change of control must take the keyboard focus with it.
  const moveFocus = React.useRef(false);

  const restart = React.useRef(onRestart);
  React.useEffect(() => {
    restart.current = onRestart;
  });

  React.useEffect(() => {
    const el = rootRef.current;
    if (still || !el) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const { isIntersecting, intersectionRatio } = entries[entries.length - 1];
        if (!isIntersecting) {
          setInView(false);
          setAuto(true);
          restart.current();
        } else if (intersectionRatio >= START_RATIO) setInView(true);
      },
      { threshold: [0, START_RATIO] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [still]);

  const change = (toAuto: boolean) => {
    moveFocus.current = Boolean(rootRef.current?.contains(document.activeElement));
    setAuto(toAuto);
  };

  return {
    rootRef,
    moveFocus,
    still,
    /** The script has control. */
    auto,
    /** The script runs now. */
    playing: auto && inView && !still && !prefersReducedMotion(),
    takeOver: () => {
      change(false);
      onTakeOver?.();
    },
    release: () => {
      change(true);
      onRestart();
    },
  };
};

export type Demo = ReturnType<typeof useDemo>;

/**
 * Run a script while `playing`: `script` sets its steps with `at`, in
 * milliseconds from the start. It starts again when `deps` change.
 */
export const useScript = (
  playing: boolean,
  script: (at: (ms: number, step: () => void) => void) => void,
  deps: React.DependencyList,
) => {
  React.useEffect(() => {
    if (!playing) return undefined;
    const timers: ReturnType<typeof setTimeout>[] = [];
    script((ms, step) => timers.push(setTimeout(step, ms)));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, ...deps]);
};

/**
 * The phone round a demo screen. While the script has control, the screen is
 * inert and a click on the phone only takes over: a swipe gives no click, and
 * the click that takes over never reaches a control of the screen.
 */
const DemoPhone: React.FC<{ demo: Demo; width: number; children: React.ReactNode }> = ({
  demo,
  width,
  children,
}) => {
  const { rootRef, moveFocus, auto, still, takeOver } = demo;
  const screenRef = React.useRef<HTMLDivElement>(null);
  const pillRef = React.useRef<HTMLButtonElement>(null);
  const waiting = auto && !still;

  // First, because an inert screen takes no focus.
  useInert(screenRef, auto);
  React.useLayoutEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (auto ? pillRef : screenRef).current?.focus({ preventScroll: true });
  }, [auto, moveFocus]);

  return (
    <Box ref={rootRef} sx={{ position: 'relative', flexShrink: 0 }}>
      <Box
        onClickCapture={
          waiting
            ? (e: React.MouseEvent) => {
                e.preventDefault();
                e.stopPropagation();
                takeOver();
              }
            : undefined
        }
        sx={{
          width,
          height: phoneHeight(width),
          boxSizing: 'border-box',
          p: '10px',
          borderRadius: '44px',
          bgcolor: '#1d1a17',
          boxShadow: '0 40px 80px -30px rgba(43, 38, 34, 0.55), 0 0 0 1px rgba(0,0,0,0.4)',
          cursor: waiting ? 'pointer' : 'auto',
        }}
      >
        <Box
          ref={screenRef}
          tabIndex={-1}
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
            pt: '34px',
            pb: 2.5,
            boxSizing: 'border-box',
            textAlign: 'left',
            outline: 'none',
          }}
        >
          {/* The camera notch. */}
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
      {waiting && (
        <ButtonBase
          ref={pillRef}
          onClick={takeOver}
          sx={{
            position: 'absolute',
            left: '50%',
            bottom: -18,
            transform: 'translateX(-50%)',
            px: 2,
            height: 36,
            borderRadius: 1,
            bgcolor: colors.primaryLight,
            color: colors.white,
            fontFamily: fonts.body,
            fontSize: 14,
            fontWeight: 600,
            whiteSpace: 'nowrap',
            boxShadow: '0 8px 20px -8px rgba(184, 50, 63, 0.6)',
            '@keyframes nudge': {
              '0%, 100%': { transform: 'translateX(-50%) translateY(0)' },
              '50%': { transform: 'translateX(-50%) translateY(-4px)' },
            },
            animation: 'nudge 2.4s ease-in-out infinite',
            [REDUCED_MOTION]: { animation: 'none' },
          }}
        >
          {copy.landing.phone.takeOver}
        </ButtonBase>
      )}
    </Box>
  );
};

/** The last screen of a demo: the way to sign up, and the way to play again. */
export const DemoEnd: React.FC<{ children: React.ReactNode; onAgain: () => void }> = ({
  children,
  onAgain,
}) => {
  const { signUp } = useLandingActions();
  return (
    <Box
      sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        textAlign: 'center',
      }}
    >
      <Box lang="zh" sx={{ ...hanziSx(64), color: colors.primaryDark }}>
        {copy.landing.phone.doneMark}
      </Box>
      <Box sx={{ fontSize: 22, fontWeight: 700 }}>{copy.test.status.finished}</Box>
      <Box sx={{ fontSize: 15, color: colors.textSecondary }}>{children}</Box>
      <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 1, mt: 1 }}>
        <StudyButton variant="primary" onClick={signUp}>
          {copy.landing.startLearning}
        </StudyButton>
        <StudyButton onClick={onAgain}>{copy.landing.phone.again}</StudyButton>
      </Box>
    </Box>
  );
};

export default DemoPhone;
