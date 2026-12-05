-- Bildirim abonelikleri. Kişisel bilgi yok: sadece push adresi, saat dilimi ve "hangi gün çalıştı".
CREATE TABLE IF NOT EXISTS subs (
  id TEXT PRIMARY KEY,            -- telefonda üretilen rastgele kimlik
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  tz TEXT NOT NULL DEFAULT 'Europe/Amsterdam',
  minute INTEGER NOT NULL DEFAULT 1140,   -- yerel saatte hatırlatma dakikası (19:00 = 1140)
  daily INTEGER NOT NULL DEFAULT 1,       -- günlük hatırlatma açık mı
  streak_on INTEGER NOT NULL DEFAULT 1,   -- seri koruma açık mı
  last_studied TEXT,                      -- YYYY-MM-DD (yerel)
  streak INTEGER NOT NULL DEFAULT 0,      -- art arda çalışılan gün (sunucu tarihlerden sayar)
  last_sent TEXT,                         -- YYYY-MM-DD (yerel)
  ignored INTEGER NOT NULL DEFAULT 0,     -- arka arkaya karşılıksız kalan bildirim sayısı
  updated_at INTEGER NOT NULL
);
