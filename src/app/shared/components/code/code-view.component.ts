import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Language, tokenize, toLines } from '../../syntax/syntax';

/** Read-only, highlighted code block with line numbers. Renders text only (no innerHTML). */
@Component({
  selector: 'app-code-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="code-surface code-scroll"
      [style.max-height]="maxHeight()"
      tabindex="0"
      [attr.aria-label]="label() || null"
      role="region"
    >
      <pre
        class="code-pre"
      ><code>@for (line of lines(); track $index; let n = $index) {<span class="code-line" [class.code-line-error]="errorLine() === n + 1">@if (numbers()) {<span class="code-gutter" aria-hidden="true">{{ n + 1 }}</span>}<span class="code-text">@for (tok of line; track $index) {<span [class]="'tok-' + tok.k">{{ tok.t }}</span>}</span></span>}</code></pre>
    </div>
  `,
})
export class CodeViewComponent {
  readonly code = input.required<string>();
  readonly language = input<Language>('json');
  readonly numbers = input(true);
  readonly maxHeight = input<string | null>(null);
  readonly label = input('');
  readonly errorLine = input<number | null>(null);

  protected readonly lines = computed(() => toLines(tokenize(this.code(), this.language())));
}
