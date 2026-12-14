import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { filterTools } from './features/dashboard/dashboard.component';
import { TOOLS } from './core/models/tool.model';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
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
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('DevToolkit');
    expect(el.textContent).toContain('Privacy-first. Your data stays in your browser.');
    const links = Array.from(el.querySelectorAll('nav a')).map((a) => a.getAttribute('href'));
    for (const tool of TOOLS) expect(links).toContain(tool.route);
  });

  it('defines a lazy route for every tool', () => {
    for (const tool of TOOLS) {
      const route = routes.find((r) => '/' + r.path === tool.route);
      expect(route?.loadComponent).toBeTypeOf('function');
    }
  });

  it('filters tools by name and keywords', () => {
    const label = (t: (typeof TOOLS)[number]) => t.id;
    expect(filterTools(TOOLS, 'sha', label).map((t) => t.id)).toEqual(['hash']);
    expect(filterTools(TOOLS, '', label)).toHaveLength(6);
    expect(filterTools(TOOLS, 'zzz', label)).toEqual([]);
  });
});
