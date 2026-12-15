import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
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
import { CopyButtonComponent } from '../../shared/components/copy-button/copy-button.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToolHeaderComponent } from '../../shared/components/tool-header/tool-header.component';
import { CodeEditorComponent } from '../../shared/components/code/code-editor.component';
import { CodeViewComponent } from '../../shared/components/code/code-view.component';

/** Fictional sample data only. */
const EXAMPLE = `{"project":"DevToolkit","version":"1.0.0","private":true,"tools":["json","base64","uuid","hash","jwt","regex"],"owner":{"name":"Jane Doe","email":"jane.doe@example.com"},"limits":{"maxInputMb":2,"timeoutMs":1500},"tags":null}`;

@Component({
  selector: 'app-json-formatter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ToolHeaderComponent,
    IconComponent,
    CopyButtonComponent,
    CodeEditorComponent,
    CodeViewComponent,
  ],
  template: `
    <app-tool-header toolId="json" />

    <div class="mb-4 flex flex-wrap items-center gap-2">
      <button type="button" class="btn btn-primary btn-lg" (click)="format()">
        <app-icon name="braces" [size]="15" />{{ i18n.t('json.format') }}
      </button>
      <button type="button" class="btn btn-lg" (click)="validate()">
        <app-icon name="check" [size]="14" />{{ i18n.t('json.validate') }}
      </button>
      <button type="button" class="btn btn-lg" (click)="minify()">
        {{ i18n.t('json.minify') }}
      </button>
      <span class="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden="true"></span>
      <span class="text-[13px] text-secondary" id="json-indent-label">{{
        i18n.t('json.indent')
      }}</span>
      <div class="segmented" role="radiogroup" aria-labelledby="json-indent-label">
        @for (size of indents; track size) {
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="indent() === size"
            (click)="setIndent(size)"
          >
            {{ size }}
          </button>
        }
      </div>
      <span class="ml-auto hidden text-xs text-muted md:inline">
        <kbd class="kbd">Ctrl</kbd> + <kbd class="kbd">Enter</kbd>
      </span>
    </div>

    <div class="grid gap-4 lg:grid-cols-2">
      <section class="panel" [attr.data-invalid]="!!error()">
        <div class="panel-head">
          <label for="json-input" class="panel-title">{{ i18n.t('json.inputLabel') }}</label>
          <div class="panel-actions">
            <button type="button" class="btn btn-ghost !h-7" (click)="loadExample()">
              <app-icon name="sparkle" [size]="14" />{{ i18n.t('common.example') }}
            </button>
            @if (undoValue() !== null) {
              <button type="button" class="btn btn-ghost !h-7" (click)="undo()">
                <app-icon name="refresh" [size]="14" />{{ i18n.t('common.undo') }}
              </button>
            } @else {
              <button
                type="button"
                class="btn btn-ghost !h-7"
                [disabled]="!input()"
                (click)="clear()"
              >
                <app-icon name="trash" [size]="14" />{{ i18n.t('common.clear') }}
              </button>
            }
          </div>
        </div>
        <app-code-editor
          inputId="json-input"
          language="json"
          minHeight="24rem"
          [autofocus]="true"
          [maxLength]="max"
          [placeholder]="i18n.t('json.placeholder')"
          [value]="input()"
          (valueChange)="onInput($event)"
          (run)="format()"
          [invalid]="!!error()"
          [errorLine]="error()?.line ?? null"
          [describedBy]="error() ? 'json-error' : null"
        />
        <div class="panel-foot">
          <span>{{ i18n.t('common.characters', { count: input().length.toLocaleString() }) }}</span>
          @if (valid()) {
            <span class="success-text !text-xs" role="status">
              <app-icon name="check" [size]="13" />{{ i18n.t('json.valid') }}
            </span>
          }
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">{{ i18n.t('json.outputLabel') }}</h2>
          <div class="panel-actions">
            <app-copy-button [value]="output()" [what]="i18n.t('json.outputLabel')" />
            <button
              type="button"
              class="btn btn-ghost btn-icon !size-7"
              [disabled]="!output()"
              [attr.aria-label]="i18n.t('common.download')"
              [attr.data-tip]="i18n.t('common.download')"
              (click)="download()"
            >
              <app-icon name="download" [size]="14" />
            </button>
          </div>
        </div>
        @if (output()) {
          <app-code-view
            id="json-output"
            class="fade-in block"
            language="json"
            maxHeight="36rem"
            [code]="output()"
            [label]="i18n.t('json.outputLabel')"
          />
        } @else {
          <div class="empty min-h-96" id="json-output" tabindex="-1">
            <div>
              <span class="empty-icon"><app-icon name="braces" [size]="16" /></span>
              <p class="font-medium text-fg">{{ i18n.t('json.outputEmpty') }}</p>
              <p class="mt-1 text-xs">{{ i18n.t('common.resultEmptyHint') }}</p>
            </div>
          </div>
        }
      </section>
    </div>

    <div class="mt-4" aria-live="polite">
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
      }
    </div>
  `,
})
export class JsonFormatterComponent {
  protected readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);

  protected readonly indents: JsonIndent[] = [2, 4];
  protected readonly max = MAX_JSON_INPUT;
  protected readonly input = signal('');
  protected readonly output = signal('');
  protected readonly indent = signal<JsonIndent>(2);
  protected readonly error = signal<JsonError | null>(null);
  protected readonly valid = signal(false);
  /** Last cleared input, kept in memory only so "Clear" can be undone. */
  protected readonly undoValue = signal<string | null>(null);

  protected readonly errorMessage = computed(() => {
    const err = this.error();
    return err ? this.i18n.t(`json.errors.${err.code}`) : '';
  });

  protected onInput(value: string): void {
    this.input.set(value);
    this.undoValue.set(null);
    this.valid.set(false);
    this.error.set(null);
  }

  protected setIndent(size: JsonIndent): void {
    this.indent.set(size);
    if (this.output() && this.input().trim()) this.format();
  }

  protected format(): void {
    if (this.apply(formatJson(this.input(), this.indent()))) {
      this.toast.success(this.i18n.t('json.formatted'));
    }
  }

  protected minify(): void {
    if (this.apply(minifyJson(this.input()))) this.toast.success(this.i18n.t('json.minified'));
  }

  protected validate(): void {
    const result = validateJson(this.input());
    this.error.set(result.valid ? null : result.error);
    this.valid.set(result.valid);
    if (result.valid) this.toast.success(this.i18n.t('json.validToast'));
    else this.notifyError(result.error);
  }

  protected loadExample(): void {
    this.input.set(EXAMPLE);
    this.undoValue.set(null);
    this.apply(formatJson(EXAMPLE, this.indent()));
  }

  protected clear(): void {
    this.undoValue.set(this.input());
    this.input.set('');
    this.output.set('');
    this.error.set(null);
    this.valid.set(false);
  }

  protected undo(): void {
    const value = this.undoValue();
    if (value === null) return;
    this.input.set(value);
    this.undoValue.set(null);
  }

  protected download(): void {
    downloadText('devtoolkit.json', this.output(), 'application/json');
    this.toast.show(this.i18n.t('common.downloaded'), 'success');
  }

  /** Applies a result; returns true on success. Errors are shown inline and as a toast. */
  private apply(result: ReturnType<typeof formatJson>): boolean {
    if (result.ok) {
      this.output.set(result.value);
      this.error.set(null);
      this.valid.set(true);
      return true;
    }
    this.output.set('');
    this.error.set(result.error);
    this.valid.set(false);
    this.notifyError(result.error);
    return false;
  }

  /** The toast names the problem and its position, never the user's JSON. */
  private notifyError(err: JsonError): void {
    const where = err.line
      ? this.i18n.t('json.errors.position', { line: err.line, column: err.column ?? 1 })
      : undefined;
    this.toast.error(
      err.code === 'syntax'
        ? this.i18n.t('json.invalidToast')
        : this.i18n.t(`json.errors.${err.code}`),
      { description: where },
    );
  }
}
