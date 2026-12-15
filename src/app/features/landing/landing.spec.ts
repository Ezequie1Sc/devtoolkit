import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TOOLS } from '../../core/models/tool.model';
import { I18nService } from '../../core/services/i18n.service';
import { LandingPage } from './landing.page';
import { prefersReducedMotion, startLandingMotion } from './landing-motion';
import { SPECIMENS } from './toolkit/landing-toolkit.component';
import {
  MODULE_COUNT,
  moduleCentroid,
  moduleRange,
  moduleSvgPath,
  trefoil,
} from './scene/hexad-geometry';
import { supportsWebGL } from './scene/webgl-support';

function mockMatchMedia(reduced: boolean): void {
  globalThis.matchMedia = ((query: string) => ({
    matches: query.includes('reduce') ? reduced : false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof matchMedia;
}

describe('Hexad geometry', () => {
  it('splits the knot into six ordered modules separated by joints', () => {
    let previousEnd = -Infinity;
    for (let i = 0; i < MODULE_COUNT; i++) {
      const [start, end] = moduleRange(i);
      expect(end).toBeGreaterThan(start);
      expect(start).toBeGreaterThan(previousEnd);
      previousEnd = end;
    }
    expect(previousEnd).toBeLessThan(Math.PI * 2);
  });

  it('produces a closed trefoil and finite centroids', () => {
    const a = trefoil(0);
    const b = trefoil(Math.PI * 2);
    expect(a.x).toBeCloseTo(b.x, 6);
    expect(a.y).toBeCloseTo(b.y, 6);
    for (let i = 0; i < MODULE_COUNT; i++) {
      const c = moduleCentroid(i);
      expect(Number.isFinite(c.x + c.y + c.z)).toBe(true);
    }
  });

  it('projects each module to an SVG path inside the viewBox', () => {
    const { d } = moduleSvgPath(0);
    expect(d.startsWith('M')).toBe(true);
    const numbers = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
    expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...numbers)).toBeLessThanOrEqual(100);
  });
});

describe('Landing specimens', () => {
  it('only shows real tool outputs', async () => {
    expect(btoa(SPECIMENS.base64.from)).toBe(SPECIMENS.base64.to);
    expect(SPECIMENS.uuid).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    const digest = await crypto.subtle.digest('SHA-256', new Uint8Array());
    const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    expect(hex).toBe(SPECIMENS.sha256Empty);
  });
});

describe('LandingPage', () => {
  beforeEach(async () => {
    localStorage.clear();
    mockMatchMedia(true);
    await TestBed.configureTestingModule({
      imports: [LandingPage],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  async function render() {
    const fixture = TestBed.createComponent(LandingPage);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('renders one h1 and labelled sections in reading order', async () => {
    const { el } = await render();
    expect(el.querySelectorAll('h1')).toHaveLength(1);
    const ids = Array.from(el.querySelectorAll('section[id]')).map((s) => s.id);
    expect(ids).toEqual(['top', 'core', 'tools', 'manifesto']);
    for (const section of Array.from(el.querySelectorAll('section'))) {
      expect(section.getAttribute('aria-labelledby')).toBeTruthy();
    }
  });

  it('links the primary CTAs to the workspace and every tool card to its tool', async () => {
    const { el } = await render();
    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs.filter((h) => h === '/tools').length).toBeGreaterThanOrEqual(3);
    for (const tool of TOOLS) expect(hrefs).toContain(tool.route);
    expect(el.textContent).toContain('Signatures are not verified');
  });

  it('opens external links safely in a new tab', async () => {
    const { el } = await render();
    const external = Array.from(el.querySelectorAll<HTMLAnchorElement>('a[target="_blank"]'));
    expect(external.length).toBeGreaterThan(0);
    for (const a of external) {
      expect(a.rel).toContain('noopener');
      expect(a.href.startsWith('https://github.com/')).toBe(true);
    }
  });

  it('gives screen readers the intact manifesto and shows it fully lit with reduced motion', async () => {
    const { el } = await render();
    const text = TestBed.inject(I18nService).t('landing.manifesto.text');
    const srOnly = Array.from(el.querySelectorAll('.sr-only')).map((n) => n.textContent?.trim());
    expect(srOnly).toContain(text);
    const visual = el.querySelector<HTMLElement>('[data-manifesto]')!;
    expect(visual.getAttribute('aria-hidden')).toBe('true');
    expect(visual.style.getPropertyValue('--p')).toBe('1');
  });

  it('falls back to the static sculpture when WebGL is unavailable', async () => {
    expect(supportsWebGL()).toBe(false); // jsdom has no WebGL
    const { el } = await render();
    const stage = el.querySelector<HTMLElement>('[data-stage]')!;
    expect(stage.dataset['mode']).toBe('fallback');
    expect(stage.querySelector('[role="img"]')?.getAttribute('aria-label')).toContain('Hexad');
    expect(stage.querySelectorAll('path.body')).toHaveLength(6);
    expect(stage.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders decorative silver waves and keeps only the headline and two CTAs', async () => {
    const { el } = await render();
    const svg = el.querySelector<SVGElement>('#top app-silver-waves svg.lines')!;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelectorAll('path.edge').length).toBe(3);
    expect(svg.querySelector('path.edge')?.getAttribute('d')).toMatch(/^M/);
    expect(el.querySelector('#top .eyebrow, #top .description, #top .meta')).toBeNull();
    expect(el.querySelectorAll('#top app-hero-actions a').length).toBe(2);
    expect(el.querySelector('#core [data-stage]')).not.toBeNull();
  });

  it('switches every landing string to Spanish', async () => {
    const { fixture, el } = await render();
    TestBed.inject(I18nService).setLanguage('es');
    await fixture.whenStable();
    expect(el.querySelector('h1')?.textContent).toContain('Más código.');
    expect(el.textContent).toContain('Menos ruido.');
    expect(el.querySelector('[aria-pressed="true"]')?.textContent?.trim()).toBe('es');
  });

  it('cleans up on destroy', async () => {
    const { fixture } = await render();
    expect(() => fixture.destroy()).not.toThrow();
  });
});

describe('Landing motion', () => {
  it('detects reduced motion and renders the static state without GSAP', () => {
    mockMatchMedia(true);
    expect(prefersReducedMotion()).toBe(true);
    const root = document.createElement('div');
    root.innerHTML = '<p data-manifesto></p>';
    const stop = startLandingMotion(root, true);
    const manifesto = root.querySelector<HTMLElement>('[data-manifesto]')!;
    expect(manifesto.style.getPropertyValue('--p')).toBe('1');
    stop();
    expect(manifesto.style.getPropertyValue('--p')).toBe('');
  });
});
