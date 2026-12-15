import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChildren,
} from '@angular/core';

/** One wave: cubic control points [x, y] plus per-point sway amplitude and phase. */
interface Wave {
  pts: [number, number][];
  amp: number[];
  fill: boolean;
}

/*
 * Two cubic segments per wave (7 points) in a 1600×900 viewBox. Shapes follow the approved
 * reference: a wide bowl that sweeps from the upper left down to the bottom centre and up to
 * the upper right, a lower counter-wave and a faint left arc.
 */
const WAVES: Wave[] = [
  {
    pts: [
      [-120, 250],
      [260, 430],
      [470, 800],
      [860, 850],
      [1220, 895],
      [1430, 560],
      [1720, 90],
    ],
    amp: [10, 34, 26, 18, 26, 34, 12],
    fill: true,
  },
  {
    pts: [
      [-120, 760],
      [300, 690],
      [620, 700],
      [940, 680],
      [1220, 650],
      [1440, 600],
      [1720, 660],
    ],
    amp: [8, 22, 18, 16, 20, 22, 10],
    fill: false,
  },
  {
    pts: [
      [-120, 420],
      [120, 520],
      [320, 640],
      [560, 760],
      [700, 830],
      [900, 880],
      [1100, 900],
    ],
    amp: [6, 18, 16, 14, 12, 10, 6],
    fill: false,
  },
];

/**
 * Hero background: silver light-edged waves drawn in SVG and animated on a single rAF loop
 * (slow sway, organic deformation, breathing light, subtle pointer parallax). Pauses when
 * off-screen, in hidden tabs, when `paused` is set, and renders a still frame under
 * prefers-reduced-motion. No images, video or WebGL.
 */
@Component({
  selector: 'app-silver-waves',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Bloom: the same curves, thick and blurred by the compositor (CSS filter on an HTML-level svg). -->
    <svg
      class="waves bloom"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      @for (w of waves; track $index; let i = $index) {
        <path #bloom class="bloom-path" [attr.data-i]="i" />
      }
    </svg>
    <svg
      class="waves lines"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="sw-sheet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity="0.24" />
          <stop offset="0.18" stop-color="#fff" stop-opacity="0.05" />
          <stop offset="0.6" stop-color="#fff" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="sw-edge" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fff" stop-opacity="0.05" />
          <stop offset="0.3" stop-color="#fff" stop-opacity="0.95" />
          <stop offset="0.55" stop-color="#fff" stop-opacity="0.55" />
          <stop offset="0.85" stop-color="#fff" stop-opacity="1" />
          <stop offset="1" stop-color="#fff" stop-opacity="0.2" />
        </linearGradient>
        <radialGradient id="sw-vignette" cx="0.5" cy="0.42" r="0.6">
          <stop offset="0" stop-color="#000" stop-opacity="0.92" />
          <stop offset="0.55" stop-color="#000" stop-opacity="0.35" />
          <stop offset="1" stop-color="#000" stop-opacity="0" />
        </radialGradient>
      </defs>
      @for (w of waves; track $index; let i = $index) {
        <g class="wave" [attr.data-i]="i">
          @if (w.fill) {
            <path #fill class="sheet" fill="url(#sw-sheet)" />
          }
          <path #glow class="glow" />
          <path #glow class="edge" />
        </g>
      }
      <rect width="1600" height="900" fill="url(#sw-vignette)" />
    </svg>
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: #000;
      pointer-events: none;
    }
    .waves {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
    .bloom {
      filter: blur(18px);
      opacity: 0.7;
      will-change: filter;
    }
    .bloom-path {
      fill: none;
      stroke: #fff;
      stroke-width: 16;
    }
    path {
      fill: none;
      stroke: url(#sw-edge);
      stroke-linecap: round;
    }
    .sheet {
      stroke: none;
    }
    .glow {
      stroke-width: 12;
      opacity: 0.16;
    }
    .edge {
      stroke-width: 2.2;
      opacity: 0.95;
    }
    [data-i='1'] {
      opacity: 0.55;
    }
    [data-i='2'] {
      opacity: 0.35;
    }
  `,
})
export class SilverWavesComponent {
  readonly paused = input(false);
  /** True when the continuous motion can run (not reduced motion). */
  readonly animated = signal(false);

  protected readonly waves = WAVES;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly strokes = viewChildren<ElementRef<SVGPathElement>>('glow');
  private readonly blooms = viewChildren<ElementRef<SVGPathElement>>('bloom');
  private readonly fills = viewChildren<ElementRef<SVGPathElement>>('fill');

  private resume: (() => void) | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    effect(() => {
      if (!this.paused()) this.resume?.();
    });
    afterNextRender(() => {
      const el = this.host.nativeElement;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let t = 0;
      let last = 0;
      let raf = 0;
      let visible = true;
      const ptr = { x: 0, y: 0, tx: 0, ty: 0 };

      const draw = () => {
        const strokes = this.strokes();
        const fills = this.fills();
        const blooms = this.blooms();
        WAVES.forEach((w, wi) => {
          const p = w.pts.map(([x, y], k) => {
            const sway = Math.sin(t * 0.32 + k * 0.9 + wi * 1.7) * w.amp[k];
            const drift = Math.sin(t * 0.17 + wi) * 14;
            return [x + drift + ptr.x * 18 * (wi + 1), y + sway + ptr.y * 12 * (wi + 1)];
          });
          const f = (q: number[]) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
          const d = `M${f(p[0])}C${f(p[1])} ${f(p[2])} ${f(p[3])}C${f(p[4])} ${f(p[5])} ${f(p[6])}`;
          for (let s = 0; s < 2; s++) strokes[wi * 2 + s]?.nativeElement.setAttribute('d', d);
          blooms[wi]?.nativeElement.setAttribute('d', d);
          if (w.fill) fills[0]?.nativeElement.setAttribute('d', `${d}L1720 1000L-120 1000Z`);
        });
        // Breathing light: the edge gradient slides slowly along the curves.
        const shift = (Math.sin(t * 0.21) * 0.12).toFixed(3);
        el.querySelector('#sw-edge')?.setAttribute('gradientTransform', `translate(${shift} 0)`);
      };

      const loop = (now: number) => {
        raf = 0;
        if (!visible || this.paused() || document.hidden) return;
        const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
        last = now;
        t += dt;
        ptr.x += (ptr.tx - ptr.x) * 0.04;
        ptr.y += (ptr.ty - ptr.y) * 0.04;
        draw();
        raf = requestAnimationFrame(loop);
      };
      const start = () => {
        if (!raf && this.animated()) {
          last = 0;
          raf = requestAnimationFrame(loop);
        }
      };

      draw();
      if (reduced) return;
      this.animated.set(true);

      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        start();
      });
      io.observe(el);
      const onMove = (e: PointerEvent) => {
        ptr.tx = e.clientX / innerWidth - 0.5;
        ptr.ty = e.clientY / innerHeight - 0.5;
      };
      const onVis = () => start();
      el.parentElement?.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('visibilitychange', onVis);
      this.resume = start;
      start();

      destroyRef.onDestroy(() => {
        cancelAnimationFrame(raf);
        this.resume = null;
        io.disconnect();
        el.parentElement?.removeEventListener('pointermove', onMove);
        document.removeEventListener('visibilitychange', onVis);
      });
    });
  }
}
