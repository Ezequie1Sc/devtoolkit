import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * DevToolkit isotype: an open hexagon whose halves are two code brackets, crossed by a slash.
 * Six edges for six tools; reads as "</>" at small sizes. Decorative by default.
 */
@Component({
  selector: 'app-isotype',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-block shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg
      viewBox="0 0 32 32"
      [attr.width]="size()"
      [attr.height]="size()"
      fill="none"
      stroke="currentColor"
      [attr.stroke-width]="strokeWidth()"
      stroke-linecap="square"
      stroke-linejoin="miter"
      focusable="false"
      style="display: block"
    >
      <path d="M12.5 5.5H9.6L3.6 16l6 10.5h2.9" />
      <path d="M19.5 5.5h2.9l6 10.5-6 10.5h-2.9" />
      <path d="M17.6 10.2 14.4 21.8" />
    </svg>
  `,
})
export class IsotypeComponent {
  readonly size = input(24);
  readonly strokeWidth = input(2.4);
}
