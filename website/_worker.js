// Cloudflare Worker for evoluma.app. Static pages are served from website/ as before; this script
// only adds two routes for Refer a friend (1 December 2026):
//   /r/CODE  the invite page (invite.html), for friends who don't have the app yet;
//   /.well-known/apple-app-site-association  lets iOS open /r/CODE links straight in the app.
// apple_team_id lives in site.config.json (Apple Developer, Membership details, Team ID).
import site from './site.config.json';

const BUNDLE_ID = 'app.evoluma';
const INVITE = /^\/r\/[A-Za-z0-9]{4,12}\/?$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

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
