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
import ebbinghaus from './experiments/ebbinghaus.js';
import ponzo from './experiments/ponzo.js';
import poggendorff from './experiments/poggendorff.js';
import verticalHorizontal from './experiments/vertical-horizontal.js';
import simultaneousContrast from './experiments/simultaneous-contrast.js';
import cafeWall from './experiments/cafe-wall.js';
import afterimage from './experiments/afterimage.js';
import troxler from './experiments/troxler.js';
import motionAftereffect from './experiments/motion-aftereffect.js';
import kanizsa from './experiments/kanizsa.js';
import posner from './experiments/posner.js';
import taskSwitching from './experiments/task-switching.js';
import sternberg from './experiments/sternberg.js';
import serialReaction from './experiments/serial-reaction.js';
import brownPeterson from './experiments/brown-peterson.js';
import generationEffect from './experiments/generation-effect.js';
import wason from './experiments/wason.js';
import delayDiscounting from './experiments/delay-discounting.js';
import ellsberg from './experiments/ellsberg.js';
import decoy from './experiments/decoy.js';
import hindsight from './experiments/hindsight.js';

export const CATEGORIES = [
  { id: 'perception', label: 'Perception' },
  { id: 'illusions', label: 'Illusions' },
  { id: 'attention', label: 'Attention' },
  { id: 'memory', label: 'Memory' },
  { id: 'judgement', label: 'Judgement' },
  { id: 'self', label: 'Mind and body' },
];

export const EXPERIMENTS = [
  mentalRotation, changeBlindness, numerosity,
  mullerLyer, ebbinghaus, ponzo, poggendorff, verticalHorizontal, simultaneousContrast, cafeWall, kanizsa, afterimage, troxler, motionAftereffect,
  stroop, simon, flanker, visualSearch, attentionalBlink, inattentionalBlindness, posner, taskSwitching, reactionTime, hick,
  digitSpan, corsi, sternberg, serialPosition, brownPeterson, drm, levels, generationEffect, serialReaction,
  anchoring, linda, baseRates, crt, wason, framing, decoy, ellsberg, overconfidence, hindsight, delayDiscounting, randomness,
  timeReproduction, mereExposure, powerPosing, facialFeedback, egoDepletion,
];

export const byId = Object.fromEntries(EXPERIMENTS.map((x) => [x.id, x]));
