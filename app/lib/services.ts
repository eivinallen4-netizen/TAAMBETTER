export interface ServiceInfo {
  name: string;
  description: string;
}

const DESCRIPTIONS: Record<string, string> = {
  'organic video': 'We come to you, film it on pro cameras and edit it in house. 30 short videos and 3 long-form a month.',
  'paid ads': 'Google Ads and Meta Ads. We read what your customers complain about online, build the ads around it and test a batch against each other.',
  websites: 'SEO-ready websites and full redesigns. You get a review link: click what you want changed, and every version is kept.',
  'local seo': 'Your Google Business Profile set up right, and a website that matches it all the way down to the legal business name.',
  'sms follow-up': 'Every ad lead gets a text back, so nobody waits days to hear from you.',
  tracking: 'Calls, forms and bookings tracked from the first day, so we can see where customers get lost and fix that part.',
  'content strategy': 'Who needs to see you, where they are, and what makes them stop. Built around the goals you set, not a template.',
  'creation & design': 'Video, photo, design and copy made to make people say WOW. Your work and your people, shown the way they deserve.',
  'development': 'Websites and landing pages that turn all that attention into calls, bookings and sales.',
  'campaign execution': 'We plan it, shoot it, edit it and post it. One team doing the work, so nothing waits on a handoff.',
  'performance optimization': 'We watch what brings in customers, do more of it and cut what doesn\'t. Then we prove it again next month.',
  branding: 'Identity systems, naming, and guidelines built to survive contact with the real world.',
  'web design': 'Marketing sites and product interfaces designed around what visitors are actually trying to do.',
  'digital development': 'Front-to-back build — from static marketing sites to headless e-commerce and internal tools.',
  'creative strategy': 'Positioning, messaging, and campaign planning that gives every deliverable a reason to exist.',
  'content creation': 'Photography, video, and copy produced on a schedule you can actually plan around.',
};

export function getServiceInfo(name: string): ServiceInfo {
  const description =
    DESCRIPTIONS[name.trim().toLowerCase()] ??
    `Dedicated ${name.toLowerCase()} work, scoped and staffed by the people who deliver it.`;
  return { name, description };
}
