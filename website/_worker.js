// Cloudflare Worker for evoluma.app. Static pages are served from website/ as before; this script
// only adds a few routes:
//   /r/CODE  the invite page (invite.html), for friends who don't have the app yet;
//   /.well-known/apple-app-site-association  lets iOS open /r/CODE links straight in the app;
//   POST /api/launch-list  the "Tell me at launch" form (8 December 2026). Adds the email to the
//     Supabase launch_list table through the join_launch_list function (supabase/launch_list.sql).
// apple_team_id and supabase_url live in site.config.json. The Supabase publishable key is a
// Worker secret, SUPABASE_PUBLISHABLE_KEY (Cloudflare dashboard, the Worker, Settings,
// Variables and Secrets). Secrets survive deploys; plain variables would be wiped by wrangler.
import site from './site.config.json';

const BUNDLE_ID = 'app.evoluma';
const INVITE = /^\/r\/[A-Za-z0-9]{4,12}\/?$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function reply(request, status, code) {
  // The form works without JavaScript too: a normal form post gets sent back to the page.
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  if (!wantsJson) {
    const back = new URL('/', request.url);
    back.searchParams.set('launch', code);
    back.hash = 'launch';
    return Response.redirect(back.toString(), 303);
  }
  return new Response(JSON.stringify({ ok: status === 200, code }), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

async function joinLaunchList(request, env) {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });

  const origin = request.headers.get('origin');
  if (origin && new URL(origin).hostname !== new URL(request.url).hostname) return reply(request, 403, 'error');

  let email = '';
  let trap = '';
  let source = 'website';
  try {
    const type = request.headers.get('content-type') || '';
    if (type.includes('application/json')) {
      const body = await request.json();
      email = String(body.email || '');
      trap = String(body.company || '');
      source = String(body.source || source);
    } else {
      const form = await request.formData();
      email = String(form.get('email') || '');
      trap = String(form.get('company') || '');
      source = String(form.get('source') || source);
    }
  } catch {
    return reply(request, 400, 'invalid');
  }

  // Bots fill the hidden "company" field. Pretend it worked and store nothing.
  if (trap) return reply(request, 200, 'joined');

  email = email.trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) return reply(request, 400, 'invalid');

  const key = env.SUPABASE_PUBLISHABLE_KEY;
  if (!site.supabase_url || !key) return reply(request, 503, 'error');

  const res = await fetch(`${site.supabase_url}/rest/v1/rpc/join_launch_list`, {
    method: 'POST',
    headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ p_email: email, p_source: source.slice(0, 40) }),
  });
  if (res.ok) return reply(request, 200, 'joined');
  return reply(request, res.status === 400 ? 400 : 502, res.status === 400 ? 'invalid' : 'error');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/launch-list') return joinLaunchList(request, env);

    if (url.pathname === '/.well-known/apple-app-site-association' || url.pathname === '/apple-app-site-association') {
      if (!site.apple_team_id) return new Response('Not found', { status: 404 });
      const body = {
        applinks: {
          details: [
            {
              appIDs: [`${site.apple_team_id}.${BUNDLE_ID}`],
              components: [{ '/': '/r/*', comment: 'Refer a friend invites' }],
            },
          ],
        },
      };
      return new Response(JSON.stringify(body), {
        headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=3600' },
      });
    }

    if (INVITE.test(url.pathname)) {
      const page = await env.ASSETS.fetch(new Request(new URL('/invite', url), request));
      return new Response(page.body, { status: 200, headers: page.headers });
    }

    return env.ASSETS.fetch(request);
  },
};
