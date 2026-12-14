# Architecture

## Overview

DevToolkit is a client-only Angular 22 single-page application. It uses standalone components, Angular Signals for state, strict TypeScript/strict templates and route-level lazy loading. There is no backend.

```
src/app/
├── app.ts / app.config.ts / app.routes.ts   # bootstrap, providers, lazy routes
├── core/
│   ├── i18n/        en.ts (source of truth, typed) · es.ts (must satisfy `Translations`)
│   ├── models/      tool registry (TOOLS), app info
│   ├── services/    i18n, theme, storage, toast, clipboard, recent tools
│   └── utils/       pure, framework-free logic: json, base64, uuid, hash, jwt, regex, download
├── shared/
│   ├── components/  icon (SVG), tool-header, callout, toast-container
│   └── directives/  autofocus
├── layouts/shell/   sidebar + header + main + footer
└── features/        dashboard, json-formatter, base64-converter, uuid-generator,
                     hash-generator, jwt-decoder, regex-tester (+ worker), not-found
```

## Principles

- **Logic vs. presentation**: every tool's behaviour lives in `core/utils/*.utils.ts` as pure functions returning discriminated unions (`{ ok: true, value } | { ok: false, error }`). Components only wire signals to these functions and translate error codes.
- **Signals**: component state uses `signal()` / `computed()`; side effects (hashing, regex execution) use `effect()` with debouncing and stale-result protection.
- **Lazy loading**: each feature is a separate chunk loaded via `loadComponent`.
- **No UI dependencies**: icons are inline SVG paths in `IconComponent`; styling is Tailwind 4 with CSS custom-property design tokens (`src/styles.css`).

## Internationalisation

`I18nService.t(key, params)` reads the `language` signal, so templates re-render automatically when the language changes. Dictionaries are separate files; `es.ts` is typed against `en.ts`, so a missing key fails type checking, and a unit test also compares both key sets.

## Theme

`ThemeService` supports `light`, `dark` and `system` (follows `prefers-color-scheme`). `public/theme-init.js` applies the stored theme before Angular boots to avoid a flash. Dark mode uses the Tailwind 4 custom variant `dark` bound to the `.dark` class.

## Regex execution model

`RegexRunner` posts work to `regex.worker.ts`. If no response arrives within 1 500 ms, the worker is terminated (stopping catastrophic backtracking) and recreated for the next run. Newer requests supersede older ones. Inputs are bounded (pattern 1 000 chars, text 100 000 chars, 1 000 matches).

## Testing

Vitest via `@angular/build:unit-test`. Specs cover every utility module (known vectors, invalid input, limits), the regex runner (timeout and worker recreation with a fake worker), i18n parity and the app shell/routes.
