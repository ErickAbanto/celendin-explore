import crypto from 'crypto';
import argon2 from 'argon2';
import bcrypt from 'bcryptjs';

const BCRYPT_ROUNDS = 10;
const DUAL_PREFIX = 'dual$';

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536, // 64 MiB
  timeCost: 3,
  parallelism: 1,
} as const;

/**
 * Defensa en profundidad: encadena Bcrypt (salt único) + Argon2id.
 * Formato resultante: dual$<bcryptSalt29>$<argon2idHash>
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  const bcryptSalt = await bcrypt.genSalt(BCRYPT_ROUNDS);
  const bcryptDigest = await bcrypt.hash(plainPassword, bcryptSalt);
  const argonHash = await argon2.hash(bcryptDigest, ARGON2_OPTIONS);
  return `${DUAL_PREFIX}${bcryptSalt}$${argonHash}`;
}

/**
 * Verifica hashes híbridos (Bcrypt + Argon2id), hashes puros Argon2id existentes
 * en MongoDB Atlas y hashes puros Bcrypt ($2a$/$2b$/$2y$).
 */
export async function verifyPassword(
  storedHash: string,
  plainPassword: string
): Promise<boolean> {
  if (!storedHash || !plainPassword) return false;

  try {
    if (storedHash.startsWith(DUAL_PREFIX)) {
      const rest = storedHash.slice(DUAL_PREFIX.length);
      const argonIdx = rest.indexOf('$$argon2');
      if (argonIdx <= 0) return false;
      const bcryptSalt = rest.slice(0, argonIdx);
      const argonHash = rest.slice(argonIdx + 1);
      const bcryptDigest = await bcrypt.hash(plainPassword, bcryptSalt);
      return await argon2.verify(argonHash, bcryptDigest);
    }

    if (storedHash.startsWith('$argon2')) {
      return await argon2.verify(storedHash, plainPassword);
    }

    if (
      storedHash.startsWith('$2a$') ||
      storedHash.startsWith('$2b$') ||
      storedHash.startsWith('$2y$')
    ) {
      return await bcrypt.compare(plainPassword, storedHash);
    }

    return false;
  } catch {
    return false;
  }
}

export async function hashWithBcrypt(
  value: string,
  rounds = BCRYPT_ROUNDS
): Promise<string> {
  return bcrypt.hash(value, rounds);
}

export async function verifyWithBcrypt(
  plainValue: string,
  bcryptHash: string
): Promise<boolean> {
  if (!plainValue || !bcryptHash) return false;
  try {
    return await bcrypt.compare(plainValue, bcryptHash);
  } catch {
    return false;
  }
}

export function generateSecureToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString('hex');
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length === 0 || bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}
