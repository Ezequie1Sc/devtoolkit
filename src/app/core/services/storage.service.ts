import { Injectable } from '@angular/core';

const PREFIX = 'devtoolkit:';

/**
 * Thin wrapper around localStorage. ONLY for preferences and non-sensitive
 * metadata (theme, language, recently used tool ids). Never store user input.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = globalThis.localStorage?.getItem(PREFIX + key);
      return raw === null || raw === undefined ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  }

  set(key: string, value: unknown): void {
    try {
      globalThis.localStorage?.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* storage unavailable (private mode, quota) — preferences are optional */
    }
  }
}
