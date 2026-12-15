import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18nService } from '../../../core/services/i18n.service';
import { ToastKind, ToastService } from '../../../core/services/toast.service';
import { IconComponent, IconName } from '../icon/icon.component';

const ICON: Record<ToastKind, IconName> = {
  success: 'check',
  error: 'alert',
  warning: 'warning',
  info: 'info',
};

/**
 * Toast viewport. Two live regions: polite for confirmations, assertive for errors, so
 * success messages never interrupt a screen reader. Bottom-right on desktop, bottom on
 * mobile above the safe area.
 */
@Component({
  selector: 'app-toast-container',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <section
      class="toasts"
      [attr.aria-label]="i18n.t('toast.region')"
      (mouseenter)="hover(true)"
      (mouseleave)="hover(false)"
    >
      @for (toast of toasts.toasts(); track toast.id) {
        <div
          class="toast toast-enter"
          [attr.data-kind]="toast.kind"
          [attr.role]="toast.kind === 'error' ? 'alert' : 'status'"
          [attr.aria-live]="toast.kind === 'error' ? 'assertive' : 'polite'"
          aria-atomic="true"
          (focusin)="toasts.pause(toast.id)"
          (focusout)="toasts.resume(toast.id)"
        >
          <span class="toast-icon" aria-hidden="true">
            <app-icon [name]="icon(toast.kind)" [size]="16" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="toast-title">
              {{ toast.title }}
              @if (toast.count > 1) {
                <span class="toast-count">×{{ toast.count }}</span>
              }
            </p>
            @if (toast.description) {
              <p class="toast-desc">{{ toast.description }}</p>
            }
          </div>
          <button
            type="button"
            class="toast-close"
            [attr.aria-label]="i18n.t('toast.dismiss')"
            (click)="toasts.dismiss(toast.id)"
          >
            <app-icon name="close" [size]="14" />
          </button>
        </div>
      }
      @if (toasts.queued()) {
        <p class="toast-more" aria-hidden="true">+{{ toasts.queued() }}</p>
      }
    </section>
  `,
  styles: `
    .toasts {
      position: fixed;
      right: 16px;
      bottom: max(16px, env(safe-area-inset-bottom));
      z-index: var(--z-toast);
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
      width: min(380px, calc(100vw - 32px));
      pointer-events: none;
    }
    .toast {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      width: 100%;
      padding: 12px 10px 12px 14px;
      box-sizing: border-box;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--elevated);
      color: var(--fg);
      box-shadow: var(--shadow-lg);
      pointer-events: auto;
    }
    .toast-icon {
      display: grid;
      place-items: center;
      margin-top: 1px;
      color: var(--fg);
    }
    [data-kind='success'] .toast-icon {
      color: var(--success);
    }
    [data-kind='error'] .toast-icon {
      color: var(--danger);
    }
    [data-kind='warning'] .toast-icon {
      color: var(--warning);
    }
    [data-kind='info'] .toast-icon {
      color: var(--info);
    }
    .toast-title {
      font-size: 13px;
      font-weight: 600;
      line-height: 1.35;
    }
    .toast-count {
      margin-left: 4px;
      font: 500 11px var(--font-mono);
      color: var(--muted);
    }
    .toast-desc {
      margin-top: 2px;
      font-size: 13px;
      line-height: 1.4;
      color: var(--secondary);
    }
    .toast-close {
      display: grid;
      place-items: center;
      flex: none;
      width: 28px;
      height: 28px;
      margin: -4px 0;
      border-radius: 6px;
      color: var(--muted);
      cursor: pointer;
      transition:
        background-color 150ms var(--ease),
        color 150ms var(--ease);
    }
    .toast-close:hover {
      background: var(--hover);
      color: var(--fg);
    }
    .toast-more {
      font: 500 11px var(--font-mono);
      color: var(--muted);
    }
    @media (max-width: 639px) {
      .toasts {
        left: 16px;
        right: 16px;
        width: auto;
        align-items: stretch;
      }
    }
  `,
})
export class ToastContainerComponent {
  protected readonly toasts = inject(ToastService);
  protected readonly i18n = inject(I18nService);

  protected icon(kind: ToastKind): IconName {
    return ICON[kind];
  }

  /** Hovering the stack freezes every visible timer (as in Sonner). */
  protected hover(on: boolean): void {
    for (const t of this.toasts.toasts()) {
      if (on) this.toasts.pause(t.id);
      else this.toasts.resume(t.id);
    }
  }
}
