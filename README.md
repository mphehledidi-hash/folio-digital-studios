# Folio Digital Studios

A static HTML, CSS and JavaScript site with the original liquid-metal film, responsive Folio content and a portfolio of live projects. No production build or backend is required.

## Run and deploy

Serve the repository root with `python -m http.server 3000`. Cloudflare Pages uses framework preset **None**, an empty build command and the repository root as the output directory. Node dependencies are only for browser tests.

## Motion and performance

- On desktop, the introduction plays automatically. Scrolling advances one liquid transformation and holds the finished scene. Services hands off to the portfolio before the closing scene. Section links, keyboard navigation and browser history remain available.
- The film clock drives the paused CSS timeline through a shared negative animation delay. This keeps text and geometry synchronized in Chromium and WebKit, including after seeking and viewport changes.
- The 1080p film delivery copy is `assets/molt-film-web.mp4` (7.5 MB, with a keyframe every second for responsive scene seeking). A range probe retains native streaming on supporting hosts; a full response is reused as a Blob on hosts that ignore byte ranges. The original 17.9 MB source film is retained.
- At widths of 800px or less, the three complete original transformations play as 24 fps animated WebP compositions in normal scrolling content. Only the next approaching scene is fetched. A small first-frame poster covers loading; the responsive HTML artwork replaces the completed animation.
- Mobile animations release their decoded image when offscreen, in another tab or behind a dialog. Returning restarts an unfinished transformation from the cached download. Each completed scene runs once per mobile session. Slow or failed animation requests reveal the HTML content automatically.
- Mobile entry does not fetch the desktop film. WebP still images replace the large PNG backgrounds. Reduced-motion preferences expose the static content without fetching liquid animations or the film.

## Verification

```sh
npm ci
npx playwright install chromium webkit
npm test
PLAYWRIGHT_ENGINE=webkit npm test
```

For system Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. Tests check actual changing liquid frames, all three mobile sequences, lazy loading, offscreen/tab/dialog interruptions, failed or slow media, narrow layouts, reduced motion, desktop animation holds, portfolio navigation, history and servers with and without byte ranges. Third-party fonts are blocked to keep the suite independent of external services. Browser emulation does not substitute for testing on physical phones.

Original media remains in `assets/`; the mobile sequence generator is `scripts/build-liquid.sh`. Portfolio content is in `portfolio-data.js`. Google Fonts have system-font fallbacks.

The desktop delivery film can be regenerated with FFmpeg:

```sh
ffmpeg -i assets/molt-film.mp4 -an -c:v libx264 -preset medium -crf 27 \
  -g 24 -keyint_min 24 -sc_threshold 0 -pix_fmt yuv420p -movflags +faststart \
  assets/molt-film-web.mp4
```
