// Şifreleme ve VAPID imzası için kendi kendine test: telefonun yapacağı çözmeyi burada RFC 8291'e göre yapar.
// node scripts/test-push.mjs
import { webcrypto } from 'node:crypto'
import { encrypt, vapidAuth, b64u, unb64u } from '../src/push.js'
import { decide } from '../src/index.js'

const crypto = webcrypto
const enc = new TextEncoder()
const concat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length } return o }
const hmac = async (k, d) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), d))

// "Telefon" anahtarları
const ua = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
const uaPub = new Uint8Array(await crypto.subtle.exportKey('raw', ua.publicKey))
const auth = crypto.getRandomValues(new Uint8Array(16))

const body = await encrypt(b64u(uaPub), b64u(auth), JSON.stringify({ t: 'daily', streak: 4 }))

// Çöz
const salt = body.slice(0, 16)
const idlen = body[20]
const asPub = body.slice(21, 21 + idlen)
const cipher = body.slice(21 + idlen)
const asKey = await crypto.subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, ua.privateKey, 256))
const ikm = await hmac(await hmac(auth, ecdh), concat(enc.encode('WebPush: info\0'), uaPub, asPub, new Uint8Array([1])))
const prk = await hmac(salt, ikm)
const cek = (await hmac(prk, concat(enc.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16)
const nonce = (await hmac(prk, concat(enc.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12)
const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), cipher))
console.log('çözüldü:', new TextDecoder().decode(plain.slice(0, -1)), 'ayraç', plain.at(-1))

// VAPID imzası
const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
const env = { VAPID_PUBLIC: b64u(await crypto.subtle.exportKey('raw', kp.publicKey)), VAPID_PRIVATE: (await crypto.subtle.exportKey('jwk', kp.privateKey)).d, VAPID_SUBJECT: 'https://example.org/' }
const h = await vapidAuth(env, 'https://fcm.googleapis.com/fcm/send/abc')
const jwt = h.match(/t=([^,]+)/)[1]
const [a, b, s] = jwt.split('.')
const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, kp.publicKey, unb64u(s), enc.encode(`${a}.${b}`))
console.log('VAPID imzası:', ok, JSON.parse(Buffer.from(b, 'base64url')))

// Karar mantığı (Amsterdam, 19:00 hedef)
const at = (iso) => new Date(iso)
const row = { tz: 'Europe/Amsterdam', minute: 1140, daily: 1, streak_on: 1, streak: 0, last_studied: '2026-12-03', last_sent: null, ignored: 0 }
console.log('18:30 →', decide(row, at('2026-12-05T17:30:00Z')))
console.log('19:00 →', decide(row, at('2026-12-05T18:00:00Z')))
console.log('bugün çalıştı →', decide({ ...row, last_studied: '2026-12-05' }, at('2026-12-05T18:00:00Z')))
console.log('seri risk →', decide({ ...row, streak: 5, last_studied: '2026-12-04' }, at('2026-12-05T18:00:00Z')))
console.log('bugün gönderildi →', decide({ ...row, last_sent: '2026-12-05' }, at('2026-12-05T18:30:00Z')))
console.log('3 karşılıksız, dün gönderildi →', decide({ ...row, ignored: 3, last_sent: '2026-12-04' }, at('2026-12-05T18:00:00Z')))
console.log('gece 22:30 →', decide(row, at('2026-12-05T21:30:00Z')))
