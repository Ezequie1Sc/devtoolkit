import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { ClipboardService } from '../../../core/services/clipboard.service';
import { I18nService } from '../../../core/services/i18n.service';
import { IconComponent } from '../icon/icon.component';

/**
 * Copy action with real confirmation: the icon turns into a check and the label reads
 * "Copied" only after the clipboard write succeeds; a failure never shows success.
 */
@Component({
  selector: 'app-copy-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <button
      type="button"
      class="btn"
      [class.btn-ghost]="variant() === 'ghost'"
      [class.btn-icon]="iconOnly()"
      [class.btn-success]="state() === 'copied'"
      [disabled]="!value()"
      [attr.aria-label]="iconOnly() ? label() || i18n.t('common.copy') : null"
      [attr.data-tip]="
        iconOnly()
          ? state() === 'copied'
            ? i18n.t('common.copiedShort')
            : label() || i18n.t('common.copy')
          : null
      "
      (click)="copy()"
    >
      <app-icon [name]="state() === 'copied' ? 'check' : 'copy'" [size]="14" />
      @if (!iconOnly()) {
        <span>{{
          state() === 'copied' ? i18n.t('common.copiedShort') : label() || i18n.t('common.copy')
        }}</span>
      }
    </button>
    <span class="sr-only" aria-live="polite">{{
      state() === 'copied' ? i18n.t('common.copiedShort') : ''
    }}</span>
  `,
  host: { class: 'inline-flex' },
})
export class CopyButtonComponent {
  protected readonly i18n = inject(I18nService);
  private readonly clipboard = inject(ClipboardService);

  readonly value = input.required<string>();
  /** Visible label (or accessible name when icon-only). Defaults to "Copy". */
  readonly label = input('');
  /** Name of what is copied, used as the toast title (e.g. "Header"). Never the content. */
  readonly what = input<string | undefined>(undefined);
  readonly iconOnly = input(false);
  readonly variant = input<'default' | 'ghost'>('ghost');

  protected readonly state = signal<'idle' | 'copied'>('idle');
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected async copy(): Promise<void> {
    const ok = await this.clipboard.copy(this.value(), this.what());
    clearTimeout(this.timer);
    if (!ok) {
      this.state.set('idle');
      return;
    }
    this.state.set('copied');
    this.timer = setTimeout(() => this.state.set('idle'), 1800);
  }
}
