# Third-party notices

DevToolkit is released under the MIT License. The following third-party packages are bundled into the built
application, each under its own license.

| Package | Version | License | Used for |
| --- | --- | --- | --- |
| [three](https://github.com/mrdoob/three.js) | 0.187.0 | MIT | Hexad WebGL sculpture (landing only) |
| [gsap](https://gsap.com) (incl. ScrollTrigger) | 3.15.1 | GSAP Standard "No Charge" License — <https://gsap.com/standard-license> | Landing motion |
| [@fontsource-variable/archivo](https://fontsource.org/fonts/archivo) | 5.3.1 | SIL Open Font License 1.1 | Display type |
| [@fontsource-variable/inter-tight](https://fontsource.org/fonts/inter-tight) | 5.3.1 | SIL Open Font License 1.1 | UI type |
| [@fontsource-variable/jetbrains-mono](https://fontsource.org/fonts/jetbrains-mono) | 5.3.1 | SIL Open Font License 1.1 | Code / technical type |
| Angular, RxJS, tslib | see `package.json` | MIT / Apache-2.0 (tslib: 0BSD) | Framework |

GSAP is **not** MIT-licensed. Its standard license allows free use, including in this open-source project, under
the terms at the link above. Those terms apply to anyone who redistributes or modifies DevToolkit.

`@types/three` (MIT) is used at build time only.
