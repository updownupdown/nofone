// Every experiment, in notebook order within each category.
import stroop from './experiments/stroop.js';
import simon from './experiments/simon.js';
import flanker from './experiments/flanker.js';
import visualSearch from './experiments/visual-search.js';
import attentionalBlink from './experiments/attentional-blink.js';
import inattentionalBlindness from './experiments/inattentional-blindness.js';
import reactionTime from './experiments/reaction-time.js';
import hick from './experiments/hick.js';
import mullerLyer from './experiments/muller-lyer.js';
import mentalRotation from './experiments/mental-rotation.js';
import changeBlindness from './experiments/change-blindness.js';
import numerosity from './experiments/numerosity.js';
import digitSpan from './experiments/digit-span.js';
import corsi from './experiments/corsi.js';
import serialPosition from './experiments/serial-position.js';
import drm from './experiments/drm.js';
import levels from './experiments/levels.js';
import anchoring from './experiments/anchoring.js';
import linda from './experiments/linda.js';
import baseRates from './experiments/base-rates.js';
import crt from './experiments/crt.js';
import framing from './experiments/framing.js';
import overconfidence from './experiments/overconfidence.js';
import randomness from './experiments/randomness.js';
import timeReproduction from './experiments/time-reproduction.js';
import mereExposure from './experiments/mere-exposure.js';
import powerPosing from './experiments/power-posing.js';
import facialFeedback from './experiments/facial-feedback.js';
import egoDepletion from './experiments/ego-depletion.js';

export const CATEGORIES = [
  { id: 'perception', label: 'Perception' },
  { id: 'attention', label: 'Attention' },
  { id: 'memory', label: 'Memory' },
  { id: 'judgement', label: 'Judgement' },
  { id: 'self', label: 'Mind and body' },
];

export const EXPERIMENTS = [
  mullerLyer, mentalRotation, changeBlindness, numerosity,
  stroop, simon, flanker, visualSearch, attentionalBlink, inattentionalBlindness, reactionTime, hick,
  digitSpan, corsi, serialPosition, drm, levels,
  anchoring, linda, baseRates, crt, framing, overconfidence, randomness,
  timeReproduction, mereExposure, powerPosing, facialFeedback, egoDepletion,
];

export const byId = Object.fromEntries(EXPERIMENTS.map((x) => [x.id, x]));
