import { DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';
import { en, Translations } from '../i18n/en';
import { es } from '../i18n/es';
import { StorageService } from './storage.service';

export type Language = 'en' | 'es';
export const LANGUAGES: readonly Language[] = ['en', 'es'];

const DICTIONARIES: Record<Language, Translations> = { en, es };

/** Resolves a dotted key ("json.errors.syntax") in a dictionary. */
export function lookup(dict: unknown, key: string): string | undefined {
  let node: unknown = dict;
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object') return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : undefined;
}

export function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (all, name: string) =>
    name in params ? String(params[name]) : all,
  );
}

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly storage = inject(StorageService);
  private readonly document = inject(DOCUMENT);

  readonly language = signal<Language>(this.readLanguage());

  constructor() {
    effect(() => {
      const lang = this.language();
      this.document.documentElement.lang = lang;
      this.storage.set('lang', lang);
    });
  }

  /** Reactive translation: reading it inside a template/computed tracks the language signal. */
  t(key: string, params?: Record<string, string | number>): string {
    const value = lookup(DICTIONARIES[this.language()], key) ?? lookup(en, key) ?? key;
    return interpolate(value, params);
  }

  setLanguage(lang: Language): void {
    this.language.set(lang);
  }

  private readLanguage(): Language {
    const stored = this.storage.get<string>('lang', 'en');
    return stored === 'es' ? 'es' : 'en';
  }
}
