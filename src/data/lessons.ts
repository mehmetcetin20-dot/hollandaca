// Mini dersler: telaffuz + temel gramer. Her ders belirli bir güne bağlanır (bkz. plan.ts).
// Örneklerdeki Hollandaca metinler ses dosyası olarak üretilir (scripts/generate_audio.py).

export type LessonBlock =
  | { t: 'p'; text: string }
  | { t: 'tip'; text: string }
  | { t: 'ex'; nl: string; tr: string; say?: string }
  | { t: 'table'; rows: string[][] }

export interface Lesson {
  id: string
  emoji: string
  title: string
  kind: 'telaffuz' | 'gramer'
  blocks: LessonBlock[]
  video: string // YouTube arama sorgusu
}

export const lessons: Lesson[] = [
  {
    id: 'l1',
    emoji: '🅰️',
    title: 'Sesli harfler: kısa ve uzun',
    kind: 'telaffuz',
    video: 'Dutch vowels pronunciation a aa e ee o oo',
    blocks: [
      { t: 'p', text: 'Hollandacada sesli harf tek yazılırsa KISA, çift yazılırsa UZUN okunur. Bu fark anlamı değiştirir!' },
      { t: 'table', rows: [['Yazım', 'Ses', 'Örnek'], ['a', 'kısa a', 'man (adam)'], ['aa', 'uzun aa', 'maan (ay)'], ['o', 'kısa o', 'bot (kemik)'], ['oo', 'uzun oo', 'boot (tekne)'], ['e', 'kısa e', 'pen (kalem)'], ['ee', 'ey', 'peen (havuç)']] },
      { t: 'ex', nl: 'man', tr: 'adam', say: 'man' },
      { t: 'ex', nl: 'maan', tr: 'ay', say: 'maan' },
      { t: 'ex', nl: 'boot', tr: 'tekne', say: 'boot' },
      { t: 'tip', text: 'Kural: Hece açık biterse tek harf de uzun okunur: "ma-ken" → maa-kı.' },
    ],
  },
  {
    id: 'l2',
    emoji: '🗣️',
    title: 'G, CH ve SCH: boğaz sesi',
    kind: 'telaffuz',
    video: 'Dutch G sound pronunciation tutorial',
    blocks: [
      { t: 'p', text: 'Hollandacanın en meşhur sesi: g ve ch aynı okunur. Boğazın arkasından hırıltılı bir "h" sesidir (Arapçadaki خ gibi). Uygulamada büyük H ile gösteriyoruz.' },
      { t: 'ex', nl: 'goed', tr: 'iyi', say: 'Hut' },
      { t: 'ex', nl: 'graag', tr: 'memnuniyetle', say: 'HraaH' },
      { t: 'ex', nl: 'acht', tr: 'sekiz', say: 'aHt' },
      { t: 'p', text: 'SCH = s + boğaz H\'si. Türkçedeki "ş" DEĞİLDİR!' },
      { t: 'ex', nl: 'school', tr: 'okul', say: 'sHool' },
      { t: 'p', text: 'W, dudaklar hafifçe yaklaşarak yumuşak bir "v" gibi okunur. J her zaman "y" okunur.' },
      { t: 'ex', nl: 'wat', tr: 'ne', say: 'vat' },
      { t: 'ex', nl: 'ja', tr: 'evet', say: 'yaa' },
      { t: 'tip', text: 'Güneyde (Brabant, Limburg) g daha yumuşaktır. Biz standart Hollanda telaffuzunu öğreniyoruz.' },
    ],
  },
  {
    id: 'l3',
    emoji: '🏠',
    title: 'UI, IJ/EI, EU, OE, OU',
    kind: 'telaffuz',
    video: 'Dutch diphthongs ui ij eu ou pronunciation',
    blocks: [
      { t: 'p', text: 'Türkçede olmayan birleşik sesler. Bunları doğru söylemek aksanını çok iyileştirir.' },
      { t: 'table', rows: [['Yazım', 'Yaklaşık', 'Örnek'], ['ui', 'öy', 'huis → höys'], ['ij / ei', 'ey (ağzı biraz aç)', 'mijn → meyn'], ['eu', 'ö (uzun)', 'deur → dör'], ['oe', 'u', 'boek → buk'], ['ou / au', 'au', 'oud → aut'], ['uu', 'ü (uzun)', 'duur → düür'], ['ie', 'i (uzun)', 'bier → biir']] },
      { t: 'ex', nl: 'huis', tr: 'ev', say: 'höys' },
      { t: 'ex', nl: 'mijn', tr: 'benim', say: 'meyn' },
      { t: 'ex', nl: 'deur', tr: 'kapı', say: 'dör' },
      { t: 'ex', nl: 'boek', tr: 'kitap', say: 'buk' },
      { t: 'tip', text: '"Ses ayırt et" alıştırmasında bu sesleri kulağınla da ayırt etmeyi çalışacaksın: huis / hoes, beuk / boek.' },
    ],
  },
  {
    id: 'l4',
    emoji: '👤',
    title: 'Zamirler + zijn (olmak) ve hebben (sahip olmak)',
    kind: 'gramer',
    video: 'Dutch zijn hebben conjugation beginners',
    blocks: [
      { t: 'table', rows: [['', 'zijn', 'hebben'], ['ik', 'ben', 'heb'], ['jij / je', 'bent', 'hebt'], ['u', 'bent', 'hebt / heeft'], ['hij / zij / het', 'is', 'heeft'], ['wij / we', 'zijn', 'hebben'], ['jullie', 'zijn', 'hebben'], ['zij / ze', 'zijn', 'hebben']] },
      { t: 'ex', nl: 'Ik ben moe.', tr: 'Yorgunum.' },
      { t: 'ex', nl: 'Zij heeft een auto.', tr: 'Onun arabası var.' },
      { t: 'ex', nl: 'Wij zijn thuis.', tr: 'Biz evdeyiz.' },
      { t: 'tip', text: 'Yaş söylerken "olmak" kullanılır: Ik ben dertig (jaar). Açlık ise "sahip olmak" ile söylenir: Ik heb honger.' },
    ],
  },
  {
    id: 'l5',
    emoji: '⚙️',
    title: 'Fiil çekimi: şimdiki zaman',
    kind: 'gramer',
    video: 'Dutch present tense verb conjugation',
    blocks: [
      { t: 'p', text: 'Mastardan -en at → kök. ik: kök, jij/hij: kök + t, çoğullar: mastar.' },
      { t: 'table', rows: [['werken', ''], ['ik', 'werk'], ['jij / u / hij / zij', 'werkt'], ['wij / jullie / zij', 'werken']] },
      { t: 'ex', nl: 'Ik werk in Utrecht.', tr: 'Utrecht\'te çalışıyorum.' },
      { t: 'ex', nl: 'Hij werkt veel.', tr: 'O çok çalışıyor.' },
      { t: 'tip', text: 'Soruda jij fiilden sonra gelirse -t düşer: Jij werkt → Werk jij?' },
      { t: 'tip', text: 'Uzun ses korunur: maken → ik maak (iki a). Çift ünsüz teke iner: zeggen → ik zeg.' },
    ],
  },
  {
    id: 'l6',
    emoji: '🔤',
    title: 'de mi het mi?',
    kind: 'gramer',
    video: 'Dutch de or het articles rules',
    blocks: [
      { t: 'p', text: 'Kelimelerin yaklaşık 2/3\'ü "de" alır. "het" alanları ezberlemek gerekir, ama bazı kurallar çok yardımcı olur:' },
      { t: 'table', rows: [['Kural', 'Artikel'], ['Tüm çoğullar', 'de (de huizen)'], ['Küçültme -je, -tje', 'het (het meisje)'], ['Mastar isim olunca', 'het (het eten)'], ['Diller', 'het (het Nederlands)'], ['-ment, -um, -isme', 'het (het moment)'], ['İnsanlar, meslekler', 'genelde de']] },
      { t: 'ex', nl: 'het huis — de huizen', tr: 'ev — evler' },
      { t: 'ex', nl: 'het meisje', tr: 'kız' },
      { t: 'tip', text: 'Her ismi artikeliyle birlikte ezberle: "huis" değil, "het huis". de/het oyunu bu yüzden var.' },
      { t: 'tip', text: '"een" (bir) her ikisiyle de kullanılır: een huis, een man.' },
    ],
  },
  {
    id: 'l7',
    emoji: '2️⃣',
    title: 'Kelime sırası: fiil 2. sırada (V2)',
    kind: 'gramer',
    video: 'Dutch word order V2 rule inversion',
    blocks: [
      { t: 'p', text: 'Hollandacanın altın kuralı: Ana cümlede çekimli fiil HER ZAMAN 2. sıradadır. Cümle zamanla ya da yerle başlarsa özne fiilden sonra gelir.' },
      { t: 'ex', nl: 'Ik ga morgen naar Amsterdam.', tr: 'Yarın Amsterdam\'a gidiyorum.' },
      { t: 'ex', nl: 'Morgen ga ik naar Amsterdam.', tr: 'Yarın Amsterdam\'a gidiyorum. (fiil yine 2.)' },
      { t: 'ex', nl: 'Vandaag werk ik thuis.', tr: 'Bugün evden çalışıyorum.' },
      { t: 'tip', text: 'Türkçede fiil sondadır; Hollandacada 2. sıradadır. İkinci fiil (mastar) ise en sona gider: Ik wil morgen koffie drinken.' },
    ],
  },
  {
    id: 'l8',
    emoji: '🚫',
    title: 'Olumsuzluk: niet mi geen mi?',
    kind: 'gramer',
    video: 'Dutch niet vs geen negation',
    blocks: [
      { t: 'p', text: '"geen" = een\'li ya da artikelsiz İSİMLERİ olumsuz yapar. "niet" = geri kalan her şeyi (fiil, sıfat, de/het\'li isim).' },
      { t: 'ex', nl: 'Ik heb geen auto.', tr: 'Arabam yok.' },
      { t: 'ex', nl: 'Ik heb geen tijd.', tr: 'Vaktim yok.' },
      { t: 'ex', nl: 'Ik werk niet.', tr: 'Çalışmıyorum.' },
      { t: 'ex', nl: 'Het is niet duur.', tr: 'Pahalı değil.' },
      { t: 'tip', text: 'Kısa yol: Cümlede "een" varsa veya artikelsiz bir isim varsa → geen.' },
    ],
  },
  {
    id: 'l9',
    emoji: '❓',
    title: 'Soru sormak',
    kind: 'gramer',
    video: 'Dutch questions word order beginners',
    blocks: [
      { t: 'p', text: 'Evet/hayır sorusu: fiil başa gelir. Soru kelimeli soru: soru kelimesi + fiil + özne.' },
      { t: 'ex', nl: 'Spreekt u Turks?', tr: 'Türkçe konuşuyor musunuz?' },
      { t: 'ex', nl: 'Woon je in Den Haag?', tr: 'Lahey\'de mi oturuyorsun?' },
      { t: 'ex', nl: 'Waar woon je?', tr: 'Nerede oturuyorsun?' },
      { t: 'ex', nl: 'Wat kost dat?', tr: 'O ne kadar?' },
      { t: 'tip', text: 'Kibar istek için: Mag ik ...? (… alabilir miyim?) ve Kunt u ...? (… yapabilir misiniz?)' },
    ],
  },
  {
    id: 'l10',
    emoji: '🕝',
    title: 'Saat söyleme (dikkat: half!)',
    kind: 'gramer',
    video: 'telling time in Dutch half kwart',
    blocks: [
      { t: 'p', text: 'En çok karıştırılan nokta: "half drie" 3:30 DEĞİL, 2:30\'dur (üçe yarım var).' },
      { t: 'table', rows: [['Saat', 'Hollandaca'], ['8:00', 'acht uur'], ['8:15', 'kwart over acht'], ['8:30', 'half negen'], ['8:45', 'kwart voor negen'], ['8:10', 'tien over acht'], ['8:20', 'tien voor half negen']] },
      { t: 'ex', nl: 'Het is half negen.', tr: 'Saat sekiz buçuk.' },
      { t: 'ex', nl: 'Het is kwart over acht.', tr: 'Saat sekizi çeyrek geçiyor.' },
      { t: 'tip', text: 'Randevularda çok önemli! Emin değilsen sor: "Bedoelt u 8 uur 30?"' },
    ],
  },
  {
    id: 'l11',
    emoji: '✂️',
    title: 'Ayrılabilen fiiller',
    kind: 'gramer',
    video: 'Dutch separable verbs scheidbare werkwoorden',
    blocks: [
      { t: 'p', text: 'Bazı fiillerin başındaki parça (op-, in-, uit-, aan-, mee-) cümlede ayrılıp EN SONA gider.' },
      { t: 'ex', nl: 'opstaan → Ik sta om zeven uur op.', tr: 'kalkmak → Saat yedide kalkarım.' },
      { t: 'ex', nl: 'invullen → Ik vul het formulier in.', tr: 'doldurmak → Formu dolduruyorum.' },
      { t: 'ex', nl: 'uitstappen → Ik stap hier uit.', tr: 'inmek → Burada iniyorum.' },
      { t: 'tip', text: 'Mastar kalırsa ayrılmaz: Ik wil hier uitstappen.' },
    ],
  },
  {
    id: 'l12',
    emoji: '⏮️',
    title: 'Geçmiş zaman (perfectum)',
    kind: 'gramer',
    video: 'Dutch perfect tense perfectum hebben zijn ge',
    blocks: [
      { t: 'p', text: 'Günlük konuşmada geçmiş için en çok perfectum kullanılır: hebben/zijn + ge-…-t/d (sonda).' },
      { t: 'ex', nl: 'Ik heb gewerkt.', tr: 'Çalıştım.' },
      { t: 'ex', nl: 'Ik heb brood gekocht.', tr: 'Ekmek aldım.' },
      { t: 'ex', nl: 'Ik ben naar huis gegaan.', tr: 'Eve gittim.' },
      { t: 'tip', text: 'Hareket ve değişim fiilleri (gaan, komen, worden, blijven) "zijn" ile kullanılır.' },
      { t: 'tip', text: '-t mi -d mi? Kök son harfi "\'t kofschip" (t, k, f, s, ch, p) içindeyse -t: gewerkt; değilse -d: gewoond.' },
    ],
  },
  {
    id: 'l13',
    emoji: '🎩',
    title: 'Kibarlık: u mu je mi?',
    kind: 'gramer',
    video: 'Dutch formal informal u je jij',
    blocks: [
      { t: 'p', text: 'Hollandalılar oldukça samimidir; iş yerinde bile çoğu zaman "je" kullanılır. Resmi dairelerde, yaşlılarla ve doktorda "u" kullanmak güvenlidir.' },
      { t: 'table', rows: [['Samimi', 'Resmi'], ['Hoe heet je?', 'Hoe heet u?'], ['Dank je wel', 'Dank u wel'], ['Alsjeblieft', 'Alstublieft'], ['Kun je ...?', 'Kunt u ...?']] },
      { t: 'tip', text: 'Karşı taraf "zeg maar je" (bana "je" de) derse, samimi konuşabilirsin.' },
      { t: 'ex', nl: 'Zeg maar je.', tr: 'Bana "sen" diyebilirsin.' },
    ],
  },
  {
    id: 'l14',
    emoji: '🔮',
    title: 'Gelecek zaman ve yardımcı fiiller',
    kind: 'gramer',
    video: 'Dutch future tense gaan modal verbs willen kunnen moeten',
    blocks: [
      { t: 'p', text: 'Gelecek için en kolay yol: gaan + mastar. willen / kunnen / moeten / mogen ile de mastar EN SONA gider.' },
      { t: 'ex', nl: 'Ik ga morgen koken.', tr: 'Yarın yemek yapacağım.' },
      { t: 'ex', nl: 'Ik wil Nederlands leren.', tr: 'Hollandaca öğrenmek istiyorum.' },
      { t: 'ex', nl: 'Je moet hier wachten.', tr: 'Burada beklemen gerekiyor.' },
      { t: 'ex', nl: 'Mag ik hier zitten?', tr: 'Buraya oturabilir miyim?' },
    ],
  },
]

/** Ses ayırt etme (HVPT) çiftleri: [kelime A, anlamı, kelime B, anlamı, ses etiketi] */
export const minimalPairs: [string, string, string, string, string][] = [
  ['man', 'adam', 'maan', 'ay', 'a / aa'],
  ['tak', 'dal', 'taak', 'görev', 'a / aa'],
  ['bot', 'kemik', 'boot', 'tekne', 'o / oo'],
  ['pot', 'kavanoz', 'poot', 'pati', 'o / oo'],
  ['pen', 'kalem', 'peen', 'havuç', 'e / ee'],
  ['huis', 'ev', 'hoes', 'kılıf', 'ui / oe'],
  ['muis', 'fare', 'moes', 'püre', 'ui / oe'],
  ['beuk', 'kayın ağacı', 'boek', 'kitap', 'eu / oe'],
  ['reis', 'yolculuk', 'ruis', 'cızırtı', 'ei / ui'],
  ['bout', 'cıvata', 'buit', 'ganimet', 'ou / ui'],
  ['lip', 'dudak', 'liep', 'yürüdü', 'i / ie'],
  ['muur', 'duvar', 'mier', 'karınca', 'uu / ie'],
  ['vuur', 'ateş', 'vier', 'dört', 'uu / ie'],
  ['mus', 'serçe', 'moes', 'püre', 'u / oe'],
  ['goud', 'altın', 'koud', 'soğuk', 'g / k'],
  ['gras', 'çim', 'kras', 'çizik', 'g / k'],
  ['geel', 'sarı', 'heel', 'bütün', 'g / h'],
  ['gaat', 'gidiyor', 'haat', 'nefret', 'g / h'],
  ['wat', 'ne', 'vat', 'fıçı', 'w / v'],
  ['wee', 'acı', 'vee', 'sığır', 'w / v'],
  ['bijt', 'ısırıyor', 'beet', 'ısırık', 'ij / ee'],
  ['mijn', 'benim', 'meen', 'kastediyorum', 'ij / ee'],
]
