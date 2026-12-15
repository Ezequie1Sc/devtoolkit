import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../../core/services/i18n.service';
import { scrollToSection } from '../nav/landing-nav.component';

/** Primary / secondary hero actions and the three quiet facts under them. */
@Component({
  selector: 'app-hero-actions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './hero-actions.component.html',
  styleUrl: './hero-actions.component.css',
})
export class HeroActionsComponent {
  protected readonly i18n = inject(I18nService);

  protected explore(event: Event): void {
    event.preventDefault();
    scrollToSection('core');
  }
}
