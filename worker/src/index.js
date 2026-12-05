// Hollandaca bildirim sunucusu (Cloudflare Worker + D1).
// Telefon sadece push adresini, saat dilimini, hatırlatma saatini ve "bugün çalıştım" bilgisini gönderir.
// Her 30 dakikada bir cron çalışır; saati gelen, o gün çalışmamış kişiye en fazla bir bildirim gider.
// Bildirimin yazısını telefondaki service worker kendi verisinden kurar; buradan sadece tür gider.
import { sendPush } from './push.js'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}
const QUIET_FROM = 22 * 60 // 22:00'den
const QUIET_TO = 8 * 60 // 08:00'e kadar bildirim yok

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...CORS } })

/** Saat diliminde yerel tarih (YYYY-MM-DD) ve günün dakikası */
function localNow(tz, at = new Date()) {
  let parts
  try {
    parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at)
  } catch {
    return localNow('Europe/Amsterdam', at)
  }
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]))
  return { date: `${p.year}-${p.month}-${p.day}`, minute: Number(p.hour) * 60 + Number(p.minute) }
}

function addDays(date, n) {
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000)

const clampMinute = (m) => Math.min(QUIET_FROM - 30, Math.max(QUIET_TO, Math.round(Number(m) || 1140)))

function validId(id) {
  return typeof id === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(id)
}

async function handleSync(req, env) {
  const b = await req.json().catch(() => null)
  if (!b || !validId(b.id)) return json({ error: 'bad id' }, 400)
  const now = Date.now()
  const tz = typeof b.tz === 'string' && b.tz.length < 64 ? b.tz : 'Europe/Amsterdam'
  const row = await env.DB.prepare('SELECT * FROM subs WHERE id = ?').bind(b.id).first()

  if (b.off) {
    await env.DB.prepare('DELETE FROM subs WHERE id = ?').bind(b.id).run()
    return json({ ok: true })
  }
  const sub = b.sub
  if (!row) {
    if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) return json({ error: 'no subscription' }, 400)
    if (!String(sub.endpoint).startsWith('https://')) return json({ error: 'bad endpoint' }, 400)
    await env.DB.prepare(
      'INSERT INTO subs (id, endpoint, p256dh, auth, tz, minute, daily, streak_on, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).bind(b.id, sub.endpoint, sub.keys.p256dh, sub.keys.auth, tz, clampMinute(b.minute), b.daily === false ? 0 : 1, b.streak === false ? 0 : 1, now).run()
  } else {
    await env.DB.prepare(
      'UPDATE subs SET endpoint = ?, p256dh = ?, auth = ?, tz = ?, minute = ?, daily = ?, streak_on = ?, updated_at = ? WHERE id = ?',
    ).bind(
      sub?.endpoint ?? row.endpoint, sub?.keys?.p256dh ?? row.p256dh, sub?.keys?.auth ?? row.auth, tz,
      b.minute == null ? row.minute : clampMinute(b.minute),
      b.daily == null ? row.daily : b.daily ? 1 : 0,
      b.streak == null ? row.streak_on : b.streak ? 1 : 0,
      now, b.id,
    ).run()
  }

  // "Bugün çalıştım": seriyi tarihlerden say, karşılıksız bildirim sayacını sıfırla
  if (typeof b.studied === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.studied)) {
    const cur = await env.DB.prepare('SELECT last_studied, streak FROM subs WHERE id = ?').bind(b.id).first()
    if (cur && cur.last_studied !== b.studied) {
      const streak = cur.last_studied === addDays(b.studied, -1) ? cur.streak + 1 : 1
      await env.DB.prepare('UPDATE subs SET last_studied = ?, streak = ?, ignored = 0 WHERE id = ?').bind(b.studied, streak, b.id).run()
    }
  }
  return json({ ok: true })
}

async function handleTest(req, env) {
  const b = await req.json().catch(() => null)
  if (!b || !validId(b.id)) return json({ error: 'bad id' }, 400)
  const row = await env.DB.prepare('SELECT * FROM subs WHERE id = ?').bind(b.id).first()
  if (!row) return json({ error: 'not found' }, 404)
  const res = await sendPush(env, row, { t: 'test' })
  return json({ ok: res.ok, status: res.status })
}

/** Bu kişiye şimdi bildirim gitmeli mi? Gidecekse türünü döndürür. */
export function decide(row, now = new Date()) {
  const { date, minute } = localNow(row.tz, now)
  if (minute < QUIET_TO || minute >= QUIET_FROM) return null
  if (minute < row.minute) return null // saati gelmedi
  if (row.last_studied === date) return null // bugün çalıştı
  if (row.last_sent === date) return null // bugün zaten gönderildi
  // Karşılıksız kaldıkça seyrekleş: 3'ten sonra 2 günde bir, 5'ten sonra haftada bir
  if (row.last_sent) {
    const gap = daysBetween(row.last_sent, date)
    if (row.ignored >= 5 && gap < 7) return null
    if (row.ignored >= 3 && gap < 2) return null
  }
  const atRisk = row.streak >= 3 && row.last_studied === addDays(date, -1)
  if (atRisk && row.streak_on) return { t: 'streak', date }
  if (row.daily) return { t: 'daily', date }
  return null
}

async function runCron(env) {
  const { results } = await env.DB.prepare('SELECT * FROM subs').all()
  const now = new Date()
  for (const row of results) {
    const d = decide(row, now)
    if (!d) continue
    const res = await sendPush(env, row, { t: d.t, streak: row.streak })
    if (res.status === 404 || res.status === 410) {
      // Telefon aboneliği bırakmış (uygulama silinmiş ya da izin kapatılmış)
      await env.DB.prepare('DELETE FROM subs WHERE id = ?').bind(row.id).run()
    } else if (res.ok) {
      await env.DB.prepare('UPDATE subs SET last_sent = ?, ignored = ignored + 1 WHERE id = ?').bind(d.date, row.id).run()
    } else {
      console.log('push failed', res.status, await res.text().catch(() => ''))
    }
  }
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
    const { pathname } = new URL(req.url)
    if (req.method === 'POST' && pathname === '/sync') return handleSync(req, env)
    if (req.method === 'POST' && pathname === '/test') return handleTest(req, env)
    return json({ ok: true, name: 'hollandaca-push' })
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(runCron(env))
  },
}
