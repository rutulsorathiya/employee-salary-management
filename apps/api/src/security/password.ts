import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) =>
    argon2(
      'argon2id',
      { message: password, nonce: salt, parallelism: 1, tagLength: 32, memory: 19456, passes: 2 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);

  return salt.toString('hex') + ':' + (await derive(password, salt)).toString('hex');
}

export async function verifyPassword(password: string, hash?: string) {
  const [salt, digest] = hash?.split(':') ?? ['', ''];

  const actual = await derive(password, hash ? Buffer.from(salt, 'hex') : randomBytes(16));

  return !!hash && timingSafeEqual(actual, Buffer.from(digest, 'hex'));
}
