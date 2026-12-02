import { useRef, useState } from 'react'
import { BookOpen, Camera, Download, Flame, MessageCircle, Moon, ShieldCheck, Smartphone, Sparkles, Sun, Target, Trash2, Upload } from 'lucide-react'
import { sentences, words } from '../data'
import { Button, IconBadge, Progress, Section, Sheet, cx, type Tone } from '../components/ui'
import { WeekStrip } from '../components/Week'
import { Avatar, AvatarPicker } from '../components/Avatar'
import { play } from '../lib/audio'
import { PACES, totalDays } from '../lib/plan'
import { isMastered } from '../lib/srs'
import { computeStreak, exportBackup, importBackup, resetAll, todayKey, updateSettings, useStore, type Settings } from '../lib/store'

export default function Me() {
  const s = useStore((x) => x)
  const st = s.settings
  const { streak } = computeStreak(s.activity)
  const cards = Object.values(s.cards)
  const learnedW = words.filter((w) => s.cards[w.id]).length
  const learnedS = sentences.filter((x) => s.cards[x.id]).length
  const mastered = cards.filter(isMastered).length
  const right = cards.reduce((a, c) => a + c.correct, 0)
  const wrong = cards.reduce((a, c) => a + c.wrong, 0)
  const acc = right + wrong ? Math.round((right / (right + wrong)) * 100) : 0
  const minutes = Math.round(Object.values(s.activity).reduce((a, x) => a + x.ms, 0) / 60000)
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [install, setInstall] = useState(false)
  const [picker, setPicker] = useState(false)

  // Son 35 gün ısı haritası
  const days = Array.from({ length: 35 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (34 - i))
    return { key: todayKey(d), xp: s.activity[todayKey(d)]?.xp ?? 0, d }
  })
  const heat = (xp: number) => (xp === 0 ? 'bg-slate-900/[0.06] dark:bg-white/[0.06]' : xp < 30 ? 'bg-delft-200 dark:bg-delft-800' : xp < st.dailyGoal ? 'bg-delft-400 dark:bg-delft-600' : 'bg-delft-600 dark:bg-delft-400')

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => updateSettings({ [k]: v } as Partial<Settings>)

  return (
    <div className="animate-fade">
      {/* Profil: üstte Amsterdam fotoğrafı, ortada baş harf */}
      <section className="card relative overflow-hidden">
        <div className="relative h-36">
          <img src={`${import.meta.env.BASE_URL}img/hero-welcome.webp`} alt="Amsterdam'da kanal evleri" className="h-full w-full object-cover object-[50%_40%]" />
          <div className="absolute inset-0 bg-gradient-to-b from-delft-950/10 via-transparent to-white/30 dark:to-night-2/40" />
        </div>
        <div className="relative -mt-12 flex flex-col items-center px-5 pb-5 text-center">
          <button onClick={() => setPicker(true)} aria-label="Profil resmini değiştir" className="tap relative rounded-full">
            <Avatar size={96} ring={5} />
            <span className="absolute -bottom-0.5 -right-0.5 grid h-9 w-9 place-items-center rounded-full bg-gradient-to-b from-[#2b59c3] to-delft-800 text-white shadow-md ring-[3px] ring-white dark:ring-night-2">
              <Camera size={17} />
            </span>
          </button>
          <h1 className="font-display mt-3 truncate text-[28px] font-semibold leading-tight">{st.name || 'Profilim'}</h1>
          <p className="text-[14px] text-slate-500 dark:text-slate-400">Günde {st.pace} kelime · {totalDays(st.pace)} günlük plan</p>
          <div className="mt-4 w-full rounded-2xl bg-delft-50 p-4 text-left ring-1 ring-delft-100 dark:bg-white/5 dark:ring-white/10">
            <div className="flex items-baseline justify-between">
              <p className="font-bold">Seviye: A1</p>
              <p className="text-[14px] font-semibold text-delft-700 dark:text-delft-200">%{Math.round(((learnedW + learnedS) / (words.length + sentences.length)) * 100)}</p>
            </div>
            <Progress value={(learnedW + learnedS) / (words.length + sentences.length)} className="mt-2.5 h-2.5" />
            <p className="mt-2 text-[13px] text-slate-500 dark:text-slate-400">{learnedW + learnedS} / {words.length + sentences.length} öğe görüldü</p>
          </div>
        </div>
      </section>

      <AvatarPicker open={picker} onClose={() => setPicker(false)} />

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Big icon={<Flame size={18} />} tone="amber" value={streak} label="gün seri" />
        <Big icon={<Sparkles size={18} />} tone="violet" value={s.xp} label="toplam XP" />
        <Big icon={<BookOpen size={18} />} tone="delft" value={`${learnedW}/${words.length}`} label="kelime" />
        <Big icon={<MessageCircle size={18} />} tone="rose" value={`${learnedS}/${sentences.length}`} label="cümle" />
        <Big icon={<ShieldCheck size={18} />} tone="emerald" value={mastered} label="sağlam öğe (21+ gün)" />
        <Big icon={<Target size={18} />} tone="sky" value={`%${acc}`} label={`doğruluk · ${minutes} dk`} />
      </div>

      <Section title="Bu hafta" sub="Çalıştığın günler işaretli.">
        <div className="card p-4">
          <WeekStrip activity={s.activity} />
        </div>
      </Section>

      <Section title="Son 5 hafta" sub="Koyu kare, o gün daha çok XP demek.">
        <div className="card p-4">
          <div className="grid grid-cols-7 gap-1.5">
            {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((d) => <span key={d} className="text-center text-[11px] text-slate-400">{d}</span>)}
            {Array.from({ length: (days[0].d.getDay() + 6) % 7 }, (_, i) => <span key={'e' + i} />)}
            {days.map((d) => <span key={d.key} title={`${d.key}: ${d.xp} XP`} className={cx('aspect-square rounded-md', heat(d.xp), d.key === todayKey() && 'ring-2 ring-delft-500 ring-offset-1 ring-offset-white dark:ring-offset-night-2')} />)}
          </div>
        </div>
      </Section>

      <Section title="Ayarlar">
        <div className="card divide-y divide-slate-900/5 dark:divide-white/5">
          <Field label="Adın">
            <input defaultValue={st.name} onBlur={(e) => set('name', e.target.value.trim())} placeholder="İsim" className="w-36 rounded-xl bg-slate-900/5 px-3 py-2 text-right outline-none dark:bg-white/5" />
          </Field>
          <Field label="Günlük yeni kelime">
            <Seg value={st.pace} options={PACES.map((p) => [p, String(p)] as const)} onChange={(v) => set('pace', v)} />
          </Field>
          <p className="px-4 pb-3 text-[13px] text-slate-500">Plan: {totalDays(st.pace)} gün</p>
          <Field label="Günlük hedef (XP)">
            <Seg value={st.dailyGoal} options={[[30, '30'], [60, '60'], [100, '100'], [150, '150']] as const} onChange={(v) => set('dailyGoal', v)} />
          </Field>
          <Field label="Ses">
            <Seg value={st.voice} options={[['mix', 'Karışık'], ['F', 'Kadın'], ['M', 'Erkek']] as const} onChange={(v) => { set('voice', v); setTimeout(() => play('Goedemorgen!', { kind: 'word' }), 50) }} />
          </Field>
          <p className="px-4 pb-3 text-[13px] text-slate-500">"Karışık" önerilir: farklı sesler kulağı daha hızlı geliştirir (HVPT).</p>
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
      </Section>

      <Section title="Uygulama & yedek">
        <div className="card divide-y divide-slate-900/5 dark:divide-white/5">
          <Action icon={<Smartphone size={19} />} label="Telefona kurulum rehberi" onClick={() => setInstall(true)} />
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
        {msg && <p className="mt-3 text-center text-[14px] font-medium text-emerald-600">{msg}</p>}
      </Section>

      <Section title="Kaynaklar">
        <div className="card p-4 text-[14px] leading-relaxed text-slate-600 dark:text-slate-400">
          Kelimeler: OpenSubtitles 2018 Hollandaca sıklık listesi + A1–A2 günlük yaşam teması. Cümleler: RUG Dutch Survival Kit, StudyPath ve günlük yaşam durumları. Sesler: Microsoft nöral sesleri (Fenna, Maarten, Colette). Tekrar algoritması: FSRS.
        </div>
      </Section>

      <Sheet open={install} onClose={() => setInstall(false)}><InstallGuide /></Sheet>
      <Sheet open={confirmReset} onClose={() => setConfirmReset(false)}>
        <h3 className="text-xl font-bold">Her şey silinsin mi?</h3>
        <p className="mt-2 text-slate-500">Tüm kelime ilerlemen, serin ve XP'n silinir. Bu işlem geri alınamaz. Önce yedek almanı öneririz.</p>
        <div className="mt-6 grid gap-2.5">
          <Button variant="danger" onClick={() => { resetAll(); setConfirmReset(false) }}>Evet, sıfırla</Button>
          <Button variant="secondary" onClick={() => setConfirmReset(false)}>Vazgeç</Button>
        </div>
      </Sheet>
    </div>
  )
}

export function InstallGuide() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  return (
    <div>
      <h3 className="font-display text-[24px] font-semibold">Telefona uygulama olarak kur</h3>
      <p className="mt-1 text-[15px] text-slate-500">Böylece tam ekran açılır, ilerlemen kalıcı olarak saklanır ve internetsiz de çalışır.</p>
      <div className={cx('mt-5 rounded-2xl p-4', ios ? 'bg-delft-50 ring-2 ring-delft-300 dark:bg-white/5' : 'bg-slate-900/[0.03] dark:bg-white/[0.03]')}>
        <p className="font-semibold">🍎 iPhone (Safari)</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[15px] text-slate-600 dark:text-slate-300">
          <li>Bu sayfayı <b>Safari</b> ile aç</li>
          <li>Alttaki <b>Paylaş</b> düğmesine (kare ve yukarı ok) dokun</li>
          <li><b>Ana Ekrana Ekle</b> seç → <b>Ekle</b></li>
        </ol>
      </div>
      <div className={cx('mt-3 rounded-2xl p-4', !ios ? 'bg-delft-50 ring-2 ring-delft-300 dark:bg-white/5' : 'bg-slate-900/[0.03] dark:bg-white/[0.03]')}>
        <p className="font-semibold">🤖 Android (Chrome)</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[15px] text-slate-600 dark:text-slate-300">
          <li>Sağ üstteki <b>⋮</b> menüsüne dokun</li>
          <li><b>Uygulamayı yükle</b> ya da <b>Ana ekrana ekle</b> seç</li>
        </ol>
      </div>
      <p className="mt-4 text-[13px] text-slate-500">Güncellemeler otomatik gelir: yeni sürüm olunca uygulamada "Güncelle" düğmesi çıkar. İlerlemen silinmez.</p>
    </div>
  )
}

function Big({ value, label, icon, tone }: { value: React.ReactNode; label: string; icon: React.ReactNode; tone: Tone }) {
  return (
    <div className="card p-4">
      <IconBadge tone={tone} className="h-10 w-10 rounded-xl">{icon}</IconBadge>
      <p className="mt-3 text-[26px] font-bold leading-none">{value}</p>
      <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <span className="font-medium">{label}</span>
      {children}
    </div>
  )
}

function Seg<T extends string | number>({ value, options, onChange }: { value: T; options: readonly (readonly [T, React.ReactNode])[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-xl bg-slate-900/5 p-1 dark:bg-white/5">
      {options.map(([v, l]) => (
        <button key={String(v)} onClick={() => onChange(v)} className={cx('tap grid min-w-10 place-items-center rounded-lg px-2.5 py-1.5 text-[14px] font-semibold', v === value ? 'bg-white text-delft-700 shadow-sm dark:bg-night-3 dark:text-delft-200' : 'text-slate-500')}>
          {l}
        </button>
      ))}
    </div>
  )
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Field label={label}>
      <button role="switch" aria-checked={value} onClick={() => onChange(!value)} className={cx('relative h-7 w-12 rounded-full transition', value ? 'bg-gradient-to-r from-delft-400 to-delft-600' : 'bg-slate-300 dark:bg-white/15')}>
        <span className={cx('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all', value ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </Field>
  )
}

function Action({ icon, label, onClick, danger }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={cx('tap flex w-full items-center gap-3 px-4 py-3 text-left font-medium', danger && 'text-rose-600')}>
      <span className={cx('grid h-9 w-9 place-items-center rounded-xl', danger ? 'bg-rose-50 dark:bg-rose-500/10' : 'bg-delft-50 text-delft-700 dark:bg-white/5 dark:text-delft-300')}>{icon}</span>
      {label}
    </button>
  )
}
