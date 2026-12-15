import { Routes } from '@angular/router';
/**
 * V2 layout:
 *  - `/`       Editorial landing (own layout, lazy, the only route that loads Three.js / GSAP).
 *  - `/tools`  Workspace dashboard (was `/` in V1).
 *  - Tool URLs are unchanged from V1, so previously shared links keep working.
 */
export const toolRoutes: Routes = [
  {
    path: 'tools',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'json-formatter',
    loadComponent: () =>
      import('./features/json-formatter/json-formatter.component').then(
        (m) => m.JsonFormatterComponent,
      ),
  },
  {
    path: 'base64',
    loadComponent: () =>
      import('./features/base64-converter/base64-converter.component').then(
        (m) => m.Base64ConverterComponent,
      ),
  },
  {
    path: 'uuid',
    loadComponent: () =>
      import('./features/uuid-generator/uuid-generator.component').then(
        (m) => m.UuidGeneratorComponent,
      ),
  },
  {
    path: 'hash',
    loadComponent: () =>
      import('./features/hash-generator/hash-generator.component').then(
        (m) => m.HashGeneratorComponent,
      ),
  },
  {
    path: 'jwt',
    loadComponent: () =>
      import('./features/jwt-decoder/jwt-decoder.component').then((m) => m.JwtDecoderComponent),
  },
  {
    path: 'regex',
    loadComponent: () =>
      import('./features/regex-tester/regex-tester.component').then((m) => m.RegexTesterComponent),
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/landing/landing.page').then((m) => m.LandingPage),
  },
  {
    path: '',
    loadComponent: () => import('./layouts/shell/shell.component').then((m) => m.ShellComponent),
    children: toolRoutes,
  },
];
