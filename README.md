# MÖLT — standalone website prototype · original film edition

A static HTML/CSS/JavaScript implementation of the purchased MÖLT Figma UI (three 1920×1080 frames). The three supplied original PNGs are included unmodified. Text and controls are live HTML. Desktop uses an aspect-ratio-preserving stage; mobile uses responsive layouts and portions of the original backgrounds.

## Run
Open `index.html`, or serve locally with `python -m http.server 8000` and visit http://localhost:8000. For Cloudflare Pages: upload these files to a GitHub repository, select framework preset None, leave build command empty and use the repository root (`/`) as output directory.

## Implementation limitations
- Original 1920×1080, 24 fps, 38.25-second H.264 MP4 extracted byte-for-byte from the supplied .fig archive. Desktop uses a scroll-scrubbed sticky stage with live HTML overlays timed to the original film. Interface reveal timings are adapted for scroll rather than reproducing every original keyframe. Mobile and reduced-motion users get static backgrounds and a playable film dialog.
- Figma SVG downloads were inaccessible; small geometric arrows, dots and rings are CSS approximations.
- Google Fonts and the optional GSAP/Lenis libraries load from external CDNs. Offline or blocked networks use fallback fonts, CSS entrance animation and native smooth scrolling.
- Navigation to the three sections works. Other links open explicitly labeled prototype information dialogs. The template contains no real pricing, backend, sales contacts or legal content. Replace these before commercial launch; all product claims and testimonials are original template sample text, not verified facts.
- Mobile layout is an adaptation, not an original Figma mobile design.
