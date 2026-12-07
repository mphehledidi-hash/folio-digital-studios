# MÖLT — Folio Digital Studios template

Static HTML, CSS and JavaScript recreation of the supplied MÖLT template. The original 1920×1080 backgrounds and 38.25-second, 24 fps film are in `assets/`. There is no production build step or backend.

## Run and deploy

Serve the root with `python -m http.server 3000`, then visit http://localhost:3000. Cloudflare Pages uses framework preset **None**, an empty build command and the repository root as its output directory. Node dependencies are only for browser tests.

## Playback and navigation

- Desktop automatically plays and loops the original film. The keyframes in `timeline.css` are driven by the video's clock, so the live HTML text follows the metallic morphs. Scrolling does not scrub the film.
- Pause/Play and Replay control playback. Section links select and pause complete scenes at 9.3, 21.5 and 35.5 seconds. Direct `#drop`, `#form` and `#core` URLs and browser history work too.
- The side rail advances Drop → Form → Core → Drop. Inactive scenes are inert and hidden from assistive technology.
- Opening an information or film dialog pauses the background; closing it resumes only if it was playing before the dialog opened.
- On hosts without HTTP byte-range support, the first scene jump downloads a complete Blob of the same film to enable reliable seeking. This may show “Loading scene…” briefly. The Blob is reused for later jumps. Range-capable hosts retain native streaming.
- At widths of 800px or less, with reduced motion enabled, or if video playback fails, all three sections remain available as a static scrolling page. Mobile and reduced-motion entry do not preload the background film.

## Verification

```sh
npm ci
npx playwright install chromium
npm test
```

To use an installed Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its executable. The suite starts its own local server and checks hosts with and without byte ranges, scene links, history, rapid navigation, playback controls, dialogs, looping, responsive/motion changes and failed-media fallback. It blocks external font requests to keep these checks independent of CDNs.

## Template scope

Google Fonts are optional; system fonts are used when unavailable. Small arrows, dots and rings are CSS approximations. Mobile is a responsive adaptation because the supplied design contains only desktop frames.

Research, Pricing, Docs, access requests, sales and footer links open labeled prototype dialogs. The template does not supply destination pages, a contact endpoint or legal content. Product claims and testimonials remain template sample copy.
