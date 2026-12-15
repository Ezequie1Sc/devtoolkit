import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/services/i18n.service';
import { SilverWavesComponent } from './silver-waves.component';
import { HeroActionsComponent } from './hero-actions.component';

/** Section 01 — centred headline over animated silver SVG waves. */
@Component({
  selector: 'app-landing-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SilverWavesComponent, HeroActionsComponent],
  templateUrl: './landing-hero.component.html',
  styleUrl: './landing-hero.component.css',
})
export class LandingHeroComponent {
  protected readonly i18n = inject(I18nService);
  /** Pause for the continuous ambient motion (WCAG 2.2.2 Pause, Stop, Hide). */
  protected readonly paused = signal(false);
}
