import React, { useState } from 'react';
import { Box, ButtonBase, IconButton } from '@mui/material';
import VolumeUpRoundedIcon from '@mui/icons-material/VolumeUpRounded';

import { copy } from '../../copy';
import { colors, fonts } from '../../theme';
import { formatPinyin } from '../../utils/pinyinMarks';
import { parseMeanings } from '../../utils/meaningUtils';
import {
  CardRule,
  CardSize,
  PillToggle,
  PlayButton,
  StudyCard,
  hanziSize,
  hanziSx,
} from './Study/parts';
import { answerQuizType } from './answerQuizType';
import { TestState } from './types';

interface QuestionDisplayProps {
  state: TestState;
  onSpeak: (word: string) => void;
  onPlayHintSentence: () => void;
  onToggleShowPinyin: () => void;
  onToggleDisambiguator: () => void;
}

/** The senses a meaning question shows before "+ N more senses". */
const SENSES_SHOWN = 6;

// A meaning can be a long dictionary entry. At the size of a short one it fills
// the card and pushes the answer area off the screen, so the text gets smaller
// as it gets longer.
function meaningSize(text: string, size: CardSize): number {
  const base = text.length <= 30 ? 30 : text.length <= 80 ? 20 : 17;
  return size === 'large' ? base : Math.min(base, size === 'medium' ? 22 : 18);
}

function asList(value: string | string[] | null): string[] {
  if (value === null) return [];
  return Array.isArray(value) ? value : [value];
}

const dashed = {
  border: `1px dashed ${colors.borderStrong}`,
  borderRadius: 1,
  color: colors.textSecondary,
};

/**
 * An example sentence that plays aloud. It mounts with the hint, so each
 * sentence starts with its pinyin hidden.
 */
const SpokenSentence: React.FC<{
  pinyin: string;
  loading: boolean;
  onPlay: () => void;
}> = ({ pinyin, loading, onPlay }) => {
  const [shown, setShown] = useState(false);
  return (
    <Box
      sx={{
        ...dashed,
        maxWidth: 300,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1,
        px: 1.75,
        py: 1,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, fontSize: 14 }}>
        <PlayButton size={36} loading={loading} onClick={onPlay} label={copy.test.playSentence} />
        {copy.test.exampleSentence}
      </Box>
      {shown && (
        <Box lang="zh-Latn" sx={{ fontSize: 17, lineHeight: 1.4 }}>
          {formatPinyin(pinyin)}
        </Box>
      )}
      <PillToggle pressed={shown} onClick={() => setShown(!shown)}>
        {shown ? copy.test.hidePinyin : copy.test.showPinyin}
      </PillToggle>
    </Box>
  );
};

/** One dashed box per syllable, each holding its first letter and blanks. */
const Initials: React.FC<{ initials: string[]; label: string }> = ({ initials, label }) => (
  <Box
    role="img"
    aria-label={label}
    sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1.25 }}
  >
    {initials.map((initial, i) => (
      <Box key={i} aria-hidden="true" sx={{ ...dashed, px: 1.25, py: 0.5, fontSize: 20 }}>
        {initial}
      </Box>
    ))}
  </Box>
);

/** The hint, drawn inside the card under the question. */
const Hint: React.FC<{ state: TestState; onPlaySentence: () => void }> = ({
  state,
  onPlaySentence,
}) => {
  if (!state.showHint || !state.hint) return null;

  if (state.answerCategory === 'pinyin') {
    const initials = state.hint.split(' ');
    return (
      <Initials
        initials={initials}
        label={copy.test.hintLabel(initials.map((i) => i.replace(/_/g, '')).join(', '))}
      />
    );
  }

  if (state.answerCategory === 'meaning') {
    if (state.hintSentence) {
      return (
        <SpokenSentence
          pinyin={state.hint}
          loading={state.sentenceLoading}
          onPlay={onPlaySentence}
        />
      );
    }
    return (
      <Box
        lang="zh-Latn"
        sx={{ ...dashed, maxWidth: 300, px: 1.75, py: 1, fontSize: 17, lineHeight: 1.4 }}
      >
        {formatPinyin(state.hint)}
      </Box>
    );
  }

  // The glosses of the parts of the character the learner draws.
  if (state.answerCategory === 'character') {
    return (
      <Box sx={{ ...dashed, maxWidth: 300, px: 1.75, py: 1, fontSize: 17, lineHeight: 1.4 }}>
        {copy.test.hintLabel(state.hint)}
      </Box>
    );
  }

  return null;
};

/** The pinyin of a word, with tone marks. */
const Pinyin: React.FC<{ text: string; size: number; color?: string; bold?: boolean }> = ({
  text,
  size,
  color = colors.text,
  bold,
}) => (
  <Box lang="zh-Latn" sx={{ fontSize: size, color, fontWeight: bold ? 600 : 400 }}>
    {formatPinyin(text)}
  </Box>
);

/**
 * The question card, from the question to its full reveal.
 *
 * A question shows only what is asked. A graded question adds the rest of the
 * word, and the part the learner was asked for is red when it was not known.
 */
const QuestionDisplay: React.FC<QuestionDisplayProps> = ({
  state,
  onSpeak,
  onPlayHintSentence,
  onToggleShowPinyin,
  onToggleDisambiguator,
}) => {
  const [allSenses, setAllSenses] = useState<string | null>(null);

  const word = state.currentPair ? state.testSet[parseInt(state.currentPair.index)] : undefined;
  const hanzi = state.chosenCharacter ?? '';
  const flashcard = answerQuizType(state) === 'flashcard';
  const revealed = state.outcome !== null || state.showAnswer;
  const failed = state.outcome === 'fail';
  const compact = state.componentReviewChars.length > 0;
  const size: CardSize = compact ? 'small' : revealed && failed ? 'medium' : 'large';
  const tallest = compact
    ? 170
    : flashcard
      ? 340
      : state.answerCategory === 'character'
        ? 132
        : 280;
  // The test screen is one window tall, so on a short phone the card gives up
  // room before the buttons are pushed off the foot.
  const height = `min(${tallest}px, ${Math.round((tallest / 844) * 100)}dvh)`;
  const lapse = state.gradeCap === 'lapse' || state.outcome === 'lapse';
  const asked = (category: string) => state.answerCategory === category;
  // The asked part of a reveal: red when it was not known, bold on a flashcard.
  const answerColor = failed ? colors.primaryLight : colors.text;

  const pinyin = word?.pinyin ?? '';
  const firstLetters = pinyin
    .split(' ')
    .filter(Boolean)
    .map((syllable) => syllable[0].toLowerCase());
  const meanings =
    state.questionCategory === 'meaning'
      ? asList(state.question)
      : state.answerCategory === 'meaning'
        ? asList(state.answer)
        : parseMeanings(word?.meaning ?? '');
  const meaningText = meanings.join(' · ');
  const speak = () => state.chosenCharacter && onSpeak(state.chosenCharacter);
  const playCorner = revealed && state.useSound && (
    <IconButton
      aria-label={copy.test.playPronunciation}
      onClick={speak}
      sx={{
        position: 'absolute',
        left: 8,
        top: 8,
        width: 44,
        height: 44,
        color: colors.textSecondary,
      }}
    >
      <VolumeUpRoundedIcon sx={{ fontSize: 22 }} />
    </IconButton>
  );

  // The disambiguator names the asked word with a part of it that the question
  // does not ask: the characters for `MP`, the pinyin for `MC`, the meaning for
  // `PC`, and the initials for `CM`. The engine shows it after an alternative
  // answer, and `CM` has a button for it. `PM` shows its initials where the
  // hint shows. See issue #396.
  const disambiguated = !revealed && state.showDisambiguator;
  const initials = firstLetters.length > 0 && (
    <Initials
      initials={firstLetters.map((letter) => letter + '__')}
      label={copy.test.initialsLabel(firstLetters.join(', '))}
    />
  );

  const meaningLine = (fontSize: number, color: string, bold: boolean) => (
    <Box sx={{ fontSize, color, fontWeight: bold ? 600 : 400, lineHeight: 1.3 }}>{meaningText}</Box>
  );

  let content: React.ReactNode;

  if (state.questionCategory === 'character') {
    // MC and PC: the character is asked about.
    content = (
      <>
        <Box lang="zh" sx={hanziSx(hanziSize(hanzi, size))}>
          {hanzi}
        </Box>
        {disambiguated &&
          (asked('pinyin') ? (
            meaningLine(16, colors.textSecondary, false)
          ) : (
            <Pinyin text={pinyin} size={22} />
          ))}
        {revealed && flashcard && !compact && <CardRule />}
        {revealed && (
          <Pinyin
            text={pinyin}
            size={compact ? 18 : 22}
            color={asked('pinyin') ? answerColor : colors.text}
          />
        )}
        {revealed &&
          meaningLine(
            compact ? 15 : flashcard && asked('meaning') ? 20 : 16,
            asked('meaning')
              ? failed
                ? colors.primaryLight
                : flashcard
                  ? colors.text
                  : colors.textSecondary
              : colors.textSecondary,
            asked('meaning') && (failed || flashcard),
          )}
        <Hint state={state} onPlaySentence={onPlayHintSentence} />
      </>
    );
  } else if (state.questionCategory === 'meaning') {
    // PM and CM: the meaning is asked about.
    const shown =
      allSenses === meaningText || revealed ? meanings : meanings.slice(0, SENSES_SHOWN);
    const hidden = meanings.length - shown.length;
    const writing = asked('character');
    content = (
      <>
        <Box
          sx={{
            fontSize: writing
              ? compact
                ? 22
                : revealed
                  ? 24
                  : 26
              : meaningSize(shown.join(' · '), revealed && failed && !flashcard ? 'small' : size),
            fontWeight: 500,
            lineHeight: 1.3,
            color:
              revealed && failed && !writing && !flashcard ? colors.textSecondary : colors.text,
          }}
        >
          {shown.join(' · ')}
        </Box>
        {hidden > 0 && (
          <ButtonBase
            onClick={() => setAllSenses(meaningText)}
            sx={{
              height: 36,
              px: 1.5,
              fontFamily: fonts.body,
              fontSize: 14,
              fontWeight: 600,
              color: colors.primaryDark,
            }}
          >
            {copy.test.moreSenses(hidden)}
          </ButtonBase>
        )}
        {writing && compact && (
          <Box lang="zh" sx={hanziSx(48)}>
            {hanzi}
          </Box>
        )}
        {writing && revealed && (
          <Pinyin text={pinyin} size={compact ? 16 : 18} color={colors.textSecondary} />
        )}
        {writing && !revealed && (
          <>
            {disambiguated && initials}
            <PillToggle pressed={disambiguated} onClick={onToggleDisambiguator}>
              {disambiguated ? copy.test.hideInitials : copy.test.showInitials}
            </PillToggle>
          </>
        )}
        {!writing && revealed && (
          <>
            {(flashcard || failed) && <CardRule />}
            <Pinyin
              text={pinyin}
              size={failed && !flashcard ? 30 : flashcard ? 24 : 22}
              color={answerColor}
              bold={failed && !flashcard}
            />
            <Box lang="zh" sx={hanziSx(flashcard || failed ? 48 : 40)}>
              {hanzi}
            </Box>
          </>
        )}
        <Hint state={state} onPlaySentence={onPlayHintSentence} />
      </>
    );
  } else if (state.questionCategory === 'pinyin') {
    // MP: the learner hears the word, or reads its pinyin when sound is off.
    const audio = state.useSound && !state.showPinyin;
    if (revealed) {
      content = (
        <>
          {audio && <PlayButton size={56} loading={false} onClick={speak} />}
          {audio && <CardRule />}
          <Box lang="zh" sx={hanziSx(compact ? 40 : 56)}>
            {hanzi}
          </Box>
          <Pinyin text={pinyin} size={20} />
          {meaningLine(
            flashcard || failed ? 20 : 16,
            failed ? colors.primaryLight : flashcard ? colors.text : colors.textSecondary,
            flashcard || failed,
          )}
        </>
      );
    } else if (audio) {
      const shownPinyin = state.showQuestionPinyin;
      content = (
        <>
          {disambiguated ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <PlayButton size={56} loading={state.synthLoading} onClick={speak} />
              <Box component="span" lang="zh" sx={hanziSx(64)}>
                {hanzi}
              </Box>
            </Box>
          ) : (
            <PlayButton size={96} loading={state.synthLoading} onClick={speak} />
          )}
          {shownPinyin && <Pinyin text={pinyin} size={24} />}
          <PillToggle pressed={shownPinyin} onClick={onToggleShowPinyin}>
            {shownPinyin ? copy.test.hidePinyin : copy.test.showPinyin}
          </PillToggle>
          <Hint state={state} onPlaySentence={onPlayHintSentence} />
        </>
      );
    } else {
      content = (
        <>
          <Box lang="zh-Latn" sx={{ fontSize: 44, letterSpacing: '0.02em' }}>
            {formatPinyin(pinyin)}
          </Box>
          {disambiguated && (
            <Box lang="zh" sx={hanziSx(64)}>
              {hanzi}
            </Box>
          )}
          <Hint state={state} onPlaySentence={onPlayHintSentence} />
        </>
      );
    }
  }

  // A reveal of the spoken question has its play button in the middle.
  const corner = state.questionCategory === 'pinyin' ? null : playCorner;

  return (
    <StudyCard
      height={height}
      lapse={lapse}
      corner={corner}
      sx={{
        gap: compact ? 0.75 : revealed ? 1.5 : 2.25,
        // Clear the corner button (8px inset + 44px wide) on both sides, so the
        // text stays centred and never runs under the button.
        ...(corner && { px: '52px' }),
      }}
    >
      {content}
    </StudyCard>
  );
};

export default React.memo(QuestionDisplay);
