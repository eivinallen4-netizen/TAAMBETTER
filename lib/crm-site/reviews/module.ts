import { z } from 'zod';
import { OpError, defineModule, defineOp } from '@taam/crm/server';
import { reviewApi, reviewsConfig } from './remote';
import { reviewRequestsText } from './text';

// Site reviews: TAAM makes a review link for a client's website and sends it to them. The
// client opens it, clicks the things they want changed on their live site, and sends notes.
// Here the team sees every request, rephrases it if needed (the client's own words are kept),
// adds its own, and pushes them to Claude. Claude works through the pushed ("queued") ones with
// list_review_requests and update_review_requests, and its reply shows on the client's link.
// The data lives in the review app (see remote.ts). The screen is app/admin/reviews/page.tsx.

const PERMISSION = 'reviews:manage';
const STATUSES = ['new', 'queued', 'in_progress', 'done', 'wont_do'] as const;

export interface ReviewLink {
  id: number;
  label: string;
  client_name: string | null;
  site_url: string;
  share_url: string;
  active: boolean;
  created_at: string;
  counts: { new: number; queued: number; in_progress: number; done: number; wont_do: number; total: number } | null;
}

export interface ReviewRequest {
  id: number;
  link_id: number;
  link_label: string | null;
  site_url: string | null;
  author: 'client' | 'host';
  status: (typeof STATUSES)[number];
  page_path: string;
  page_url: string | null;
  note: string;
  original_note: string;
  rephrased: boolean;
  element: { selector: string | null; text: string | null; html: string | null } | null;
  reply: string | null;
  /** Photos the client attached (e.g. a new team photo to put on the page). `url` downloads the original. */
  photos: { id: string; url: string; filename: string; mime: string; size: number; width: number | null; height: number | null }[];
  created_at: string;
  updated_at: string;
  /** The version (round of site changes) this request was finished in. Null until it ships. */
  version?: { id: number; number: number } | null;
}

/** One round of changes to a client's site, tied to the git commit that put it live. */
export interface ReviewVersion {
  id: number;
  link_id: number;
  /** 1, 2, 3… per review link. */
  number: number;
  commit_sha: string | null;
  commit_url: string | null;
  /** Short summary of the round. The client reads it on their review link. */
  note: string | null;
  created_at: string;
  counts: { done: number; wont_do: number; total: number } | null;
}

/** Lower-case host of an address typed with or without https://, or '' if it isn't one. */
function hostOf(url: string): string {
  try {
    return new URL(/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`).host.toLowerCase();
  } catch {
    return '';
  }
}

const LIMIT_ALL = 500;

const zLinkId = z.number().int().positive().describe('Review link id');
const zRequestId = z.number().int().positive().describe('Review request id');
const zVersionId = z.number().int().positive().describe('Review version id');
const zStatus = z.enum(STATUSES);

const operations = [
  defineOp({
    name: 'list_review_links',
    description:
      'Every site review link: the client site, the share link to send the client, whether it is on, and how many requests it has by status (new = sent by the client and waiting for TAAM, queued = pushed to Claude, in_progress, done, wont_do).',
    method: 'GET',
    path: '/reviews/links',
    permission: PERMISSION,
    readOnly: true,
    input: z.object({}),
    run: async () => {
      const cfg = reviewsConfig();
      if (!cfg) return { configured: false, review_app_url: null, links: [] as ReviewLink[] };
      const { links } = await reviewApi<{ links: ReviewLink[] }>('GET', '/links');
      return { configured: true, review_app_url: cfg.url, links };
    },
  }),
  defineOp({
    name: 'create_review_link',
    description:
      "Make a site review link for a client's website. Returns { link } with share_url: send that to the client. They open it, click what they want changed on their live site and send notes.",
    method: 'POST',
    path: '/reviews/links',
    permission: PERMISSION,
    openWorld: true,
    input: z.object({
      site_url: z.string().trim().min(3).max(500).describe('The client website, e.g. https://clientsite.com (may include the page to start on)'),
      label: z.string().trim().max(160).optional().describe("Name for this review round, e.g. 'Wave homepage round 2'"),
      client_name: z.string().trim().max(160).optional().describe('Client or contact name, shown on their review page'),
    }),
    run: async (input) =>
      reviewApi<{ link: ReviewLink }>('POST', '/links', { target_url: input.site_url, label: input.label ?? '', client_name: input.client_name || null }),
  }),
  defineOp({
    name: 'update_review_link',
    description:
      'Change a review link: its client website (site_url, e.g. when the site moves to a new domain; the share link stays the same), its name, its client name, or turn it off/on (active). A link that is off stops working for the client. Returns { link }.',
    method: 'PATCH',
    path: '/reviews/links/{id}',
    permission: PERMISSION,
    openWorld: true,
    input: z.object({
      id: zLinkId,
      site_url: z.string().trim().min(3).max(500).optional().describe('New client website address, e.g. https://clientsite.com'),
      label: z.string().trim().max(160).optional(),
      client_name: z.string().trim().max(160).optional(),
      active: z.boolean().optional(),
    }),
    run: async ({ id, site_url, ...patch }) => {
      const res = await reviewApi<{ link: ReviewLink }>('PATCH', `/links/${id}`, { ...patch, ...(site_url ? { target_url: site_url } : {}) });
      // An older review app drops target_url without an error; say so instead of reporting a save.
      if (site_url && hostOf(res.link.site_url) !== hostOf(site_url)) {
        throw new OpError(502, 'The review app didn’t take the new website address. It needs updating before sites can be changed.');
      }
      return res;
    },
  }),
  defineOp({
    name: 'open_review_as_host',
    description:
      'A one-time sign-in link (valid 5 minutes) that opens a review link as TAAM: anything added there is marked as TAAM\'s own and hidden from the client. For people in the admin; not something to send a client.',
    method: 'POST',
    path: '/reviews/links/{id}/host-url',
    permission: PERMISSION,
    openWorld: true,
    input: z.object({ id: zLinkId }),
    run: async ({ id }) => reviewApi<{ url: string; expires_at: string }>('POST', `/links/${id}/host-url`, {}),
  }),
  defineOp({
    name: 'list_review_requests',
    description:
      'Change requests from site reviews. Defaults to status "queued": only what TAAM reviewed and pushed to Claude. Each one has `note` (the instruction to carry out, possibly rephrased by TAAM), `original_note` (the client\'s own words), the page (page_url) and the exact element clicked (CSS selector, visible text, HTML snippet) so it can be found in the site\'s source, and `photos` the client attached (download each `url` into the site\'s images when the note asks for it; add ?download=1 to save with its filename). ' +
      'Workflow for Claude: set a request to in_progress when starting, make the change in the site\'s code, then update_review_requests with status done and a one-sentence plain-language reply for the client (or wont_do with the reason).',
    method: 'GET',
    path: '/reviews/requests',
    permission: PERMISSION,
    readOnly: true,
    input: z.object({
      status: z.enum([...STATUSES, 'all']).optional().describe('Default "queued". Use "all" for everything.'),
      link_id: zLinkId.optional().describe('Only this review link'),
      version_id: zVersionId.optional().describe('Only requests finished in this version (use with status "all")'),
      limit: z.number().int().min(1).max(500).optional(),
    }),
    run: async ({ status, link_id, version_id, limit }) => {
      const q = new URLSearchParams({ status: status ?? 'queued' });
      if (link_id) q.set('link_id', String(link_id));
      if (version_id) q.set('version_id', String(version_id));
      if (limit) q.set('limit', String(limit));
      return reviewApi<{ requests: ReviewRequest[] }>('GET', `/requests?${q}`);
    },
  }),
  defineOp({
    name: 'list_all_site_reviews',
    description:
      'Every site review at once, to look over all of them: each review link (client site, share link, on/off, counts by status) and every request in any status. ' +
      'format "text" (default) gives `text`: a plain-text list grouped by site (page, element clicked, the change, the client’s own words, photos, the reply), ready to read or paste. ' +
      'format "json" gives the requests as data nested under each link (without the element HTML; use get_review_request for that). ' +
      `Keeps the newest ${LIMIT_ALL} when there are more (\`truncated\` and \`total\` say so). To work the pushed queue use list_review_requests. Filter with status (default "all") or link_id.`,
    method: 'GET',
    path: '/reviews/all',
    permission: PERMISSION,
    readOnly: true,
    input: z.object({
      status: z.enum([...STATUSES, 'all']).optional().describe('Default "all"'),
      link_id: zLinkId.optional().describe('Only this review link'),
      format: z.enum(['text', 'json']).optional().describe('Default "text"'),
    }),
    run: async ({ status, link_id, format }) => {
      const st = status ?? 'all';
      const q = new URLSearchParams({ status: st, limit: String(LIMIT_ALL), newest: '1' });
      if (link_id) q.set('link_id', String(link_id));
      const [{ links }, { requests }] = await Promise.all([
        reviewApi<{ links: ReviewLink[] }>('GET', '/links'),
        reviewApi<{ requests: ReviewRequest[] }>('GET', `/requests?${q}`),
      ]);
      if (link_id && !links.some((l) => l.id === link_id)) throw new OpError(404, 'Review link not found');
      const shown = link_id ? links.filter((l) => l.id === link_id) : links;
      const total = shown.reduce((n, l) => n + (l.counts ? (st === 'all' ? l.counts.total : l.counts[st]) : 0), 0);
      const summary = {
        status: st,
        count: requests.length,
        total: Math.max(total, requests.length),
        truncated: total > requests.length,
      };
      const linkInfo = (l: ReviewLink) => ({ id: l.id, label: l.label, client_name: l.client_name, site_url: l.site_url, share_url: l.share_url, active: l.active, counts: l.counts });
      if (format === 'json') {
        return {
          ...summary,
          links: shown.map((l) => ({
            ...linkInfo(l),
            requests: requests
              .filter((r) => r.link_id === l.id)
              .map(({ element, link_label: _label, site_url: _site, ...r }) => ({ ...r, element: element ? { selector: element.selector, text: element.text } : null })),
          })),
        };
      }
      const cut = summary.truncated ? `\n(Showing the newest ${requests.length} of ${summary.total}. Filter by status or link_id to see the rest.)\n` : '';
      const text = requests.length ? reviewRequestsText(requests) : 'No site review requests match.\n';
      return { ...summary, links: shown.map(linkInfo), text: text + cut };
    },
  }),
  defineOp({
    name: 'get_review_request',
    description: 'One site review request with its full element details. Returns { request }.',
    method: 'GET',
    path: '/reviews/requests/{id}',
    permission: PERMISSION,
    readOnly: true,
    input: z.object({ id: zRequestId }),
    run: async ({ id }) => reviewApi<{ request: ReviewRequest }>('GET', `/requests/${id}`),
  }),
  defineOp({
    name: 'update_review_requests',
    description:
      'Change one or more site review requests: status (new, queued = push to Claude, in_progress, done, wont_do), note (rephrase the instruction; the client\'s original words are kept), and/or reply (shown to the client on their review link). Returns { changed, requests }.',
    method: 'PATCH',
    path: '/reviews/requests',
    permission: PERMISSION,
    openWorld: true,
    input: z.object({
      ids: z.array(zRequestId).min(1).max(500),
      status: zStatus.optional(),
      note: z.string().trim().min(1).max(4000).optional(),
      reply: z.string().max(2000).optional().describe('Shown to the client, e.g. "Changed the headline to …". Send "" to clear it.'),
    }),
    run: async (input) => reviewApi<{ changed: number; requests: ReviewRequest[] }>('PATCH', '/requests', input),
  }),
  defineOp({
    name: 'add_review_request',
    description:
      "Add TAAM's own change request to a review link (the client won't see it). With push true it goes straight to Claude (queued). Returns { request }.",
    method: 'POST',
    path: '/reviews/requests',
    permission: PERMISSION,
    openWorld: true,
    input: z.object({
      link_id: zLinkId,
      note: z.string().trim().min(1).max(4000).describe('What should change'),
      page_path: z.string().trim().max(500).optional().describe('Page on the site, e.g. /about. Default /'),
      push: z.boolean().optional().describe('Push straight to Claude'),
    }),
    run: async (input) => reviewApi<{ request: ReviewRequest }>('POST', '/requests', input),
  }),
  defineOp({
    name: 'list_review_versions',
    description:
      'The versions of one review link, newest first. A version is one round of changes to the client site, tied to the git commit that put it live: its number (1, 2, 3…), commit, date, the note the client reads, and how many requests it finished. To see what was asked for and what got completed in a version, call list_review_requests with status "all" and its version_id.',
    method: 'GET',
    path: '/reviews/links/{id}/versions',
    permission: PERMISSION,
    readOnly: true,
    input: z.object({ id: zLinkId }),
    run: async ({ id }) => reviewApi<{ versions: ReviewVersion[] }>('GET', `/links/${id}/versions`),
  }),
  defineOp({
    name: 'create_review_version',
    description:
      'Record a new version of a client site after a round of review changes is live. Workflow for Claude: once the site repo is committed and deployed, call this once per review link with the commit hash (`git rev-parse HEAD` in the site repo), the commit page on GitHub if there is one, a one-sentence plain summary for the client (no mention of Claude, code, commits or deploys), and the ids of every request finished in this round (done or wont_do). Those requests then show under this version on the client’s review link and in Site reviews. Returns { version }.',
    method: 'POST',
    path: '/reviews/links/{id}/versions',
    permission: PERMISSION,
    openWorld: true,
    input: z.object({
      id: zLinkId,
      commit_sha: z
        .string()
        .trim()
        .regex(/^[0-9a-f]{7,40}$/i, 'A git commit hash, 7 to 40 hex characters')
        .optional()
        .describe('Commit of the client site repo that carries this round of changes'),
      commit_url: z.string().trim().url().max(500).optional().describe('Link to that commit, e.g. on GitHub. Only the team sees it.'),
      note: z.string().trim().max(500).optional().describe('One plain sentence about this round, shown to the client, e.g. "Updated the homepage headline and team photos."'),
      request_ids: z.array(zRequestId).max(500).optional().describe('Requests finished in this round. They must belong to this link.'),
    }),
    run: async ({ id, ...body }) => reviewApi<{ version: ReviewVersion }>('POST', `/links/${id}/versions`, body),
  }),
  defineOp({
    name: 'delete_review_request',
    description: 'Delete a site review request for good. Ask before doing this.',
    method: 'DELETE',
    path: '/reviews/requests/{id}',
    permission: PERMISSION,
    openWorld: true,
    input: z.object({ id: zRequestId }),
    run: async ({ id }) => reviewApi<{ removed: boolean }>('DELETE', `/requests/${id}`),
  }),
];

export const taamReviewsModule = defineModule({
  id: 'taam-reviews',
  label: 'Site reviews',
  description: 'Review links for client websites: clients click what to change on their live site, the team pushes the requests to Claude.',
  // Owner and admins (they hold every permission); no other role.
  permissions: { [PERMISSION]: [] },
  nav: [{ group: 'Marketing', label: 'Site reviews', href: '/reviews', icon: 'PenLine', permission: PERMISSION, order: 540 }],
  operations,
});
