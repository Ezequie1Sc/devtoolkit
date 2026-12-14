# DevToolkit

**Developer Productivity Suite** — *Build smarter. Work faster.*

> Privacy-first. Your data stays in your browser. (Privacidad primero: tus datos permanecen en tu navegador.)

DevToolkit es un conjunto de seis utilidades para desarrolladores construido con Angular 22. Todo se procesa localmente en el navegador: sin backend, sin autenticación, sin analytics y sin peticiones de red que contengan tus datos.

[Read in English](README.md)

## Herramientas

| Herramienta | Características |
| --- | --- |
| **JSON Formatter & Validator** | Formatear (2/4 espacios), minificar, validar con línea/columna, copiar, descargar, ejemplo |
| **Base64 Encoder & Decoder** | UTF-8 completo (acentos, emojis) con `TextEncoder`/`TextDecoder`, entrada URL-safe, intercambio, validación |
| **UUID Generator** | UUID v4 con `crypto.randomUUID()`, 1–500 por lote, copiar uno/todos, descarga TXT |
| **Hash Generator** | SHA-256 / SHA-384 / SHA-512 con Web Crypto API, salida hexadecimal, explicación de algoritmos |
| **JWT Decoder** | Header y payload, interpretación de `iat` / `exp` / `nbf`, estado de expiración, Base64URL |
| **Regex Tester** | Flags, resaltado seguro, contador, grupos capturados, ejemplos, Web Worker con timeout |

Además: dashboard con buscador y herramientas recientes, tema claro/oscuro/sistema, interfaz en inglés/español, toasts, navegación por teclado y diseño responsive.

## Stack

Angular 22 (standalone components, signals, rutas lazy) · TypeScript 6 (strict) · Tailwind CSS 4 · Web Crypto API · Web Workers · Vitest · ESLint (angular-eslint) · pnpm.

## Requisitos

- Node.js 24.x
- pnpm 12.x (se recomienda `corepack enable`)

## Instalación y ejecución

```bash
pnpm install
pnpm start          # http://localhost:4200
```

## Scripts

| Comando | Descripción |
| --- | --- |
| `pnpm start` | Servidor de desarrollo |
| `pnpm build` | Compilación de producción → `dist/devtoolkit/browser` |
| `pnpm test` | Pruebas unitarias (una ejecución) |
| `pnpm test:watch` | Pruebas en modo observación |
| `pnpm typecheck` | Verificación de tipos (app, pruebas, worker) |
| `pnpm lint` | ESLint para TypeScript y plantillas |
| `pnpm check` | typecheck + lint + test + build |

## Estructura

```
src/app/
├── core/        # modelos, servicios (i18n, tema, storage, toasts…), diccionarios, utilidades puras
├── shared/      # componentes reutilizables (iconos, encabezado, avisos, toasts) y directivas
├── layouts/     # shell de la aplicación (sidebar, header, footer)
└── features/    # dashboard + una carpeta por herramienta (carga diferida)
```

Consulta [docs/architecture.md](docs/architecture.md), [docs/security.md](docs/security.md) y [docs/aws-deployment.md](docs/aws-deployment.md).

## Privacidad y seguridad

- Todo el procesamiento ocurre en el navegador; las entradas nunca se guardan ni se envían.
- `localStorage` solo guarda preferencias (tema, idioma) e identificadores de herramientas recientes.
- Sin `eval()`, sin `new Function()`, sin `innerHTML` con contenido del usuario.
- Decodificar un JWT **no** verifica su firma. Hashing **no** es cifrado.

## Despliegue

Aplicación SPA estática preparada para AWS Amplify Hosting (`amplify.yml`). **Aún no se ha desplegado.** Ver [docs/aws-deployment.md](docs/aws-deployment.md).

## Contexto

Desarrollado para el Hackathon AWS — Código Facilito (Reto 5: Productividad laboral). Equipo: Individual G715.

## Autor

**Orlando Ezequiel Salazar Cruz** — GitHub: [@Ezequie1Sc](https://github.com/Ezequie1Sc)

## Licencia

[MIT](LICENSE)
