import { getBusinesses, getBusinessListingCategories } from '@/src/api/businessService';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { preconnect } from 'react-dom';
import { Search, ArrowUpRight, LocateFixed } from 'lucide-react';
import type { Metadata } from 'next';
import { getCategoryUrl } from '../lib/utils';
import { sonBlogYazilari } from '@/lib/anaSayfaBlog';
import { SITE_URL, APP_STORE_URL, GOOGLE_PLAY_URL, KURUMSAL_URL, INSTAGRAM_URL, jsonLd } from '@/lib/site';
import { tumSehirler, bulunmaEki } from '@/lib/sehirSayfalari';
import {
  anaSayfaIsletmeleri,
  kategorileriSec,
  dizindekiSehirler,
  HIZLI_KATEGORI_ADLARI,
  DIZIN_KATEGORI_ADLARI,
  KARUSEL_ADEDI,
  SIRA_ADEDI,
  type AnaSayfaHamIsletmesi,
  SIK_ARANAN_LISTELER,
} from '@/lib/anaSayfa';
import SadeCipler from '@/components/SadeCipler';
import ReklamAlani from '@/components/ReklamAlani';
import CizgiliEtiket from '@/components/blog/CizgiliEtiket';
import YaziKarti from '@/components/blog/YaziKarti';
import YaziSirasi from '@/components/blog/YaziSirasi';
import BolumBasligi from '@/components/anaSayfa/BolumBasligi';
import IsletmeKarti, { IsletmeSiraOgesi } from '@/components/anaSayfa/IsletmeKarti';
import OneCikanlarKaruseli from '@/components/anaSayfa/OneCikanlarKaruseli';
import Telefonlar from '@/components/anaSayfa/Telefonlar';
import UygulamaBandi from '@/components/anaSayfa/UygulamaBandi';
import IsletmelerIcin from '@/components/anaSayfa/IsletmelerIcin';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

// Kuruluş ve web sitesi bilgisi: Google ve yapay zekâ modelleri Menuland'i tek bir marka olarak tanısın.
const anaSayfaJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#kurulus`,
      name: 'Menuland',
      url: SITE_URL,
      logo: `${SITE_URL}/images/menuland-600x200.png`,
      email: 'info@menuland.net',
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+90-850-840-13-02',
        contactType: 'customer support',
        areaServed: 'TR',
        availableLanguage: 'Turkish',
      },
      // Instagram hesabı 6.12.2026'da eklendi: yapay zekâ modelleri ve arama motorları hesabı markayla eşleştirsin.
      sameAs: [INSTAGRAM_URL, APP_STORE_URL, GOOGLE_PLAY_URL, KURUMSAL_URL],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#site`,
      name: 'Menuland',
      url: SITE_URL,
      inLanguage: 'tr-TR',
      publisher: { '@id': `${SITE_URL}/#kurulus` },
    },
  ],
};

/**
 * Ana sayfa (5.12.2026'da blogla aynı dergi düzenine geçti).
 *
 * Bölümler: başlık ve arama, öne çıkan mekanlar karuseli, kategori dizini, yeni eklenen mekanlar, uygulama bandı,
 * şehir dizini, blogdan son yazılar ve işletmeler için davet. Kutu, hap biçimli etiket ve gölgeli beyaz kart yerine
 * büyük başlıklar, çizgili küçük etiketler, ince ayırıcı çizgiler ve açık şeftali zemin kullanılır.
 *
 * Sayfa konum çerezlerini okuduğu için her istekte çizilir. İstek sayısı eskisiyle aynıdır (kategoriler, işletmeler,
 * il listesi, blog); il listesi ve blog yazıları önbellekten gelir. İşletme isteği hafif liste yanıtını kullanır.
 */
export default async function Home() {
  // İşletme görselleri API sunucusundan gelir; tarayıcı bağlantıyı HTML okunurken açmaya başlasın.
  preconnect('https://api.service.menuland.net');

  const cookieStore = await cookies();
  const cityId = cookieStore.get('selectedCityId')?.value || null;
  const districtId = cookieStore.get('selectedDistrictId')?.value || null;
  const cityName = cookieStore.get('selectedCityName')?.value || null;
  const districtName = cookieStore.get('selectedDistrictName')?.value || null;

  // page: 1 olmadan API limit'i yok sayıyor ve bütün işletmeleri döndürüyordu (23.11.2026). Karusel ve sıra aynı
  // istekten çıkar; öne çıkan işletmeler karusele girdiği için sıraya yetecek kadar fazlası istenir.
  const businessParams: Parameters<typeof getBusinesses>[0] = {
    limit: KARUSEL_ADEDI + SIRA_ADEDI + 2,
    page: 1,
    alanlar: 'liste',
  };
  if (cityId) businessParams.city_id = cityId;
  if (districtId) businessParams.district_id = districtId;

  const [categories, hamIsletmeler, iller, blogYazilari] = await Promise.all([
    getBusinessListingCategories().catch(() => []),
    getBusinesses(businessParams).catch(() => []),
    tumSehirler().catch(() => []),
    sonBlogYazilari(4),
  ]);

  const { karusel, sira } = anaSayfaIsletmeleri(hamIsletmeler as AnaSayfaHamIsletmesi[], iller);
  const hizliKategoriler = kategorileriSec(categories, HIZLI_KATEGORI_ADLARI);
  const dizinKategorileri = kategorileriSec(categories, DIZIN_KATEGORI_ADLARI);
  const sehirler = dizindekiSehirler(iller);
  const acikIlSluglari = new Set(iller.filter((s) => s.acik).map((s) => s.slug));
  const sikArananlar = SIK_ARANAN_LISTELER.filter((l) => acikIlSluglari.has(l.yol.split('/')[1]));
  const yerAdi = districtName || cityName;
  const isletmeYok = karusel.length === 0 && sira.length === 0;

  return (
    <div className="flex flex-col gap-14 pb-6 sm:gap-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(anaSayfaJsonLd) }} />

      {/* Başlık: solda arama, sağda (telefonda altta) öne çıkan mekanlar karuseli */}
      <section
        aria-labelledby="ana-baslik"
        className="relative isolate grid items-center gap-10 overflow-x-clip lg:grid-cols-12 lg:gap-12 lg:pt-4"
      >
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-6">
          <CizgiliEtiket>{yerAdi ? `${districtName ? `${districtName}, ` : ''}${cityName || ''}` : 'Türkiye genelinde güncel menüler'}</CizgiliEtiket>
          {/* Satırlar elle bölünür (6.12.2026). Yazı tipi geç inince başlık önce yedek yazı tipiyle 3 satır, sonra asıl
              yazı tipiyle 4 satır oluyor (1024 pikselde 4'ten 5'e) ve altındaki içerik yaklaşık 42 piksel kayıyordu.
              Telefonda ve geniş ekranda 4 satır, arada 3 satır; her satır iki yazı tipinde de tek satıra sığar. 360
              pikselden dar ekranda ve 1024–1150 piksel arasında yazı biraz küçülür ki en uzun satır da sığsın. */}
          <h1
            id="ana-baslik"
            className="text-[2.6rem] font-black leading-[1.02] tracking-tight text-[#1C1917] text-balance max-[360px]:text-[2.3rem] sm:text-6xl lg:text-[length:clamp(3.4rem,calc(6.4vw_-_8px),4.1rem)]"
          >
            Aradığınız <br className="sm:hidden lg:inline" />
            lezzetin <br className="hidden sm:inline lg:hidden" />
            <span className="text-[#FF4D00]">
              en <br className="sm:hidden lg:inline" />
              güncel menüsü
            </span>{' '}
            <br />
            Menuland&apos;de
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg">
            {yerAdi ? (
              <>
                <span className="font-semibold text-[#1C1917]">{districtName ? `${districtName}, ` : ''}{cityName}</span>{' '}
                bölgesindeki işletmeleri görüyorsunuz. Konumu sayfanın üstündeki konum düğmesinden değiştirebilirsiniz.
              </>
            ) : (
              <>
                Türkiye genelindeki restoran ve kafeleri keşfedin, güncel menülerine ve fiyatlarına bakın. Destekleyen
                işletmelerde rezervasyon yapın ya da Gel-Al siparişi verin.
              </>
            )}
          </p>

          <form
            role="search"
            action="/all-businesses"
            method="GET"
            className="flex w-full max-w-xl items-center gap-2 rounded-full border border-zinc-300 bg-white p-1.5 pl-5 shadow-[0_18px_40px_-24px_rgba(173,51,0,0.45)] transition-colors focus-within:border-[#FF4D00]"
          >
            <Search className="h-5 w-5 shrink-0 text-zinc-400" aria-hidden="true" />
            <label htmlFor="ana-arama" className="sr-only">
              Restoran, kafe ya da lezzet arayın
            </label>
            <input
              id="ana-arama"
              type="search"
              name="search"
              enterKeyHint="search"
              placeholder="Restoran, kafe ya da lezzet arayın"
              className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-[#1C1917] outline-none placeholder:text-zinc-400 [&::-webkit-search-cancel-button]:hidden"
            />
            <button
              type="submit"
              className="shrink-0 rounded-full bg-[#D63F00] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#AD3300] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
            >
              Ara
            </button>
          </form>

          {/* Konum izniyle en yakın mekânlar (14.12.2026); izin /yakinimdaki sayfasında düğmeye basınca istenir. */}
          <Link
            href="/yakinimdaki"
            className="inline-flex w-fit items-center gap-2 rounded-sm text-sm font-bold text-[#D63F00] transition-colors hover:text-[#AD3300] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D00]"
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" /> Yakınımdaki mekânları göster
          </Link>

          {hizliKategoriler.length > 0 && (
            <nav aria-label="Kategoriler" className="flex flex-wrap items-baseline gap-x-3 gap-y-2 text-sm">
              <span className="font-semibold text-zinc-500">Kategoriler:</span>
              <ul className="flex flex-wrap gap-x-4 gap-y-2">
                {hizliKategoriler.map((kategori) => (
                  <li key={kategori.id}>
                    <Link
                      href={getCategoryUrl(kategori)}
                      className="rounded-sm font-semibold text-[#1C1917] underline decoration-[#FDCEAC] decoration-2 underline-offset-[5px] transition-colors hover:text-[#D63F00] hover:decoration-[#FF4D00] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF4D00]"
                    >
                      {kategori.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>

        <div className="relative min-w-0 lg:col-span-6">
          {/* Karuselin arkasındaki yumuşak şeftali ışık. Bulanıklık süzgeci yerine kenara doğru saydamlaşan radyal
              degrade: kenarı kesilse de çizgi bırakmaz, çizimi de daha ucuzdur. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-10 -top-10 bottom-10 -z-10 bg-[radial-gradient(closest-side,rgba(253,206,172,0.6),rgba(253,206,172,0))]"
          />
          {karusel.length > 0 ? (
            <OneCikanlarKaruseli isletmeler={karusel} />
          ) : (
            <div className="relative h-[380px] overflow-hidden sm:h-[460px]">
              <Telefonlar />
            </div>
          )}
        </div>
      </section>

      {/* Kategori dizini: kutusuz, ince çizgili liste */}
      {dizinKategorileri.length > 0 && (
        <section aria-labelledby="kategoriler-baslik" className="flex flex-col gap-2">
          <BolumBasligi
            id="kategoriler-baslik"
            etiket="Ne yemek istersiniz?"
            baslik="Kategoriler"
            baglanti={{ href: '/all-categories', metin: 'Bütün kategoriler' }}
          />
          <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-10">
            {dizinKategorileri.map((kategori) => (
              <li key={kategori.id} className="border-b border-zinc-200">
                <Link
                  href={getCategoryUrl(kategori)}
                  className="group flex items-center justify-between gap-3 rounded-sm py-4 text-base font-bold text-[#1C1917] transition-colors hover:text-[#D63F00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00] sm:text-lg"
                >
                  <span className="min-w-0 truncate">{kategori.name}</span>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#D63F00] motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Google'da en çok aranan il × kategori listeleri (14.12.2026, lib/anaSayfa.ts) */}
      {sikArananlar.length > 0 && (
        <SadeCipler baslik="Sık aranan listeler" cipler={sikArananlar} ilkGosterilen={8} />
      )}

      {/* Yeni eklenen mekanlar (öne çıkanlar karuselde) */}
      {isletmeYok ? (
        <section aria-labelledby="mekanlar-baslik" className="flex flex-col gap-5">
          <BolumBasligi
            id="mekanlar-baslik"
            baslik={yerAdi ? `${yerAdi}${bulunmaEki(yerAdi)}ki mekanlar` : 'Mekanlar'}
            baglanti={{ href: '/all-businesses', metin: 'Bütün mekanlar' }}
          />
          <p className="max-w-2xl text-base leading-relaxed text-zinc-600">
            Seçtiğiniz konumda henüz işletme bulunmuyor. Sayfanın üstündeki konum düğmesinden başka bir konum
            seçebilirsiniz.
          </p>
        </section>
      ) : (
        sira.length > 0 && (
          <YaziSirasi
            id="yeni-mekanlar"
            etiket="Keşfedin"
            baslik={yerAdi ? `${yerAdi}${bulunmaEki(yerAdi)} yeni eklenen mekanlar` : 'Yeni eklenen mekanlar'}
            ogeAdi="mekanlar"
            baglanti={{ href: '/all-businesses', metin: 'Bütün mekanlar' }}
          >
            {sira.map((isletme) => (
              <IsletmeSiraOgesi key={isletme.id}>
                <IsletmeKarti isletme={isletme} />
              </IsletmeSiraOgesi>
            ))}
          </YaziSirasi>
        )
      )}

      {/* Reklam: iki içerik bölümünün arasında; arama kutusuna ve kategori bağlantılarına yakın değil. */}
      <ReklamAlani yer="ana-sayfa-orta" />

      <UygulamaBandi />

      {/* Şehir dizini: en çok işletmesi olan açık iller; bütün iller /sehirler sayfasında */}
      {sehirler.length > 0 && (
        <section aria-labelledby="sehirler-baslik" className="flex flex-col gap-2">
          <BolumBasligi
            id="sehirler-baslik"
            etiket="Şehir şehir Menuland"
            baslik="Şehirler"
            baglanti={{ href: '/sehirler', metin: 'Bütün şehirler' }}
          />
          <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-10">
            {sehirler.map((sehir) => (
              <li key={sehir.id} className="border-b border-zinc-200">
                <Link
                  href={`/${sehir.slug}`}
                  className="group flex items-center justify-between gap-3 rounded-sm py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
                >
                  {/* Telefonda "mekanları" adın altına iner; dar sütunda ad kesilmesin. */}
                  <span className="min-w-0 break-words">
                    <span className="text-lg font-black tracking-tight text-[#1C1917] transition-colors group-hover:text-[#D63F00] sm:text-xl">
                      {sehir.ad}
                    </span>{' '}
                    <span className="block text-xs font-medium text-zinc-500 sm:inline sm:text-sm">mekanları</span>
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#D63F00] motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Blogdan son yazılar: blog sayfasındaki kartlarla aynı */}
      {blogYazilari.length > 0 && (
        <section aria-labelledby="blog-baslik" className="flex flex-col gap-6">
          <BolumBasligi
            id="blog-baslik"
            etiket="Menuland blog"
            baslik="Lezzet ve şehir rehberi"
            baglanti={{ href: '/blog', metin: 'Bütün yazılar' }}
          />
          {/* Telefonda yana kaydırılan sıra (bir sonraki kartın ucu görünür), geniş ekranda dört sütun. */}
          <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
            {blogYazilari.map((yazi) => (
              <div key={yazi.slug} className="w-[78%] shrink-0 snap-start sm:w-auto">
                <YaziKarti yazi={yazi} />
              </div>
            ))}
          </div>
        </section>
      )}

      <IsletmelerIcin />

      <ReklamAlani yer="ana-sayfa-alt" />
    </div>
  );
}
