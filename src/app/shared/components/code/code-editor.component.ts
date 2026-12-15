import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { Language, tokenize, toLines } from '../../syntax/syntax';

/**
 * Plain <textarea> layered over a highlighted mirror (VS Code–style). The textarea keeps
 * native editing, selection, IME and accessibility; the mirror is aria-hidden and rendered
 * with text interpolation only. Both share one scroll container, so they never drift.
 */
@Component({
  selector: 'app-code-editor',
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="code-surface code-scroll flex-1"
      [style.min-height]="minHeight()"
      [style.max-height]="maxHeight()"
    >
      <div class="code-edit" [class.code-wrap]="wrap()">
        <pre
          class="code-pre"
          aria-hidden="true"
        ><code>@for (line of lines(); track $index; let n = $index) {<span class="code-line" [class.code-line-error]="errorLine() === n + 1">@if (!wrap()) {<span class="code-gutter">{{ n + 1 }}</span>}<span class="code-text">@for (tok of line; track $index) {<span [class]="'tok-' + tok.k">{{ tok.t }}</span>}</span></span>}</code></pre>
        <textarea
          #area
          class="code-input"
          [class.code-input-gutter]="!wrap()"
          [id]="inputId()"
          spellcheck="false"
          autocomplete="off"
          autocapitalize="off"
          [attr.maxlength]="maxLength()"
          [placeholder]="placeholder()"
          [value]="value()"
          [attr.aria-invalid]="invalid() || null"
          [attr.aria-describedby]="describedBy()"
          [attr.aria-label]="ariaLabel() || null"
          (input)="value.set($any($event.target).value)"
          (keydown.control.enter)="run.emit()"
          (keydown.meta.enter)="run.emit()"
        ></textarea>
      </div>
    </div>
  `,
})
export class CodeEditorComponent {
  readonly value = model('');
  readonly language = input<Language>('json');
  readonly inputId = input<string | null>(null);
  readonly placeholder = input('');
  readonly maxLength = input<number | null>(null);
  readonly invalid = input(false);
  readonly describedBy = input<string | null>(null);
  readonly ariaLabel = input('');
  readonly errorLine = input<number | null>(null);
  readonly wrap = input(false);
  readonly autofocus = input(false);
  readonly minHeight = input<string | null>(null);
  readonly maxHeight = input<string | null>('36rem');
  readonly run = output<void>();

  private readonly area = viewChild.required<ElementRef<HTMLTextAreaElement>>('area');
  protected readonly lines = computed(() => toLines(tokenize(this.value(), this.language())));

  constructor() {
    afterNextRender(() => {
      if (this.autofocus()) this.area().nativeElement.focus({ preventScroll: true });
    });
  }
}
