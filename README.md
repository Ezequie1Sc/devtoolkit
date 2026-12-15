<div align="center">

# DevToolkit

### Less noise. More code.

**A privacy-first developer productivity suite.**

Six essential tools. One focused workspace. All processing happens in your browser.

[![Version](https://img.shields.io/badge/version-2.0.0-171717?style=flat-square)](docs/v2-editorial-experience.md)
[![Angular](https://img.shields.io/badge/Angular-22-171717?style=flat-square)](https://angular.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-171717?style=flat-square)](https://www.typescriptlang.org/)
[![Hosting](https://img.shields.io/badge/hosting-AWS%20Amplify-171717?style=flat-square)](docs/aws-deployment.md)
[![License](https://img.shields.io/badge/license-MIT-171717?style=flat-square)](LICENSE)

**[Live Demo](https://preview-37gl--devtoolkit.amplify.app/)** &nbsp; / &nbsp; **[Open Workspace](https://preview-37gl--devtoolkit.amplify.app/tools)** &nbsp; / &nbsp; **[Leer en español](README.es.md)**

</div>

---

## Overview

DevToolkit brings everyday developer utilities together in a single web application. Instead of switching between websites to format JSON, inspect tokens, generate identifiers or test regular expressions, developers can perform these operations from one consistent workspace.

Built with **Angular 22** and deployed on **AWS Amplify Hosting**, DevToolkit processes tool inputs locally using native browser APIs.

No accounts. No application backend. No analytics. Your data stays in your browser.

## Developer Tools

Each utility is available directly through its own route, without loading the landing page's 3D rendering dependencies.

| Tool | Capabilities |
| :--- | :--- |
| [**JSON Formatter & Validator**](https://preview-37gl--devtoolkit.amplify.app/json-formatter) | Format, minify, validate, syntax highlighting, line and column errors, copy and download. |
| [**Base64 Encoder & Decoder**](https://preview-37gl--devtoolkit.amplify.app/base64) | Full UTF-8 support, URL-safe input, encoding, decoding and validation. |
| [**UUID Generator**](https://preview-37gl--devtoolkit.amplify.app/uuid) | Generate up to 500 UUID v4 identifiers using `crypto.randomUUID()`, with bulk copy and export. |
| [**Hash Generator**](https://preview-37gl--devtoolkit.amplify.app/hash) | SHA-256, SHA-384 and SHA-512 through the Web Crypto API. |
| [**JWT Decoder**](https://preview-37gl--devtoolkit.amplify.app/jwt) | Inspect headers, payloads, time-based claims and expiration status. |
| [**Regex Tester**](https://preview-37gl--devtoolkit.amplify.app/regex) | Live matching, flags, capture groups, syntax highlighting and isolated execution with timeout. |

## What's New in v2.0.0

### Liquid Silver Aura

The landing page introduces a monochrome procedural WebGL shader that responds to cursor movement and scrolling, rendered in real time without background images or video.

The experience includes:

- Procedural WebGL shader rendering.
- Interactive cursor and scroll response.
- Motion pause controls.
- Reduced-motion support.
- CSS fallback.
- Responsive editorial composition.

### Hexad

An original real-time Three.js sculpture representing the six DevToolkit utilities through six interlocking modules.

The sculpture combines polished titanium, brushed aluminium and graphite-inspired materials within a monochrome visual identity.

### Premium Workspace

The workspace has been redesigned around clarity, consistency and developer productivity.

- Centralized design tokens.
- Light, dark and system themes.
- Consistent button hierarchy.
- Searchable tool dashboard.
- Recently used tools.
- Breadcrumb navigation.
- Accessible toast notifications.
- Confirmed clipboard feedback.
- Command palette with `Ctrl + K` or `Cmd + K`.
- English and Spanish interfaces.
- Responsive layouts.

### Syntax-Aware Editors

Dependency-free, text-only syntax highlighting provides a familiar code-editing experience across the developer tools.

- JSON syntax highlighting and line numbers.
- Error-line identification.
- JWT header, payload and signature coloring.
- Regex pattern and match highlighting.
- UUID version and variant identification.
- Hash grouping.
- Base64 padding highlighting.

Copied values are preserved without modification.

Three.js and GSAP are loaded exclusively on the landing route, ensuring that direct access to developer utilities does not download unnecessary rendering dependencies.

[Read the v2.0 editorial experience documentation](docs/v2-editorial-experience.md)

## Architecture

DevToolkit follows a client-side, modular architecture. AWS Amplify hosts the compiled frontend, while the browser handles tool execution locally.

```mermaid
flowchart LR
    A["GitHub Repository"] --> B["AWS Amplify Hosting"]
    B --> C["Angular Application"]
    C --> D["Editorial Landing"]
    C --> E["Developer Workspace"]
    D --> F["Three.js / GSAP / WebGL"]
    E --> G["Lazy-loaded Tools"]
    G --> H["Native Browser APIs"]
    H --> I["Local Results"]
```

The architecture separates presentation, shared services and feature logic. Developer inputs are processed in the browser rather than sent to a remote application server.

### Technology Stack

| Layer | Technology |
| :--- | :--- |
| Frontend | Angular 22 |
| Programming Language | TypeScript 6 |
| Styling | Tailwind CSS 4 |
| State Management | Angular Signals |
| 3D Rendering | Three.js, WebGL, GLSL |
| Animation | GSAP, ScrollTrigger |
| Cryptography | Web Crypto API |
| Parallel Execution | Web Workers |
| Testing | Vitest |
| Code Quality | ESLint, angular-eslint |
| Package Manager | pnpm |
| Cloud Hosting | AWS Amplify Hosting |

[Architecture documentation](docs/architecture.md)

## Privacy and Security

Privacy is a fundamental design principle of DevToolkit.

- All tool inputs are processed locally in the browser.
- User inputs are not persisted or transmitted by the application.
- Local storage contains only preferences and recently used tool identifiers.
- No authentication or application backend.
- No analytics or tracking.
- No `eval()` or `new Function()`.
- No unsafe HTML injection with user-generated content.
- Regular expressions execute in a Web Worker with a timeout.
- Strict Content Security Policy configuration.

> [!IMPORTANT]
> JWT decoding does not verify token signatures. Base64 is an encoding format, not encryption. Hashing is not encryption.

[Security documentation](docs/security.md)

## Getting Started

### Prerequisites

- Node.js 24.x
- pnpm 12.x

### Installation

Clone the repository:

```bash
git clone https://github.com/Ezequie1Sc/devtoolkit.git
```

Navigate to the project directory:

```bash
cd devtoolkit
```

Install dependencies:

```bash
pnpm install
```

Start the development server:

```bash
pnpm start
```

Open [http://localhost:4200](http://localhost:4200) in your browser.

### Production Build

```bash
pnpm build
```

The production application is generated in:

```text
dist/devtoolkit/browser/
```

## Development Workflow

| Command | Description |
| :--- | :--- |
| `pnpm start` | Start the development server. |
| `pnpm build` | Generate the production build. |
| `pnpm test` | Execute the unit test suite. |
| `pnpm test:watch` | Run unit tests in watch mode. |
| `pnpm typecheck` | Validate TypeScript types. |
| `pnpm lint` | Lint TypeScript and Angular templates. |
| `pnpm check` | Run type checking, linting, tests and production build. |

Before submitting changes, run:

```bash
pnpm check
```

## Project Structure

```text
src/app/
├── core/        # Models, services, i18n and pure utilities
├── shared/      # Reusable components and directives
├── layouts/     # Application shell and navigation
└── features/    # Landing, dashboard and lazy-loaded tools
```

The modular architecture allows individual utilities to evolve independently while sharing consistent interface components, services and design tokens.

## AWS Deployment

DevToolkit is deployed as a static single-page application using **AWS Amplify Hosting**.

AWS Amplify provides the public hosting layer, integrates with the GitHub repository and builds the application for deployment.

| Configuration | Value |
| :--- | :--- |
| Cloud Provider | Amazon Web Services |
| AWS Service | AWS Amplify Hosting |
| Framework | Angular |
| Install Command | `pnpm install` |
| Build Command | `pnpm build` |
| Output Directory | `dist/devtoolkit/browser` |
| Build Configuration | `amplify.yml` |
| Status | Deployed |

**Live application:**

[https://preview-37gl--devtoolkit.amplify.app/](https://preview-37gl--devtoolkit.amplify.app/)

The developer utilities execute entirely in the browser and do not require AWS Lambda, a database or a dedicated backend.

[Deployment documentation](docs/aws-deployment.md)

## Documentation

| Document | Description |
| :--- | :--- |
| [Architecture](docs/architecture.md) | Application architecture and technical design. |
| [Privacy and Security](docs/security.md) | Local processing and security considerations. |
| [AWS Deployment](docs/aws-deployment.md) | Cloud hosting configuration and deployment instructions. |
| [v2.0 Editorial Experience](docs/v2-editorial-experience.md) | Landing page, workspace redesign and accessibility. |

## Hackathon

DevToolkit was developed for the **AWS Hackathon — Código Facilito**, addressing Challenge 5: Workplace Productivity.

| | |
| :--- | :--- |
| Project | DevToolkit v2.0.0 |
| Challenge | Workplace Productivity |
| Participation | Individual |
| Team | G715 |
| Cloud Service | AWS Amplify Hosting |
| Status | Functional and deployed |
| Live Demo | [Explore DevToolkit](https://preview-37gl--devtoolkit.amplify.app/) |

## Author

**Orlando Ezequiel Salazar Cruz**

Computer Systems Engineering student interested in software engineering, cloud computing and open-source development.

[GitHub](https://github.com/Ezequie1Sc) · [LinkedIn](https://www.linkedin.com/in/ezequiel-salazar-194975340/) · [Portfolio](https://ezequiel-dev-ia.vercel.app/)

## License

DevToolkit is open-source software released under the [MIT License](LICENSE).

---

<div align="center">

**DevToolkit**

Less noise. More code.

Designed and developed by Orlando Ezequiel Salazar Cruz.

</div>
