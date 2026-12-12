import { describe, it, expect } from 'vitest';
import { BcryptPasswordHasher } from '../../../src/infrastructure/security/BcryptPasswordHasher';

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher(4);

  it('hashes a plain password into a distinct salted hash and verifies matching password', async () => {
    const plain = 'SecretPass123!';
    const hash = await hasher.hash(plain);

    expect(hash).not.toBe(plain);
    expect(hash.startsWith('$2')).toBe(true);
    await expect(hasher.compare(plain, hash)).resolves.toBe(true);
  });

  it('returns false when plain password does not match the hash', async () => {
    const hash = await hasher.hash('SecretPass123!');

    await expect(hasher.compare('WrongPass123!', hash)).resolves.toBe(false);
  });
});
