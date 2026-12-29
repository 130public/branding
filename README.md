# Branding

Standalone OneThirty Public branding exploration website. The overview links
to one dedicated page per exploration; the first is the current homepage's
live `130public` Three.js wordmark.

## Run

Requires Node.js 22 or later.

```sh
npm ci
npm run dev
```

Open <http://127.0.0.1:4317>. The preview builds once at startup; restart it
after source changes. `PORT` overrides the default port.

```sh
npm run build
npm test
npm run test:browser
```

Browser checks require a running preview and Playwright Chromium
(`npx playwright install chromium` if missing). `TEST_URL` overrides the URL.
The static site is built in `dist/`. `netlify.toml` describes a future hosting
build only; this repository does not configure or perform a deployment.
Serve at a domain root, not a subdirectory.

## Add an exploration

Add an HTML fragment to `pages/`, register its dedicated route in
`build.mjs`, and add matching sidebar and overview links. Keep future
explorations separate; no placeholder pages are published.

## Provenance and licenses

`vendor/onethirty.css` is the pinned, generated canonical stylesheet from
the OneThirty Public design-system theme. The white wordmark header markup
follows that theme; `styles.css` adapts the documentation shell for branding
using its typography, spacing and semantic color tokens. No network fonts
or proprietary font binaries are included.

`masthead.mjs` and `masthead-motion.mjs` are unchanged snapshots of the current
homepage implementation. They preserve all-pair optical spacing, transparent
rendering, theme colors, shadow, container-local X/Z pointer motion, fixed yaw,
pause, reduced-motion and offscreen/hidden-page lifecycle. `exploration.mjs`
owns the page's theme controls and mounting/disposal.

Three.js 0.182.0 is MIT licensed. Its bundled Helvetiker Bold outline data
uses the accompanying font license. Both notices are retained in `vendor/`
and copied to the site's public assets at build time. `vendor/SHA256SUMS`
records exact source snapshot hashes. The OneThirty sources are reused with
the owner's authorization; this repository does not grant a new license
for that material. No commercial font reference or private product source
is included.
