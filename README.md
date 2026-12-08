# Folio Digital Studios

Static HTML, CSS and JavaScript for the Folio studio and its separate `portfolio.html` page. Cloudflare Pages serves the repository root without a production build step.

## Motion

Mobile uses native-resolution crops of the original film: 800×720 for the studio, 520–544×664 for services, and 640×640 for the closing scene. Each transparent animated WebP finishes on the same geometry and resolution as its still background. Background removal is performed during asset generation, rather than running pixel-by-pixel on the phone. Only approaching clips are loaded and only one plays at a time; interrupted clips restart from the cached download.

After formation, the text fades in over 1.35 seconds with a 140 ms stagger. The four process droplets use actual rendered chrome. On the portfolio page, the chrome starts as a small flattened pool, spreads across the surface, then reveals the text. Layout height remains stable throughout. Reduced-motion preferences show the finished content immediately, and failed media requests restore readable content.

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

The script writes transparent clips, matching final frames, the process droplet and a duration/dimension manifest into `assets/liquid/hd/`. Crop coordinates and timing are derived from the original `assets/molt-film.mp4`.
