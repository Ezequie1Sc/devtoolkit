# AWS Amplify Deployment

> Status: **prepared, not deployed.** No AWS resources have been created and no credentials are required by this repository.

## Build facts (verified locally)

| Item              | Value                                                 |
| ----------------- | ----------------------------------------------------- |
| Package manager   | pnpm 12.23.0 (`packageManager` field)                 |
| Node.js           | 24.x                                                  |
| Build command     | `pnpm build` (production configuration)               |
| Publish directory | `dist/devtoolkit/browser` — contains `index.html`     |
| Lockfile          | `pnpm-lock.yaml` (installed with `--frozen-lockfile`) |

## `amplify.yml`

The repository root contains `amplify.yml`, which:

1. Installs Node 24 with `nvm`, enables Corepack and activates pnpm 12.23.0.
2. Runs `pnpm install --frozen-lockfile` (reproducible install).
3. Runs `pnpm test` and `pnpm build`.
4. Publishes `dist/devtoolkit/browser`.
5. Caches the pnpm store (`.pnpm-store`).
6. Adds security headers (CSP, HSTS, X-Frame-Options, etc.).

## SPA fallback (required)

Angular uses client-side routing (`/json-formatter`, `/jwt`, …). Configure in **Amplify Console → Hosting → Rewrites and redirects**:

| Source address                                                                                           | Target address | Type            |
| -------------------------------------------------------------------------------------------------------- | -------------- | --------------- |
| `</^[^.]+$\|\.(?!(css\|gif\|ico\|jpg\|js\|png\|txt\|svg\|woff\|woff2\|ttf\|map\|json\|webp)$)([^.]+$)/>` | `/index.html`  | `200 (Rewrite)` |

(Without the backslashes, which are only Markdown escaping.) This serves `index.html` for every route that is not a static file.

## Deployment steps (when authorised)

1. Push the repository to GitHub (`devtoolkit`).
2. Amplify Console → _Create new app_ → _Host web app_ → GitHub → select repository/branch.
3. Amplify detects `amplify.yml`; verify the publish directory is `dist/devtoolkit/browser`.
4. Add the SPA rewrite rule above.
5. Deploy and verify routes, theme, language and the Web Worker (Regex Tester) on the deployed URL.

## Cost notes

Amplify Hosting bills build minutes, storage and data transfer. A small static SPA usually stays within low usage tiers, but review current AWS pricing before deploying.
