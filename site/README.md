# Hosting the app (Freebuff Sites)

Shade is a static single-page app. `npm run build` writes `dist/`. `worker.mjs` only serves those files with `env.ASSETS.fetch(request)`, and `manifest.json` tells the Sites deploy tool where the worker and `dist/` are.

- `site.json` — the site id and URLs. Live demo: <https://shade-s5p9up-preview.freebuff.site> (preview, published). The production address `https://shade-s5p9up.freebuff.site` is reserved and not published.
- `manifest.json` — the deploy manifest. Its two paths (`modules[0].path` and `assetsDirectory`) are absolute paths on the machine that deployed the site. On another machine, change them to the full path of `site/worker.mjs` and `dist/` in your checkout before you deploy.
- `compatibilityDate` in the manifest is the deploy date; update it if the hosting runtime asks for a newer one.

Deploy steps, from the repository root:

```bash
npm run build
# point the two paths in site/manifest.json at this checkout, then deploy
# site/manifest.json with the Sites deploy tool:
#   action: deploy, environment: preview (or production), manifestPath: site/manifest.json
```

The app has no server code, no database and no secrets, so nothing else is needed.
