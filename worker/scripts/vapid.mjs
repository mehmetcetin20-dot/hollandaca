// VAPID anahtar çifti üretir (bir kez).
// Açık anahtar wrangler.toml'a ve src/lib/notify.ts'e yazılır; özel anahtar .dev.vars'a (git'e girmez),
// oradan `npx wrangler secret put VAPID_PRIVATE` ile Cloudflare'e yüklenir.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { webcrypto as crypto } from 'node:crypto'

const b64u = (buf) => Buffer.from(buf).toString('base64url')

if (existsSync('.dev.vars') && readFileSync('.dev.vars', 'utf8').includes('VAPID_PRIVATE')) {
  console.log('Anahtar zaten var (.dev.vars). Yeniden üretmek abonelikleri bozar; gerekirse dosyayı elle sil.')
  process.exit(0)
}

const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
const pub = b64u(await crypto.subtle.exportKey('raw', kp.publicKey))
const { d } = await crypto.subtle.exportKey('jwk', kp.privateKey)

writeFileSync('.dev.vars', `VAPID_PRIVATE=${d}\n`)
const toml = readFileSync('wrangler.toml', 'utf8').replace(/VAPID_PUBLIC = ".*"/, `VAPID_PUBLIC = "${pub}"`)
writeFileSync('wrangler.toml', toml)
const notifyPath = '../src/lib/notify.ts'
writeFileSync(notifyPath, readFileSync(notifyPath, 'utf8').replace(/export const VAPID_PUBLIC = '.*'/, `export const VAPID_PUBLIC = '${pub}'`))
console.log('Açık anahtar yazıldı:', pub)
console.log('Özel anahtar .dev.vars içinde.')
