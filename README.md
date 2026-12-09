# Folio Digital Studios

Static HTML, CSS and JavaScript for the Folio studio and its separate `portfolio.html` page. Cloudflare Pages serves the repository root without a production build step.

## Motion

Mobile uses native-resolution crops of the original film: 800×720 for the studio, 520–544×664 for services, and 640×640 for the closing scene. Each transparent animated WebP finishes on the same geometry and resolution as its still background. Background removal is performed during asset generation, rather than running pixel-by-pixel on the phone. Approaching clips preload one viewport ahead and start with the first 8% (at most 40 px) visible. Up to two clips can play together as the next card enters; interrupted clips restart from the cached download.

Finished cards stay hidden from the first enhanced paint until they form. Formation takes 1.4–1.82 seconds, retaining every original frame. The same one-shot media remains on screen, naturally holding its final frame as the card surface: no opacity crossfade, replacement image or timed background swap. Service text starts fading in during the final 260 ms, over 550 ms with a 35 ms stagger. The hero uses a small 800×720 hardware-decoded clip and starts its copy fade only after the playback ended event, retaining its last frame; delayed or paused playback cannot reveal copy early. Its inline concealment rule prevents a first-paint flash, and blocked playback waits for a decoded chrome still before exposing text. Regenerate this clip with `python scripts/build-hero-video.py`. The four process droplets use actual rendered chrome. On the portfolio page, the chrome starts as a small flattened pool, spreads across the surface, then reveals the text. Layout height remains stable throughout. Reduced-motion preferences show the finished content immediately, and failed media requests restore readable content.

Desktop retains the original scroll-driven scenes and live HTML overlays. A shared CSS timeline delay keeps the text synchronized after seeking. The 1080p delivery film uses one-second keyframes and is approximately 7.5 MB; the original 17.9 MB film is retained. Video hosts that ignore byte ranges use a complete local Blob. The original PNG backgrounds are retained, while the site uses lighter WebP copies.

## Development and checks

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
