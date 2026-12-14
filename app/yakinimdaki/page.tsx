import type { Metadata } from 'next';
import { LocateFixed } from 'lucide-react';
import { acikSehirler, listeKategorileri, sehirAdlari } from '@/lib/sehirSayfalari';
import { YAKIN_KATEGORILERI } from '@/lib/yakinimdaki';
import { SITE_URL, DEFAULT_OG_IMAGE, jsonLd } from '@/lib/site';
import { GezintiIzi, EkosistemBolumu } from '@/components/SehirSayfasi';
import SadeCipler from '@/components/SadeCipler';
import YakinimdakiListe from '@/components/yakin/YakinimdakiListe';

/**
 * Yakınımdaki mekânlar (14.12.2026, Akın: "kullanıcılardan konum izni alarak en yakın mekanları gösterelim").
 * Liste tarayıcıda, ziyaretçinin konumuyla oluşur (components/yakin/YakinimdakiListe.tsx); sunucuda yalnızca kategori ve il
 * adları hazırlanır. Sayfa günde bir yenilenir.
 */

export const revalidate = 86400;

const BASLIK = 'Yakınımdaki Restoran ve Kafeler';
const ACIKLAMA =
  "Konumunuza en yakın restoran, kafe ve kahvaltı mekânlarını mesafesiyle görün. Menüsü, rezervasyonu ve Gel-Al siparişi Menuland'de olanlar işaretli.";

export const metadata: Metadata = {
  title: BASLIK,
  description: ACIKLAMA,
  alternates: { canonical: '/yakinimdaki' },
  openGraph: { title: `${BASLIK} | Menuland`, description: ACIKLAMA, url: '/yakinimdaki', images: [DEFAULT_OG_IMAGE] },
};

export default async function Yakinimdaki() {
  const [tumKategoriler, adlar, iller] = await Promise.all([
    listeKategorileri().catch(() => []),
    sehirAdlari(),
    acikSehirler().catch(() => []),
  ]);
  const kategoriler = YAKIN_KATEGORILERI.flatMap((k) => {
    const bulunan = tumKategoriler.find((x) => x.ad === k.ad);
    return bulunan ? [{ id: bulunan.id, ad: k.kisa || k.ad }] : [];
  });
  const buyukIller = [...iller].sort((a, b) => b.isletmeSayisi - a.isletmeSayisi || a.ad.localeCompare(b.ad, 'tr'));

  const sayfaJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Yakınımdaki Mekanlar', item: `${SITE_URL}/yakinimdaki` },
    ],
  };

  return (
    <div className="flex flex-col gap-10 py-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(sayfaJsonLd) }} />
      <GezintiIzi parcalar={[{ ad: 'Ana Sayfa', yol: '/' }, { ad: 'Yakınımdaki Mekanlar' }]} />

      <header className="flex max-w-3xl flex-col gap-3">
        <h1 className="flex items-center gap-2 text-3xl font-black tracking-tight text-zinc-900">
          <LocateFixed className="h-7 w-7 text-[#FF4D00]" aria-hidden="true" /> Yakınımdaki mekânlar
        </h1>
        <p className="text-sm leading-relaxed text-zinc-600">
          {"Konumunuzu paylaşın, Menuland'deki restoran, kafe ve kahvaltı mekânlarını size en yakından başlayarak sıralayalım. " +
            'Bir kategori seçerek yalnızca kahvaltı, kahve ya da akşam yemeği mekânlarını görebilirsiniz.'}
        </p>
      </header>

      <YakinimdakiListe gorunum="sayfa" kategoriler={kategoriler} sehirAdlari={adlar} otomatikBasla />

      <SadeCipler
        baslik="Şehre göre keşfedin"
        aciklama="Konum paylaşmadan da il, ilçe ve kategori sayfalarından arayabilirsiniz."
        cipler={buyukIller.map((s) => ({ ad: s.ad, yol: `/${s.slug}`, sayi: s.isletmeSayisi, uzunAd: `${s.ad} Mekanları` }))}
        ilkGosterilen={12}
      />

      <EkosistemBolumu utm="yakinimdaki" />
    </div>
  );
}
