import { avantGuardCredit, maintenanceAmericaCredit, type Credit } from '@/components/editorial/ShortCredit';

// One page per service, at /services/<slug>. Each one is the single home for one search
// (see seo/local-seo-check/keyword-map.md), so no two pages here may chase the same words.
// Every line below is something the business really does: nothing invented, and prices are
// never reduced (a smaller budget gets a smaller scope at the same rates).

export interface ServicePage {
  slug: string;
  /** Short name for links and the services index. */
  name: string;
  /** One line for the services index and the "other services" links. */
  summary: string;
  /** The H1, in poster lines. It states the service and the city. */
  h1: string;
  outlineFrom: number;
  /** Title tag (the layout appends "| TAAM"). */
  metaTitle: string;
  metaDescription: string;
  intro: string;
  image: { src: string; video?: string; alt: string; credit?: Credit };
  /** What is included: a short label, the big line, one sentence. */
  includes: { label: string; value: string; detail: string }[];
  steps: { title: string; description: string }[];
  /** Real numbers from real work, with where they came from. */
  proof: { headline: string; body: string; stats: { value: string; label: string }[]; link: { href: string; label: string } };
  faqs: { q: string; a: string }[];
}

export const PRICE_LINE =
  'The 30-Video Month is $3,000 a month: 30 short videos and 3 long-form videos. With $2,500 we do 30 shorts and 1 long-form. We trim the scope, never the rates.';

export const SERVICE_PAGES: ServicePage[] = [
  {
    slug: 'video-production',
    name: 'Video production',
    summary: 'One crew films at your business and edits everything in house: 30 short videos and 3 long-form a month.',
    h1: 'VIDEO\nPRODUCTION\nIN LAS VEGAS',
    outlineFrom: 2,
    metaTitle: 'Video Production in Las Vegas, NV',
    metaDescription:
      'Video production for Las Vegas service businesses. One crew films at your location and edits in house: 30 short videos and 3 long-form videos a month. First videos live in 14 days.',
    intro:
      'One crew comes to your business, runs the shoot and edits every frame. 30 short videos and 3 long-form videos a month, with the first ones live within 14 days.',
    image: {
      src: '/avant-guard/21c.jpg',
      video: '/avant-guard/21c.mp4',
      alt: 'A Czinger 21C filmed and edited by TAAM for Avant Guard Coatings in Las Vegas',
      credit: avantGuardCredit,
    },
    includes: [
      {
        label: 'Where we film',
        value: 'At your place',
        detail: 'Your shop, your office or out on a job. We come to you and run the shoot. No studio to book.',
      },
      {
        label: 'Every month',
        value: '30 + 3',
        detail: '30 short videos and 3 long-form videos, shot by one film crew.',
      },
      {
        label: 'Editing',
        value: 'In house',
        detail: 'The team that films it cuts it. No handoffs, and no one else to blame.',
      },
      {
        label: 'Bonus',
        value: 'Photo set',
        detail: 'Fresh photos for your Google Business Profile, shot the same day as your first videos.',
      },
    ],
    steps: [
      {
        title: 'Plan the shoot',
        description: 'We agree on what winning looks like, in real numbers, before the camera comes out. Then we plan the videos around it.',
      },
      {
        title: 'Film on location',
        description: 'We come to your business in Las Vegas and run the shoot. Your people are on camera, doing the real work.',
      },
      {
        title: 'Cut it in house',
        description: 'The same team edits every video. Your first ones go live within 14 days of kickoff, or we keep filming at no extra charge until they are.',
      },
      {
        title: 'Shoot again',
        description: 'Next month we film more of what worked and change what did not.',
      },
    ],
    proof: {
      headline: 'Filmed in\nLas Vegas.',
      body: 'Supercar reels for Avant Guard Coatings. Shop shorts for Maintenance America. Weekly on-location shoots for Discount Drain Cleaning. One film crew.',
      stats: [
        { value: '120+', label: 'Projects delivered' },
        { value: '15', label: 'Active clients' },
        { value: '5', label: 'Years in the game' },
      ],
      link: { href: '/work', label: 'See the work' },
    },
    faqs: [
      {
        q: 'Do you film one-off videos?',
        a: 'Our work is monthly: 30 short videos and 3 long-form videos, every month, with no long-term contract. If you only need one video, call anyway. If we are not the right team we will point you to someone who is.',
      },
      {
        q: 'Where do you film?',
        a: 'At your business in Las Vegas. Your shop, your office or a job site. We bring the crew and run the shoot.',
      },
      {
        q: 'Who has to be on camera?',
        a: 'You or your team. The best videos are your real people doing real work. We come to you and run the shoot.',
      },
      {
        q: 'What does video production cost?',
        a: PRICE_LINE,
      },
    ],
  },
  {
    slug: 'short-form-video',
    name: 'Short-form video',
    summary: '30 short videos a month for Reels and TikTok, built around the people who do the work.',
    h1: 'SHORT-FORM\nVIDEO AGENCY\nIN LAS VEGAS',
    outlineFrom: 2,
    metaTitle: 'Short-Form Video Agency in Las Vegas, NV',
    metaDescription:
      'A Las Vegas short-form video agency. 30 Reels and TikToks a month, planned, filmed, edited and posted for you. One client went from under 30K to 2M+ views with $0 in ads.',
    intro:
      '30 short videos a month for Reels and TikTok. We plan them, film them, edit them and post them. Your crew become the personalities.',
    image: {
      src: '/media/ma-shop.jpg',
      video: '/media/ma-shop.mp4',
      alt: 'A Maintenance America LV short TAAM filmed in their Las Vegas shop',
      credit: maintenanceAmericaCredit,
    },
    includes: [
      {
        label: 'How many',
        value: '30 a month',
        detail: '30 short videos every month, planned, filmed and edited by one team.',
      },
      {
        label: 'The ideas',
        value: 'Ours to find',
        detail: 'For Discount Drain Cleaning that meant skits, real trade education and service-driven videos.',
      },
      {
        label: 'The cast',
        value: 'Your people',
        detail: 'The plumbers became the personalities. The job became the content.',
      },
      {
        label: 'Posting',
        value: 'Done for you',
        detail: 'We post every video. You never upload a thing.',
      },
    ],
    steps: [
      {
        title: 'Find the angle',
        description: 'We dig into your audience and your competition until we know why the right people are not seeing you yet.',
      },
      {
        title: 'Film a batch',
        description: 'On-location shoots at your business. For Discount Drain Cleaning we filmed every week.',
      },
      {
        title: 'Edit and post',
        description: 'We cut all 30 and post them for you. The first ones are live within 14 days of kickoff.',
      },
      {
        title: 'Keep what works',
        description: 'We measure every month. What works gets more. What does not gets changed.',
      },
    ],
    proof: {
      headline: 'They called\nfor a plumber.',
      body: 'The whole internet showed up. Discount Drain Cleaning went from a quiet local service company to 2M+ views on 30 reels a month.',
      stats: [
        { value: '2M+', label: 'Views, from under 30K' },
        { value: '200K', label: 'Likes, from 2K' },
        { value: '$0', label: 'Ad spend' },
      ],
      link: { href: '/work/1', label: 'Read the Discount Drain case study' },
    },
    faqs: [
      {
        q: 'Which platforms do you post short videos on?',
        a: 'Discount Drain Cleaning ran on Instagram Reels and TikTok. During onboarding you tell us which accounts to post on, including Facebook and YouTube.',
      },
      {
        q: 'Do I need to pay for ads too?',
        a: 'No. Discount Drain Cleaning grew from under 30K to 2M+ views with $0 in ad spend. All of it was organic.',
      },
      {
        q: 'How fast do short videos work?',
        a: 'Your first videos go live within 14 days. Results take longer, because content compounds over a few months. If you need results in two weeks, we are not the right fit.',
      },
      {
        q: 'Can I buy fewer than 30?',
        a: PRICE_LINE,
      },
    ],
  },
  {
    slug: 'social-media-management',
    name: 'Social media management',
    summary: 'We plan it, make it, post it and measure it every month, so it stops being a side job for someone on your team.',
    h1: 'SOCIAL MEDIA\nMANAGEMENT\nIN LAS VEGAS',
    outlineFrom: 2,
    metaTitle: 'Social Media Management in Las Vegas, NV',
    metaDescription:
      'Social media management for Las Vegas service businesses. One team plans, films, posts and measures your content every month, judged by calls, leads and sales. Month to month.',
    intro:
      'Social media stops being a side job for someone on your team. We plan it, make it, post it and measure it, every month.',
    image: {
      src: '/media/ma-too-busy.jpg',
      video: '/media/ma-too-busy.mp4',
      alt: 'A Maintenance America LV short TAAM made: the client who is too busy to pay',
      credit: maintenanceAmericaCredit,
    },
    includes: [
      {
        label: 'Strategy',
        value: 'A plan first',
        detail: 'Built around your business and the goals you set. Not a template.',
      },
      {
        label: 'Content',
        value: 'Made by us',
        detail: 'We film and edit what we post: 30 short videos and 3 long-form videos a month.',
      },
      {
        label: 'Posting',
        value: 'Handled',
        detail: 'We post to your accounts for you, all month.',
      },
      {
        label: 'Reporting',
        value: 'Every month',
        detail: 'Measured against numbers we agree on before we start.',
      },
    ],
    steps: [
      {
        title: 'Set the numbers',
        description: 'We decide what winning looks like before we post anything. Calls, leads and sales. Not likes alone.',
      },
      {
        title: 'Hand us the keys',
        description: 'You share access to the accounts you want us to run, through our onboarding form.',
      },
      {
        title: 'We run the month',
        description: 'One team plans the content, films it at your business, edits it and posts it.',
      },
      {
        title: 'Prove it again',
        description: 'Every month we report back, do more of what works and change what does not.',
      },
    ],
    proof: {
      headline: 'From quiet\nto followed.',
      body: 'For Discount Drain Cleaning we ran the strategy, the shoots, the editing and the community management. Their TikTok went from 0 to 3,500 followers.',
      stats: [
        { value: '3.5K', label: 'TikTok followers, from 0' },
        { value: '5M', label: 'Likes generated for clients' },
        { value: '15', label: 'Active clients' },
      ],
      link: { href: '/work/1', label: 'See how we did it' },
    },
    faqs: [
      {
        q: 'Do you just schedule posts?',
        a: 'No. Posting what we are told, with no strategy behind it, is not what we do. We plan the content, make it and post it, then measure what it did.',
      },
      {
        q: 'Which accounts can you manage?',
        a: 'Our onboarding covers Instagram, Facebook, TikTok, YouTube, LinkedIn, X and your Google Business Profile. You choose which ones we run.',
      },
      {
        q: 'We already have someone doing our social media.',
        a: 'Do not let loyalty to an agency, or to the employee you handed social media to, be the reason growth stalls. We will tell you honestly whether we can do better. If we cannot, we will refer you to someone who can.',
      },
      {
        q: 'What does social media management cost?',
        a: PRICE_LINE,
      },
    ],
  },
];

export const getServicePage = (slug: string) => SERVICE_PAGES.find((s) => s.slug === slug);
