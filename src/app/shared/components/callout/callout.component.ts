import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

/** Informational or warning notice. Content is projected (no innerHTML). */
@Component({
  selector: 'app-callout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <div
      class="flex gap-3 rounded-lg border p-3.5 text-sm"
      [class]="
        tone() === 'warning'
          ? 'border-warning/30 bg-warning/5 text-fg'
          : 'border-border bg-subtle text-fg'
      "
      [attr.role]="tone() === 'warning' ? 'note' : null"
    >
      <span class="mt-0.5" [class]="tone() === 'warning' ? 'text-warning' : 'text-muted'">
        <app-icon [name]="tone() === 'warning' ? 'alert' : 'info'" />
      </span>
      <div>
        @if (heading()) {
          <p class="font-medium">{{ heading() }}</p>
        }
        <p class="text-muted"><ng-content /></p>
      </div>
    </div>
  `,
})
export class CalloutComponent {
  readonly tone = input<'info' | 'warning'>('info');
  readonly heading = input<string>('');
}
