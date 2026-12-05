import type { Metadata } from 'next';
import Link from 'next/link';
import { tumBlogYazilari, type BlogPostItem } from '@/src/api/blogService';
import { APP_STORE_URL, DEFAULT_OG_IMAGE, GOOGLE_PLAY_URL } from '@/lib/site';
import ReklamAlani from '@/components/ReklamAlani';
import BlogKarusel, { type KaruselYazisi } from '@/components/blog/BlogKarusel';
import YaziKarti, { SiraOgesi, type KartYazisi } from '@/components/blog/YaziKarti';
import YaziSirasi from '@/components/blog/YaziSirasi';
import CizgiliEtiket from '@/components/blog/CizgiliEtiket';
import { BLOG_BOLUMLERI, aylaraGore, bolumBul, gunAy, isoGun, uzunTarih } from '@/lib/blogBolumleri';

// Blog listesi beş dakika önbellekten sunulur (5.12.2026'ya kadar bir saatti). Yönetim panelinde yayımlanan yazı, liste
// bir saatlik kopyadan sunulduğu için yayından sonra bir saate kadar listede görünmüyordu. Süre dolduktan sonraki ilk
// ziyaret eski kopyayı görür ve yenilemeyi başlatır; ondan sonraki ziyaret yeni listeyi görür. İçerik değişmediyse
// yenileme Vercel'de yazma sayılmaz. Bu yüzden sayfada "3 saat önce" gibi göreli zaman, o anki saat ya da rastgele
// sıralama yoktur: aynı yazılar her yenilemede aynı çıktıyı vermelidir.
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Blog ve Lezzet Rehberi',
  alternates: { canonical: '/blog' },
  description:
    'Gastronomi gündemi, şehir şehir lezzet rehberleri, restoran trendleri ve işletmeler için dijital menü rehberleri.',
  openGraph: {
    title: 'Blog ve Lezzet Rehberi | Menuland',
    images: [DEFAULT_OG_IMAGE],
    description: 'Gastronomi gündemi, şehir lezzet rehberleri ve restoran trendleri.',
    type: 'website',
  },
};

/** Karuselde gösterilen en yeni yazı sayısı. */
const KARUSEL_ADEDI = 5;
/** Karuselden sonraki "Son yazılar" ızgarasındaki yazı sayısı. */
const SON_YAZI_ADEDI = 6;
/** Bir bölüm sırasında gösterilen en çok yazı; daha eskileri sayfa sonundaki arşivde. */
const SIRA_UST_SINIRI = 12;
/** "Çok okunanlar" bu kadar en yeni yazının arasından seçilir. */
const COK_OKUNAN_PENCERESI = 10;
/** "Çok okunanlar" listesindeki yazı sayısı. */
const COK_OKUNAN_ADEDI = 5;
/** Okunmuş yazı bundan azsa "Çok okunanlar" listesi gösterilmez. */
const COK_OKUNAN_EN_AZ = 3;

/**
 * Tarihe göre sıralama anahtarı. API tarihi "2026-12-05 15:49:45", sabit yazılar ISO biçiminde ("…T15:49:45.000Z")
 * verir; ikisi aynı biçime getirilip metin olarak karşılaştırılır (Date'e çevirmeden, saat dilimi kaymadan).
 */
function siralamaAnahtari(tarih: string) {
  return (tarih || '').slice(0, 19).replace('T', ' ');
}

function kartYazisi(yazi: BlogPostItem): KartYazisi {
  return {
    slug: yazi.slug,
    title: yazi.title,
    excerpt: yazi.excerpt,
    image: yazi.image,
    category: yazi.category,
    date: yazi.date,
    readTime: yazi.readTime,
  };
}

export default async function BlogPage() {
  const yazilar = (await tumBlogYazilari())
    .slice()
    .sort((a, b) => siralamaAnahtari(b.date).localeCompare(siralamaAnahtari(a.date)));

  // Karusele yalnızca gösterdiği alanlar gider; yazı gövdesi ve sayaçlar tarayıcıya gönderilmez.
  const karuselYazilari: KaruselYazisi[] = yazilar.slice(0, KARUSEL_ADEDI).map((yazi) => ({
    slug: yazi.slug,
    title: yazi.title,
    excerpt: yazi.excerpt,
    image: yazi.image,
    category: yazi.category,
    tarihMetni: uzunTarih(yazi.date),
    tarihIso: isoGun(yazi.date),
    readTime: yazi.readTime,
  }));
  const sonYazilar = yazilar.slice(KARUSEL_ADEDI, KARUSEL_ADEDI + SON_YAZI_ADEDI);

  // Bölüm sıraları bölümün en yeni yazılarını gösterir; karuselde ya da "Son yazılar"da duran yazı da kendi bölümünde
  // yer alır (başlıktaki "Gündem" bağlantısına tıklayan, en yeni gündem yazısını da orada görmeli). Boş bölüm çizilmez.
  const doluBolumler = BLOG_BOLUMLERI.map((bolum) => ({
    ...bolum,
    yazilar: yazilar.filter((yazi) => bolumBul(yazi.category) === bolum.id).slice(0, SIRA_UST_SINIRI),
  })).filter((bolum) => bolum.yazilar.length > 0);
  // Ortadaki reklam ikinci sıradan sonra durur; tek sıra varsa onun ardından.
  const ortaReklamSirasi = Math.min(2, doluBolumler.length) - 1;

  // "Çok okunanlar" en yeni on yazının en çok okunan beşidir. Bütün yazılar arasından seçilseydi sayacı aylardır işleyen
  // eski yazılar listeye hep aynı sırayla yerleşir, yeni yazılar hiç giremezdi. Okunma sayısı sayfada yazılmaz,
  // yalnızca sıralamada kullanılır: sayaç her okumada değiştiği için sayıyı yazmak sayfayı her beş dakikada yeniden
  // yazdırırdı; sıralama ise ancak yazılar yer değiştirince değişir. Eşit sayıda okunan yazılarda yenisi önde kalır
  // (sıralama kararlıdır, liste tarihe göre sıralı gelir).
  const okunanYeniYazilar = yazilar
    .slice(0, COK_OKUNAN_PENCERESI)
    .filter((yazi) => (yazi.view_count || 0) > 0)
    .sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
  const cokOkunanlar =
    okunanYeniYazilar.length >= COK_OKUNAN_EN_AZ ? okunanYeniYazilar.slice(0, COK_OKUNAN_ADEDI) : [];

  const aylar = aylaraGore(yazilar);

  const capalar = [
    ...doluBolumler.map((bolum) => ({ href: `#${bolum.id}`, metin: bolum.baslik })),
    { href: '#butun-yazilar', metin: 'Bütün yazılar' },
  ];

  return (
    <div className="flex flex-col gap-12 pb-6 sm:gap-16">
      {/* Başlık */}
      <header className="flex flex-col gap-5 border-b border-zinc-200 pb-6">
        <CizgiliEtiket>Menuland blog</CizgiliEtiket>
        <h1 className="max-w-4xl text-4xl font-black leading-[1.05] tracking-tight text-[#1C1917] sm:text-5xl lg:text-6xl">
          Lezzet ve gastronomi gündemi
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg">
          Yeme içme dünyasından haberleri, şehir şehir lezzet rotalarını ve işletmeler için rehberleri burada
          bulursunuz.
        </p>
        {/* Bölüm bağlantıları geniş ekranda; telefonda bölümler zaten art arda geliyor. Yalnızca yazısı olan
            bölümlerin bağlantısı çıkar. */}
        <nav aria-label="Blog bölümleri" className="hidden pt-2 md:block">
          <ul className="flex flex-wrap gap-x-8 gap-y-2 text-sm font-semibold text-zinc-700">
            {capalar.map((capa) => (
              <li key={capa.href}>
                <a
                  href={capa.href}
                  className="rounded-sm underline-offset-[6px] transition-colors hover:text-[#D63F00] hover:underline hover:decoration-[#FF4D00] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D00]"
                >
                  {capa.metin}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <BlogKarusel yazilar={karuselYazilari} />

      <ReklamAlani yer="blog-liste" yalnizGenisEkran />

      {/* Geniş ekranda iki sütun: solda son yazılar ve bölüm sıraları, sağda yan sütun. Telefonda yan sütun son
          yazılardan sonra gelir (DOM sırası); geniş ekranda ızgarada sağ sütuna yerleştirilir. */}
      <div className="grid grid-cols-1 gap-x-12 gap-y-16 lg:grid-cols-12">
        {sonYazilar.length > 0 && (
          <section aria-labelledby="son-yazilar-baslik" className="flex min-w-0 flex-col gap-6 lg:col-span-8 lg:row-start-1">
            <div className="flex items-end justify-between gap-4 border-b border-zinc-200 pb-4">
              <div className="flex flex-col gap-2">
                <CizgiliEtiket>Yeni yayımlananlar</CizgiliEtiket>
                <h2 id="son-yazilar-baslik" className="text-2xl font-black tracking-tight text-[#1C1917] sm:text-3xl">
                  Son yazılar
                </h2>
              </div>
              <a
                href="#butun-yazilar"
                className="shrink-0 rounded-sm text-sm font-bold text-[#D63F00] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D00]"
              >
                Bütün yazılar
              </a>
            </div>
            <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2">
              {sonYazilar.map((yazi) => (
                <YaziKarti key={yazi.slug} yazi={kartYazisi(yazi)} ozetGoster />
              ))}
            </div>
          </section>
        )}

        <aside
          aria-label="Çok okunanlar ve Menuland uygulaması"
          className="flex min-w-0 flex-col gap-12 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1"
        >
          {cokOkunanlar.length > 0 && (
            <section aria-labelledby="cok-okunanlar-baslik" className="flex flex-col gap-2">
              <div className="flex flex-col gap-2 border-b border-zinc-200 pb-4">
                <CizgiliEtiket>Son yazılardan</CizgiliEtiket>
                <h2 id="cok-okunanlar-baslik" className="text-2xl font-black tracking-tight text-[#1C1917]">
                  Çok okunanlar
                </h2>
              </div>
              <ol className="flex flex-col divide-y divide-zinc-200">
                {cokOkunanlar.map((yazi, i) => (
                  <li key={yazi.slug} className="flex gap-4 py-4">
                    <span aria-hidden="true" className="w-9 shrink-0 text-2xl font-black leading-none tabular-nums text-[#FF4D00]">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <CizgiliEtiket kucuk>{yazi.category}</CizgiliEtiket>
                      <Link
                        href={`/blog/${yazi.slug}`}
                        className="rounded-sm font-bold leading-snug text-[#1C1917] transition-colors line-clamp-3 hover:text-[#D63F00] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D00]"
                      >
                        {yazi.title}
                      </Link>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section aria-labelledby="uygulama-baslik" className="flex flex-col gap-4 rounded-3xl bg-[#FFF4ED] p-6">
            <CizgiliEtiket>Menuland uygulaması</CizgiliEtiket>
            <h2 id="uygulama-baslik" className="text-xl font-black leading-snug tracking-tight text-[#1C1917]">
              Okuduğunuz lezzetler bir dokunuş uzağınızda
            </h2>
            <p className="text-sm leading-relaxed text-zinc-700">
              Uygulamada yakınınızdaki işletmelerin güncel menülerine bakabilirsiniz. Destekleyen işletmelerde
              rezervasyon yapabilir ya da Gel-Al siparişi verebilir, PuanLand&apos;de puan biriktirebilirsiniz.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <a
                href={APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="koyu-mod-muaf inline-block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
              >
                <img
                  src="/images/app-store-badge.svg"
                  alt="Menuland'i App Store'dan indirin"
                  width={135}
                  height={40}
                  loading="lazy"
                  className="h-10 w-auto"
                />
              </a>
              <a
                href={GOOGLE_PLAY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="koyu-mod-muaf inline-block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
              >
                <img
                  src="/images/google-play-badge.svg"
                  alt="Menuland'i Google Play'den indirin"
                  width={135}
                  height={40}
                  loading="lazy"
                  className="h-10 w-auto"
                />
              </a>
            </div>
          </section>

          {/* Yan sütun reklamı yalnızca geniş ekranda ve sütunun en altında durur. Sayfayla birlikte kayar, ekrana
              sabitlenmez: ekranda sabit duran reklam bazı reklam ağlarının kurallarında ayrıca izne bağlı, risk alınmadı. */}
          <ReklamAlani yer="blog-liste-yan" yalnizGenisEkran />
        </aside>

        {doluBolumler.length > 0 && (
          <div className="flex min-w-0 flex-col gap-16 lg:col-span-8 lg:row-start-2">
            {doluBolumler.map((bolum, i) => (
              <div key={bolum.id} className="flex flex-col gap-16">
                <YaziSirasi id={bolum.id} baslik={bolum.baslik} etiket={bolum.etiket}>
                  {bolum.yazilar.map((yazi) => (
                    <SiraOgesi key={yazi.slug}>
                      <YaziKarti yazi={kartYazisi(yazi)} />
                    </SiraOgesi>
                  ))}
                </YaziSirasi>
                {i === ortaReklamSirasi && <ReklamAlani yer="blog-liste-orta" />}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Arşiv: bütün yazılar aylara göre, her satırda tarih ve başlık. Arama motorları ve eski yazıyı arayan okur için
          her yazıya bu sayfadan bir bağlantı gider. */}
      <section id="butun-yazilar" aria-labelledby="butun-yazilar-baslik" className="flex scroll-mt-28 flex-col gap-8">
        <div className="flex flex-col gap-2 border-b border-zinc-200 pb-4">
          <CizgiliEtiket>Arşiv</CizgiliEtiket>
          <h2 id="butun-yazilar-baslik" className="text-2xl font-black tracking-tight text-[#1C1917] sm:text-3xl">
            Bütün yazılar
          </h2>
        </div>
        <div className="flex flex-col gap-10">
          {aylar.map((ay) => (
            <div key={ay.anahtar} className="grid grid-cols-1 gap-3 md:grid-cols-12 md:gap-8">
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#AD3300] md:col-span-3 md:pt-3">
                {ay.baslik}
              </h3>
              <ul className="flex flex-col divide-y divide-zinc-200 md:col-span-9">
                {ay.yazilar.map((yazi) => (
                  <li key={yazi.slug} className="flex items-baseline gap-4 py-3">
                    <time dateTime={isoGun(yazi.date)} className="w-14 shrink-0 text-xs tabular-nums text-zinc-500">
                      {gunAy(yazi.date)}
                    </time>
                    <Link
                      href={`/blog/${yazi.slug}`}
                      // Arşiv bütün yazıları listeler ve yazı sayısı her gün artıyor. Next.js ekranda görünen her
                      // bağlantının sayfasını ve kapak görselini önceden indirir; uzun listeyi kaydıran okur onlarca
                      // yazıyı boşuna indirmesin diye arşiv satırlarında ön yükleme kapalıdır.
                      prefetch={false}
                      className="min-w-0 rounded-sm font-semibold leading-snug text-[#1C1917] transition-colors hover:text-[#D63F00] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D00]"
                    >
                      {yazi.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <ReklamAlani yer="blog-liste-alt" />
    </div>
  );
}
