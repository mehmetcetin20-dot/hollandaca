import { useRef, useState } from 'react'
import { Bell, BookOpen, Camera, ChevronLeft, ChevronRight, Download, Moon, SlidersHorizontal, Smartphone, Sun, Trash2, Upload } from 'lucide-react'
import { sentences, words } from '../data'
import { Button, Progress, Sheet, Wave, Windmill, cx } from '../components/ui'
import { WeekStrip } from '../components/Week'
import { Avatar, AvatarPicker } from '../components/Avatar'
import { play } from '../lib/audio'
import { PACES, totalDays } from '../lib/plan'
import { computeStreak, exportBackup, importBackup, resetAll, setState, updateSettings, useStore, type NotifyState, type Settings } from '../lib/store'
import { disable, enable, fmtMinute, pushSettings, reminderMinute, sendTest, support } from '../lib/notify'

export default function Me() {
  const s = useStore((x) => x)
  const st = s.settings
  const { streak, doneToday } = computeStreak(s.activity)
  const cards = Object.values(s.cards)
  const learnedW = words.filter((w) => s.cards[w.id]).length
  const learnedS = sentences.filter((x) => s.cards[x.id]).length
  const total = words.length + sentences.length
  const right = cards.reduce((a, c) => a + c.correct, 0)
  const wrong = cards.reduce((a, c) => a + c.wrong, 0)
  const acc = right + wrong ? Math.round((right / (right + wrong)) * 100) : 0
  const [open, setOpen] = useState<null | 'settings' | 'install' | 'backup' | 'sources'>(null)
  const [picker, setPicker] = useState(false)
  const close = () => setOpen(null)

  return (
    <div className="animate-fade flex flex-1 flex-col">
      {/* Profil: mavi riso bant, solda profil resmi */}
      <header className="riso relative -mx-4 px-5 pb-12 pt-[calc(max(env(safe-area-inset-top),0.75rem)+1.5rem)] short:pb-10 short:pt-[calc(max(env(safe-area-inset-top),0.75rem)+0.75rem)]">
        <div className="flex items-center gap-3.5">
          <button onClick={() => setPicker(true)} aria-label="Profil resmini değiştir" className="tap relative shrink-0 rounded-full">
            <span className="block rounded-full bg-white p-1"><Avatar size={64} ring={0} /></span>
            <span className="absolute -bottom-0.5 -right-0.5 grid h-7 w-7 place-items-center rounded-full bg-tangerine text-white ring-[3px] ring-white">
              <Camera size={14} strokeWidth={2.6} />
            </span>
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-[28px] font-black leading-tight">{st.name || 'Profilim'}</h1>
            <p className="text-[15px] font-bold text-[#d6e2ff]">Günde {st.pace} kelime · {totalDays(st.pace)} günlük plan</p>
          </div>
        </div>
        <Wave />
      </header>

      <AvatarPicker open={picker} onClose={() => setPicker(false)} />

      {/* Seri: yel değirmeni + bu haftanın günleri */}
      <section className="card relative z-10 -mt-6 overflow-hidden px-3 pb-2">
        <div className="flex items-center gap-2 pl-2">
          <div className="min-w-0 flex-1 pt-3">
            <p className="text-[40px] font-black leading-none text-tangerine-ink short:text-[34px] dark:text-orange-300">{streak}</p>
            <p className="mt-1 text-[16px] font-black">gün seri</p>
            <p className="text-[13px] font-bold text-muted short:hidden">Her gün biraz, değirmen dönsün.</p>
          </div>
          <Windmill spin={doneToday} alt={doneToday ? 'Yel değirmeni dönüyor' : 'Yel değirmeni'} className="mr-2 mt-2 h-28 short:h-20" />
        </div>
        <WeekStrip activity={s.activity} className="mt-1" />
      </section>

      {/* Üç sayı + seviye */}
      <section className="card mt-4 px-4 pb-4 pt-4 short:mt-2.5 short:pb-3 short:pt-3">
        <div className="flex">
          <Stat value={learnedW} label="kelime" />
          <Stat value={learnedS} label="cümle" divider />
          <Stat value={`%${acc}`} label="doğruluk" />
        </div>
        <div className="mt-3.5 flex items-baseline justify-between short:mt-2.5">
          <span className="text-[15px] font-black">Seviye A1</span>
          <span className="text-[13px] font-extrabold text-muted">{learnedW + learnedS} / {total} öğe</span>
        </div>
        <Progress value={(learnedW + learnedS) / total} className="mt-2" />
      </section>

      {/* Geri kalan her şey ayrı sayfada */}
      <section className="card mt-4 flex flex-1 flex-col overflow-hidden short:mt-2.5">
        <MenuRow icon={<SlidersHorizontal size={19} />} title="Ayarlar" sub="Tempo, ses, hız, tema" onClick={() => setOpen('settings')} />
        <MenuRow icon={<Smartphone size={19} />} title="Telefona kur" sub="Ana ekrana ekleme rehberi" onClick={() => setOpen('install')} />
        <MenuRow icon={<Download size={19} />} title="Yedek" sub="İlerlemeyi indir ya da geri yükle" onClick={() => setOpen('backup')} />
        <MenuRow icon={<BookOpen size={19} />} title="Kaynaklar" sub="Kelimeler, sesler, yöntem" onClick={() => setOpen('sources')} />
      </section>

      <Sheet open={open === 'settings'} onClose={close}><SettingsPanel /></Sheet>
      <Sheet open={open === 'install'} onClose={close}><InstallGuide /></Sheet>
      <Sheet open={open === 'backup'} onClose={close}><BackupPanel /></Sheet>
      <Sheet open={open === 'sources'} onClose={close}>
        <h3 className="text-[24px] font-black">Kaynaklar</h3>
        <p className="mt-3 text-[15px] font-semibold leading-relaxed text-muted">
          Kelimeler: OpenSubtitles 2018 Hollandaca sıklık listesi + A1–A2 günlük yaşam teması. Cümleler: RUG Dutch Survival Kit, StudyPath ve günlük yaşam durumları. Sesler: Microsoft nöral sesleri (Fenna, Maarten, Colette). Tekrar algoritması: FSRS.
        </p>
      </Sheet>
    </div>
  )
}

function Stat({ value, label, divider }: { value: React.ReactNode; label: string; divider?: boolean }) {
  return (
    <div className={cx('flex-1 text-center', divider && 'border-x-[1.5px] border-[#eef0f4] dark:border-white/5')}>
      <p className="text-[28px] font-black leading-none">{value}</p>
      <p className="mt-1 text-[13px] font-extrabold text-muted">{label}</p>
    </div>
  )
}

function MenuRow({ icon, title, sub, onClick }: { icon: React.ReactNode; title: string; sub: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex max-h-[76px] min-h-[56px] flex-1 items-center short:min-h-[46px] gap-3.5 border-t-[1.5px] border-[#eef0f4] px-4 text-left first:border-t-0 active:bg-mist dark:border-white/5 dark:active:bg-white/5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mist text-cobalt dark:bg-white/5 dark:text-delft-300">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-black">{title}</span>
        <span className="block truncate text-[13px] font-bold text-muted short:hidden">{sub}</span>
      </span>
      <ChevronRight size={17} strokeWidth={2.8} className="text-slate-400" />
    </button>
  )
}

function SettingsPanel() {
  const st = useStore((x) => x.settings)
  const notifyOn = useStore((x) => x.notify.enabled)
  const [sub, setSub] = useState<null | 'notify'>(null)
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => updateSettings({ [k]: v } as Partial<Settings>)
  if (sub === 'notify') return <NotifyPanel onBack={() => setSub(null)} />
  return (
    <div>
      <h3 className="mb-3 text-[24px] font-black">Ayarlar</h3>
      <div className="box mb-3 overflow-hidden">
        <button onClick={() => setSub('notify')} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-mist dark:active:bg-white/5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-mist text-cobalt dark:bg-white/5 dark:text-delft-300"><Bell size={19} /></span>
          <span className="flex-1 font-extrabold">Bildirimler</span>
          <span className="text-[14px] font-black text-muted">{notifyOn ? 'Açık' : 'Kapalı'}</span>
          <ChevronRight size={17} strokeWidth={2.8} className="text-slate-400" />
        </button>
      </div>
      <div className="box divide-y-[1.5px] divide-line dark:divide-white/5">
        <Field label="Adın">
          <input defaultValue={st.name} onBlur={(e) => set('name', e.target.value.trim())} placeholder="İsim" className="w-36 rounded-xl bg-mist px-3 py-2 text-right font-bold outline-none dark:bg-white/5" />
        </Field>
        <Field label="Günlük yeni kelime">
          <Seg value={st.pace} options={PACES.map((p) => [p, String(p)] as const)} onChange={(v) => set('pace', v)} />
        </Field>
        <p className="px-4 pb-3 text-[13px] font-bold text-muted">Plan: {totalDays(st.pace)} gün</p>
        <Field label="Günlük hedef (XP)">
          <Seg value={st.dailyGoal} options={[[30, '30'], [60, '60'], [100, '100'], [150, '150']] as const} onChange={(v) => set('dailyGoal', v)} />
        </Field>
        <Field label="Ses">
          <Seg value={st.voice} options={[['mix', 'Karışık'], ['F', 'Kadın'], ['M', 'Erkek']] as const} onChange={(v) => { set('voice', v); setTimeout(() => play('Goedemorgen!', { kind: 'word' }), 50) }} />
        </Field>
        <p className="px-4 pb-3 text-[13px] font-bold text-muted">"Karışık" önerilir: farklı sesler kulağı daha hızlı geliştirir (HVPT).</p>
        <Field label="Konuşma hızı">
          <Seg value={st.speed} options={[[0.85, 'Yavaş'], [1, 'Normal'], [1.15, 'Hızlı']] as const} onChange={(v) => { set('speed', v); setTimeout(() => play('Hoe gaat het met je?', { kind: 'sentence' }), 50) }} />
        </Field>
        <Toggle label="Sesi otomatik çal" value={st.autoplay} onChange={(v) => set('autoplay', v)} />
        <Toggle label="Efekt sesleri" value={st.sfx} onChange={(v) => set('sfx', v)} />
        <Toggle label="Konuşma alıştırmaları" value={st.speaking} onChange={(v) => set('speaking', v)} />
        <Field label="Tema">
          <Seg value={st.theme} options={[['system', 'Oto'], ['light', <Sun key="s" size={16} />], ['dark', <Moon key="m" size={16} />]] as const} onChange={(v) => set('theme', v)} />
        </Field>
      </div>
    </div>
  )
}

const HOURS = Array.from({ length: 28 }, (_, i) => 8 * 60 + i * 30) // 08:00 … 21:30

function NotifyPanel({ onBack }: { onBack: () => void }) {
  const n = useStore((x) => x.notify)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const sup = support()
  const patch = (p: Partial<NotifyState>) => {
    setState((s) => {
      s.notify = { ...s.notify, ...p }
    })
    void pushSettings()
  }
  const toggleAll = async (on: boolean) => {
    setMsg(null)
    if (!on) return disable()
    setBusy(true)
    const r = await enable()
    setBusy(false)
    if (r === 'denied') setMsg('İzin verilmedi. Telefonun ayarlarından bu uygulamaya bildirim izni verebilirsin.')
    if (r === 'error') setMsg('Şu an bağlanamadım, birazdan tekrar dene.')
  }
  return (
    <div>
      <div className="mb-3 flex items-center gap-1">
        <button onClick={onBack} aria-label="Geri" className="-ml-2 grid h-10 w-9 place-items-center text-muted"><ChevronLeft size={26} strokeWidth={2.6} /></button>
        <h3 className="text-[24px] font-black">Bildirimler</h3>
      </div>

      {sup === 'ios-install' ? (
        <div className="box p-4">
          <p className="font-black">Önce ana ekrana ekle</p>
          <p className="mt-1 text-[14px] font-bold text-muted">iPhone'da bildirim sadece ana ekrana eklenmiş uygulamada çalışır. Ben › Telefona kur adımlarını izle, sonra uygulamayı ana ekrandan aç.</p>
        </div>
      ) : sup === 'unsupported' ? (
        <div className="box p-4 text-[14px] font-bold text-muted">Bu tarayıcı bildirimleri desteklemiyor.</div>
      ) : (
        <>
          <div className="box">
            <Field label="Hatırlatmalar">
              <button role="switch" aria-checked={n.enabled} disabled={busy} onClick={() => toggleAll(!n.enabled)} className={cx('relative h-7 w-12 shrink-0 rounded-full transition', n.enabled ? 'bg-cobalt' : 'bg-slate-300 dark:bg-white/15')}>
                <span className={cx('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all', n.enabled ? 'left-[22px]' : 'left-0.5')} />
              </button>
            </Field>
            <p className="-mt-2 px-4 pb-3 text-[13px] font-bold text-muted">Günde en fazla 1 · o gün çalıştıysan gelmez</p>
          </div>
          {msg && <p className="mt-2 text-[14px] font-bold text-rose-600">{msg}</p>}
          {sup === 'denied' && !n.enabled && <p className="mt-2 text-[14px] font-bold text-rose-600">Bildirim izni kapalı. Telefonun ayarlarından açman gerekiyor.</p>}

          {n.enabled && (
            <>
              <p className="mb-2 mt-5 px-1 text-[13px] font-black tracking-wide text-muted">SAAT</p>
              <div className="box p-4">
                <Seg value={n.auto ? 'auto' : 'manual'} options={[['auto', 'Otomatik'], ['manual', 'Kendim seçeyim']] as const} onChange={(v) => patch({ auto: v === 'auto', time: reminderMinute(n) })} />
                {n.auto ? (
                  <p className="mt-3 text-[14px] font-bold text-muted">
                    {n.times.length >= 3 ? <>Genelde çalıştığın saate göre <b className="text-ink dark:text-white">{fmtMinute(reminderMinute(n))}</b> civarı.</> : <>Alışkanlığını öğrenene kadar <b className="text-ink dark:text-white">19:00</b>.</>} Gece 22:00 ile sabah 08:00 arası hiç gelmez.
                  </p>
                ) : (
                  <select value={n.time} onChange={(e) => patch({ time: Number(e.target.value) })} className="mt-3 w-full rounded-xl bg-mist px-3 py-2.5 text-[16px] font-black outline-none dark:bg-white/5">
                    {HOURS.map((m) => <option key={m} value={m}>{fmtMinute(m)}</option>)}
                  </select>
                )}
              </div>

              <p className="mb-2 mt-5 px-1 text-[13px] font-black tracking-wide text-muted">NE ZAMAN YAZAYIM?</p>
              <div className="box divide-y-[1.5px] divide-line dark:divide-white/5">
                <Toggle label="Günlük ders" value={n.daily} onChange={(v) => patch({ daily: v })} />
                <Toggle label="Seri koruma (3+ gün)" value={n.streak} onChange={(v) => patch({ streak: v })} />
                <Toggle label="Yeni podcast bölümü" value={n.podcast} onChange={(v) => patch({ podcast: v })} />
                <Toggle label="Hafta denemesi hazır" value={n.exam} onChange={(v) => patch({ exam: v })} />
              </div>
              <p className="mt-2 px-1 text-[13px] font-bold text-muted">Podcast ve deneme ayrı bildirim olmaz, o günün mesajına eklenir.</p>

              <Button variant="secondary" className="mt-4 w-full" disabled={busy} onClick={async () => { setBusy(true); setMsg(null); const ok = await sendTest(); setBusy(false); setMsg(ok ? null : 'Deneme gönderilemedi.') }}>
                Deneme bildirimi gönder
              </Button>
            </>
          )}
          <p className="mt-4 px-1 text-[12px] font-bold leading-relaxed text-muted">Sunucuya sadece bildirim adresi, saat dilimi ve "bugün çalıştı mı" bilgisi gider. Adın ve ilerlemen telefonda kalır.</p>
        </>
      )}
    </div>
  )
}

function BackupPanel() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  if (confirmReset)
    return (
      <div>
        <h3 className="text-[22px] font-black">Her şey silinsin mi?</h3>
        <p className="mt-2 font-bold text-muted">Tüm kelime ilerlemen, serin ve XP'n silinir. Bu işlem geri alınamaz. Önce yedek almanı öneririz.</p>
        <div className="mt-6 grid gap-2.5">
          <Button variant="danger" onClick={() => { resetAll(); setConfirmReset(false); setMsg('İlerleme sıfırlandı.') }}>Evet, sıfırla</Button>
          <Button variant="secondary" onClick={() => setConfirmReset(false)}>Vazgeç</Button>
        </div>
      </div>
    )
  return (
    <div>
      <h3 className="text-[24px] font-black">Yedek</h3>
      <p className="mt-1 text-[15px] font-bold text-muted">İlerlemen sadece bu telefonda durur. Telefon değiştirirken yedek dosyasını kullan.</p>
      <div className="box mt-4 divide-y-[1.5px] divide-line dark:divide-white/5">
        <Action icon={<Download size={19} />} label="İlerlemeyi yedekle (dosya indir)" onClick={exportBackup} />
        <Action icon={<Upload size={19} />} label="Yedekten geri yükle" onClick={() => fileRef.current?.click()} />
        <Action icon={<Trash2 size={19} />} label="Tüm ilerlemeyi sıfırla" danger onClick={() => setConfirmReset(true)} />
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          if (!f) return
          try {
            await importBackup(f)
            setMsg('Yedek yüklendi ✓')
          } catch {
            setMsg('Bu dosya okunamadı.')
          }
          e.target.value = ''
        }}
      />
      {msg && <p className="mt-3 text-center text-[14px] font-black text-cobalt">{msg}</p>}
    </div>
  )
}

export function InstallGuide() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  return (
    <div>
      <h3 className="text-[24px] font-black leading-tight">Telefona uygulama olarak kur</h3>
      <p className="mt-1 text-[15px] font-bold text-muted">Böylece tam ekran açılır, ilerlemen kalıcı olarak saklanır ve internetsiz de çalışır.</p>
      <div className={cx('mt-5 rounded-2xl p-4', ios ? 'bg-mist ring-2 ring-cobalt dark:bg-white/5' : 'box')}>
        <p className="font-black">iPhone (Safari)</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[15px] text-slate-600 dark:text-slate-300">
          <li>Bu sayfayı <b>Safari</b> ile aç</li>
          <li>Alttaki <b>Paylaş</b> düğmesine (kare ve yukarı ok) dokun</li>
          <li><b>Ana Ekrana Ekle</b> seç → <b>Ekle</b></li>
        </ol>
      </div>
      <div className={cx('mt-3 rounded-2xl p-4', !ios ? 'bg-mist ring-2 ring-cobalt dark:bg-white/5' : 'box')}>
        <p className="font-black">Android (Chrome)</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[15px] text-slate-600 dark:text-slate-300">
          <li>Sağ üstteki <b>⋮</b> menüsüne dokun</li>
          <li><b>Uygulamayı yükle</b> ya da <b>Ana ekrana ekle</b> seç</li>
        </ol>
      </div>
      <p className="mt-4 text-[13px] font-bold text-muted">Güncellemeler otomatik gelir: yeni sürüm olunca uygulamada "Güncelle" düğmesi çıkar. İlerlemen silinmez.</p>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <span className="font-extrabold">{label}</span>
      {children}
    </div>
  )
}

function Seg<T extends string | number>({ value, options, onChange }: { value: T; options: readonly (readonly [T, React.ReactNode])[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-xl bg-[#ebedf1] p-1 dark:bg-white/5">
      {options.map(([v, l]) => (
        <button key={String(v)} onClick={() => onChange(v)} className={cx('grid min-w-10 place-items-center rounded-lg px-2.5 py-1.5 text-[14px] font-black', v === value ? 'bg-white text-cobalt shadow-[0_0_0_1.5px_var(--color-line)] dark:bg-night-3 dark:text-delft-200 dark:shadow-none' : 'text-muted')}>
          {l}
        </button>
      ))}
    </div>
  )
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Field label={label}>
      <button role="switch" aria-checked={value} onClick={() => onChange(!value)} className={cx('relative h-7 w-12 rounded-full transition', value ? 'bg-cobalt' : 'bg-slate-300 dark:bg-white/15')}>
        <span className={cx('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all', value ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </Field>
  )
}

function Action({ icon, label, onClick, danger }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={cx('flex w-full items-center gap-3 px-4 py-3 text-left font-extrabold active:bg-mist dark:active:bg-white/5', danger && 'text-rose-600')}>
      <span className={cx('grid h-9 w-9 place-items-center rounded-xl', danger ? 'bg-rose-50 dark:bg-rose-500/10' : 'bg-mist text-cobalt dark:bg-white/5 dark:text-delft-300')}>{icon}</span>
      {label}
    </button>
  )
}
