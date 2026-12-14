import { TestBed } from '@angular/core/testing';
import { en } from '../i18n/en';
import { es } from '../i18n/es';
import { I18nService, interpolate, lookup } from './i18n.service';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keys(v as object, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('I18nService', () => {
  beforeEach(() => localStorage.clear());

  it('defaults to English and switches to Spanish', () => {
    const service = TestBed.inject(I18nService);
    expect(service.t('nav.dashboard')).toBe('Dashboard');
    service.setLanguage('es');
    expect(service.t('nav.dashboard')).toBe('Panel');
  });

  it('interpolates parameters and falls back to the key', () => {
    expect(interpolate('{count} items', { count: 3 })).toBe('3 items');
    expect(TestBed.inject(I18nService).t('missing.key')).toBe('missing.key');
    expect(lookup(en, 'json.errors.syntax')).toBe('Invalid JSON');
  });

  it('has the same keys in both dictionaries', () => {
    expect(keys(es).sort()).toEqual(keys(en).sort());
  });
});
