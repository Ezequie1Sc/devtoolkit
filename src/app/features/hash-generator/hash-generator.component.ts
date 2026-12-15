import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../core/services/i18n.service';
import { ToastService } from '../../core/services/toast.service';
import {
  HASH_ALGORITHMS,
  HashAlgorithm,
  hashText,
  MAX_HASH_INPUT,
} from '../../core/utils/hash.utils';
import { CalloutComponent } from '../../shared/components/callout/callout.component';
import { CopyButtonComponent } from '../../shared/components/copy-button/copy-button.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToolHeaderComponent } from '../../shared/components/tool-header/tool-header.component';
import { AutofocusDirective } from '../../shared/directives/autofocus.directive';

interface HashResult {
  algorithm: HashAlgorithm;
  hex: string;
  /** Input text at generation time (memory only), to flag a stale result. */
  source: string;
}

/**
 * Hash generator built around three things: the text, the algorithm and the result.
 * Uses Web Crypto (one-way digests); nothing is decrypted because nothing can be.
 */
@Component({
  selector: 'app-hash-generator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ToolHeaderComponent,
    IconComponent,
    CalloutComponent,
    AutofocusDirective,
    CopyButtonComponent,
  ],
  template: `
    <app-tool-header toolId="hash" />

    <app-callout tone="warning" class="mb-5 block" [heading]="i18n.t('hash.warningTitle')">{{
      i18n.t('hash.warning')
    }}</app-callout>

    <div class="grid gap-4 lg:grid-cols-2">
      <section class="panel">
        <div class="panel-head">
          <label for="hash-input" class="panel-title">{{ i18n.t('hash.inputLabel') }}</label>
          <button
            type="button"
            class="btn btn-ghost !h-7"
            [disabled]="!input()"
            (click)="input.set('')"
          >
            <app-icon name="trash" [size]="14" />{{ i18n.t('common.clear') }}
          </button>
        </div>
        <textarea
          id="hash-input"
          appAutofocus
          class="editor !min-h-52"
          spellcheck="false"
          autocomplete="off"
          [attr.maxlength]="max"
          [placeholder]="i18n.t('hash.placeholder')"
          [value]="input()"
          (input)="input.set($any($event.target).value)"
          (keydown.control.enter)="generate()"
          (keydown.meta.enter)="generate()"
        ></textarea>
        <div class="flex flex-wrap items-center gap-3 border-t border-border bg-surface px-3 py-3">
          <span class="text-[13px] font-medium" id="hash-algo-label">{{
            i18n.t('hash.algorithm')
          }}</span>
          <div class="segmented" role="radiogroup" aria-labelledby="hash-algo-label">
            @for (algo of algorithms; track algo) {
              <button
                type="button"
                role="radio"
                class="font-mono !text-xs"
                [attr.aria-checked]="algorithm() === algo"
                [attr.data-tip]="i18n.t('hash.algorithms.' + algo)"
                data-tip-pos="bottom"
                (click)="algorithm.set(algo)"
              >
                {{ algo }}
              </button>
            }
          </div>
          <button
            type="button"
            class="btn btn-primary btn-lg ml-auto"
            [attr.aria-busy]="busy()"
            (click)="generate()"
          >
            <app-icon name="hash" [size]="14" />{{ i18n.t('hash.generate') }}
          </button>
        </div>
        <div class="panel-foot">
          <span>{{ i18n.t('common.characters', { count: input().length.toLocaleString() }) }}</span>
          <label class="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              class="size-3.5"
              [checked]="uppercase()"
              (change)="uppercase.set($any($event.target).checked)"
            />
            {{ i18n.t('hash.uppercase') }}
          </label>
        </div>
      </section>

      <section class="panel" aria-live="polite" [attr.aria-busy]="busy()">
        <div class="panel-head">
          <h2 class="panel-title">
            {{
              result()
                ? i18n.t('hash.result', { algo: result()!.algorithm })
                : i18n.t('common.output')
            }}
          </h2>
          <app-copy-button [value]="display()" [what]="result()?.algorithm" />
        </div>
        @if (result(); as r) {
          <div class="fade-in flex-1 space-y-3 p-4">
            <code
              class="block rounded-[var(--radius-sm)] border border-border bg-surface px-3 py-3 text-[13px] leading-relaxed break-all select-all"
            >
              @for (g of groups(); track $index) {
                <span class="hash-group">{{ g }}</span>
              }
            </code>
            <dl class="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted">
              <div class="flex gap-1.5">
                <dt>{{ i18n.t('hash.algorithm') }}:</dt>
                <dd class="font-mono text-fg">{{ r.algorithm }}</dd>
              </div>
              <div class="flex gap-1.5">
                <dt>Bits:</dt>
                <dd class="font-mono text-fg">{{ r.hex.length * 4 }}</dd>
              </div>
            </dl>
            @if (!r.source) {
              <p class="text-xs text-muted">{{ i18n.t('hash.emptyInputNote') }}</p>
            }
            @if (stale()) {
              <p class="text-xs text-warning">↻ {{ i18n.t('hash.stale') }}</p>
            }
          </div>
        } @else {
          <div class="empty">
            <div>
              <span class="empty-icon"><app-icon name="hash" [size]="16" /></span>
              <p class="font-medium text-fg">{{ i18n.t('hash.outputEmpty') }}</p>
              <p class="mt-1 text-xs">{{ i18n.t('common.resultEmptyHint') }}</p>
            </div>
          </div>
        }
      </section>
    </div>
  `,
})
export class HashGeneratorComponent {
  protected readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);

  protected readonly algorithms = HASH_ALGORITHMS;
  protected readonly max = MAX_HASH_INPUT;
  protected readonly input = signal('');
  protected readonly algorithm = signal<HashAlgorithm>('SHA-256');
  protected readonly uppercase = signal(false);
  protected readonly busy = signal(false);
  protected readonly result = signal<HashResult | null>(null);

  /** Visual 8-char groups only; copying always uses the exact, unspaced digest. */
  protected readonly groups = computed(() => this.display().match(/.{1,8}/g) ?? []);
  protected readonly display = computed(() => {
    const hex = this.result()?.hex ?? '';
    return this.uppercase() ? hex.toUpperCase() : hex;
  });
  /** The input or algorithm changed after the last run. */
  protected readonly stale = computed(() => {
    const r = this.result();
    return !!r && (r.source !== this.input() || r.algorithm !== this.algorithm());
  });

  private run = 0;

  protected async generate(): Promise<void> {
    const text = this.input();
    const algorithm = this.algorithm();
    const current = ++this.run;
    this.busy.set(true);
    try {
      const hex = await hashText(text, algorithm);
      if (current !== this.run) return; // a newer run superseded this one
      this.result.set({ algorithm, hex, source: text });
      this.toast.success(this.i18n.t('hash.generated'), { description: algorithm });
    } catch {
      if (current === this.run) this.toast.error(this.i18n.t('common.tooLarge', { max: this.max }));
    } finally {
      if (current === this.run) this.busy.set(false);
    }
  }
}
