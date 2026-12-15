/**
 * PROTOTYPE (#660), throwaway: the free writing mode of a `CM` question, on a
 * route of its own (/prototype/free-writing). Not linked from the app.
 *
 * The learner draws each character of the word in its own box, with no
 * feedback. Done on the last box opens one result screen, graded by the
 * order-free matcher of utils/freeWriting.prototype.ts. Nothing is saved.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, ButtonBase, CircularProgress } from '@mui/material';

import { colors, fonts } from '../../../theme';
import { copy } from '../../../copy';
import { DirectionResult, Word } from '../../../types/models';
import { loadTemplates } from '../../../services/handwritingService';
import { loadCatalogue, loadPremadeEntries } from '../../../services/premadeListService';
import { breakdownOf } from '../../../services/breakdownService';
import { loadCharData } from '../../../utils/charDataLoader';
import { formatPinyin } from '../../../utils/pinyinMarks';
import { PreparedTemplate, Point, Stroke } from '../../../utils/handwriting';
import {
  CharGrade,
  RULES,
  StrokeFault,
  encodeStrokes,
  gradeDrawing,
} from '../../../utils/freeWriting.prototype';
import { glossText, worseGrade } from '../charHint';
import { WRITER_SIZE } from '../handwriting';
import StudyScreen, { StudyBody } from '../Study/StudyScreen';
import { PillToggle, Prompt, StatusLine, StudyButton, StudyCard, hanziSx } from '../Study/parts';

const INK_WIDTH = 6;
const RESULT_SIZE = 140;

const FAULT_TEXT: Record<StrokeFault, string> = {
  order: 'Stroke order',
  direction: 'Stroke direction',
  missing: 'Missing stroke',
  extra: 'Extra stroke',
  unrecognised: 'Not recognised',
  lookalike: 'Looks like another character',
};

interface CharState {
  char: string;
  strokes: Stroke[];
  /** The gloss hint showed: caps the character at `lapse`. */
  glosses: boolean;
  glossText: string | null | undefined;
  /** The outline showed: a reveal, `fail`. */
  outline: boolean;
  grade: CharGrade | null;
  overridden: boolean;
}

interface Question {
  word: Word;
  chars: CharState[];
  box: number;
  dontKnow: boolean;
  finished: boolean;
}

type CharSet = 'simp' | 'trad';

/** The character set of the app's test: the same setting, read only. */
const savedCharSet = (): CharSet => (localStorage.getItem('charSet') as CharSet) || 'trad';

const newQuestion = (word: Word, charSet: CharSet): Question => ({
  word,
  chars: Array.from(word[charSet]).map((char) => ({
    char,
    strokes: [],
    glosses: false,
    glossText: undefined,
    outline: false,
    grade: null,
    overridden: false,
  })),
  box: 0,
  dontKnow: false,
  finished: false,
});

/** The cap of the aids of one character. */
const capOf = (c: CharState, dontKnow: boolean): DirectionResult =>
  dontKnow || c.outline ? 'fail' : c.glosses ? 'lapse' : 'pass';

const finalOf = (c: CharState, dontKnow: boolean): DirectionResult => {
  const cap = capOf(c, dontKnow);
  if (c.overridden || !c.grade) return cap;
  return worseGrade(c.grade.matcherGrade, cap);
};

const SEVERITY: Record<DirectionResult, number> = { pass: 0, lapse: 1, fail: 2 };

const canCountAsKnown = (c: CharState, dontKnow: boolean): boolean => {
  const cap = capOf(c, dontKnow);
  return (
    !c.overridden && cap !== 'fail' && !!c.grade && SEVERITY[c.grade.matcherGrade] > SEVERITY[cap]
  );
};

/* ---------- drawing helpers ---------- */

function paint(
  canvas: HTMLCanvasElement | null,
  strokes: Stroke[],
  opts: { scale?: number; color?: (i: number) => string; width?: number } = {},
) {
  if (!canvas) return;
  const ratio = window.devicePixelRatio || 1;
  const w = canvas.clientWidth * ratio;
  const h = canvas.clientHeight * ratio;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const k = opts.scale ?? 1;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = opts.width ?? INK_WIDTH;
  strokes.forEach((stroke, i) => {
    if (stroke.length === 0) return;
    ctx.strokeStyle = opts.color ? opts.color(i) : colors.text;
    ctx.beginPath();
    stroke.forEach(([x, y], p) => (p === 0 ? ctx.moveTo(x * k, y * k) : ctx.lineTo(x * k, y * k)));
    if (stroke.length === 1) ctx.lineTo(stroke[0][0] * k + 0.1, stroke[0][1] * k);
    ctx.stroke();
  });
}

/** The guides of a handwriting box: a cross through the middle. */
const GridGuides: React.FC = () => (
  <>
    <Box
      aria-hidden="true"
      sx={{
        position: 'absolute',
        left: '50%',
        top: 0,
        bottom: 0,
        borderLeft: `1px dashed ${colors.gridLine}`,
      }}
    />
    <Box
      aria-hidden="true"
      sx={{
        position: 'absolute',
        top: '50%',
        left: 0,
        right: 0,
        borderTop: `1px dashed ${colors.gridLine}`,
      }}
    />
  </>
);

const gridBoxSx = (side: number) => ({
  position: 'relative' as const,
  width: side,
  height: side,
  boxSizing: 'border-box' as const,
  bgcolor: colors.card,
  border: `2px solid ${colors.primaryLight}`,
  borderRadius: '2px',
  overflow: 'hidden',
  flex: 'none',
});

/** The stroke data of Hanzi Writer, for the true character and the outline. */
interface CharData {
  strokes: string[];
}

const charDataCache = new Map<string, Promise<CharData>>();
const charDataOf = (char: string): Promise<CharData> => {
  let p = charDataCache.get(char);
  if (!p) {
    p = new Promise((resolve, reject) => loadCharData(char, (d) => resolve(d as CharData), reject));
    charDataCache.set(char, p);
  }
  return p;
};

const useCharData = (char: string): CharData | null => {
  const [data, setData] = useState<CharData | null>(null);
  useEffect(() => {
    let live = true;
    setData(null);
    charDataOf(char).then(
      (d) => live && setData(d),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [char]);
  return data;
};

/** The character in the Hanzi Writer glyph, each stroke in its own colour. */
const Glyph: React.FC<{ char: string; size: number; color: (i: number) => string }> = ({
  char,
  size,
  color,
}) => {
  const data = useCharData(char);
  if (!data) return <Box sx={{ width: size, height: size }} />;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      style={{ position: 'absolute', inset: 0 }}
    >
      <g transform="translate(0, 900) scale(1, -1)">
        {data.strokes.map((d, i) => (
          <path key={i} d={d} fill={color(i)} />
        ))}
      </g>
    </svg>
  );
};

/* ---------- the drawing box ---------- */

const DrawBox: React.FC<{
  strokes: Stroke[];
  outline: string | null;
  onChange: (next: Stroke[]) => void;
}> = ({ strokes, outline, onChange }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<{ id: number; stroke: Stroke } | null>(null);
  const redraw = useCallback(
    (done: Stroke[]) =>
      paint(canvasRef.current, drawing.current ? [...done, drawing.current.stroke] : done),
    [],
  );
  useEffect(() => redraw(strokes), [strokes, redraw]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const stop = (e: TouchEvent) => e.preventDefault();
    canvas.addEventListener('touchstart', stop, { passive: false });
    return () => canvas.removeEventListener('touchstart', stop);
  }, []);
  const pointOf = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  return (
    <Box sx={{ ...gridBoxSx(WRITER_SIZE + 4), mx: 'auto', mt: 1.5 }}>
      <GridGuides />
      {outline && <Glyph char={outline} size={WRITER_SIZE} color={() => colors.divider} />}
      <canvas
        ref={canvasRef}
        aria-label={copy.test.drawArea}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          touchAction: 'none',
        }}
        onPointerDown={(e) => {
          e.preventDefault();
          if (drawing.current) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          drawing.current = { id: e.pointerId, stroke: [pointOf(e)] };
          redraw(strokes);
        }}
        onPointerMove={(e) => {
          if (drawing.current?.id !== e.pointerId) return;
          drawing.current.stroke.push(pointOf(e));
          redraw(strokes);
        }}
        onPointerUp={(e) => {
          if (drawing.current?.id !== e.pointerId) return;
          const stroke = drawing.current.stroke;
          drawing.current = null;
          onChange([...strokes, stroke]);
        }}
        onPointerCancel={(e) => {
          if (drawing.current?.id !== e.pointerId) return;
          drawing.current = null;
          redraw(strokes);
        }}
      />
    </Box>
  );
};

const Steps: React.FC<{ count: number; index: number; filled: boolean[] }> = ({
  count,
  index,
  filled,
}) => (
  <Box sx={{ mt: 1.75, display: 'flex', justifyContent: 'center', gap: 1 }}>
    {Array.from({ length: count }, (_, i) => (
      <Box
        key={i}
        sx={{
          width: 30,
          height: 30,
          boxSizing: 'border-box',
          borderRadius: '3px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 13,
          fontWeight: 600,
          border: `1px solid ${i === index ? colors.primaryDark : colors.borderStrong}`,
          bgcolor: filled[i] ? colors.successSurface : colors.card,
          color: i === index ? colors.primaryDark : colors.textSecondary,
        }}
      >
        {i + 1}
      </Box>
    ))}
  </Box>
);

/* ---------- the result of one character ---------- */

const gradeChip = (g: DirectionResult) => {
  const sx = {
    pass: { bgcolor: colors.successSurface, color: colors.success },
    lapse: { bgcolor: colors.warningSurface, color: colors.warningText },
    fail: { bgcolor: colors.errorSurface, color: colors.primaryLight },
  }[g];
  return (
    <Box
      component="span"
      sx={{ ...sx, px: 1.25, py: 0.25, borderRadius: '999px', fontWeight: 600, fontSize: 14 }}
    >
      {g}
    </Box>
  );
};

const InkView: React.FC<{ strokes: Stroke[]; grade: CharGrade }> = ({ strokes, grade }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const kept = useMemo(() => strokes.filter((s) => s.length > 0), [strokes]);
  const k = RESULT_SIZE / WRITER_SIZE;
  useEffect(() => {
    paint(ref.current, kept, {
      scale: k,
      width: 4,
      color: (i) => (grade.drawnFaults[i] ? colors.primaryLight : colors.text),
    });
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    kept.forEach((stroke, i) => {
      const f = grade.drawnFaults[i];
      if (!f) return;
      if (f.includes('direction') && stroke.length > 1) {
        const [x1, y1] = stroke[stroke.length - 2];
        const [x2, y2] = stroke[stroke.length - 1];
        const a = Math.atan2(y2 - y1, x2 - x1);
        const X = x2 * k;
        const Y = y2 * k;
        ctx.fillStyle = colors.primaryLight;
        ctx.beginPath();
        ctx.moveTo(X, Y);
        ctx.lineTo(X - 9 * Math.cos(a - 0.5), Y - 9 * Math.sin(a - 0.5));
        ctx.lineTo(X - 9 * Math.cos(a + 0.5), Y - 9 * Math.sin(a + 0.5));
        ctx.fill();
      }
      if (f.includes('order')) {
        const [x, y] = stroke[0];
        ctx.fillStyle = colors.white;
        ctx.strokeStyle = colors.primaryLight;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x * k, y * k, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = colors.primaryLight;
        ctx.font = `bold 11px ${fonts.body}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(grade.truePlace[i]), x * k, y * k + 0.5);
      }
    });
  }, [kept, grade, k]);
  return (
    <Box sx={gridBoxSx(RESULT_SIZE + 4)}>
      <GridGuides />
      <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
    </Box>
  );
};

/** The true character: missing strokes in the accent; a tap plays its stroke order. */
const TrueView: React.FC<{ char: string; grade: CharGrade }> = ({ char, grade }) => {
  const [animating, setAnimating] = useState(false);
  const target = useRef<HTMLDivElement>(null);
  const play = () => {
    if (!target.current || animating) return;
    setAnimating(true);
    target.current.innerHTML = '';
    const writer = window.HanziWriter.create(target.current, char, {
      width: RESULT_SIZE,
      height: RESULT_SIZE,
      padding: 0,
      showOutline: true,
      showCharacter: false,
      strokeAnimationSpeed: 1.5,
      delayBetweenStrokes: 150,
      strokeColor: colors.text,
      outlineColor: colors.divider,
      charDataLoader: loadCharData,
    });
    writer.animateCharacter().then(() =>
      setTimeout(() => {
        if (target.current) target.current.innerHTML = '';
        setAnimating(false);
      }, 600),
    );
  };
  return (
    <ButtonBase onClick={play} aria-label="Play the stroke order" sx={gridBoxSx(RESULT_SIZE + 4)}>
      <GridGuides />
      {!animating && (
        <Glyph
          char={char}
          size={RESULT_SIZE}
          color={(i) => (grade.targetFaults[i] ? colors.primaryLight : colors.text)}
        />
      )}
      <Box ref={target} sx={{ position: 'absolute', inset: 0 }} />
    </ButtonBase>
  );
};

const Details: React.FC<{ summary: string; children: React.ReactNode }> = ({
  summary,
  children,
}) => (
  <Box
    component="details"
    sx={{
      mt: 1.5,
      textAlign: 'left',
      fontSize: 13,
      border: `1px solid ${colors.divider}`,
      borderRadius: 1,
      px: 1.25,
      py: 0.75,
      bgcolor: colors.card,
      '& summary': { cursor: 'pointer', fontWeight: 600 },
      '& table': { borderCollapse: 'collapse', mt: 0.75 },
      '& td, & th': { borderBottom: `1px solid ${colors.divider}`, px: 0.75, textAlign: 'left' },
    }}
  >
    <summary>{summary}</summary>
    {children}
  </Box>
);

const MatcherState: React.FC<{ c: CharState }> = ({ c }) => {
  const g = c.grade!;
  return (
    <Details summary="Matcher state">
      <Box sx={{ mt: 0.5 }}>
        rank {g.rank ?? '–'} · distance {g.distance?.toFixed(3) ?? '–'} · recognised{' '}
        {g.recognised ? 'yes' : 'no'} (top {RULES.recognisedTop}) · {g.ms.toFixed(0)} ms
      </Box>
      <Box sx={{ ...hanziSx(24), mt: 0.75, letterSpacing: 6 }}>
        {g.top.map((t) => (
          <Box
            component="span"
            key={t.char}
            title={t.distance.toFixed(3)}
            sx={t.char === c.char ? { color: colors.primaryDark, textDecoration: 'underline' } : {}}
          >
            {t.char}
          </Box>
        ))}
      </Box>
      <Box sx={{ color: colors.textSecondary, fontSize: 12 }}>
        {g.top.map((t) => `${t.char} ${t.distance.toFixed(3)}`).join(' · ')}
      </Box>
      {g.allPairs.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>drawn</th>
              <th>target</th>
              <th>cost</th>
              <th>reversed</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {g.allPairs.map((p) => (
              <tr key={p.drawn}>
                <td>{p.drawn + 1}</td>
                <td>{p.target + 1}</td>
                <td>{p.cost.toFixed(3)}</td>
                <td>{p.reversed ? 'yes' : ''}</td>
                <td>{p.cost <= 0.45 ? 'pair' : 'no pair'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Details>
  );
};

/* ---------- test drawings ---------- */

/** The template strokes of a character, in the box: the drawing of a perfect writer. */
const templateStrokes = (t: PreparedTemplate): Stroke[] => {
  const out: Stroke[] = [];
  const side = WRITER_SIZE * 0.8;
  const off = WRITER_SIZE * 0.1;
  for (let s = 0; s < t.strokeCount; s++) {
    const stroke: Stroke = [];
    for (let p = 0; p < 8; p++) {
      const o = (s * 8 + p) * 2;
      stroke.push([
        t.points[o] * side + off + Math.random() - 0.5,
        t.points[o + 1] * side + off + Math.random() - 0.5,
      ]);
    }
    out.push(stroke);
  }
  return out;
};

const lengthOf = (s: Stroke) =>
  s.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0);

/* ---------- the screen ---------- */

const FreeWritingPrototype: React.FC = () => {
  const [templates, setTemplates] = useState<PreparedTemplate[] | null>(null);
  const [words, setWords] = useState<Word[]>([]);
  const [q, setQ] = useState<Question | null>(null);
  const [showPinyin, setShowPinyin] = useState(false);
  const [typed, setTyped] = useState('');
  const [charSet, setCharSet] = useState<CharSet>(savedCharSet);
  const [other, setOther] = useState('');
  const [, bump] = useState(0);

  useEffect(() => {
    loadTemplates().then(setTemplates, (e) => console.error(e));
    loadCatalogue()
      .then((lists) => Promise.all(lists.slice(0, 3).map((l) => loadPremadeEntries(l.id))))
      .then(
        (all) => {
          const flat = all.flat();
          setWords(flat);
          setQ(newQuestion(flat[Math.floor(Math.random() * flat.length)], savedCharSet()));
        },
        (e) => console.error(e),
      );
  }, []);

  const byChar = useMemo(() => new Map((templates ?? []).map((t) => [t.char, t])), [templates]);

  const random = () => {
    setShowPinyin(false);
    setQ(newQuestion(words[Math.floor(Math.random() * words.length)], charSet));
  };
  const pickTyped = () => {
    const text = typed.trim();
    if (!text) return;
    const known = words.find((w) => w.simp === text || w.trad === text);
    setShowPinyin(false);
    setQ(
      newQuestion(
        known ?? { id: 0, simp: text, trad: text, pinyin: '', meaning: '(typed: not in HSK 1-3)' },
        charSet,
      ),
    );
  };

  const update = (fn: (draft: Question) => void) =>
    setQ((prev) => {
      if (!prev) return prev;
      const next: Question = { ...prev, chars: prev.chars.map((c) => ({ ...c })) };
      fn(next);
      return next;
    });

  const grade = useCallback(
    (draft: Question) => {
      if (!templates) return;
      draft.chars = draft.chars.map((c) => ({
        ...c,
        grade:
          draft.dontKnow && c.strokes.length === 0
            ? null
            : gradeDrawing(c.strokes, c.char, templates),
      }));
      draft.finished = true;
    },
    [templates],
  );

  if (!q || !templates) {
    return (
      <StudyScreen>
        <Box sx={{ mt: 8, display: 'flex', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      </StudyScreen>
    );
  }

  const c = q.chars[q.box];
  const last = q.box === q.chars.length - 1;

  const header = (
    <>
      <Box
        sx={{
          mt: 1.5,
          px: 1.25,
          py: 0.75,
          borderRadius: 1,
          fontSize: 13,
          bgcolor: colors.errorSurface,
          color: colors.primaryLight,
        }}
      >
        PROTOTYPE of #660: free writing mode. Nothing is saved.
      </Box>
      <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
        <Box
          component="input"
          value={typed}
          placeholder="未 / 末 / 学习"
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTyped(e.target.value)}
          sx={{
            flex: 1,
            minWidth: 0,
            height: 40,
            px: 1.25,
            fontSize: 16,
            border: `1px solid ${colors.borderStrong}`,
            borderRadius: 1,
            fontFamily: fonts.body,
          }}
        />
        <PillToggle pressed={false} onClick={pickTyped}>
          Write this
        </PillToggle>
        <PillToggle pressed={false} onClick={random}>
          Random
        </PillToggle>
      </Box>
      <Box sx={{ mt: 1, display: 'flex', gap: 1, justifyContent: 'center' }}>
        {(['trad', 'simp'] as CharSet[]).map((set) => (
          <PillToggle
            key={set}
            pressed={charSet === set}
            onClick={() => {
              setCharSet(set);
              setQ(newQuestion(q.word, set));
            }}
          >
            {set === 'trad' ? 'Traditional' : 'Simplified'}
          </PillToggle>
        ))}
      </Box>
    </>
  );

  const prompt = (
    <>
      <Prompt>
        Write the <em>characters</em> for
      </Prompt>
      <StudyCard lapse={q.chars.some((x) => x.glosses || x.outline)} corner={undefined}>
        <Box sx={{ fontSize: q.word.meaning.length > 60 ? 18 : 24 }}>{q.word.meaning}</Box>
        {showPinyin && q.word.pinyin && (
          <Box sx={{ color: colors.textSecondary }}>{formatPinyin(q.word.pinyin)}</Box>
        )}
        {q.word.pinyin && (
          <PillToggle pressed={showPinyin} onClick={() => setShowPinyin(!showPinyin)}>
            Show pinyin
          </PillToggle>
        )}
      </StudyCard>
    </>
  );

  if (!q.finished) {
    const hintStep: 'glosses' | 'outline' | null = c.outline
      ? null
      : !c.glosses && c.glossText !== null
        ? 'glosses'
        : 'outline';
    const pressHint = async () => {
      if (hintStep === 'glosses') {
        const text =
          c.glossText !== undefined
            ? c.glossText
            : glossText(await breakdownOf(c.char).catch(() => ({ c: c.char, p: null })));
        update((d) => {
          const x = d.chars[d.box];
          x.glossText = text;
          if (text) x.glosses = true;
          else x.outline = true;
        });
      } else if (hintStep === 'outline') {
        update((d) => {
          d.chars[d.box].outline = true;
        });
      }
    };
    const fill = (strokes: Stroke[]) =>
      update((d) => {
        d.chars[d.box].strokes = strokes;
      });
    const t = byChar.get(c.char);
    return (
      <StudyScreen>
        <StudyBody>
          {header}
          {prompt}
          <Steps
            count={q.chars.length}
            index={q.box}
            filled={q.chars.map((x) => x.strokes.length > 0)}
          />
          <DrawBox
            key={q.box}
            strokes={c.strokes}
            outline={c.outline ? c.char : null}
            onChange={(next) => update((d) => void (d.chars[d.box].strokes = next))}
          />
          <StatusLine tone={c.outline ? 'error' : c.glosses ? 'warning' : 'neutral'}>
            {c.outline
              ? 'Outline: this character grades fail'
              : c.glosses
                ? copy.test.hintLabel(c.glossText ?? '')
                : ''}
          </StatusLine>
          <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
            <StudyButton
              disabled={!c.strokes.length}
              onClick={() =>
                update((d) => void (d.chars[d.box].strokes = d.chars[d.box].strokes.slice(0, -1)))
              }
            >
              Undo stroke
            </StudyButton>
            <StudyButton
              disabled={!c.strokes.length}
              onClick={() => update((d) => void (d.chars[d.box].strokes = []))}
            >
              Clear
            </StudyButton>
            <StudyButton disabled={q.box === 0} onClick={() => update((d) => void d.box--)}>
              Back
            </StudyButton>
          </Box>
          <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
            <StudyButton disabled={!hintStep} onClick={pressHint}>
              {hintStep === 'glosses' ? `${copy.test.hint}: parts` : copy.test.outline}
            </StudyButton>
            <StudyButton
              onClick={() =>
                update((d) => {
                  d.dontKnow = true;
                  grade(d);
                })
              }
            >
              {copy.test.iDontKnow}
            </StudyButton>
          </Box>
          <StudyButton
            variant="primary"
            sx={{ mt: 1.5 }}
            onClick={() =>
              update((d) => {
                if (last) grade(d);
                else d.box++;
              })
            }
          >
            {last ? 'Done' : 'Next character'}
          </StudyButton>
          {t && (
            <Details summary="Test drawings (fill this box)">
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 0.75 }}>
                {(
                  [
                    ['True strokes', (s: Stroke[]) => s],
                    [
                      'Swap 1 & 2',
                      (s: Stroke[]) => (s.length > 1 ? [s[1], s[0], ...s.slice(2)] : s),
                    ],
                    [
                      'Remove one',
                      (s: Stroke[]) => s.filter((_, i) => i !== Math.floor(s.length / 2)),
                    ],
                    [
                      'Add one',
                      (s: Stroke[]) => [
                        ...s,
                        [
                          [40, 240],
                          [140, 250],
                          [240, 245],
                        ] as Stroke,
                      ],
                    ],
                    [
                      'Reverse longest',
                      (s: Stroke[]) => {
                        const L = s.map(lengthOf);
                        const k = L.indexOf(Math.max(...L));
                        return s.map((x, i) => (i === k ? [...x].reverse() : x));
                      },
                    ],
                    [
                      'Reverse shortest',
                      (s: Stroke[]) => {
                        const L = s.map(lengthOf);
                        const k = L.indexOf(Math.min(...L));
                        return s.map((x, i) => (i === k ? [...x].reverse() : x));
                      },
                    ],
                  ] as [string, (s: Stroke[]) => Stroke[]][]
                ).map(([label, fn]) => (
                  <PillToggle
                    key={label}
                    pressed={false}
                    onClick={() => fill(fn(templateStrokes(t)))}
                  >
                    {label}
                  </PillToggle>
                ))}
              </Box>
              <Box sx={{ display: 'flex', gap: 1, mt: 1, alignItems: 'center' }}>
                Strokes of
                <Box
                  component="input"
                  value={other}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOther(e.target.value)}
                  sx={{
                    width: 60,
                    height: 36,
                    fontSize: 16,
                    px: 1,
                    border: `1px solid ${colors.borderStrong}`,
                    borderRadius: 1,
                  }}
                />
                <PillToggle
                  pressed={false}
                  onClick={() => {
                    const o = byChar.get(Array.from(other.trim())[0] ?? '');
                    if (o) fill(templateStrokes(o));
                  }}
                >
                  Fill
                </PillToggle>
              </Box>
            </Details>
          )}
          <RulesPanel onApply={() => bump((n) => n + 1)} />
        </StudyBody>
      </StudyScreen>
    );
  }

  /* ---------- result screen ---------- */
  const word = q.chars
    .map((x) => finalOf(x, q.dontKnow))
    .reduce(worseGrade, 'pass' as DirectionResult);
  const logEntry = {
    direction: 'CM',
    draw: 'free',
    grade: word,
    ...(q.chars.some((x) => x.overridden) ? { overridden: true } : {}),
    chars: q.chars.map((x) => ({
      matcherGrade: x.grade?.matcherGrade ?? 'fail',
      faults: x.grade?.faults ?? [],
      rank: x.grade?.rank ?? null,
      distance: x.grade?.distance != null ? Number(x.grade.distance.toFixed(4)) : null,
      strokes: x.strokes.length ? encodeStrokes(x.strokes, WRITER_SIZE) : '',
    })),
  };

  return (
    <StudyScreen>
      <StudyBody>
        {header}
        {prompt}
        {q.chars.map((x, i) => {
          const g = x.grade;
          const final = finalOf(x, q.dontKnow);
          const aids = [x.glosses && !x.outline && 'gloss hint', x.outline && 'outline'].filter(
            Boolean,
          );
          return (
            <StudyCard key={i} sx={{ mt: 2, gap: 1 }}>
              {g ? (
                <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center' }}>
                  <Box>
                    <InkView strokes={x.strokes} grade={g} />
                    <Box sx={{ fontSize: 12, color: colors.textSecondary, mt: 0.5 }}>Your ink</Box>
                  </Box>
                  <Box>
                    <TrueView char={x.char} grade={g} />
                    <Box sx={{ fontSize: 12, color: colors.textSecondary, mt: 0.5 }}>
                      Tap for stroke order
                    </Box>
                  </Box>
                </Box>
              ) : (
                <Box sx={{ ...gridBoxSx(RESULT_SIZE + 4), mx: 'auto' }}>
                  <GridGuides />
                  <Glyph char={x.char} size={RESULT_SIZE} color={() => colors.text} />
                </Box>
              )}
              <Box
                sx={{
                  fontWeight: 600,
                  color: g?.faults.length || q.dontKnow ? colors.primaryLight : colors.success,
                }}
              >
                {q.dontKnow
                  ? copy.test.iDontKnow
                  : g && g.faults.length
                    ? g.faults
                        .map((f) =>
                          f === 'lookalike' ? `Looks like ${g.lookalike}` : FAULT_TEXT[f],
                        )
                        .join(' · ')
                    : 'No stroke fault'}
              </Box>
              <Box
                sx={{
                  display: 'flex',
                  gap: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  fontSize: 14,
                }}
              >
                Matcher {gradeChip(g?.matcherGrade ?? 'fail')}
                {aids.length > 0 && <span>· {aids.join(', ')}</span>}→ {gradeChip(final)}
                {x.overridden && <span>(counted as known)</span>}
              </Box>
              {canCountAsKnown(x, q.dontKnow) && (
                <StudyButton
                  onClick={() => update((d) => void (d.chars[i].overridden = true))}
                  sx={{ maxWidth: 260 }}
                >
                  {copy.test.countAsKnown}
                </StudyButton>
              )}
              {g && (
                <Box sx={{ width: '100%' }}>
                  <MatcherState c={x} />
                </Box>
              )}
            </StudyCard>
          );
        })}
        <Box
          sx={{
            mt: 2,
            fontSize: 17,
            display: 'flex',
            gap: 1,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          Word grade {gradeChip(word)}
        </Box>
        <Box sx={{ color: colors.textSecondary, fontSize: 13 }}>
          the worst grade of its characters
        </Box>
        <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
          <StudyButton onClick={() => setQ(newQuestion(q.word, charSet))}>Try again</StudyButton>
          <StudyButton variant="primary" onClick={random}>
            Next word
          </StudyButton>
        </Box>
        <Details summary="Review log entry (version 4)">
          <Box
            component="pre"
            sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontSize: 11 }}
          >
            {JSON.stringify(logEntry, null, 1)}
          </Box>
        </Details>
        <RulesPanel
          onApply={() =>
            update((d) => {
              grade(d);
            })
          }
        />
      </StudyBody>
    </StudyScreen>
  );
};

/** The tunable rules. Apply grades the finished question again. */
const RulesPanel: React.FC<{ onApply: () => void }> = ({ onApply }) => {
  const [top, setTop] = useState(String(RULES.recognisedTop));
  const [dot, setDot] = useState(String(RULES.minDirectionLength));
  const [look, setLook] = useState(String(RULES.lookalikeRatio));
  const field = (value: string, set: (v: string) => void) => (
    <Box
      component="input"
      type="number"
      step="any"
      value={value}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => set(e.target.value)}
      sx={{
        width: 70,
        height: 32,
        fontSize: 16,
        px: 0.75,
        border: `1px solid ${colors.borderStrong}`,
        borderRadius: 1,
      }}
    />
  );
  const row = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 1,
    mt: 0.75,
  };
  return (
    <Details summary="Rules">
      <Box sx={row}>Recognised: target in top {field(top, setTop)}</Box>
      <Box sx={row}>Min stroke length for direction {field(dot, setDot)}</Box>
      <Box sx={row}>Look-alike check, not in #660 (0 = off, try 0.5) {field(look, setLook)}</Box>
      <PillToggle
        pressed={false}
        onClick={() => {
          RULES.recognisedTop = Number(top) || 8;
          RULES.minDirectionLength = Number(dot) || 0;
          RULES.lookalikeRatio = Number(look) || 0;
          onApply();
        }}
      >
        Apply
      </PillToggle>
    </Details>
  );
};

export default FreeWritingPrototype;
