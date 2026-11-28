import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const parameters = { cost: 16_384, blockSize: 8, parallelization: 1 };
const keyLength = 64;

function derive(password, salt, options = parameters) {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, {
      N: options.cost,
      r: options.blockSize,
      p: options.parallelization,
      maxmem: 64 * 1024 * 1024,
    }, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `scrypt$${parameters.cost}$${parameters.blockSize}$${parameters.parallelization}$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

export async function verifyPassword(password, storedHash) {
  const [algorithm, cost, blockSize, parallelization, encodedSalt, encodedKey] = storedHash.split('$');
  if (algorithm !== 'scrypt' || !cost || !blockSize || !parallelization || !encodedSalt || !encodedKey) return false;

  const options = { cost: Number(cost), blockSize: Number(blockSize), parallelization: Number(parallelization) };
  if (options.cost !== parameters.cost || options.blockSize !== parameters.blockSize || options.parallelization !== parameters.parallelization) return false;

  try {
    const salt = Buffer.from(encodedSalt, 'base64url');
    const expected = Buffer.from(encodedKey, 'base64url');
    if (salt.length !== 16 || expected.length !== keyLength) return false;
    const actual = await derive(password, salt, options);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
