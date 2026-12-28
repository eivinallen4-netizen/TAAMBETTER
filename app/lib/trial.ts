/**
 * The 7 free videos: the first step for a new business. One place for its name, link and
 * wording, so every button and form on the site says the same thing.
 * Seven videos, shorts, reels or long-form, on us. Free work we add, never money off a plan.
 */
export const TRIAL = {
  path: '/free-video-offer',
  name: '7 free videos',
  cta: 'Get your 7 free videos',
  short: '7 free videos',
  /** What it is, in one line. */
  line: '7 free shorts, reels or long-form videos for your business.',
  /** Who it is for. */
  terms: 'For businesses already open and making sales.',
} as const;

/** Where the visitor was when they opened the trial form, so closing it puts them back there. */
export const TRIAL_FROM_KEY = 'taam:trial-from';
