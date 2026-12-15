import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { prefersReducedMotion } from '../landing-motion';
import { MODULE_COUNT, moduleSvgPath } from '../scene/hexad-geometry';
import type { HexadScene } from '../scene/hexad-scene';
import { supportsWebGL } from '../scene/webgl-support';

/** Static fallback tones per module (titanium, aluminium, graphite, …). */
const FALLBACK_TONES = ['#b4b4b1', '#d4d4d4', '#3a3a3a', '#b4b4b1', '#d4d4d4', '#3a3a3a'];

export type StageMode = 'poster' | 'webgl' | 'fallback';

@Component({
  selector: 'app-hexad-stage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hexad-stage.component.html',
  styleUrl: './hexad-stage.component.css',
})
export class HexadStageComponent {
  /** Accessible description of the sculpture. */
  readonly label = input.required<string>();

  /** poster: SVG shown while three.js loads · webgl: live scene · fallback: no WebGL. */
  readonly mode = signal<StageMode>('poster');

  protected readonly modules = Array.from({ length: MODULE_COUNT }, (_, i) => ({
    ...moduleSvgPath(i),
    tone: FALLBACK_TONES[i],
    index: i,
  })).sort((a, b) => a.depth - b.depth);

  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private scene: HexadScene | null = null;
  private cleanups: (() => void)[] = [];
  private destroyed = false;

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.teardown());
    afterNextRender(() => this.init());
  }

  private init(): void {
    const stage = this.stage().nativeElement;
    if (!supportsWebGL()) {
      this.mode.set('fallback');
      return;
    }
    // Defer the ~150 kB three.js chunk until the stage is about to be seen.
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          void this.load(stage);
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(stage);
    this.cleanups.push(() => io.disconnect());
  }

  private async load(stage: HTMLElement): Promise<void> {
    const reducedMotion = prefersReducedMotion();
    const lowPower =
      matchMedia('(max-width: 759px)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;

    let SceneCtor: typeof HexadScene;
    try {
      ({ HexadScene: SceneCtor } = await import('../scene/hexad-scene'));
    } catch {
      this.mode.set('fallback');
      return;
    }
    if (this.destroyed) return;

    try {
      this.scene = new SceneCtor(this.canvas().nativeElement, {
        lowPower,
        reducedMotion,
        onFirstFrame: () => this.mode.set('webgl'),
        onContextChange: (ok) => this.mode.set(ok ? 'webgl' : 'fallback'),
      });
    } catch {
      this.mode.set('fallback');
      return;
    }
    const scene = this.scene;

    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      scene.resize(width, height);
    });
    resize.observe(stage);

    // Render only while visible on screen and the tab is in the foreground.
    let inView = true;
    const sync = () => scene.setRunning(inView && document.visibilityState === 'visible');
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    io.observe(stage);
    document.addEventListener('visibilitychange', sync);

    const onPointer = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      scene.setPointer(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        ((e.clientY - r.top) / r.height) * 2 - 1,
      );
    };
    const onLeave = () => scene.setPointer(0, 0);
    stage.addEventListener('pointermove', onPointer, { passive: true });
    stage.addEventListener('pointerleave', onLeave);

    // Scroll progress through the stage drives the exploded view (rAF-throttled).
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = stage.getBoundingClientRect();
        // 0 → 1 as the stage travels through the viewport; the modules separate around
        // the moment the sculpture crosses the centre of the screen.
        const travel = (innerHeight - r.top) / (innerHeight + r.height);
        scene.setProgress(((travel - 0.32) / 0.4) * 0.6);
      });
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    sync();

    this.cleanups.push(() => {
      resize.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      stage.removeEventListener('pointermove', onPointer);
      stage.removeEventListener('pointerleave', onLeave);
      removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    });
  }

  private teardown(): void {
    this.destroyed = true;
    for (const fn of this.cleanups) fn();
    this.cleanups = [];
    this.scene?.dispose();
    this.scene = null;
  }
}
