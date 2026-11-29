# Evoluma website

The public site at evoluma.app: front page, privacy policy, terms of use and support.

- Change the wording of the legal pages in `content/legal/*.json` (the app uses the same files), then run `npm run website:build`.
- Change the App Store link or prices in `website/site.config.json`, then run `npm run website:build`.
- Everything else on the front page and support page is in `scripts/build-website.mjs`.
- Commit the built files. The host just serves this folder; there's no build step on the server.

Hosting (Cloudflare Pages, free): connect the GitHub repo, production branch `main`, framework "None", build command empty, output directory `website`. Then add the custom domain evoluma.app. Every push to main updates the site.

No analytics, cookies or third-party requests: fonts and photos are served from this folder. Photos are AI-generated (see content/images/image-manifest.json) and the footer says they're illustrative.
