import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes, toolRoutes } from './app.routes';
import { filterTools } from './features/dashboard/dashboard.component';
import { TOOLS } from './core/models/tool.model';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    // jsdom has no matchMedia: report reduced motion so the landing renders its static state.
    globalThis.matchMedia ??= ((query: string) => ({
      matches: query.includes('reduce'),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof matchMedia;
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the shell with navigation to all six tools and the privacy notice', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/tools');
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('DevToolkit');
    expect(el.textContent).toContain('No analytics. No tracking. No backend.');
    const links = Array.from(el.querySelectorAll('nav a')).map((a) => a.getAttribute('href'));
    for (const tool of TOOLS) expect(links).toContain(tool.route);
    expect(links).toContain('/tools');
  });

  it('defines a lazy route for every tool', () => {
    for (const tool of TOOLS) {
      const route = toolRoutes.find((r) => '/' + r.path === tool.route);
      expect(route?.loadComponent).toBeTypeOf('function');
    }
  });

  it('keeps every V1 tool URL unchanged', () => {
    const paths = toolRoutes.map((r) => r.path);
    for (const path of ['json-formatter', 'base64', 'uuid', 'hash', 'jwt', 'regex']) {
      expect(paths).toContain(path);
    }
  });

  it('serves the landing at / and the workspace dashboard at /tools, both lazily', () => {
    const landing = routes.find((r) => r.path === '' && r.pathMatch === 'full');
    expect(landing?.loadComponent).toBeTypeOf('function');
    const shell = routes.find((r) => r.path === '' && r.children);
    expect(shell?.loadComponent).toBeTypeOf('function');
    expect(toolRoutes.find((r) => r.path === 'tools')?.loadComponent).toBeTypeOf('function');
    expect(toolRoutes.at(-1)?.path).toBe('**');
  });

  it('renders the landing at the root URL', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Less noise.');
    expect(el.querySelector('app-shell')).toBeNull();
  });

  it('filters tools by name and keywords', () => {
    const label = (t: (typeof TOOLS)[number]) => t.id;
    expect(filterTools(TOOLS, 'sha', label).map((t) => t.id)).toEqual(['hash']);
    expect(filterTools(TOOLS, '', label)).toHaveLength(6);
    expect(filterTools(TOOLS, 'zzz', label)).toEqual([]);
  });
});
