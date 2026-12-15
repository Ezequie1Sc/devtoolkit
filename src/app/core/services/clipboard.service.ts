import { inject, Injectable } from '@angular/core';
import { I18nService } from './i18n.service';
import { ToastService } from './toast.service';

/**
 * Copies to the clipboard and reports the real outcome. Success is only announced after the
 * browser confirms the write; the copied text itself never appears in a toast.
 */
@Injectable({ providedIn: 'root' })
export class ClipboardService {
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  async copy(text: string, what?: string): Promise<boolean> {
    if (!text) return false;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('unsupported');
      await navigator.clipboard.writeText(text);
      this.toast.success(what ?? this.i18n.t('common.copied'), {
        description: what ? this.i18n.t('common.copied') : undefined,
      });
      return true;
    } catch {
      this.toast.error(this.i18n.t('common.copyFailed'), {
        description: this.i18n.t('common.copyFailedHint'),
      });
      return false;
    }
  }
}
