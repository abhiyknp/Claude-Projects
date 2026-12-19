// BUD & THINGS · rebuild the site (a Supabase Edge Function).
//
// The real pages (an address, title and description for every product and page) are built into the site by GitHub. When the owner
// saves a product or a Search & links field in the Owner view, the page calls this function, which asks GitHub to build the site
// again. The new pages are live about three minutes later. Only the signed-in owner can call it.
//   { }   start a rebuild
// Needs one secret (saved in Supabase, never in this repository): GITHUB_DISPATCH_TOKEN, a fine-grained GitHub token for the
// shop's repository with the single permission "Actions: Read and write". Optional: GITHUB_REPO (default abhiyknp/Claude-Projects).
// Until the secret is saved the function answers { ok: false, reason: 'not_set_up' } and nothing else happens.
import { env, allowed, isOwner, reply, cors } from '../_shared/util.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== 'POST') return reply(req, 405, { error: 'method_not_allowed' });
  try {
    if (!(await isOwner(req))) return reply(req, 403, { error: 'owner_only' });
    // many saves in a row make one build (GitHub also cancels a build that a newer one replaces), so a low limit is plenty
    if (!(await allowed(req, 'rebuild', 12, '1 hour'))) return reply(req, 429, { error: 'too_many_requests' });
    const token = env('GITHUB_DISPATCH_TOKEN'); if (!token) return reply(req, 200, { ok: false, reason: 'not_set_up' });
    const repo = env('GITHUB_REPO') || 'abhiyknp/Claude-Projects';
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return reply(req, 200, { ok: false, reason: 'bad_repo' });
    const r = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/pages.yml/dispatches`, { method: 'POST',
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'bud-and-things-rebuild', 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref: 'main' }) });
    if (r.status === 204) return reply(req, 200, { ok: true });
    console.warn('rebuild: GitHub answered ' + r.status); // the token or the repository is wrong; the answer text is not passed on
    return reply(req, 200, { ok: false, reason: r.status === 401 || r.status === 403 || r.status === 404 ? 'token_rejected' : 'github_error' });
  } catch (e) { console.error('rebuild failed', e); return reply(req, 500, { error: 'server_error' }); }
});
