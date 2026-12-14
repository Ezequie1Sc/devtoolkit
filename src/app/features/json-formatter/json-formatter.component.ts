import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ClipboardService } from '../../core/services/clipboard.service';
import { I18nService } from '../../core/services/i18n.service';
import { ToastService } from '../../core/services/toast.service';
import { downloadText } from '../../core/utils/download.utils';
import {
  formatJson,
  JsonError,
  JsonIndent,
  MAX_JSON_INPUT,
  minifyJson,
  validateJson,
} from '../../core/utils/json.utils';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToolHeaderComponent } from '../../shared/components/tool-header/tool-header.component';
import { AutofocusDirective } from '../../shared/directives/autofocus.directive';

/** Fictional sample data only. */
const EXAMPLE = `{"project":"DevToolkit","version":"1.0.0","private":true,"tools":["json","base64","uuid","hash","jwt","regex"],"owner":{"name":"Jane Doe","email":"jane.doe@example.com"},"limits":{"maxInputMb":2,"timeoutMs":1500},"tags":null}`;

@Component({
  selector: 'app-json-formatter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToolHeaderComponent, IconComponent, AutofocusDirective],
  template: `
    <app-tool-header toolId="json" />

    <div class="mb-4 flex flex-wrap items-center gap-2">
      <button type="button" class="btn btn-primary" (click)="format()">
        {{ i18n.t('json.format') }}
      </button>
      <button type="button" class="btn" (click)="minify()">{{ i18n.t('json.minify') }}</button>
      <button type="button" class="btn" (click)="validate()">
        <app-icon name="check" [size]="14" />{{ i18n.t('json.validate') }}
      </button>
      <div
        class="segmented ml-0 sm:ml-2"
        role="radiogroup"
        [attr.aria-label]="i18n.t('json.indent')"
      >
        @for (size of indents; track size) {
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="indent() === size"
            (click)="setIndent(size)"
          >
            {{ i18n.t('json.spaces', { count: size }) }}
          </button>
        }
      </div>
      <div class="flex-1"></div>
      <button type="button" class="btn btn-ghost" (click)="loadExample()">
        <app-icon name="sparkle" [size]="14" />{{ i18n.t('common.example') }}
      </button>
      <button type="button" class="btn btn-ghost" (click)="clear()">
        <app-icon name="trash" [size]="14" />{{ i18n.t('common.clear') }}
      </button>
    </div>

    <div class="grid gap-4 lg:grid-cols-2">
      <div>
        <label for="json-input" class="label">{{ i18n.t('json.inputLabel') }}</label>
        <textarea
          id="json-input"
          appAutofocus
          class="code-area min-h-96"
          spellcheck="false"
          autocomplete="off"
          [attr.maxlength]="max"
          [placeholder]="i18n.t('json.placeholder')"
          [value]="input()"
          (input)="onInput($any($event.target).value)"
          [attr.aria-invalid]="!!error()"
          [attr.aria-describedby]="error() ? 'json-error' : null"
        ></textarea>
        <p class="mt-1.5 text-xs text-muted">
          {{ i18n.t('common.characters', { count: input().length.toLocaleString() }) }}
        </p>
      </div>

      <div>
        <div class="mb-1.5 flex items-center justify-between">
          <label for="json-output" class="label !mb-0">{{ i18n.t('json.outputLabel') }}</label>
          <div class="flex gap-1">
            <button
              type="button"
              class="btn btn-ghost !h-7"
              [disabled]="!output()"
              (click)="copy()"
            >
              <app-icon name="copy" [size]="14" />{{ i18n.t('common.copy') }}
            </button>
            <button
              type="button"
              class="btn btn-ghost !h-7"
              [disabled]="!output()"
              (click)="download()"
            >
              <app-icon name="download" [size]="14" />{{ i18n.t('common.download') }}
            </button>
          </div>
        </div>
        <textarea
          id="json-output"
          class="code-area min-h-96 bg-subtle"
          readonly
          spellcheck="false"
          [value]="output()"
        ></textarea>
      </div>
    </div>

    <div class="mt-4 min-h-10" aria-live="polite">
      @if (error(); as err) {
        <div id="json-error" class="error-text" role="alert">
          <app-icon name="alert" class="mt-0.5" />
          <div>
            <p class="font-medium">{{ errorMessage() }}</p>
            @if (err.line) {
              <p class="mt-0.5 text-xs">
                {{ i18n.t('json.errors.position', { line: err.line, column: err.column ?? 1 }) }}
              </p>
            }
            @if (err.detail) {
              <p class="mt-1 font-mono text-xs opacity-80">{{ err.detail }}</p>
            }
          </div>
        </div>
      } @else if (valid()) {
        <p class="inline-flex items-center gap-2 text-sm font-medium text-success" role="status">
          <app-icon name="check" />{{ i18n.t('json.valid') }}
        </p>
      }
    </div>
  `,
})
export class JsonFormatterComponent {
  protected readonly i18n = inject(I18nService);
  private readonly clipboard = inject(ClipboardService);
  private readonly toast = inject(ToastService);

  protected readonly indents: JsonIndent[] = [2, 4];
  protected readonly max = MAX_JSON_INPUT;
  protected readonly input = signal('');
  protected readonly output = signal('');
  protected readonly indent = signal<JsonIndent>(2);
  protected readonly error = signal<JsonError | null>(null);
  protected readonly valid = signal(false);

  protected readonly errorMessage = computed(() => {
    const err = this.error();
    return err ? this.i18n.t(`json.errors.${err.code}`) : '';
  });

  protected onInput(value: string): void {
    this.input.set(value);
    this.valid.set(false);
    this.error.set(null);
  }

  protected setIndent(size: JsonIndent): void {
    this.indent.set(size);
    if (this.output() && this.input().trim()) this.format();
  }

  protected format(): void {
    this.apply(formatJson(this.input(), this.indent()));
  }

  protected minify(): void {
    this.apply(minifyJson(this.input()));
  }

  protected validate(): void {
    const result = validateJson(this.input());
    this.error.set(result.valid ? null : result.error);
    this.valid.set(result.valid);
  }

  protected loadExample(): void {
    this.input.set(EXAMPLE);
    this.format();
  }

  protected clear(): void {
    this.input.set('');
    this.output.set('');
    this.error.set(null);
    this.valid.set(false);
  }

  protected copy(): void {
    void this.clipboard.copy(this.output());
  }

  protected download(): void {
    downloadText('devtoolkit.json', this.output(), 'application/json');
    this.toast.show(this.i18n.t('common.downloaded'), 'success');
  }

  private apply(result: ReturnType<typeof formatJson>): void {
    if (result.ok) {
      this.output.set(result.value);
      this.error.set(null);
      this.valid.set(true);
    } else {
      this.output.set('');
      this.error.set(result.error);
      this.valid.set(false);
    }
  }
}
