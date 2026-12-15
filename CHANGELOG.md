# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project follows [Semantic Versioning](https://semver.org/).

## [2.0.0] - Unreleased — Liquid Silver Aura & Premium Workspace

### Added

- **Liquid Silver Aura** hero: a framed, centred composition over a procedural WebGL1 fragment shader (simplex fBm with domain warping, rendered at reduced internal resolution). Responds to pointer and scroll, pauses off-screen and in hidden tabs, offers a pause/play control, shows a still frame under reduced motion and a CSS poster without WebGL. ~1.4 s entrance sequence.
- Section 02 "The Developer Core": Hexad moved here with six module links to the real tool routes.
- VS Code–style syntax highlighting without dependencies (`shared/syntax`, `app-code-editor`, `app-code-view`): JSON editor and viewer with line numbers and error-line marking; JWT header/payload/signature colours with JSON-highlighted header and payload; regex pattern tokens (groups, classes, quantifiers, escapes, anchors, alternation) and alternating match colours; UUID version/variant nibbles; hash digests in 8-character groups; Base64 padding. Light and dark palettes via `--syn-*` tokens.
- Angular-native toast system (success/error/warning/info, queue with 3 visible, de-duplication, pause on hover/focus, aria-live) and `app-copy-button` with real clipboard feedback.
- Command palette (`Ctrl/⌘ + K`), keyboard-accessible tooltips, sidebar theme/language controls and breadcrumbs.
- Tests for toasts, copy feedback, clipboard failure, aura fallback, Hexad placement and syntax tokenizers (including an XSS rendering check).

- Editorial landing page at `/` ("Less noise. More code."): sticky navigation (Tools, Features, About the project, GitHub, ES/EN, Open DevToolkit) with a sliding indicator, an asymmetric 45 / 55 hero whose headline is sized by its column width and the viewport height (no overlap with the sculpture at 100 % zoom from 360 to 1920 px), primary and secondary actions, an index rail, transition bar, scroll-lit manifesto, asymmetric toolkit index linking to all six tools, and an editorial closing/footer.
- **Hexad**, an original real-time Three.js sculpture: a trefoil knot split into six machined modules (one per tool) in polished titanium, brushed aluminium and graphite, suspended without a plinth and lit by a procedural photo-studio environment with softboxes and black flags (no external HDR). Pointer tilt, slow float with a soft distant shadow, and a scroll-driven exploded view.
- Static SVG fallback for the sculpture when WebGL is unavailable or the context is lost; the same drawing is shown as a poster while three.js loads.
- GSAP + ScrollTrigger motion: masked headline reveal, staggered entrances, sculpture parallax, word-by-word manifesto, staggered tool cards. Everything is disabled under `prefers-reduced-motion`.
- Original isotype (an open hexagon of code brackets) used in the landing, the workspace sidebar and the SVG favicon.
- Self-hosted variable fonts: Archivo (width + weight axes), Inter Tight and JetBrains Mono.
- Landing translations (EN/ES) and 15 new unit tests (routes, landing structure, CTAs, i18n, reduced motion, WebGL fallback, geometry, specimen correctness).

### Changed

- The workspace dashboard moved from `/` to `/tools`. All tool URLs (`/json-formatter`, `/base64`, `/uuid`, `/hash`, `/jwt`, `/regex`) are unchanged.
- The application shell is now a lazily loaded layout route, so the landing does not load it and tools do not load three.js or GSAP.
- Workspace redesigned with Vercel/Geist-inspired light/dark tokens, a primary/secondary/ghost/icon button hierarchy, explicit primary actions per tool (Format JSON, Encode/Decode, Generate UUIDs, Generate hash, Decode JWT), empty states and inline errors. Tool algorithms are unchanged.
- Dashboard reworded to "Developer Workspace" without statistics.

### Fixed

- TypeScript 6 language-service error "rootDir must be set explicitly" in `tsconfig.app.json` / `tsconfig.spec.json`, which left VS Code with stale template diagnostics (e.g. a false "CommandPaletteComponent is not used" in the shell). `rootDir: ./src` is now explicit in all three project tsconfigs.
- "Processed locally" badge was shown twice on tool pages.

### Security

- Highlighting renders tokens through text interpolation only (no `innerHTML`, no `bypassSecurityTrust*`). CSP unchanged; toasts never include user input.

### Performance

- The aura uses raw WebGL (≈ 2.9 kB gzip, lazy) instead of three.js in the first viewport; three.js and GSAP remain landing-only lazy chunks.

## [1.0.0] - 2026-12-14 — Core Foundation

### Added

- Application shell: sidebar navigation, compact header, breadcrumb, professional footer.
- Dashboard with tool cards, tool search and recently used tools.
- JSON Formatter & Validator (format 2/4 spaces, minify, validate with line/column, copy, clear, example, download).
- Base64 Encoder & Decoder (UTF-8 via TextEncoder/TextDecoder, URL-safe input, swap, validation).
- UUID v4 Generator (crypto.randomUUID, 1–500 per batch, copy one/all, TXT download).
- Hash Generator (SHA-256/384/512 via Web Crypto, hex output, algorithm notes, hashing ≠ encryption notice).
- JWT Decoder (header/payload, iat/exp/nbf interpretation, expiration status, Base64URL, structure validation, signature warning).
- Regex Tester (flags g/i/m/s/u/y/d, safe highlighting, match counter, capture groups, examples, Web Worker with 1.5 s timeout and input limits).
- Light / dark / system theme and English / Spanish UI, both persisted in localStorage.
- Toast notifications, reusable SVG icon component, accessibility features (skip link, focus rings, ARIA, reduced motion).
- Unit tests (Vitest), ESLint (angular-eslint), strict TypeScript and strict templates.
- AWS Amplify build specification (`amplify.yml`) and documentation.
