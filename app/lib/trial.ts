/**
 * The free 7-day trial: the first step for a new business. One place for its name, link and
 * wording, so every button and form on the site says the same thing.
 * It is a week of video, on us. Free work we add, never money off a plan.
 */
export const TRIAL = {
  path: '/free-video-offer',
  name: 'Free 7-day trial',
  cta: 'Start your free 7-day trial',
  short: 'Free trial',
  /** What it is, in one line. */
  line: '7 days of video for your business, on us.',
  /** Who it is for. */
  terms: 'For businesses already open and making sales.',
} as const;

/** Where the visitor was when they opened the trial form, so closing it puts them back there. */
export const TRIAL_FROM_KEY = 'taam:trial-from';
