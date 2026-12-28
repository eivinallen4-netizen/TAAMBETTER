import { fullPayoutCents, NOT_COUNTED, REFERRAL, usd } from '@/lib/referrals/program';

// What the team says and does to keep referrals coming. Numbers come from the program's rules.

const example = usd(REFERRAL.exampleRetainerCents);
const total = usd(fullPayoutCents(REFERRAL.exampleRetainerCents));
const PAGE = 'taammarketing.com/refer';

export const SCRIPTS: { title: string; when: string; text: string }[] = [
  {
    title: 'Ask a happy client',
    when: 'Right after a win: a good month, a video that hit, a nice text from them.',
    text: `Glad that one worked. Who else do you know that runs a business and needs this? If they sign with us, we pay you 20% of their first month, then 5% a month for up to 4 more months. On a ${example} plan that's up to ${total}. Get your link here: ${PAGE}`,
  },
  {
    title: 'Ask someone who isn’t a client',
    when: 'Vendors, friends, other business owners.',
    text: `Hey, we pay people who send us clients. 20% of their first month, then 5% a month for up to 4 more months. You just send a link and we do the rest. Want one? ${PAGE}`,
  },
  {
    title: 'Call the lead',
    when: 'The same day they fill in the form. Don’t wait for them to book.',
    text: `Hey, it's TAAM. [Referrer] told us about you and said you might need help with [what they picked]. What's going on with your marketing right now? ... Let's get 30 minutes on the calendar. Does tomorrow work?`,
  },
  {
    title: 'Tell the referrer it’s moving',
    when: 'When the call is booked, and again when they sign.',
    text: `Hey, [business] booked a call with us. Thanks for sending them. If they sign, I'll tell you right away.`,
  },
  {
    title: 'Send the money',
    when: 'About a week after the client pays. Then ask again: this is the best time.',
    text: `Just sent you [amount] for [business]. Thank you. Who's next?`,
  },
];

export const ROUTINE: { when: string; todo: string }[] = [
  { when: 'Every day', todo: 'Call every new referral the day it comes in.' },
  { when: 'When one signs', todo: `Press “Signed” and type the monthly retainer. Leave out ${NOT_COUNTED}.` },
  { when: 'When a client pays', todo: `Press “They paid”. It works out the amount and puts the payout ${REFERRAL.payAfterDays} days later.` },
  { when: 'Every Friday', todo: 'Pay everyone in “Pay these people”, then mark each one paid.' },
  { when: 'Every month', todo: 'Ask three happy clients who they know.' },
  { when: 'Before the first payout', todo: 'Get bank details by phone, never through the site. Ask your accountant about a W-9 and a 1099.' },
];
