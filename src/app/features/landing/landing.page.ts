import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { I18nService } from '../../core/services/i18n.service';
import { LandingCoreComponent } from './core/landing-core.component';
import { LandingClosingComponent } from './closing/landing-closing.component';
import { LandingHeroComponent } from './hero/landing-hero.component';
import { prefersReducedMotion, startLandingMotion } from './landing-motion';
import { LandingManifestoComponent } from './manifesto/landing-manifesto.component';
import { LandingNavComponent, SectionId } from './nav/landing-nav.component';
import { LandingToolkitComponent } from './toolkit/landing-toolkit.component';

/**
 * Editorial landing (`/`). Owns section tracking and the GSAP motion context;
 * the WebGL sculpture lives in its own lazily loaded stage component.
 */
@Component({
  selector: 'app-landing-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LandingNavComponent,
    LandingHeroComponent,
    LandingCoreComponent,
    LandingManifestoComponent,
    LandingToolkitComponent,
    LandingClosingComponent,
  ],
  templateUrl: './landing.page.html',
  styleUrl: './landing.page.css',
})
export class LandingPage {
  protected readonly i18n = inject(I18nService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly title = inject(Title);

  protected readonly active = signal<SectionId>('top');

  constructor() {
    effect(() => this.title.setTitle(this.i18n.t('landing.title')));

    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const root = this.host.nativeElement;
      const stopMotion = startLandingMotion(root, prefersReducedMotion());
      const stopTracking = this.trackSections(root);
      destroyRef.onDestroy(() => {
        stopMotion();
        stopTracking();
      });
    });
  }

  /** Marks the section that occupies the middle of the viewport as current in the nav. */
  private trackSections(root: HTMLElement): () => void {
    if (typeof IntersectionObserver === 'undefined') return () => undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) this.active.set(entry.target.id as SectionId);
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    root
      .querySelectorAll('#top, #core, #tools, #manifesto, #about')
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }
}
