import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  signal,
  inject,
  viewChild,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_INFO } from '../../../core/models/app-info';
import { I18nService, Language, LANGUAGES } from '../../../core/services/i18n.service';
import { IsotypeComponent } from '../../../shared/components/isotype/isotype.component';
import { prefersReducedMotion } from '../landing-motion';

export type SectionId = 'top' | 'core' | 'tools' | 'manifesto' | 'about';

const SECTIONS: readonly { id: SectionId; key: string }[] = [
  { id: 'core', key: 'landing.nav.core' },
  { id: 'tools', key: 'landing.nav.tools' },
  { id: 'manifesto', key: 'landing.nav.features' },
  { id: 'about', key: 'landing.nav.about' },
];

/**
 * Moves focus to an in-page section after scrolling, without the router touching the URL.
 * Offsets by the sticky bar so the section heading is not hidden underneath it.
 */
export function scrollToSection(id: string, doc: Document = document): void {
  const target = doc.getElementById(id);
  const view = doc.defaultView;
  if (!target || !view) return;
  const bar = doc.querySelector<HTMLElement>('[data-nav]');
  const offset = id === 'top' ? 0 : (bar?.offsetHeight ?? 0);
  const top = id === 'top' ? 0 : target.getBoundingClientRect().top + view.scrollY - offset;
  view.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  target.focus({ preventScroll: true });
}

@Component({
  selector: 'app-landing-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IsotypeComponent],
  templateUrl: './landing-nav.component.html',
  styleUrl: './landing-nav.component.css',
  host: {
    '(window:resize)': 'layoutTick.update((v) => v + 1)',
    '(window:scroll)': 'scrolled.set(scrollY() > 8)',
  },
})
export class LandingNavComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly sections = SECTIONS;
  protected readonly languages = LANGUAGES;
  protected readonly info = APP_INFO;

  /** Section currently in view (from the page's IntersectionObserver). */
  readonly active = input<SectionId>('top');
  protected readonly hovered = signal<number | null>(null);
  /** The bar gains a translucent surface once the page moves under it. */
  protected readonly scrolled = signal(false);
  protected readonly highlighted = computed(
    () => this.hovered() ?? SECTIONS.findIndex((s) => s.id === this.active()),
  );

  /** Bumped on resize so the indicator re-measures. */
  protected readonly layoutTick = signal(0);

  private readonly links = viewChildren<ElementRef<HTMLElement>>('segment');
  private readonly indicator = viewChild<ElementRef<HTMLElement>>('indicator');

  constructor() {
    // Slide the indicator under the hovered/focused or current segment.
    afterRenderEffect(() => {
      this.layoutTick();
      this.i18n.language(); // labels change width with the language
      const index = this.highlighted();
      const link = this.links()[index]?.nativeElement;
      const bar = this.indicator()?.nativeElement;
      if (!bar) return;
      bar.style.opacity = link ? '1' : '0';
      if (!link) return;
      bar.style.width = `${link.offsetWidth}px`;
      bar.style.transform = `translateX(${link.offsetLeft}px)`;
    });
  }

  protected scrollY(): number {
    return globalThis.scrollY ?? 0;
  }

  protected go(event: Event, id: SectionId): void {
    event.preventDefault();
    scrollToSection(id);
  }

  protected setLanguage(lang: Language): void {
    this.i18n.setLanguage(lang);
  }
}
