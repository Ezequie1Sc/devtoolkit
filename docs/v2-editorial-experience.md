# DevToolkit V2.0.0 — Editorial 3D Experience

**Concept:** _Less noise. More code._ (Monochrome Editorial 3D — Digital Sculpture). Asymmetric 45 / 55 Swiss editorial hero, a suspended sculpture, and a monochrome
palette (paper `#DADADA`, ink `#111111`, black `#000000`). The design gets its character from type, space,
materials and motion, not from colour or effects.

## Routes

| URL                                                              | V1        | V2                                     |
| ---------------------------------------------------------------- | --------- | -------------------------------------- |
| `/`                                                              | Dashboard | Editorial landing (own layout, lazy)   |
| `/tools`                                                         | —         | Workspace dashboard                    |
| `/json-formatter`, `/base64`, `/uuid`, `/hash`, `/jwt`, `/regex` | Tool      | Tool (unchanged)                       |
| anything else                                                    | Not found | Not found (inside the workspace shell) |

There are no redirects. A V1 link to a tool still opens that tool. A V1 link to `/` now opens the landing, and its
**Launch Toolkit** button leads to `/tools`. The shell (sidebar and header) is a lazily loaded layout route.

## Landing architecture

```
src/app/features/landing/
├── landing.page.*            # composition, design tokens (--u fluid unit), section tracking, motion lifecycle
├── landing-motion.ts         # GSAP + ScrollTrigger choreography in one gsap.context (single revert)
├── nav/                      # segmented capsule with sliding indicator, ES/EN, Launch Toolkit
├── hero/                     # headline, About, editorial cards, Hexad stage + brand plate
├── manifesto/                # transition bar + scroll-lit manifesto
├── toolkit/                  # asymmetric index of the six tools (real output specimens)
├── closing/                  # "Less noise. More code." + footer
└── scene/
    ├── hexad-geometry.ts     # pure math (trefoil, module ranges, SVG projection); no three.js
    ├── hexad-scene.ts        # three.js scene; loaded with dynamic import()
    └── webgl-support.ts      # capability probe (releases its context)
```

Sizes follow the 1440 px artboard through `--u: min(100vw / 1440, 1.333px)`, and `100vw / 390` below 760 px.
Layout uses CSS Grid and Flexbox. The only absolutely positioned elements are overlays: the brand plate, the
_Inside the Toolkit_ card and the caption.

## Hexad (three.js)

- Geometry: a (2,3) torus knot split into six `TubeGeometry` modules with flat machined caps and joints between
  them, one module per tool. Each module rotates around its own centroid.
- Materials (`MeshPhysicalMaterial`): polished titanium with clearcoat, brushed aluminium (anisotropy) and
  matte graphite. No plinth: the piece floats over a soft procedural shadow. The environment is a procedural
  photo studio (cyclorama, softboxes, black flags) baked with PMREM. No emissive materials, no bloom.
- Hero layout: the headline is `clamp(42px, min(15cqi, 13svh), 150px)` — bound by the copy column
  (container query units) and the viewport height, so it never reaches the sculpture column.
- Lighting: a procedural `RoomEnvironment` (PMREM) plus key, rim and fill directional lights. The contact shadow is
  painted on a local canvas. **No external assets are downloaded.**
- Interaction: damped pointer tilt, a slow idle spin and float, and an exploded view driven by scroll progress.
- Performance: pixel ratio capped at 1.5 (1.25 on phones or ≤ 4 cores), fewer segments on low-power devices, and
  rendering only while the stage is on screen and the tab is visible (IntersectionObserver plus
  `visibilitychange`). There is one `setAnimationLoop`.
- Lifecycle: `ResizeObserver`, pointer and scroll listeners are removed on destroy. Geometries, materials,
  textures, the environment map and the renderer are disposed. WebGL context loss switches to the fallback, and
  context restoration resumes rendering.
- Fallback: the same six modules projected to SVG. It is shown while three.js loads, and permanently when WebGL is
  unavailable or the module fails to load. Text and buttons never depend on WebGL.

## Motion (GSAP + ScrollTrigger)

- Entrance: the headline rises from masks (1 s, 110 ms stagger), the stage fades and scales in (1.3 s), the nav
  drops in, secondary elements rise 14 px (55 ms stagger), and lines draw in.
- Scroll: sculpture parallax, a word-by-word manifesto (one CSS variable `--p`, about a three-word blend), staggered
  tool cards and the closing statement reveal.
- Hover: the nav indicator slides, buttons lift 1 px, cards lift 6 px, arrows rotate 45°. Only transform and
  opacity are animated.
- Native scrolling is used; Lenis was not needed.
- **Reduced motion:** no GSAP timelines, no parallax, no idle rotation, and the manifesto is fully lit.
  Everything stays visible and usable.

## Accessibility

There is one `h1`, and every section has a label. The page has a skip link, a visible focus style and keyboard
navigation; in-page links move focus to their section. The manifesto is `aria-hidden` visually and is also provided
as a screen-reader-only paragraph. The sculpture is a `role="img"` with a description, and the canvas is
`aria-hidden`. External links say that they open in a new tab. Measured contrast ratios: body text is at least
5.25:1; the unlit manifesto grey is 4.18:1 on black, which applies only to large text and is decorative.
This is a best-practice review against WCAG 2.2 AA, not a conformance claim.

## Performance and bundles (production build)

|                                | V1.0.0                        | V2.0.0                                                                               |
| ------------------------------ | ----------------------------- | ------------------------------------------------------------------------------------ |
| Initial JS + CSS               | 311.80 kB (81.63 kB transfer) | see final build figures below                                                        |
| Landing chunk (Angular + GSAP) | —                             | ≈ 168 kB (≈ 52 kB transfer)                                                          |
| Hexad chunk (three.js)         | —                             | ≈ 578 kB (≈ 119 kB transfer), landing only, loaded when the stage nears the viewport |

The figures come from `ng build`. No field Core Web Vitals have been measured yet.

## Liquid Silver Aura, workspace and syntax highlighting (V2.0.0 final)

- **Aura** (`features/landing/scene/aura-renderer.ts`, `hero/aura-background.component.ts`): one oversized triangle and a fragment shader (simplex fBm, domain warping, silk ridges, dithering). Internal resolution 0.55 (0.38 on low power), DPR ≤ 1.5. Time advances only while running; IntersectionObserver and `visibilitychange` stop the loop; context loss is handled; `dispose()` releases the program and buffers. Reduced motion renders a still frame; without WebGL the CSS poster remains.
- **Toasts** (`core/services/toast.service.ts`): durations 3/4/5/7 s (success/info/warning/error), `null` for sticky, 3 visible with a queue, de-duplication by kind+title+description, pause/resume, timers cleared on destroy.
- **Syntax highlighting** (`shared/syntax/syntax.ts`, `shared/components/code/*`): regex-based tokenizers for JSON, JWT and regex patterns whose tokens always concatenate back to the original text. `app-code-editor` layers a native `<textarea>` (transparent text, visible caret) over an `aria-hidden` highlighted mirror inside one scroll container, so editing, selection, IME and screen readers keep native behaviour. `app-code-view` is the read-only variant. Colours: `--syn-*` tokens in `styles.css` (GitHub Light / Dark Modern inspired).
- **Known limitations**: the editor has no active-line or indentation guides; very large documents (close to the 2 MB JSON limit) re-tokenize on every keystroke.

## Security and privacy

- The CSP in `amplify.yml` is **unchanged** (`script-src 'self'`, `font-src 'self'`, no `unsafe-eval`). The
  production build was checked locally under that exact CSP: there were no violations and no requests to other
  origins.
- Fonts are bundled from npm (`@fontsource-variable/*`) and served from the app's own origin.
- Tool algorithms are untouched, and tool input is still processed only in the browser.

## Cloudinary

**Not integrated.** No Cloudinary account, cloud name or credentials were used, and the CSP does not allow a
Cloudinary origin. Every visual is generated locally (WebGL, SVG, CSS). A future integration (for example
`f_auto,q_auto` images for social cards) would need an authorised cloud name and an `img-src` entry for
`res.cloudinary.com`.

## AWS Amplify

The build still writes `dist/devtoolkit/browser/index.html`, and `amplify.yml` is unchanged. The new `/tools`
route is covered by the SPA rewrite rule already documented in [aws-deployment.md](aws-deployment.md), which
serves `index.html` for every path that is not a static file. No infrastructure change is required. The new font
files (`media/*.woff2`) are static files with an excluded extension, so the rewrite does not affect them.

## Visual references and credits

Art direction was informed by Orvante Agency (primary), Lusion, Apple, Opal, Linear, Raycast and Vercel. No
assets, images, logos, copy, models or statistics were reused from any of them. The isotype, the Hexad sculpture,
the copy and every specimen are original.
