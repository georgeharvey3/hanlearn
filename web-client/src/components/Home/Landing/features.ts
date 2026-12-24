// The three main features of the app, in the order the landing page shows them.
import React from 'react';

import { copy } from '../../../copy';
import { colors } from '../../../theme';
import BreakdownPhone from './BreakdownPhone';
import { DemoPhoneProps } from './DemoPhone';
import { CELADON } from './layout';
import SentencePhone from './SentencePhone';
import TestPhone from './TestPhone';

export interface Feature {
  id: keyof typeof copy.landing.sections;
  Phone: React.FC<DemoPhoneProps>;
  bg: string;
}

export const features: Feature[] = [
  { id: 'test', Phone: TestPhone, bg: CELADON },
  { id: 'breakdown', Phone: BreakdownPhone, bg: colors.paper },
  { id: 'sentences', Phone: SentencePhone, bg: CELADON },
];

/** The id of the section of a feature in the page, for the fan to scroll to. */
export const sectionId = (id: Feature['id']) => `landing-${id}`;
