import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ClipboardService } from '../../core/services/clipboard.service';
import { I18nService } from '../../core/services/i18n.service';
import {
  HASH_ALGORITHMS,
  HashAlgorithm,
  hashAll,
  MAX_HASH_INPUT,
} from '../../core/utils/hash.utils';
import { CalloutComponent } from '../../shared/components/callout/callout.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToolHeaderComponent } from '../../shared/components/tool-header/tool-header.component';
import { AutofocusDirective } from '../../shared/directives/autofocus.directive';

@Component({
  selector: 'app-hash-generator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToolHeaderComponent, IconComponent, CalloutComponent, AutofocusDirective],
  template: `
    <app-tool-header toolId="hash" />

    <app-callout tone="warning" class="mb-5 block" [heading]="i18n.t('hash.warningTitle')">{{
      i18n.t('hash.warning')
    }}</app-callout>

    <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
      <label for="hash-input" class="label !mb-0">{{ i18n.t('hash.inputLabel') }}</label>
      <div class="flex items-center gap-3">
        <label class="inline-flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            class="size-4"
            [checked]="uppercase()"
            (change)="uppercase.set($any($event.target).checked)"
          />
          {{ i18n.t('hash.uppercase') }}
        </label>
        <button type="button" class="btn btn-ghost !h-7" (click)="input.set('')">
          <app-icon name="trash" [size]="14" />{{ i18n.t('common.clear') }}
        </button>
      </div>
    </div>
    <textarea
      id="hash-input"
      appAutofocus
      class="code-area !min-h-36"
      spellcheck="false"
      autocomplete="off"
      [attr.maxlength]="max"
      [placeholder]="i18n.t('hash.placeholder')"
      [value]="input()"
      (input)="input.set($any($event.target).value)"
      aria-describedby="hash-hint"
    ></textarea>
    <p id="hash-hint" class="mt-1.5 text-xs text-muted">
      {{ i18n.t('common.characters', { count: input().length.toLocaleString() }) }}
      @if (!input()) {
        · {{ i18n.t('hash.emptyHint') }}
      }
    </p>

    <ul class="mt-6 space-y-3" aria-live="polite" [attr.aria-busy]="busy()">
      @for (algo of algorithms; track algo) {
        <li class="card p-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h2 class="font-mono text-sm font-semibold">{{ algo }}</h2>
              <p class="mt-0.5 text-xs text-muted">{{ i18n.t('hash.algorithms.' + algo) }}</p>
            </div>
            <button
              type="button"
              class="btn !h-7"
              [disabled]="!hashes()"
              (click)="copy(algo)"
              [attr.aria-label]="i18n.t('common.copy') + ' ' + algo"
            >
              <app-icon name="copy" [size]="14" />{{ i18n.t('common.copy') }}
            </button>
          </div>
          <code
            class="mt-3 block rounded-md border border-border bg-subtle px-3 py-2 text-[13px] break-all select-all"
          >
            {{ hashes() ? format(hashes()![algo]) : i18n.t('hash.computing') }}
          </code>
        </li>
      }
    </ul>
  `,
})
export class HashGeneratorComponent {
  protected readonly i18n = inject(I18nService);
  private readonly clipboard = inject(ClipboardService);

  protected readonly algorithms = HASH_ALGORITHMS;
  protected readonly max = MAX_HASH_INPUT;
  protected readonly input = signal('');
  protected readonly uppercase = signal(false);
  protected readonly hashes = signal<Record<HashAlgorithm, string> | null>(null);
  protected readonly busy = signal(false);

  private run = 0;

  constructor() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));
    effect(() => {
      const text = this.input();
      clearTimeout(timer);
      const current = ++this.run;
      this.busy.set(true);
      timer = setTimeout(async () => {
        try {
          const result = await hashAll(text);
          if (current === this.run) this.hashes.set(result); // ignore stale results
        } finally {
          if (current === this.run) this.busy.set(false);
        }
      }, 120);
    });
  }

  protected format(hex: string): string {
    return this.uppercase() ? hex.toUpperCase() : hex;
  }

  protected copy(algo: HashAlgorithm): void {
    const value = this.hashes()?.[algo];
    if (value) void this.clipboard.copy(this.format(value));
  }
}
