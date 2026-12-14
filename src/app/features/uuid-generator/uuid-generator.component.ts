import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ClipboardService } from '../../core/services/clipboard.service';
import { I18nService } from '../../core/services/i18n.service';
import { ToastService } from '../../core/services/toast.service';
import { downloadText } from '../../core/utils/download.utils';
import { clampUuidCount, generateUuids, UUID_MAX, UUID_MIN } from '../../core/utils/uuid.utils';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToolHeaderComponent } from '../../shared/components/tool-header/tool-header.component';

@Component({
  selector: 'app-uuid-generator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToolHeaderComponent, IconComponent],
  template: `
    <app-tool-header toolId="uuid" />

    <form
      class="card mb-4 flex flex-wrap items-end gap-4 p-4"
      (submit)="$event.preventDefault(); generate()"
    >
      <div>
        <label for="uuid-count" class="label">{{ i18n.t('uuid.quantity') }}</label>
        <input
          id="uuid-count"
          type="number"
          class="field w-32 font-mono"
          [min]="min"
          [max]="max"
          step="1"
          [value]="count()"
          (change)="setCount($any($event.target).valueAsNumber)"
          aria-describedby="uuid-count-hint"
        />
        <p id="uuid-count-hint" class="mt-1 text-xs text-muted">
          {{ i18n.t('uuid.quantityHint', { min: min, max: max }) }}
        </p>
      </div>
      <label class="mb-6 inline-flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          class="size-4 accent-current"
          [checked]="uppercase()"
          (change)="uppercase.set($any($event.target).checked)"
        />
        {{ i18n.t('uuid.uppercase') }}
      </label>
      <div class="mb-6 flex flex-1 flex-wrap justify-end gap-2">
        <button type="submit" class="btn btn-primary">
          <app-icon name="refresh" [size]="14" />{{ i18n.t('uuid.generate') }}
        </button>
        <button type="button" class="btn" (click)="copyAll()" [disabled]="!display().length">
          <app-icon name="copy" [size]="14" />{{ i18n.t('common.copyAll') }}
        </button>
        <button type="button" class="btn" (click)="download()" [disabled]="!display().length">
          <app-icon name="download" [size]="14" />{{ i18n.t('uuid.downloadTxt') }}
        </button>
        <button type="button" class="btn btn-ghost" (click)="uuids.set([])">
          <app-icon name="trash" [size]="14" />{{ i18n.t('common.clear') }}
        </button>
      </div>
    </form>

    <section [attr.aria-label]="i18n.t('uuid.results')">
      <div class="mb-2 flex items-center justify-between">
        <h2 class="label !mb-0">
          {{ i18n.t('uuid.results') }}
          <span class="font-mono normal-case">({{ display().length }})</span>
        </h2>
        <p class="text-xs text-muted">{{ i18n.t('uuid.note') }}</p>
      </div>
      <ol class="card divide-y divide-border overflow-hidden">
        @for (id of display(); track $index) {
          <li class="group flex items-center gap-3 px-4 py-2 hover:bg-subtle">
            <span class="w-10 shrink-0 text-right font-mono text-xs text-muted">{{
              $index + 1
            }}</span>
            <code class="flex-1 truncate text-[13px]">{{ id }}</code>
            <button
              type="button"
              class="btn btn-ghost btn-icon !size-7 opacity-60 group-hover:opacity-100 focus-visible:opacity-100"
              [attr.aria-label]="i18n.t('uuid.copyOne', { index: $index + 1 })"
              (click)="copy(id)"
            >
              <app-icon name="copy" [size]="14" />
            </button>
          </li>
        }
      </ol>
    </section>
  `,
})
export class UuidGeneratorComponent {
  protected readonly i18n = inject(I18nService);
  private readonly clipboard = inject(ClipboardService);
  private readonly toast = inject(ToastService);

  protected readonly min = UUID_MIN;
  protected readonly max = UUID_MAX;
  protected readonly count = signal(5);
  protected readonly uppercase = signal(false);
  protected readonly uuids = signal<string[]>(generateUuids(5));
  protected readonly display = computed(() =>
    this.uppercase() ? this.uuids().map((u) => u.toUpperCase()) : this.uuids(),
  );

  protected setCount(value: number): void {
    this.count.set(clampUuidCount(value));
  }

  protected generate(): void {
    this.uuids.set(generateUuids(this.count()));
  }

  protected copy(value: string): void {
    void this.clipboard.copy(value);
  }

  protected copyAll(): void {
    void this.clipboard.copy(this.display().join('\n'));
  }

  protected download(): void {
    downloadText('uuids.txt', this.display().join('\n') + '\n');
    this.toast.show(this.i18n.t('common.downloaded'), 'success');
  }
}
