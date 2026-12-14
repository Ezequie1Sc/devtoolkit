# DevToolkit

**Developer Productivity Suite** — *Build smarter. Work faster.*

> Privacy-first. Your data stays in your browser.

DevToolkit is a collection of six focused developer utilities built with Angular 22. Everything runs locally in the browser: there is no backend, no authentication, no analytics and no network request containing your data.

[Leer en español](README.es.md)

## Tools

| Tool | Highlights |
| --- | --- |
| **JSON Formatter & Validator** | Format (2/4 spaces), minify, validate with line/column errors, copy, download, example |
| **Base64 Encoder & Decoder** | Full UTF-8 (accents, emojis) via `TextEncoder`/`TextDecoder`, URL-safe input, swap, validation |
| **UUID Generator** | UUID v4 with `crypto.randomUUID()`, 1–500 per batch, copy one/all, TXT download |
| **Hash Generator** | SHA-256 / SHA-384 / SHA-512 with the Web Crypto API, hex output, algorithm notes |
| **JWT Decoder** | Header & payload, `iat` / `exp` / `nbf` interpretation, expiration status, Base64URL handling |
| **Regex Tester** | Flags, safe highlighting, match counter, capture groups, examples, Web Worker with timeout |

Also included: dashboard with search and recently used tools, light/dark/system theme, English/Spanish UI, toasts, keyboard navigation and responsive layout.

## Tech stack

Angular 22 (standalone components, signals, lazy routes) · TypeScript 6 (strict) · Tailwind CSS 4 · Web Crypto API · Web Workers · Vitest · ESLint (angular-eslint) · pnpm.

## Requirements

- Node.js 24.x
- pnpm 12.x (`corepack enable` is recommended)

## Getting started

```bash
pnpm install
pnpm start          # http://localhost:4200
```

## Scripts

| Command | Description |
| --- | --- |
| `pnpm start` | Development server |
| `pnpm build` | Production build → `dist/devtoolkit/browser` |
| `pnpm test` | Unit tests (single run) |
| `pnpm test:watch` | Unit tests in watch mode |
| `pnpm typecheck` | TypeScript type checking (app, specs, worker) |
| `pnpm lint` | ESLint for TypeScript and templates |
| `pnpm check` | typecheck + lint + test + build |

## Project structure

```
src/app/
├── core/        # models, services (i18n, theme, storage, toasts…), i18n dictionaries, pure utils
├── shared/      # reusable components (icon, tool header, callout, toasts) and directives
├── layouts/     # application shell (sidebar, header, footer)
└── features/    # dashboard + one folder per tool (lazy loaded)
```

See [docs/architecture.md](docs/architecture.md), [docs/security.md](docs/security.md) and [docs/aws-deployment.md](docs/aws-deployment.md).

## Privacy & security

- All processing happens in the browser; input is never persisted or transmitted.
- `localStorage` stores only preferences (theme, language) and recently used tool ids.
- No `eval()`, no `new Function()`, no `innerHTML` with user content.
- Decoding a JWT **does not** verify its signature. Hashing **is not** encryption.

## Deployment

The app is a static SPA prepared for AWS Amplify Hosting (`amplify.yml`). It has **not** been deployed yet. See [docs/aws-deployment.md](docs/aws-deployment.md).

## Context

Built for the AWS Hackathon — Código Facilito (Challenge 5: Workplace productivity). Team: Individual G715.

## Author

**Orlando Ezequiel Salazar Cruz** — GitHub: [@Ezequie1Sc](https://github.com/Ezequie1Sc)

## License

[MIT](LICENSE)
