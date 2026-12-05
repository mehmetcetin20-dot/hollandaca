// Podcast: her mini derse bir bölüm. Türkçe sohbet (iki sunucu), Hollandaca örnekler, 5–10 dk.
// Ses uygulamada çalmaz; bölümler Spotify'da yayınlanır. Bir bölüm yayınlanınca `url` ve `minutes` doldurulur,
// program yayına girince PODCAST_URL doldurulur. `url` boş olan bölümler uygulamada "Yakında" görünür.

/** Spotify'daki programın linki (takip et düğmesi) */
export const PODCAST_URL = ''

export interface Episode {
  n: number
  /** Bağlı mini ders (bkz. data/lessons.ts); bölüm o dersin gününde "Yeni" olur */
  lesson: string
  title: string
  summary: string
  minutes?: number
  url?: string
  /** Test için uygulamanın içinden çalınan ses (public/ altında). Spotify'a geçince kaldırılabilir. */
  audio?: string
}

export const episodes: Episode[] = [
  { n: 1, lesson: 'l1', title: 'man mı, maan mı? Kısa ve uzun sesliler', summary: 'Tek harf kısa, çift harf uzun: bu küçük fark kelimenin anlamını değiştiriyor. Bol örnekle kulak alıştırması.' },
  { n: 2, lesson: 'l2', title: 'G, CH ve SCH: boğaz sesi', summary: 'Hollandacanın en meşhur sesi. Türkçedeki hangi sese benzediğini ve ağzını nasıl tutacağını adım adım anlatıyoruz.' },
  { n: 3, lesson: 'l3', title: 'UI, IJ, EU, OE, OU', summary: 'Türkçede olmayan çift sesliler. Her birini benzer kelimelerle karşılaştırıp kulağına yerleştiriyoruz.' },
  { n: 4, lesson: 'l4', title: 'ik ben, ik heb: olmak ve sahip olmak', summary: 'Zamirler ve en sık iki fiil: zijn ve hebben. Kendini tanıtırken kuracağın ilk cümleler.' },
  { n: 5, lesson: 'l5', title: 'ik werk, jij werkt: fiil çekimi', summary: 'Fiil kişiye göre nasıl değişir? Ev, iş ve market örnekleriyle şimdiki zaman.' },
  { n: 6, lesson: 'l6', title: 'de mi, het mi?', summary: 'Hollandacanın iki "the"si. Ezberlemeden tahmin etmeni sağlayan ipuçları ve sık kelimeler.', minutes: 5, audio: 'podcast/06-de-het.mp3' },
  { n: 7, lesson: 'l7', title: 'Fiil hep ikinci sırada', summary: 'Vandaag werk ik: cümle başka kelimeyle başlayınca neden fiil öne geçer? Türkçeyle karşılaştırmalı.' },
  { n: 8, lesson: 'l8', title: 'niet mi, geen mi?', summary: 'İki farklı "değil". Hangisini ne zaman kullanacağını tek bir soruyla çözüyoruz.' },
  { n: 9, lesson: 'l9', title: 'Soru sormak: wie, wat, waar', summary: 'Soru kelimeleri ve evet-hayır soruları. Belediyede, doktorda, markette işine yarayacak sorular.' },
  { n: 10, lesson: 'l10', title: 'Saat kaç? Dikkat: half!', summary: 'half drie neden 2:30? Saat söyleme ve randevu almanın püf noktaları.' },
  { n: 11, lesson: 'l11', title: 'Ayrılabilen fiiller', summary: 'opbellen, meenemen: fiilin bir parçası neden cümlenin sonuna kaçar? Günlük örneklerle.' },
  { n: 12, lesson: 'l12', title: 'Geçmiş zaman: ik heb gewerkt', summary: 'Perfectum: hebben mi zijn mi, ge- nereden geliyor? Dün ne yaptığını anlatmayı öğreniyoruz.' },
  { n: 13, lesson: 'l13', title: 'u mu, je mi? Kibarlık', summary: 'Kime "u", kime "je" denir? İş yerinde, komşuyla ve resmi yerlerde doğru hitap.' },
  { n: 14, lesson: 'l14', title: 'Gelecek zaman ve yardımcı fiiller', summary: 'gaan, willen, kunnen, moeten: plan yapmak, istemek ve rica etmek için en kullanışlı fiiller.' },
]
