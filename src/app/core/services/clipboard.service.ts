import { inject, Injectable } from '@angular/core';
import { I18nService } from './i18n.service';
import { ToastService } from './toast.service';

@Injectable({ providedIn: 'root' })
export class ClipboardService {
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  async copy(text: string): Promise<boolean> {
    if (!text) return false;
    try {
      await navigator.clipboard.writeText(text);
      this.toast.show(this.i18n.t('common.copied'), 'success');
      return true;
    } catch {
      this.toast.show(this.i18n.t('common.copyFailed'), 'error');
      return false;
    }
  }
}
