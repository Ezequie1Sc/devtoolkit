import { DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';
import { StorageService } from './storage.service';

export type ThemePreference = 'light' | 'dark' | 'system';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly storage = inject(StorageService);
  private readonly document = inject(DOCUMENT);
  private readonly media = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);

  readonly preference = signal<ThemePreference>(this.readPreference());

  constructor() {
    this.media?.addEventListener?.('change', (e) => this.systemDark.set(e.matches));
    effect(() => {
      const pref = this.preference();
      const dark = pref === 'dark' || (pref === 'system' && this.systemDark());
      const root = this.document.documentElement;
      root.classList.toggle('dark', dark);
      root.style.colorScheme = dark ? 'dark' : 'light';
      this.storage.set('theme', pref);
    });
  }

  set(pref: ThemePreference): void {
    this.preference.set(pref);
  }

  cycle(): void {
    const order: ThemePreference[] = ['light', 'dark', 'system'];
    this.preference.update((p) => order[(order.indexOf(p) + 1) % order.length]);
  }

  private readPreference(): ThemePreference {
    const value = this.storage.get<string>('theme', 'system');
    return value === 'light' || value === 'dark' ? value : 'system';
  }
}
