import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_INFO } from '../../../core/models/app-info';
import { I18nService } from '../../../core/services/i18n.service';
import { IsotypeComponent } from '../../../shared/components/isotype/isotype.component';
import { scrollToSection } from '../nav/landing-nav.component';

@Component({
  selector: 'app-landing-closing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IsotypeComponent],
  templateUrl: './landing-closing.component.html',
  styleUrl: './landing-closing.component.css',
})
export class LandingClosingComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly info = APP_INFO;

  protected top(event: Event): void {
    event.preventDefault();
    scrollToSection('top');
  }
}
