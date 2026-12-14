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
  /** Only where we have real footage of the work. */
  image?: { src: string; video?: string; alt: string; credit?: Credit };
  /** What it costs. Defaults to the 30-Video Month line. */
  price?: string;
  /** What we show first on the call ("film" for the video services, "fix" for the rest). */
  firstMove?: 'film' | 'fix';
  /** What is included: a short label, the big line, one sentence. */
  includes: { label: string; value: string; detail: string }[];
  steps: { title: string; description: string }[];
  /** Real numbers from real work, with where they came from. */
  proof: { headline: string; body: string; stats: { value: string; label: string }[]; link: { href: string; label: string } };
  faqs: { q: string; a: string }[];
}

export const PRICE_LINE =
  'The 30-Video Month is $3,000 a month: 30 short videos and 3 long-form videos. With $2,500 we do 30 shorts and 1 long-form. We trim the scope, never the rates.';

/** Ads, websites and SEO have no fixed plan: the price follows the scope, and the rates never drop. */
export const SCOPED_PRICE_LINE =
  'Priced to the scope, after we look at your numbers. A smaller budget gets a smaller scope at the same rates. We add work, we never cut the rates.';

/** Bundling and paying ahead add work to the plan. They never lower a price. */
export const BONUS_LINE =
  'Take more than one service, or pay for 3 months up front, and we add more work to your plan at the same rates.';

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
        detail: 'Your shop, your office or out on a job. We bring pro cameras and run the shoot. No studio to book.',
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
  {
    slug: 'paid-ads',
    name: 'Google and Meta ads',
    summary: 'Ads built from what your customers really say online, tested against each other, with a text back to every lead.',
    h1: 'GOOGLE AND\nMETA ADS IN\nLAS VEGAS',
    outlineFrom: 2,
    metaTitle: 'Google Ads and Meta Ads Management in Las Vegas, NV',
    metaDescription:
      'Google Ads and Meta Ads for Las Vegas service businesses. Ads built from real customer complaints, a batch of creatives tested against each other, SMS follow-up on every lead and tracking set up right.',
    intro:
      'We run your Google Ads and Meta Ads. We research the market, make a batch of ads, test them against each other and text every lead back.',
    price: SCOPED_PRICE_LINE,
    firstMove: 'fix',
    includes: [
      {
        label: 'Research',
        value: 'Real complaints',
        detail: 'We go through Instagram and Facebook and read what people are really saying. The ads are built around what they complain about.',
      },
      {
        label: 'Creative',
        value: 'A whole batch',
        detail: 'We make a lot of ads and A/B test them against each other. The winners get the budget.',
      },
      {
        label: 'Follow-up',
        value: 'A text back',
        detail: 'Every ad lead gets an SMS follow-up, so nobody waits days to hear from you.',
      },
      {
        label: 'Tracking',
        value: 'Set up right',
        detail: 'Calls, forms and bookings are tracked from the first day. A lot of companies skip this step.',
      },
    ],
    steps: [
      {
        title: 'Read the market',
        description: 'We read the comments your customers leave on Instagram and Facebook until we know what really bothers them.',
      },
      {
        title: 'Make and test',
        description: 'We build a batch of ads around those complaints and run them against each other on Google and Meta.',
      },
      {
        title: 'Text every lead',
        description: 'When someone fills out the form, they get a text back. Speed is what keeps a lead from going cold.',
      },
      {
        title: 'Find the leak',
        description: 'We follow each lead from the ad to the website to the follow-up, and fix the part where people drop off.',
      },
    ],
    proof: {
      headline: 'Where do\nleads get lost?',
      body: 'A click can die at the ad, on the website or in the follow-up. We track all three, so you know which one to fix and whose job it is.',
      stats: [
        { value: '120+', label: 'Projects delivered' },
        { value: '15', label: 'Active clients' },
        { value: '5', label: 'Years in the game' },
      ],
      link: { href: '/work', label: 'See the work' },
    },
    faqs: [
      {
        q: 'Which ad platforms do you run?',
        a: 'Google Ads and Meta Ads, which covers Facebook and Instagram.',
      },
      {
        q: 'Do you make the ads or just run them?',
        a: 'We make them. We research what your customers complain about, build a batch of ads around it and test them against each other.',
      },
      {
        q: 'What happens after someone clicks?',
        a: 'Every ad lead gets an SMS follow-up. We also check the website they land on and how fast your team answers, because a good ad can still lose the customer after the click.',
      },
      {
        q: 'What does ad management cost?',
        a: SCOPED_PRICE_LINE,
      },
    ],
  },
  {
    slug: 'web-design',
    name: 'Websites',
    summary: 'SEO-ready websites and full redesigns. You click what you want changed, and every version is kept.',
    h1: 'WEB DESIGN\nIN LAS VEGAS',
    outlineFrom: 1,
    metaTitle: 'Web Design in Las Vegas, NV',
    metaDescription:
      'Web design for Las Vegas service businesses. SEO-ready websites and full redesigns, with a review link so you click what you want changed and every version is kept.',
    intro:
      'A new SEO-ready website, or a full redesign of the one you have. You review it by clicking on it, not by explaining it on a call.',
    price: SCOPED_PRICE_LINE,
    firstMove: 'fix',
    includes: [
      {
        label: 'The build',
        value: 'New or redesign',
        detail: 'A new website, or a full redesign of the one you already have.',
      },
      {
        label: 'SEO',
        value: 'Built in',
        detail: 'Set up for search from the first page, and matched to your Google Business Profile.',
      },
      {
        label: 'Your feedback',
        value: 'A review link',
        detail: 'Click through your site and leave a note on anything you do not like. Nothing gets forgotten after a call.',
      },
      {
        label: 'Changes',
        value: 'Every version kept',
        detail: 'Each round of changes is saved as its own version, so you can see what changed and when.',
      },
    ],
    steps: [
      {
        title: 'Find the leak',
        description: 'We look at where visitors drop off on your current site, and what a customer needs to see before they call.',
      },
      {
        title: 'Build it',
        description: 'We design and build the site, with a page for each service and the SEO set up as we go.',
      },
      {
        title: 'You click, we fix',
        description: 'We send you a review link. You click the part you want changed and write a note. We work through the list.',
      },
      {
        title: 'Launch and track',
        description: 'The site goes live with calls and forms tracked, so you can see what it brings in.',
      },
    ],
    proof: {
      headline: 'Notes,\nnot calls.',
      body: 'Feedback said on a call gets forgotten. Ours stays on the page: you click the part you want changed, write the note, and we update it.',
      stats: [
        { value: '120+', label: 'Projects delivered' },
        { value: '15', label: 'Active clients' },
        { value: '5', label: 'Years in the game' },
      ],
      link: { href: '/work', label: 'See the work' },
    },
    faqs: [
      {
        q: 'Can you redesign the website I already have?',
        a: 'Yes. We do full redesigns as well as new websites.',
      },
      {
        q: 'How do I tell you what to change?',
        a: 'We send you a review link. You click through the site and leave a note on anything you want changed. We go through every note and update the site, and each round is saved as its own version.',
      },
      {
        q: 'Is SEO included in the website?',
        a: 'Yes. The site is built SEO-ready, and we make sure it matches your Google Business Profile, down to the legal business name.',
      },
      {
        q: 'What does a website cost?',
        a: SCOPED_PRICE_LINE,
      },
    ],
  },
  {
    slug: 'local-seo',
    name: 'Local SEO',
    summary: 'Your Google Business Profile set up right, and a website that matches it down to the legal business name.',
    h1: 'LOCAL SEO\nIN LAS VEGAS',
    outlineFrom: 1,
    metaTitle: 'Local SEO in Las Vegas, NV',
    metaDescription:
      'Local SEO for Las Vegas service businesses. Google Business Profile setup, SEO on your website, and a site that matches your profile down to the legal business name. Calls tracked.',
    intro:
      'SEO is more than the website. We set up your Google Business Profile, do the SEO on your site and make the two match.',
    price: SCOPED_PRICE_LINE,
    firstMove: 'fix',
    includes: [
      {
        label: 'Google profile',
        value: 'Set up right',
        detail: 'We set up your Google Business Profile, with every service you offer listed on it.',
      },
      {
        label: 'The match',
        value: 'Down to the name',
        detail: 'Your website matches your Google Business Profile, all the way down to the legal business name.',
      },
      {
        label: 'Your website',
        value: 'SEO on the site',
        detail: 'A page for each service, with titles and headings that say what you do and where you do it.',
      },
      {
        label: 'Tracking',
        value: 'Calls counted',
        detail: 'Calls and forms are tracked, so you know what search brings in.',
      },
    ],
    steps: [
      {
        title: 'Check what is there',
        description: 'We compare your website, your Google Business Profile and your business details, and list everything that does not match.',
      },
      {
        title: 'Fix the profile',
        description: 'We set up the Google Business Profile properly and put all your services on it.',
      },
      {
        title: 'Fix the site',
        description: 'We do the SEO on your website and make it match the profile, word for word where it counts.',
      },
      {
        title: 'Track the calls',
        description: 'We set up tracking and report what search brings in every month.',
      },
    ],
    proof: {
      headline: 'One name.\nEverywhere.',
      body: 'A lot of companies sell SEO and only touch the website. If the site and the Google Business Profile do not match, the work does not hold. We do both.',
      stats: [
        { value: '120+', label: 'Projects delivered' },
        { value: '15', label: 'Active clients' },
        { value: '5', label: 'Years in the game' },
      ],
      link: { href: '/tools/google-business-profile-audit', label: 'Check your Google profile free' },
    },
    faqs: [
      {
        q: 'Is SEO just about my website?',
        a: 'No. For a local business the Google Business Profile matters as much as the site, and the two have to match, down to the legal business name.',
      },
      {
        q: 'Do you set up my Google Business Profile?',
        a: 'Yes. We set it up, list every service on it and make sure your website says the same thing.',
      },
      {
        q: 'How fast does SEO work?',
        a: 'Search takes months, not days. If you need calls this week, ads are the faster tool, and we run those too.',
      },
      {
        q: 'What does local SEO cost?',
        a: SCOPED_PRICE_LINE,
      },
    ],
  },
];

export const getServicePage = (slug: string) => SERVICE_PAGES.find((s) => s.slug === slug);
