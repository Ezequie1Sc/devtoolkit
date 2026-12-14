import { clampUuidCount, generateUuids, isUuidV4, UUID_MAX } from './uuid.utils';

describe('uuid.utils', () => {
  it('generates valid, unique UUID v4 values', () => {
    const ids = generateUuids(200);
    expect(ids).toHaveLength(200);
    expect(ids.every(isUuidV4)).toBe(true);
    expect(new Set(ids).size).toBe(200);
  });

  it('clamps the quantity to the allowed range', () => {
    expect(clampUuidCount(0)).toBe(1);
    expect(clampUuidCount(-5)).toBe(1);
    expect(clampUuidCount(NaN)).toBe(1);
    expect(clampUuidCount(3.9)).toBe(3);
    expect(clampUuidCount(10_000)).toBe(UUID_MAX);
    expect(generateUuids(10_000)).toHaveLength(UUID_MAX);
  });

  it('uses crypto.randomUUID and never Math.random', () => {
    const spy = vi.spyOn(Math, 'random');
    const fake = { randomUUID: vi.fn(() => '00000000-0000-4000-8000-000000000000' as const) };
    expect(generateUuids(3, fake)).toHaveLength(3);
    expect(fake.randomUUID).toHaveBeenCalledTimes(3);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('validates the v4 format', () => {
    expect(isUuidV4('3b241101-e2bb-4255-8caf-4136c566a962')).toBe(true);
    expect(isUuidV4('3b241101-e2bb-1255-8caf-4136c566a962')).toBe(false); // v1
    expect(isUuidV4('3b241101-e2bb-4255-7caf-4136c566a962')).toBe(false); // bad variant
    expect(isUuidV4('not-a-uuid')).toBe(false);
  });
});
