# Folio Digital Studios

Static HTML, CSS and JavaScript for the Folio studio and its separate `portfolio.html` page. Cloudflare Pages serves the repository root without a production build step.

## Motion

The hero, three service cards, and closing “Let’s create” blob use 800 px-wide, hardware-decoded clips at 50 fps. Every formation takes 1.4 seconds, with the same encoding quality as the hero. Service clips are built directly from the original film's 520–544×664 crops and resampled with Lanczos to 800×976–1022, preserving their taller proportions. The closing blob is built from its original 640×640 crop and resampled to 800×800 with the same method. Approaching clips preload one viewport ahead and start with the first 8% (at most 40 px) visible; up to two can play together.

The moving surface remains on screen, naturally holding its final frame as the card. Copy inside each blob stays hidden until actual playback completion, then fades in over 550 ms with a 35 ms stagger. Inline concealment prevents first-paint flashes, and blocked playback waits for a decoded matching chrome still before exposing text. Reduced-motion preferences show the finished content immediately. The process labels use rendered chrome droplets, and portfolio material spreads across its surface before revealing text.

Regenerate hardware clips with `python scripts/build-hero-video.py`, `python scripts/build-service-videos.py`, and `python scripts/build-core-video.py`. The service and closing builders also write matching high-resolution stills and `assets/liquid/hd/{service,core}-video-manifest.json`, including both source and output dimensions.

Desktop retains the original scroll-driven scenes and live HTML overlays. A shared CSS timeline delay keeps the text synchronized after seeking. The 1080p delivery film uses one-second keyframes and is approximately 7.5 MB; the original 17.9 MB film is retained. Video hosts that ignore byte ranges use a complete local Blob. The original PNG backgrounds are retained, while the site uses lighter WebP copies.

## Development and checks

The shared contact modal uses `contact.js` and `contact.css`. Visitors can select services and add an optional project note to a prepared `mailto:` draft, or use direct email, phone, and copy-email actions. No form data is submitted or stored persistently. Closing and reopening on the same page retains the draft, and closing restores keyboard focus and page scroll. Run `node --test tests/contact.test.cjs` to check the email handoff, clipboard fallback, keyboard navigation and responsive layout.

```sh
python -m http.server 3000
npm ci
npx playwright install chromium webkit
npm test
PLAYWRIGHT_ENGINE=webkit npm test
node scripts/test-mobile.cjs
```

Use `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` for an installed Chromium. Tests inspect actual changing pixels, source resolution, stable geometry, gradual text appearance, interruptions, offscreen preloading, reduced motion, portfolio interaction, and desktop navigation. The separate layout check covers five phone/tablet widths. Browser emulation does not replace testing on physical devices.

Regenerate mobile delivery assets with FFmpeg, Python, Pillow, NumPy and SciPy installed:

```sh
python scripts/build-mobile-hd.py
```

The script writes transparent clips, matching final frames, the process droplet and a duration/dimension manifest into `assets/liquid/hd/`. Crop coordinates are derived from the original `assets/molt-film.mp4`; frames play at 20 ms each. `python scripts/build-mobile-hd.py --retime` updates timing without re-encoding the artwork.
