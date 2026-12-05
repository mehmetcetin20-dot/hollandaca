# 🇳🇱 Nederlands — Hollandaca Öğrenme Uygulaması

> Hollanda'da yaşayan, Hollandacaya **sıfırdan** başlayan bir çift için kişisel öğrenme uygulaması.
> Hedef: **A1 günlük yaşam → A2'ye hazırlık**, doğru telaffuz ve iş bulabilecek sağlam bir temel.

---

## 1. Kararlar (özet)

| Konu | Karar |
|---|---|
| Platform | **PWA** (Progressive Web App): tek kod iPhone + Android'de çalışır, Mac ya da App Store gerekmez |
| Kullanıcı | Her telefonda tek profil (eşim ve ben, ayrı telefonlar) |
| Kayıt | İlerleme telefonun kendi hafızasında (localStorage). Kapatıp açınca kaldığı yerden devam eder |
| Bulut senkronu | **Yok** (gerekmiyor). Yedek için dışa/içe aktarma dosyası var |
| İnternet | Var sayılıyor. Uygulama yine de büyük ölçüde internetsiz çalışır |
| Dil | Arayüz Türkçe, hedef dil Hollanda Hollandacası (nl-NL) |
| Tempo | Kullanıcı seçer: günde 5 / 10 / 15 / 20 kelime (varsayılan 10) |
| Tasarım | Modern, minimalist, sakin renkler, motive edici küçük kutlamalar |
| Videolar | Konu başlıklarına uygun YouTube içerikleri (link / gömülü) |
| Konuşma | Kendi sesini kaydet → dinle → karşılaştır (her telefonda çalışır) + destekleyen cihazda otomatik konuşma tanıma |

---

## 1b. Araştırma sonuçları: hangi yöntem neden seçildi?

İnternetteki bilimsel çalışmalar ve popüler uygulamalar (Duolingo, Babbel, Anki, Memrise, Clozemaster) karşılaştırıldı. Hepsinin güçlü yanı tek bir sistemde birleştirildi.

| Uygulama | Güçlü yanı | Zayıf yanı | Bizim aldığımız |
|---|---|---|---|
| **Anki** | En verimli aralıklı tekrar (FSRS) | Sıkıcı, tek tip kart, motivasyon yok | FSRS algoritması |
| **Duolingo** | Oyunlaştırma, çeşitli alıştırma, kısa dersler | Seriyi korumak öğrenmenin önüne geçebiliyor; tekrar zamanlaması zayıf | Kısa dersler, çeşitli alıştırmalar, *affedici* seri |
| **Babbel** | Gerçek hayat diyalogları, gramer ve telaffuz | Aralıklı tekrar sınırlı | Gerçek hayat cümleleri (belediye, doktor, market) |
| **Memrise** | Gerçek insan sesi, akılda tutma ipuçları | İçerik dağınık | Yüksek kaliteli doğal ses, kişisel ezber notu |
| **Clozemaster** | Kelimeyi cümle içinde öğretme | Yeni başlayana zor | Boşluk doldurma, her kelimeye örnek cümle |

### Bilimsel ilkeler → uygulamadaki karşılığı
| İlke (araştırma) | Bulgu | Uygulamada |
|---|---|---|
| **Aralıklı tekrar: FSRS** | SM-2'ye göre aynı hatırlama oranına %20–30 daha az tekrarla ulaşır ([Anki](https://docs.ankiweb.net/faqs/what-spaced-repetition-algorithm), [RemNote](https://help.remnote.com/en/articles/9124137-the-fsrs-spaced-repetition-algorithm)) | Her kelime ve cümle için FSRS (`ts-fsrs`), hedef hatırlama %90 |
| **Hatırlama pratiği (testing effect)** | Okumak yerine hatırlamaya çalışmak kalıcılığı artırır. Üretim (TR→NL) üretim becerisini, tanıma (NL→TR) tanıma becerisini geliştirir ([Nakata vd.](https://www.jstage.jst.go.jp/article/katejournal/30/0/30_11/_article)) | **Zorluk merdiveni:** tanı → seç → yaz → söyle. Her kelime önce tanınır, sonra üretilir |
| **Anında düzeltici geri bildirim** | Test + doğru aralık + geri bildirim birlikte ~29 puanlık öğrenme artışı sağladı ([Frontiers 2021](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2021.757262/pdf)) | Her cevaptan sonra doğru cevap, ses ve kısa açıklama |
| **Hata yaparak öğrenme** | Önce tahmin etmek, sonra doğrusunu görmek; düz okumaktan daha etkili ([UCL, Potts](https://discovery-pp.ucl.ac.uk/id/eprint/1399515/1/RPottsLastRevision.pdf)) | Yanlış cevap cezalandırılmaz; yanlışlar ders sonunda tekrar sorulur |
| **Karıştırma (interleaving)** | Konuları karışık çalışmak uzun vadede gruplu çalışmaktan iyidir ([Bjork & Kroll](https://pmc.ncbi.nlm.nih.gov/articles/PMC4888598)) | Tekrarlarda eski ve yeni kelimeler, farklı alıştırma türleri karışık |
| **Bağlam içinde öğrenme** | Cümle içinde görülen kelime daha doğru kullanılır ([Clozemaster](https://clozemaster.com/blog/sentence-mining)) | Her kelimeye örnek cümle, boşluk doldurma |
| **HVPT: çok sesli telaffuz eğitimi** | 79 çalışmalık meta-analiz: algıda orta-büyük etki, üretime de aktarılıyor ([Uchihara vd. 2025](https://www.cambridge.org/core/product/6ABB8C1F32D88D53EA8D05A4565E76F6/core-reader)) | **Ses ayırt etme** alıştırması (*huis/hoes, goud/koud, geel/heel*), kadın ve erkek sesle |
| **Gölgeleme (shadowing)** | Anlaşılırlık, akıcılık ve tonlamayı iyileştirir ([Oxford sistematik derleme](https://ora.ox.ac.uk/objects/uuid:3104cae1-3a6b-400a-b173-de44384238d2)) | Dinle → kaydet → karşılaştır |
| **Akılda tutma ipucu + hatırlama** | 4 hafta sonra yalnız hatırlama pratiğinden daha iyi sonuç ([JEFL 2023](https://doaj.org/article/035cb63742544fc19fcd8228faec5938)) | Her kelimeye **kişisel ezber notu** yazılabilir (ör. *huis* → "höys: ev höyük gibi") |
| **Oyunlaştırma dengesi** | Seri motive eder ama kaybedince bırakma riski var; *öğrendiğini hissetmek* asıl motivasyondur ([ACM L@S 2022](https://arxiv.org/pdf/2203.16175)) | **Affedici seri** (haftada 1 "dondurma" hakkı) ve "X kelime biliyorsun" gibi gerçek ilerleme göstergeleri |
| **Günlük miktar** | 15 dk için 5–15 yeni kelime makul; **tekrarlar önce** gelmeli | Varsayılan 10 kelime/gün. Tekrar birikirse uygulama yeni kelime yerine tekrar önerir |

### Sonuç: seçilen kombinasyon
**Önce tekrar → yeni kelime (ses, görsel, örnek) → hemen hatırlama → zorluk merdiveni → karışık alıştırma → anında geri bildirim → FSRS ile doğru günde tekrar.**
Bunun yanına: haftalık deneme, telaffuz için çok sesli ayırt etme ve gölgeleme, motivasyon için gerçek ilerleme göstergeleri ve affedici seri.

---

## 2. Teknoloji

- **React 19 + TypeScript + Vite**: hızlı ve modern web uygulaması
- **Tailwind CSS 4**: responsive tasarım
- **vite-plugin-pwa (Workbox)**: ana ekrana ekleme, internetsiz çalışma, otomatik güncelleme
- **Ses:** Microsoft Edge nöral sesleri (`edge-tts`)
  - `nl-NL-FennaNeural` (kadın, kelimeler)
  - `nl-NL-MaartenNeural` (erkek, cümleler)
  - Sesler **bir kez** bilgisayarda MP3 olarak üretilir ve uygulamayla birlikte yayınlanır
  - **Ücretsiz**, API anahtarı gerekmez. Kalitesi Google/Siri sesleriyle aynı seviyede, doğal insan sesine çok yakın
  - Yavaş dinleme: aynı dosya 0.7× hızda çalınır (ses tonu bozulmaz)

### Klasör yapısı
```
hollandaca/
├── PROJE.md                 ← bu dosya
├── index.html
├── vite.config.ts           ← PWA ayarları
├── public/
│   ├── audio/               ← üretilen MP3 dosyaları
│   └── icon-*.png
├── scripts/
│   └── generate_audio.py    ← tüm sesleri üretir (npm run audio)
└── src/
    ├── data/
    │   ├── words1..5.json   ← 500 kelime (5 × 100)
    │   ├── sentences.json   ← 100 cümle
    │   └── lessons.ts       ← telaffuz ve gramer mini dersleri
    ├── lib/                 ← kayıt, SRS algoritması, ses, alıştırma üretici
    └── screens/             ← Bugün, Plan, Pratik, Sözlük, Profil, Ders
```

### Kelime veri formatı
```json
["huis", "het", "ev", "huizen", "höys", "Mijn huis is klein.", "Evim küçük.", "🏠", "n"]
//  nl    artikel  türkçe  çoğul/çekim  okunuş   örnek cümle        çevirisi    emoji  tür
```
Türler: `n` isim · `v` fiil · `adj` sıfat · `adv` zarf · `pron` zamir · `prep` edat · `conj` bağlaç · `q` soru · `det` belirleyici · `num` sayı · `int` ünlem/kalıp

### Türkçe okunuş ipucu kuralları
| Yazım | İpucu | Açıklama |
|---|---|---|
| g, ch | **H** (büyük) | Boğazdan gelen hırıltılı h (*goed* → Hut) |
| sch | sH | s + boğaz h'si (*school* → sHool) |
| ui | öy | *huis* → höys |
| ij / ei | ey | *mijn* → meyn |
| oe | u | *boek* → buk |
| eu | ö | *deur* → dör |
| uu / u | ü | *nu* → nü |
| ou / au | au | *oud* → aut |
| w | v | dudaklar yumuşak (*wat* → vat) |
| j | y | *ja* → yaa |
| -en (sonda) | ı | n genelde düşer (*maken* → maa-kı) |
| sonda d / b | t / p | *goed* → Hut, *heb* → hep |
| e (vurgusuz) | ı | *de* → dı |

---

## 3. İçerik ve kaynaklar

### 500 kelime: nasıl seçildi?
1. **Sıklık temeli (~%70):** [OpenSubtitles 2018 Hollandaca sıklık listesi](https://github.com/hermitdave/FrequencyWords) (film ve dizi altyazıları, yani gerçek konuşma dili). İlk 1000 kelime alındı ve:
   - çekimli halleri tek köke indirildi (*ben, bent, is, was* → **zijn**),
   - özel isimler, İngilizce kelimeler, küfür ve film diline özgü kelimeler (*vermoord, kapitein, wapen*) çıkarıldı.
2. **Günlük yaşam ve A1–A2 tamamlaması (~%30):** Altyazılarda az geçen ama Hollanda'da yaşarken şart olan kelimeler. Konular: market, ev doktoru (huisarts), eczane, belediye (gemeente), ulaşım (OV-chipkaart), iş, ev, yiyecek, sağlık.
   - Doğrulama kaynakları: *A Frequency Dictionary of Dutch* (Tiberius & Schoonheim; Staatsexamen NT2'nin de esas aldığı liste), [SUBTLEX-NL](https://osf.io/3d8cx/wiki)
3. Her kelimede: artikel (de/het), çoğul ya da fiil çekimi (şimdiki · geçmiş · perfect), Türkçe anlam, okunuş ipucu, A1 seviyesinde örnek cümle.

### 100 cümle: nasıl seçildi?
Hollanda'da yaşayan bir göçmenin gerçekten ihtiyaç duyduğu durumlar:

| Kategori | Örnek |
|---|---|
| Tanışma | *Waar kom je vandaan?* |
| Dil / anlamama | *Kunt u dat herhalen, alstublieft?* |
| Market / alışveriş | *Mag ik pinnen?* |
| Kafe / restoran | *Mag ik de rekening?* |
| Ev doktoru / eczane | *Ik wil een afspraak maken.* |
| Belediye / resmi işler | *Ik wil me inschrijven bij de gemeente.* |
| Ulaşım | *Waar moet ik uitstappen?* |
| İş / iş başvurusu | *Ik zoek werk.* |
| Ev / komşu | *De verwarming werkt niet.* |
| Telefon / acil durum | *Bel een ambulance!* |

Kaynaklar: [RUG Dutch Survival Kit](https://www.rug.nl/language-centre/develop-yourself/survival-kit?lang=en), [StudyPath Dutch phrases](https://studypath.nl/resources/dutch-phrases), [Lingopie](https://lingopie.com/blog/dutch-phrases/)

> ⚠️ Çeviriler ve örnekler dikkatle hazırlandı. Yine de fırsat olursa listeyi bir Hollandaca öğretmenine ya da anadili Hollandaca olan birine bir kez kontrol ettirmek iyi olur.

---

## 4. Günlük plan

- 500 kelime ve 100 cümle, seçilen tempoya göre günlere bölünür (10 kelime/gün → **50 gün**). Cümleler günlere eşit dağıtılır.
- **Tüm günler açık:** ileri gidilebilir, geri dönüp tekrar çözülebilir.
- Tempo sonradan değiştirilse bile ilerleme kaybolmaz, çünkü kayıt **kelime bazında** tutulur.
- Her **7 günde bir haftalık deneme**. İstendiğinde genel deneme sınavı.
- **Kaldığın yer gün gün tutulur:** her gün (ve tekrar / deneme) yarım kalınca kendi yerini saklar; o güne dönünce aynı adımdan devam eder. Ana sayfa ve Plan'ın üstündeki kart hep **sıradaki günü** (bitmemiş ilk gün) gösterir; ileriden açılan bir gün sırayı değiştirmez, Plan'da "yarım" görünür.
- **Plan sayfası:** en üstte bugünün dersi ve Başla, altında tek bir hafta (7 gün alt alta + hafta denemesi); oklarla ya da kaydırarak haftalar arasında geçilir.

### Bir günlük ders (15–20 dk)
1. 📘 **Mini ders** (varsa): telaffuz ya da gramer notu ve video. Mini dersi olmayan günlerde yerine **günün ön bilgisi** gelir (src/lib/intro.ts): o günün kelimeleri (dinlenebilir), o kelimelerde geçen 1–2 okunuş kuralı, de/het ve çoğul notu, fiil notu, cümle notu ve son mini derse kısa yol. Her ikisinde de buton önce "Devamını oku" der, sayfanın sonuna gelince "Derse geç" olur.
2. 🆕 **Yeni kelimeler:** sesli kartlar, okunuş, örnek cümle
3. 💬 **Günün cümleleri**
4. 🎯 **Alıştırmalar:** karışık türler. Yanlış yapılanlar sonda tekrar sorulur
5. 🏁 **Sonuç:** %80 ve üstü → gün tamamlandı ✅, XP ve kutlama

### Alıştırma türleri
| Tür | Açıklama |
|---|---|
| Çoktan seçmeli | NL → TR ve TR → NL |
| 🎧 Dinle ve seç | Sesi duy, doğru kelimeyi seç |
| ✍️ Dikte | Duyduğunu yaz. Küçük harf hataları ve aksanlar tolere edilir |
| 🧩 Eşleştirme | 5 çifti eşleştir |
| de / het | Artikel seç |
| 🧱 Cümle kur | Karışık kelimeleri sıraya diz |
| Boşluk doldur | Cümledeki eksik kelime |
| 🎤 Konuş | Kaydet, dinle, kendini değerlendir (destekleyen cihazda otomatik kontrol) |
| 👂 Ses ayırt etme | İki benzer kelimeden hangisi söylendi? (*huis/hoes, goud/koud, wat/vat*): HVPT yöntemi |

### Tasarım ilkeleri
- **Delft mavisi** vurgulu, **açık nane** zemin (`#eef5f1`); karanlık modda gece mavisi
- Kimlik: Delft çini deseni, dönen yel değirmeni illüstrasyonu, başlıklarda yumuşak serif font (**Fraunces**), gövde metninde Inter
- Renkli degrade kısayol kartları (mor, turkuaz, yeşil, pembe), "basılabilir" 3B butonlar, yüzen alt menü
- **Her ekranda tek görev**, büyük dokunma alanları (başparmakla kullanım)
- **Alt menü 5 sekme:** Bugün, Pratik, Dinle, Sözlük, Ben. Plan ayrı sekme değil. Bugün sayfasındaki ders kartının altında **hafta şeridi** var: bu haftanın günleri yuvarlak (biten mavi tik, bugün turuncu, sıradakiler boş) ve sonda hafta denemesi yıldızı; üstünde "istediğin güne dokun" yazar. Güne dokununca o günün kartı açılır (kelimeler, sesler, "Bu günü başlat"). **Tüm plan ›** (ve Günlük hedef satırı) bütün haftaları açar; açıkken alt menüde Bugün seçili kalır, başlıkta geri oku var.
- **Seri ikonu yel değirmeni** (alev değil): o gün çalışıldıysa turuncu ve kanatları döner, çalışılmadıysa gri ve durgun (`Mill` bileşeni, `ui.tsx`). Ben sayfasındaki büyük değirmen de aynı kurala göre döner (`Windmill` bileşeni): ChatGPT'den iki ayrı resim alındı, kule `public/img/r-molen.webp`, kanatlar `r-wieken.webp`. Kanat resmi göbek tam ortada olacak şekilde kesildi ve kule tuvaliyle aynı genişlikte, üstten hizalı; böylece CSS ile kendi merkezi etrafında döner.
- Ana ekranda tek büyük buton: **"Bugünkü derse başla"**
- İlerleme halkası, küçük ve zarif kutlamalar (konfeti yalnızca gün bitince)
- Doğru: yeşil + titreşim, yanlış: yumuşak kırmızı + doğru cevabın sesi

---

## 5. Öğrenmeyi hızlandıran özellikler
- **Aralıklı tekrar (SRS):** her kelimenin "unutma zamanı" hesaplanır ve tam o gün tekrar sorulur (1 → 3 → 7 → 16 → 35 gün…)
- **Zor kelimelerim:** sık yanlış yapılanlar otomatik toplanır
- **Dinleme modu:** ekrana bakmadan NL → TR → örnek cümle (yürürken, otobüste). **Dinle** sekmesinde.
- **Podcast (Dinle sekmesi):** her mini derse bir bölüm, 5–10 dk. İki Türkçe sunucu sohbet eder, Hollandaca örnekleri Hollandalı bir ses okur. Sesler Azure Speech ile üretilir, bölümler **Spotify for Creators**'ta ücretsiz yayınlanır (ekran kapalıyken ve indirilerek dinlenir; RSS ile Apple Podcasts'e de düşer). Uygulamada sadece liste, kısa bilgi, bölümdeki örnek cümleler ve "Spotify'da dinle" düğmesi var; ses uygulamada çalmaz.
  - Bölüm listesi `src/data/podcast.ts`. Bir bölüm yayınlanınca `url` ve `minutes` doldurulur; program yayına girince `PODCAST_URL` doldurulur. `url` boşsa bölüm "Yakında" görünür.
  - Bölüm, bağlı olduğu mini dersin gününe gelince "Yeni" olur. "Dinledim" işareti telefonda saklanır (`podcastsHeard`, yedeğe dahil).
  - **Metin ve ses:** bölüm metinleri `podcast/bolum-*.md` (`**EMEL:**`, `**AHMET:**`, `**[NL]**` satırları; cümle içindeki `«…»` Hollandaca parçaları Fenna okur; `(ara)` = 2 sn). Ses: `python -I -X utf8 scripts/podcast_tts.py podcast/bolum-06-de-het.md public/podcast/06-de-het.mp3`. Betik her cümleyi ayrı seslendirir, baş/son sessizliği kırpar ve araya kısa nefes payı koyar (Edge sesleri noktada ~1 sn duruyor, sohbette çok uzun); sonra ses seviyesini podcast standardına (-16 LUFS) getirir.
  - **Test sürümü:** sesler edge-tts ile üretilir ve `audio` alanıyla uygulamanın içinde çalar (bölüm sayfasında "Burada dinle · test"). Spotify'a çıkacak sürüm Azure Speech ile yeniden üretilecek (aynı sesler, lisanslı).
  - Sekme sayfası kaydırmaz: en fazla 6 bölüm görünür (dinlenmemiş ilk bölümün bir öncesinden başlar), hepsi "Tüm bölümler" sayfasında.
- **Seri (streak), XP, günlük hedef**
- **İstatistik:** öğrenilen kelime sayısı, doğruluk, son 30 günün aktivitesi
- **Sözlük:** tüm kelime ve cümlelerde arama, favoriler
- **Telaffuz rehberi:** Türkçe konuşanların zorlandığı sesler (g/ch, ui, ij, eu, oe, uu)
- **Karanlık mod**, yavaş ses, titreşimli geri bildirim
- **Yedekle / geri yükle** (JSON dosyası)

### Hatırlatma bildirimleri
- **Ne zaman sorulur:** ilk açılışta değil; bir gün dersi başarıyla bitince sonuç ekranında alttan yaylanan bir pencere çıkar (zil sallanır ve çalar). Telefonun izin penceresi ancak "Evet, hatırlat"a dokununca açılır. "Şimdi değil" denirse 3 gün sonra bir kez daha sorar, sonra hiç sormaz. Ayar: **Ben › Ayarlar › Bildirimler**.
- **Kurallar:** günde en fazla 1 bildirim; o gün çalışıldıysa hiç gelmez; 22:00–08:00 arası gelmez. Saat otomatik: genelde çalışmaya başlanan saatin 30 dk sonrası (bilinene kadar 19:00), istenirse elle seçilir. Seri 3+ gündeyse mesaj "seri koruma" olur. Yeni podcast ve hafta denemesi ayrı bildirim değil, o günün mesajına eklenir. Üst üste 3 bildirim karşılıksız kalırsa 2 günde bire, 5'ten sonra haftada bire iner; ders yapılınca normale döner.
- **iPhone:** bildirim sadece ana ekrana eklenmiş uygulamada çalışır (iOS 16.4+). Safari'de açıksa önce ekleme adımları gösterilir.
- **Nasıl çalışır:** web uygulaması kendi başına zamanlı bildirim kuramaz, bu yüzden küçük bir sunucu var: `worker/` (Cloudflare Workers + D1, ücretsiz). Telefon sadece rastgele bir kimlik, push adresi, saat dilimi, hatırlatma saati ve "bugün çalıştım" bilgisini gönderir. Sunucu her 30 dakikada bir bakar ve saati gelene içeriksiz bir "hatırlat" işareti yollar; yazıyı telefondaki service worker (`public/push-sw.js`) telefondaki özetten kurar (gün, kelime sayısı, seri, yeni bölüm). Ad ve ilerleme telefondan çıkmaz. Kod: `src/lib/notify.ts`, `src/components/NotifyAsk.tsx`.
- **Sunucu komutları** (`worker/` klasöründe): `npx wrangler deploy` (yayınla), `node scripts/test-push.mjs` (şifreleme ve zamanlama testi), `npx wrangler tail` (canlı kayıtlar). VAPID özel anahtarı sadece Cloudflare'de (`wrangler secret`) ve bu bilgisayarda `worker/.dev.vars` içinde; git'e girmez. Anahtar değişirse bütün abonelikler yeniden alınmalı.
- Bildirim sesi telefonun kendi bildirim sesidir; web uygulamaları özel ses seçemez.

---

## 6. Konuşma alıştırması nasıl çalışır?
1. **Kaydet & karşılaştır (her telefonda çalışır):** doğru telaffuzu dinlersin, kendi sesini kaydedersin, ikisini art arda dinleyip karşılaştırırsın. Dil öğretmenlerinin "shadowing" dediği, telaffuzda en etkili yöntemlerden biri.
2. **Otomatik kontrol (destekleyen cihazlarda):** Telefonun konuşma tanıması (Android Chrome'da iyi çalışır, iPhone'da sürüme göre değişir) söylediğini yazıya çevirir ve hedef cümleyle karşılaştırıp puan verir. Mükemmel değildir; bu yüzden "yardımcı" olarak sunulur.

---

## 7. Yayınlama ve otomatik güncelleme

1. Kod **GitHub**'a yüklenir.
2. **GitHub Actions** her güncellemede uygulamayı otomatik derleyip **GitHub Pages**'te yayınlar (ücretsiz). Adres: `https://<kullanıcı-adı>.github.io/hollandaca/`
3. Telefonlarda bu adres Safari (iPhone) ya da Chrome (Android) ile açılır → **Paylaş → Ana Ekrana Ekle**.
4. **Güncelleme:** kodda değişiklik yapıp GitHub'a gönderilince 1–2 dakikada yayına çıkar. Uygulama açılışta ve uygulamaya her dönüşte yeni sürümü kontrol eder; varsa ekranın ortasında **"Yeni sürüm hazır"** penceresi çıkar. "Daha sonra" denirse her açılışta tekrar gösterilir; ders ortasında çıkmaz. Tek dokunuşla güncellenir. **İlerleme silinmez.**
5. **Yenilikler listesi:** pencerede görünen maddeler `public/changelog.json` dosyasından okunur. Her yayından önce bu dosya güncellenir.

### Tasarım ve görseller
- Renkler: kırık beyazdan buz mavisine geçen zemin (`#FBFCFF` → `#E9F0FC`), butonlar lacivert `#2B59C3` → `#1C3D88` (hap şeklinde), vurgu `#3977F5`, yazılar lacivert `#14264B`. Başlıklar Fraunces (serif), metinler Inter.
- Düzen: ana sayfada fotoğraf kenardan kenara uzanır ve zemine karışır, "Günlük hedef" kartı fotoğrafın altına biner; kelime kartında üstte iç boşluklu görsel alanı vardır.
- Plan ve Ben ekranlarında "Bu hafta" şeridi: pazartesiden pazara çalışılan günler tikli (haftalık hedef 5 gün). Ben ekranında üstte Amsterdam fotoğrafı ve ona binen baş harf.
- **3D emojiler:** kelime, konu ve ders emojileri [Microsoft Fluent Emoji 3D](https://github.com/microsoft/fluentui-emoji) (MIT lisansı) ile gösterilir; böylece iPhone ve Android'de aynı görünür. Dosyalar `public/emoji/<kod>.webp` (160 px, ortalama 4 KB, toplam ~1,4 MB), mevcut liste `src/data/emoji3d.json`. Sette olmayanlar (bayraklar, bazı aile emojileri) telefonun kendi emojisiyle görünür. Yeni kelime eklenince `python -I -X utf8 scripts/fluent_emoji.py` tekrar çalıştırılır; sadece eksik emojileri indirir (eşleştirme Fluent deposundaki `metadata.json` dosyalarının `unicode` alanına göre, önbellek `.fluent-cache/`).
- **Profil resmi:** profil ekranında yuvarlak resme dokununca seçilir: kendi fotoğrafı (ortadan kare kırpılıp 256 px JPEG'e küçültülür, ~5–20 KB, sadece telefonda saklanır, yedek dosyasına dahil) ya da 16 çizim avatar (8 kadın, 8 erkek; `public/avatars/a01–a16.svg`, toplam ~230 KB). Avatarlar [Notionists](https://www.dicebear.com/styles/notionists/) stili (Zoish, CC0 — serbest kullanım), DiceBear ile üretildi. Seçilmezse adın baş harfi görünür.
- Hollanda havası her sayfaya büyük fotoğraf koyarak değil, birkaç doğru noktada (ana sayfa, karşılama, profil, ipucu kartı) verilir.
- Atmosfer fotoğrafları (`public/img/`), [Unsplash Lisansı](https://unsplash.com/license) ile ücretsiz:
  - `hero-home.webp` (değirmen, kanal ve laleler) ve `tulips.webp` (alt lale şeridi): ChatGPT ile üretildi (2026-12-02), mockup'taki sahneye göre.
  - `hero-welcome.webp`: Amsterdam kanal evleri, [Tobias Kordt](https://unsplash.com/photos/white-and-brown-concrete-building-beside-body-of-water-under-blue-sky-during-daytime-2GaBftOdewQ)
  - `canal.webp` (dinleme modu): ağaçlı kanal, [Adrien Olichon](https://unsplash.com/photos/boats-on-canal-in-amsterdam-QRtym77B6xk)
  - `cafe.webp` (konuşma modu, sesi dene): kafe terası, [Phillip Flores](https://unsplash.com/photos/outdoor-cafe-table-with-coffee-and-chairs-v2bG2TG6EL0)

### iPhone için notlar
- Uygulama mutlaka **Safari'den "Ana Ekrana Ekle"** ile kurulmalı. Böylece kayıtlar kalıcı olur ve tam ekran açılır.
- Ayda bir **Profil → Yedekle** yapılması tavsiye edilir.

---

## 8. Geliştirme komutları
```powershell
npm install          # bağımlılıkları kur (ilk sefer)
npm run dev          # geliştirme sunucusu (aynı Wi-Fi'deki telefondan da açılır)
npm run audio        # tüm ses dosyalarını üret / eksikleri tamamla
npm run build        # yayın için derle
```

---

## 9. Yol haritası

- [x] Planlama, teknoloji seçimi, araştırma
- [x] Proje kurulumu (Vite + React + PWA)
- [x] 500 kelime ve 100 cümle + 14 mini ders + 22 ses ayırt etme çifti
- [x] Ses dosyaları: 1817 MP3 (kelimeler kadın+erkek, ayırt etme çiftleri 3 ses)
- [x] Tasarım, günlük plan, ders akışı, yarım kalan dersi devam ettirme
- [x] Alıştırmalar (11 tür), haftalık ve genel denemeler, FSRS, otomatik kayıt
- [x] İstatistik, dinleme modu, konuşma (kaydet & karşılaştır), sözlük, ezber notu
- [x] GitHub Pages yayını: https://mehmetcetin20-dot.github.io/hollandaca/
- [ ] Telefonlara kurulum (Ana Ekrana Ekle)
- [ ] Telefonda gerçek test (özellikle iPhone'da mikrofon ve ses)

### GitHub Pages'e ilk yayın (bir kez yapılır)
1. GitHub'da yeni bir depo aç: adı `hollandaca` (Public).
2. Bu klasörü o depoya gönder (`git push`).
3. Depoda **Settings → Pages → Source: GitHub Actions** seç.
4. `.github/workflows/deploy.yml` otomatik çalışır. 1–2 dk sonra adres: `https://<kullanıcı-adın>.github.io/hollandaca/`
5. Bu adresi iki telefonda açıp **Ana Ekrana Ekle**.

Sonraki her `git push` otomatik yayına çıkar ve telefonlara "Güncelle" bildirimi gelir.

### Sonraki fikirler (v2)
- Kelime listesini 1000'e genişletme (A2 tamamı)
- Inburgering sınav formatında (KNM, okuma, dinleme) deneme sınavları
- Haftalık hatırlatma bildirimi
- Eşler arası küçük yarışma tablosu (isteğe bağlı)
