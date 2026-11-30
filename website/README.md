# Evoluma website

The public site at evoluma.app: front page, privacy policy, terms of use and support.

- Change the wording of the legal pages in `content/legal/*.json` (the app uses the same files), then run `npm run website:build`.
- Change the App Store link or prices in `website/site.config.json`, then run `npm run website:build`.
- Everything else on the front page and support page is in `scripts/build-website.mjs`.
- Commit the built files. The host just serves this folder; there's no build step on the server.

Hosting (Cloudflare, free). Either way, every push to main updates the site.
- Worker (Workers & Pages, Create, Import a repository): root directory `website`, build command empty, deploy command `npx wrangler deploy`. `wrangler.jsonc` here tells it to serve this folder; its `name` must match the Worker's name in the dashboard. `.assetsignore` keeps the config and this README off the site.
- Pages (Workers & Pages, Create, Pages tab, Connect to Git): root directory `website`, framework None, build command and output directory empty. Pages ignores `wrangler.jsonc`.
Then add the custom domain evoluma.app.

No analytics, cookies or third-party requests: fonts and photos are served from this folder. Photos are AI-generated (see content/images/image-manifest.json) and the footer says they're illustrative.
