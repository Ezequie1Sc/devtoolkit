import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../core/services/i18n.service';
import { ToastService } from '../../core/services/toast.service';
import { decodeBase64, encodeBase64, MAX_BASE64_INPUT } from '../../core/utils/base64.utils';
import { CopyButtonComponent } from '../../shared/components/copy-button/copy-button.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToolHeaderComponent } from '../../shared/components/tool-header/tool-header.component';
import { AutofocusDirective } from '../../shared/directives/autofocus.directive';

type Mode = 'encode' | 'decode';

/**
 * Base64 converter. The direction is an explicit segmented choice and every label (input,
 * placeholder, main action, result) follows it, so encode and decode cannot be confused.
 */
@Component({
  selector: 'app-base64-converter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToolHeaderComponent, IconComponent, AutofocusDirective, CopyButtonComponent],
  template: `
    <app-tool-header toolId="base64" />

    <div class="mb-4 flex flex-wrap items-center gap-3">
      <div class="segmented" role="radiogroup" [attr.aria-label]="i18n.t('base64.mode')">
        <button
          type="button"
          role="radio"
          [attr.aria-checked]="mode() === 'encode'"
          (click)="setMode('encode')"
        >
          {{ i18n.t('base64.encode') }}
        </button>
        <button
          type="button"
          role="radio"
          [attr.aria-checked]="mode() === 'decode'"
          (click)="setMode('decode')"
        >
          {{ i18n.t('base64.decode') }}
        </button>
      </div>
      <p class="text-[13px] text-secondary">
        {{ i18n.t(isEncode() ? 'base64.hintEncode' : 'base64.hintDecode') }}
      </p>
    </div>

    <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:items-stretch">
      <section class="panel" [attr.data-invalid]="!!errorMessage()">
        <div class="panel-head">
          <label for="b64-input" class="panel-title">
            {{ i18n.t(isEncode() ? 'base64.inputLabelEncode' : 'base64.inputLabelDecode') }}
          </label>
          <div class="panel-actions">
            <button type="button" class="btn btn-ghost !h-7" (click)="loadExample()">
              <app-icon name="sparkle" [size]="14" />{{ i18n.t('common.example') }}
            </button>
            <button
              type="button"
              class="btn btn-ghost !h-7"
              [disabled]="!input()"
              (click)="clear()"
            >
              <app-icon name="trash" [size]="14" />{{ i18n.t('common.clear') }}
            </button>
          </div>
        </div>
        <textarea
          id="b64-input"
          appAutofocus
          class="editor"
          spellcheck="false"
          autocomplete="off"
          [attr.maxlength]="max"
          [placeholder]="
            i18n.t(isEncode() ? 'base64.placeholderEncode' : 'base64.placeholderDecode')
          "
          [value]="input()"
          (input)="onInput($any($event.target).value)"
          (keydown.control.enter)="run()"
          (keydown.meta.enter)="run()"
          [attr.aria-invalid]="!!errorMessage()"
          [attr.aria-describedby]="errorMessage() ? 'b64-error' : null"
        ></textarea>
        <div class="panel-foot">
          <span>{{ i18n.t('common.characters', { count: input().length.toLocaleString() }) }}</span>
          <span class="hidden sm:inline"
            ><kbd class="kbd">Ctrl</kbd> + <kbd class="kbd">Enter</kbd></span
          >
        </div>
      </section>

      <div class="flex items-center justify-center gap-2 lg:flex-col">
        <button type="button" class="btn btn-primary btn-lg" (click)="run()">
          {{ i18n.t(isEncode() ? 'base64.actionEncode' : 'base64.actionDecode') }}
          <app-icon name="arrow-right" [size]="14" class="hidden lg:inline" />
        </button>
        <button
          type="button"
          class="btn btn-icon btn-lg !size-9"
          [disabled]="!output()"
          [attr.aria-label]="i18n.t('base64.swapHint')"
          [attr.data-tip]="i18n.t('base64.swapHint')"
          (click)="swap()"
        >
          <app-icon name="swap" [size]="15" />
        </button>
      </div>

      <section class="panel">
        <div class="panel-head">
          <span class="panel-title" id="b64-output-label">
            {{ i18n.t(isEncode() ? 'base64.outputEncode' : 'base64.outputDecode') }}
          </span>
          <app-copy-button
            [value]="output()"
            [what]="i18n.t(isEncode() ? 'base64.outputEncode' : 'base64.outputDecode')"
          />
        </div>
        @if (output()) {
          <div
            class="code-surface code-scroll fade-in max-h-[28rem] min-h-72 flex-1 px-4 py-3 break-all whitespace-pre-wrap"
            role="region"
            tabindex="0"
            aria-labelledby="b64-output-label"
          >
            {{ outputBody() }}<span class="b64-pad">{{ outputPad() }}</span>
          </div>
        } @else {
          <div class="empty">
            <div>
              <span class="empty-icon"><app-icon name="binary" [size]="16" /></span>
              <p class="font-medium text-fg">{{ i18n.t('common.resultEmpty') }}</p>
              <p class="mt-1 text-xs">{{ i18n.t('common.resultEmptyHint') }}</p>
            </div>
          </div>
        }
      </section>
    </div>

    <div class="mt-4" aria-live="polite">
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
  private readonly toast = inject(ToastService);

  protected readonly max = MAX_BASE64_INPUT;
  protected readonly mode = signal<Mode>('encode');
  /** Base64 padding is highlighted only for encoded output; the copied value is unchanged. */
  protected readonly outputPad = computed(() =>
    this.mode() === 'encode' ? (/=+$/.exec(this.output())?.[0] ?? '') : '',
  );
  protected readonly outputBody = computed(() =>
    this.output().slice(0, this.output().length - this.outputPad().length),
  );
  protected readonly isEncode = computed(() => this.mode() === 'encode');
  protected readonly input = signal('');
  protected readonly output = signal('');
  protected readonly errorMessage = signal('');

  protected setMode(mode: Mode): void {
    if (mode === this.mode()) return;
    this.mode.set(mode);
    this.output.set('');
    this.errorMessage.set('');
  }

  protected onInput(value: string): void {
    this.input.set(value);
    this.errorMessage.set('');
  }

  /** Main action: encode or decode, following the selected direction. */
  protected run(): void {
    const value = this.input();
    if (!value) {
      this.output.set('');
      this.errorMessage.set(this.i18n.t('base64.inputRequired'));
      return;
    }
    const result = this.isEncode() ? encodeBase64(value) : decodeBase64(value);
    if (result.ok) {
      this.output.set(result.value);
      this.errorMessage.set('');
      this.toast.success(this.i18n.t(this.isEncode() ? 'base64.encoded' : 'base64.decoded'));
    } else {
      const message = this.i18n.t(`base64.errors.${result.error}`);
      this.output.set('');
      this.errorMessage.set(message);
      this.toast.error(this.i18n.t('base64.failed'), { description: message });
    }
  }

  /** Uses the result as the new input and flips the direction. */
  protected swap(): void {
    const out = this.output();
    if (!out) return;
    this.mode.update((m) => (m === 'encode' ? 'decode' : 'encode'));
    this.input.set(out);
    this.output.set('');
    this.errorMessage.set('');
  }

  protected loadExample(): void {
    this.mode.set('encode');
    this.input.set('Hola, señor Pérez! Café ☕ — DevToolkit 🚀');
    this.run();
  }

  protected clear(): void {
    this.input.set('');
    this.output.set('');
    this.errorMessage.set('');
  }
}
