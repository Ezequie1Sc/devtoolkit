import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../core/services/i18n.service';
import { ToastService } from '../../core/services/toast.service';
import { downloadText } from '../../core/utils/download.utils';
import { clampUuidCount, generateUuids, UUID_MAX, UUID_MIN } from '../../core/utils/uuid.utils';
import { CopyButtonComponent } from '../../shared/components/copy-button/copy-button.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToolHeaderComponent } from '../../shared/components/tool-header/tool-header.component';

@Component({
  selector: 'app-uuid-generator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToolHeaderComponent, IconComponent, CopyButtonComponent],
  template: `
    <app-tool-header toolId="uuid" />

    <div class="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <form class="panel self-start" (submit)="$event.preventDefault(); generate()">
        <div class="panel-head">
          <h2 class="panel-title">{{ i18n.t('common.options') }}</h2>
        </div>
        <div class="space-y-4 p-4">
          <div>
            <label for="uuid-count" class="label">{{ i18n.t('uuid.quantity') }}</label>
            <div class="flex">
              <button
                type="button"
                class="btn btn-icon !size-9 rounded-r-none"
                [disabled]="count() <= min"
                [attr.aria-label]="i18n.t('uuid.decrease')"
                (click)="setCount(count() - 1)"
              >
                −
              </button>
              <input
                id="uuid-count"
                type="number"
                class="field !h-9 !rounded-none border-x-0 text-center font-mono"
                [min]="min"
                [max]="max"
                step="1"
                [value]="count()"
                (change)="setCount($any($event.target).valueAsNumber)"
                aria-describedby="uuid-count-hint"
              />
              <button
                type="button"
                class="btn btn-icon !size-9 rounded-l-none"
                [disabled]="count() >= max"
                [attr.aria-label]="i18n.t('uuid.increase')"
                (click)="setCount(count() + 1)"
              >
                +
              </button>
            </div>
            <p id="uuid-count-hint" class="hint">
              {{ i18n.t('uuid.quantityHint', { min: min, max: max }) }}
            </p>
          </div>
          <label class="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              class="size-4 accent-current"
              [checked]="uppercase()"
              (change)="uppercase.set($any($event.target).checked)"
            />
            {{ i18n.t('uuid.uppercase') }}
          </label>
          <button type="submit" class="btn btn-primary btn-lg w-full">
            <app-icon name="refresh" [size]="14" />{{ i18n.t('uuid.generate') }}
          </button>
        </div>
        <p class="panel-foot !min-h-0 py-2.5 leading-snug">{{ i18n.t('uuid.note') }}</p>
      </form>

      <section class="panel" [attr.aria-label]="i18n.t('uuid.results')">
        <div class="panel-head">
          <h2 class="panel-title">
            {{ i18n.t('uuid.results') }}
            <span class="badge !py-0 font-mono">{{ display().length }}</span>
          </h2>
          <div class="panel-actions">
            <app-copy-button
              [value]="
                display().join(
                  '
'
                )
              "
              [label]="i18n.t('common.copyAll')"
              [what]="i18n.t('uuid.list')"
            />
            <button
              type="button"
              class="btn btn-ghost btn-icon !size-7"
              [disabled]="!display().length"
              [attr.aria-label]="i18n.t('uuid.downloadTxt')"
              [attr.data-tip]="i18n.t('uuid.downloadTxt')"
              (click)="download()"
            >
              <app-icon name="download" [size]="14" />
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-icon !size-7"
              [disabled]="!display().length"
              [attr.aria-label]="i18n.t('common.clear')"
              [attr.data-tip]="i18n.t('common.clear')"
              (click)="uuids.set([])"
            >
              <app-icon name="trash" [size]="14" />
            </button>
          </div>
        </div>
        @if (display().length) {
          <ol class="max-h-[560px] divide-y divide-border overflow-auto">
            @for (id of display(); track $index) {
              <li class="group flex items-center gap-3 px-4 py-1.5 hover:bg-surface">
                <span class="w-8 shrink-0 text-right font-mono text-xs text-muted">{{
                  $index + 1
                }}</span>
                <code class="flex-1 truncate text-[13px]">
                  @for (p of parts(id); track $index) {
                    <span [class]="p.c">{{ p.t }}</span>
                  }
                </code>
                <app-copy-button
                  [value]="id"
                  [iconOnly]="true"
                  [label]="i18n.t('uuid.copyOne', { index: $index + 1 })"
                  [what]="i18n.t('uuid.one')"
                />
              </li>
            }
          </ol>
        } @else {
          <div class="empty">
            <div>
              <span class="empty-icon"><app-icon name="fingerprint" [size]="16" /></span>
              <p class="font-medium text-fg">{{ i18n.t('uuid.outputEmpty') }}</p>
            </div>
          </div>
        }
      </section>
    </div>
  `,
})
export class UuidGeneratorComponent {
  protected readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);

  protected readonly min = UUID_MIN;
  protected readonly max = UUID_MAX;
  protected readonly count = signal(5);
  protected readonly uppercase = signal(false);
  protected readonly uuids = signal<string[]>(generateUuids(5));
  /** Visual segmentation only (version and variant nibbles); copy/download use the raw id. */
  protected parts(id: string): { t: string; c: string }[] {
    const out: { t: string; c: string }[] = [];
    id.split('-').forEach((seg, i) => {
      if (i) out.push({ t: '-', c: 'uuid-sep' });
      if (i === 2 || i === 3)
        out.push({ t: seg[0], c: i === 2 ? 'uuid-ver' : 'uuid-var' }, { t: seg.slice(1), c: '' });
      else out.push({ t: seg, c: '' });
    });
    return out;
  }

  protected readonly display = computed(() =>
    this.uppercase() ? this.uuids().map((u) => u.toUpperCase()) : this.uuids(),
  );

  protected setCount(value: number): void {
    this.count.set(clampUuidCount(value));
  }

  protected generate(): void {
    this.uuids.set(generateUuids(this.count()));
    this.toast.success(this.i18n.t('uuid.generated'), {
      description: `${this.count()} × UUID v4`,
    });
  }

  protected download(): void {
    downloadText('uuids.txt', this.display().join('\n') + '\n');
    this.toast.show(this.i18n.t('common.downloaded'), 'success');
  }
}
