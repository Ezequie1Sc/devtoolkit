import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ClipboardService } from '../../core/services/clipboard.service';
import { I18nService } from '../../core/services/i18n.service';
import { decodeBase64, encodeBase64, MAX_BASE64_INPUT } from '../../core/utils/base64.utils';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToolHeaderComponent } from '../../shared/components/tool-header/tool-header.component';
import { AutofocusDirective } from '../../shared/directives/autofocus.directive';

type Mode = 'encode' | 'decode';

@Component({
  selector: 'app-base64-converter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToolHeaderComponent, IconComponent, AutofocusDirective],
  template: `
    <app-tool-header toolId="base64" />

    <div class="mb-4 flex flex-wrap items-center gap-2">
      <div class="segmented" role="radiogroup" [attr.aria-label]="i18n.t('base64.mode')">
        <button
          type="button"
          role="radio"
          [attr.aria-checked]="mode() === 'encode'"
          (click)="mode.set('encode')"
        >
          {{ i18n.t('base64.encode') }}
        </button>
        <button
          type="button"
          role="radio"
          [attr.aria-checked]="mode() === 'decode'"
          (click)="mode.set('decode')"
        >
          {{ i18n.t('base64.decode') }}
        </button>
      </div>
      <button type="button" class="btn" (click)="swap()" [disabled]="!output()">
        <app-icon name="swap" [size]="14" />{{ i18n.t('common.swap') }}
      </button>
      <div class="flex-1"></div>
      <button type="button" class="btn btn-ghost" (click)="loadExample()">
        <app-icon name="sparkle" [size]="14" />{{ i18n.t('common.example') }}
      </button>
      <button type="button" class="btn btn-ghost" (click)="input.set('')">
        <app-icon name="trash" [size]="14" />{{ i18n.t('common.clear') }}
      </button>
    </div>

    <div class="grid gap-4 lg:grid-cols-2">
      <div>
        <label for="b64-input" class="label">
          {{ i18n.t(mode() === 'encode' ? 'base64.inputLabelEncode' : 'base64.inputLabelDecode') }}
        </label>
        <textarea
          id="b64-input"
          appAutofocus
          class="code-area"
          spellcheck="false"
          autocomplete="off"
          [attr.maxlength]="max"
          [placeholder]="
            i18n.t(mode() === 'encode' ? 'base64.placeholderEncode' : 'base64.placeholderDecode')
          "
          [value]="input()"
          (input)="input.set($any($event.target).value)"
          [attr.aria-invalid]="!!errorMessage()"
          [attr.aria-describedby]="errorMessage() ? 'b64-error' : null"
        ></textarea>
        <p class="mt-1.5 text-xs text-muted">
          {{ i18n.t('common.characters', { count: input().length.toLocaleString() }) }}
        </p>
      </div>
      <div>
        <div class="mb-1.5 flex items-center justify-between">
          <label for="b64-output" class="label !mb-0">{{ i18n.t('common.output') }}</label>
          <button type="button" class="btn btn-ghost !h-7" [disabled]="!output()" (click)="copy()">
            <app-icon name="copy" [size]="14" />{{ i18n.t('common.copy') }}
          </button>
        </div>
        <textarea
          id="b64-output"
          class="code-area bg-subtle"
          readonly
          spellcheck="false"
          [value]="output()"
        ></textarea>
      </div>
    </div>

    <div class="mt-4 min-h-10" aria-live="polite">
      @if (errorMessage(); as message) {
        <p id="b64-error" class="error-text" role="alert">
          <app-icon name="alert" class="mt-0.5" />{{ message }}
        </p>
      }
    </div>
  `,
})
export class Base64ConverterComponent {
  protected readonly i18n = inject(I18nService);
  private readonly clipboard = inject(ClipboardService);

  protected readonly max = MAX_BASE64_INPUT;
  protected readonly mode = signal<Mode>('encode');
  protected readonly input = signal('');

  private readonly result = computed(() => {
    const value = this.input();
    if (!value) return { ok: true as const, value: '' };
    return this.mode() === 'encode' ? encodeBase64(value) : decodeBase64(value);
  });

  protected readonly output = computed(() => {
    const r = this.result();
    return r.ok ? r.value : '';
  });

  protected readonly errorMessage = computed(() => {
    const r = this.result();
    return r.ok ? '' : this.i18n.t(`base64.errors.${r.error}`);
  });

  protected swap(): void {
    const out = this.output();
    this.mode.update((m) => (m === 'encode' ? 'decode' : 'encode'));
    this.input.set(out);
  }

  protected loadExample(): void {
    this.mode.set('encode');
    this.input.set('Hola, señor Pérez! Café ☕ — DevToolkit 🚀');
  }

  protected copy(): void {
    void this.clipboard.copy(this.output());
  }
}
