import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/services/i18n.service';

@Component({
  selector: 'app-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="grid place-items-center py-24 text-center">
      <p class="font-mono text-sm text-muted">404</p>
      <h1 class="mt-2 text-2xl font-semibold tracking-tight">{{ i18n.t('notFound.title') }}</h1>
      <p class="mt-2 text-sm text-muted">{{ i18n.t('notFound.body') }}</p>
      <a routerLink="/tools" class="btn btn-primary mt-6">{{ i18n.t('notFound.back') }}</a>
    </section>
  `,
})
export class NotFoundComponent {
  protected readonly i18n = inject(I18nService);
}
