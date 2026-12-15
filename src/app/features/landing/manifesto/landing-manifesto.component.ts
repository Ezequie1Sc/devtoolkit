import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { I18nService } from '../../../core/services/i18n.service';
import { scrollToSection } from '../nav/landing-nav.component';

@Component({
  selector: 'app-landing-manifesto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing-manifesto.component.html',
  styleUrl: './landing-manifesto.component.css',
})
export class LandingManifestoComponent {
  protected readonly i18n = inject(I18nService);

  /** The visual copy is split into words; screen readers get the intact sentence instead. */
  protected readonly text = computed(() => this.i18n.t('landing.manifesto.text'));
  protected readonly words = computed(() => this.text().split(/\s+/));

  protected next(event: Event): void {
    event.preventDefault();
    scrollToSection('manifesto');
  }
}
