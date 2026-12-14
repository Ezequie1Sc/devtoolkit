# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project follows [Semantic Versioning](https://semver.org/).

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
