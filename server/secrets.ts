import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
const cost = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const derive = (pass: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(pass.normalize('NFKC'), salt, 32, cost, (e, k) => (e ? no(e) : ok(k))))
export async function hashPassword(pass: string) { const salt = randomBytes(16); return `${salt.toString('base64')}.${(await derive(pass, salt)).toString('base64')}` }
export async function checkPassword(pass: string, stored: string) {
  const [salt, key] = stored.split('.').map(x => Buffer.from(x, 'base64')) as [Buffer, Buffer]
  return timingSafeEqual(await derive(pass, salt), key)
}
/** Checked when the name is unknown, so a wrong name takes as long as a wrong password. */
export const decoy = hashPassword(randomBytes(12).toString('hex'))
export const token = () => randomBytes(24).toString('base64url')
export const digest = (s: string) => createHash('sha256').update(s).digest('hex')
const LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'
export const recoveryCode = () => Array.from({ length: 5 }, () => { let s = ''; while (s.length < 4) { const b = randomBytes(1)[0]!; if (b < 240) s += LETTERS[b % 30] } return s }).join('-')
export const tidyCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '')
