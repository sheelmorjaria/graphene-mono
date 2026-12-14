import { describe, it, expect, beforeEach } from 'vitest';
import bcrypt from 'bcryptjs';
import User from '../User.js';

// Exercises the REAL User model's pre('save') password hook against the
// shared in-memory database. The other User suites swap in their own schema
// or skip the hook, so a broken hook (e.g. a dropped variable during the
// Mongoose 9 `next()` -> async conversion) sailed through them and only
// surfaced in the integration suite as "saltRounds is not defined".
// This file would fail immediately on that class of mistake.

const plain = 'correct-horse-battery-staple';

describe('User model — password hashing pre-save hook (real model)', () => {
  beforeEach(async () => {
    await User.deleteMany({});
  });

  it('hashes the password on create and verifies against the plaintext', async () => {
    const user = await User.create({
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.com',
      password: plain,
      role: 'customer'
    });

    // Stored value is a real bcrypt hash, never the plaintext
    expect(user.password).not.toBe(plain);
    expect(user.password).toMatch(/^\$2[aby]\$/);
    // Cost 12, as the hook specifies
    expect(Number(user.password.split('$')[2])).toBe(12);
    // And the model's own comparison agrees
    const ok = await user.comparePassword(plain);
    expect(ok).toBe(true);
    const bad = await user.comparePassword('not-the-password');
    expect(bad).toBe(false);
    // bcrypt itself agrees too (independent of the model method)
    expect(await bcrypt.compare(plain, user.password)).toBe(true);
  });

  it('does not re-hash when the password is unchanged on save', async () => {
    const user = await User.create({ firstName: 'A', lastName: 'B', email: 'keep@example.com', password: plain, role: 'customer' });
    const originalHash = user.password;

    user.firstName = 'Augusta';
    await user.save();

    expect(user.password).toBe(originalHash);
    expect(await bcrypt.compare(plain, user.password)).toBe(true);
  });

  it('re-hashes when the password changes and rejects the old one', async () => {
    const user = await User.create({ firstName: 'A', lastName: 'B', email: 'change@example.com', password: plain, role: 'customer' });

    user.password = 'a-new-and-different-passphrase';
    await user.save();

    expect(user.password).not.toBe(plain);
    expect(await bcrypt.compare('a-new-and-different-passphrase', user.password)).toBe(true);
    expect(await bcrypt.compare(plain, user.password)).toBe(false);
  });

  it('propagates a hashing failure instead of silently saving a plaintext password', async () => {
    // If bcrypt ever throws, the save must reject — it must never fall
    // through and persist the raw password. (Mongoose 9: a rejected
    // promise/throw in a pre hook aborts the save.)
    const user = new User({ firstName: 'A', lastName: 'B', email: 'boom@example.com', password: plain, role: 'customer' });
    const realHash = bcrypt.hash;
    bcrypt.hash = async () => { throw new Error('bcrypt unavailable'); };
    try {
      await expect(user.save()).rejects.toThrow('bcrypt unavailable');
    } finally {
      bcrypt.hash = realHash;
    }
    expect(await User.countDocuments({ email: 'boom@example.com' }).lean()).toBe(0);
  });
});
