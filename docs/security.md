# Security & Privacy

DevToolkit is designed so that user input never leaves the browser.

## Data handling

| Data                                                       | Where it lives                                              |
| ---------------------------------------------------------- | ----------------------------------------------------------- |
| Tool input/output (JSON, Base64, JWT, hashes, regex text…) | In-memory signals only. Never persisted, never transmitted. |
| Theme, language                                            | `localStorage` (`devtoolkit:theme`, `devtoolkit:lang`)      |
| Recently used tools                                        | `localStorage` (`devtoolkit:recent`) — tool ids only        |

No backend, authentication, database, analytics, telemetry, third-party fonts or CDNs are used. The production bundle makes no network requests besides loading its own static assets.

## Code safety

- No `eval()`, `new Function()` or string-based timers (enforced by ESLint rules `no-eval`, `no-implied-eval`, `no-new-func`).
- No `innerHTML` / `bypassSecurityTrust*`. Regex highlighting splits text into segments rendered through Angular interpolation, so markup in the test string is displayed as text.
- Input limits on every tool (JSON 2 M chars, Base64/hash 5 M, JWT 100 k, regex pattern 1 k / text 100 k / 1 000 matches).
- Regex runs in a Web Worker with a 1.5 s timeout to mitigate ReDoS freezing the UI.
- UUIDs use `crypto.randomUUID()`; `Math.random()` is never used (verified by a unit test).
- Downloads are created locally with `Blob` + object URLs.
- Example data is fictional (`example.com`, `Jane Doe`, documentation IP ranges). The JWT example has a fake signature.

## User-facing warnings

- **JWT**: decoding does not verify the signature nor guarantee authenticity.
- **Hashing**: hashing is not encryption; SHA-2 must not be used directly to store passwords (use Argon2id, scrypt or bcrypt).

## HTTP security headers

`amplify.yml` defines headers for Amplify Hosting, including a Content Security Policy:

```
default-src 'self'; script-src 'self'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline';
img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self';
form-action 'none'; frame-ancestors 'none'
```

Critical-CSS inlining is disabled in the production build so that no inline `<script>` is emitted and `script-src 'self'` works. `style-src` keeps `'unsafe-inline'` because Angular may inject component styles at runtime.

## Reporting

Please report vulnerabilities privately to the author via GitHub (@Ezequie1Sc).
