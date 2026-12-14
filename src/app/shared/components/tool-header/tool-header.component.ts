import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TOOLS, ToolId } from '../../../core/models/tool.model';
import { I18nService } from '../../../core/services/i18n.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-tool-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <header
      class="mb-6 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between"
    >
      <div class="flex items-start gap-3.5">
        <span
          class="mt-0.5 grid size-10 place-items-center rounded-lg border border-border bg-surface text-fg"
        >
          <app-icon [name]="tool().icon" [size]="20" />
        </span>
        <div>
          <h1 class="text-xl font-semibold tracking-tight text-fg sm:text-2xl">
            {{ i18n.t('tools.' + toolId() + '.name') }}
          </h1>
          <p class="mt-1 max-w-2xl text-sm text-muted">
            {{ i18n.t('tools.' + toolId() + '.description') }}
          </p>
        </div>
      </div>
      <span class="badge self-start sm:self-auto">
        <app-icon name="shield" [size]="13" />
        {{ i18n.t('common.localOnly') }}
      </span>
    </header>
  `,
})
export class ToolHeaderComponent {
  protected readonly i18n = inject(I18nService);
  readonly toolId = input.required<ToolId>();
  protected readonly tool = computed(() => TOOLS.find((t) => t.id === this.toolId())!);
}
