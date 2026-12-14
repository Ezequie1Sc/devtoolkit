import { bufferToHex, hashAll, hashText, MAX_HASH_INPUT } from './hash.utils';

// Known-answer vectors (FIPS 180-2 / NIST examples).
const ABC = {
  'SHA-256': 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  'SHA-384':
    'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
  'SHA-512':
    'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
};

describe('hash.utils', () => {
  it('matches NIST vectors for "abc"', async () => {
    expect(await hashAll('abc')).toEqual(ABC);
  });

  it('hashes the empty string', async () => {
    expect(await hashText('', 'SHA-256')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
  });

  it('hashes the two-block NIST message', async () => {
    expect(
      await hashText('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq', 'SHA-256'),
    ).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
  });

  it('hashes UTF-8 text', async () => {
    const hex = await hashText('café 🚀', 'SHA-512');
    expect(hex).toMatch(/^[0-9a-f]{128}$/);
  });

  it('converts buffers to hex', () => {
    expect(bufferToHex(new Uint8Array([0, 15, 255]).buffer)).toBe('000fff');
  });

  it('rejects oversized input', async () => {
    await expect(hashText('a'.repeat(MAX_HASH_INPUT + 1), 'SHA-256')).rejects.toThrow(RangeError);
  });
});
