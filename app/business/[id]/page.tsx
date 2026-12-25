import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cache } from 'react';
import { preconnect } from 'react-dom';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowUpRight,
  CalendarCheck,
  ExternalLink,
  Navigation,
  Phone,
  ShoppingBag,
  Star,
  UtensilsCrossed,
} from 'lucide-react';
import { webPublicClient } from '../../../lib/api';
import { fetchMenuMode, fetchFixedMenu } from '@/src/api/menuService';
import ReservationSection from '../../../components/ReservationSection';
import { disMenu, disMenuSayfasi } from '@/lib/disMenu';
import { extractIdFromSlug, getBusinessUrl } from '../../../lib/utils';
import {
  SITE_URL,
  DEFAULT_OG_IMAGE,
  KURUMSAL_URL,
  APP_STORE_ID,
  APP_STORE_URL,
  GOOGLE_PLAY_URL,
  jsonLd,
  kisalt,
  whatsappBaglantisi,
} from '@/lib/site';
import { GezintiIzi } from '@/components/SehirSayfasi';
import ReklamAlani from '@/components/ReklamAlani';
import YorumBolumu from '@/components/YorumBolumu';
import { yorumlariDuzenle } from '@/lib/yorumlar';
import { isletmeninSayfalari } from '@/lib/sehirSayfalari';
import { isletmeKaydiniGetir } from '@/lib/isletmeKaydi';
import { sayfadaOlanlar, isletmeBasligi, isletmeAciklamasi, calismaSaatleri, saatOzeti, mesafeMetni } from '@/lib/isletmeBilgisi';
import {
  fiyatMetni,
  gunlukMenu,
  ilkFotografinKopyasi,
  instagramHesabi,
  kampanyalar as kampanyalariDuzenle,
  kisaTanitim,
  olanaklar as olanaklariDuzenle,
  sabitMenu,
  telefonBaglantisi,
  telefonMetni,
  webSitesi,
  yolTarifiAdresi,
  yorumOzeti,
} from '@/lib/isletmeSayfasi';
import CizgiliEtiket from '@/components/blog/CizgiliEtiket';
import BolumBasligi from '@/components/anaSayfa/BolumBasligi';
import SonraYuklenenGorsel from '@/components/anaSayfa/SonraYuklenenGorsel';
import IsletmeGalerisi from '@/components/isletme/IsletmeGalerisi';
import { AcikDurumu, HaftalikSaatler, type CalismaGunuOzet } from '@/components/isletme/CalismaSaatleri';
import { tumGunAcik } from '@/lib/calismaSaati';
import MenuAraclari from '@/components/isletme/MenuAraclari';
import { SabitMenuListesi, GunlukMenuListesi, MenuBetiksizGorunum } from '@/components/isletme/MenuListesi';
import PaylasDugmesi from '@/components/isletme/PaylasDugmesi';
import GoruntulenmeSayaci from '@/components/isletme/GoruntulenmeSayaci';

interface PageProps {
  params: Promise<{ id: string }>;
}

/** API yanıtlarındaki kayıtlar (alanları tek tek doğrulanarak okunur). */
type HamKayit = Record<string, unknown>;

function kayitListesi(veri: unknown): HamKayit[] {
  const liste = Array.isArray(veri) ? veri : Array.isArray((veri as HamKayit | null)?.data) ? ((veri as HamKayit).data as unknown[]) : [];
  return liste.filter((x): x is HamKayit => typeof x === 'object' && x !== null);
}

function kategoriAdlariniAl(kategoriler: unknown): string[] {
  return kayitListesi(kategoriler)
    .map((k) => (typeof k.name === 'string' ? k.name.trim() : ''))
    .filter(Boolean);
}

// Sayfa her ziyarette sunucuda baştan çizilmez: ilk istekte hazırlanır, bir gün önbellekten sunulur, süre dolunca
// arka planda tazelenir. İşletme panelde ya da yönetim panelinde kaydedilince API /api/isletme-yenile ucunu çağırır ve
// sayfa bir sonraki ziyarette güncel bilgiyle yeniden hazırlanır (etiket: lib/isletmeKaydi.ts). Panelden geçmeyen
// değişiklikler (ör. veritabanında elle yapılan düzeltmeler) en geç bir gün içinde görünür. Derlemede hiçbir işletme
// sayfası üretilmez (generateStaticParams boş); her sayfa ilk istendiğinde hazırlanır.
export const revalidate = 86400;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

// generateMetadata ve sayfa aynı istekte aynı veriyi kullanır; API'ye her kayıt için bir kez gidilir. Kural ve önbellek
// etiketi lib/isletmeKaydi.ts içinde: bilinmeyen işletme "yok" sayılır, API hatası sayfayı "bulunamadı" diye önbelleğe yazmaz.
const getBusinessData = cache(async (id: string) => isletmeKaydiniGetir(id));

const getMenuMode = cache(async (id: number, slug: string) => {
  try {
    return await fetchMenuMode(id, slug);
  } catch {
    return null;
  }
});

const getFixedMenu = cache(async (id: number, slug: string) => {
  try {
    return await fetchFixedMenu(id, slug);
  } catch {
    return null;
  }
});

/** İl ve ilçe adları (başlık, açıklama ve yapılandırılmış veri için); bulunamazsa boş döner. */
const getPlaceNames = cache(async (cityId?: number | string | null, districtId?: number | string | null) => {
  let il = '';
  let ilce = '';
  try {
    if (cityId) {
      const sehirler = await webPublicClient.get('/cities');
      il = String(kayitListesi(sehirler.data).find((s) => Number(s.id) === Number(cityId))?.name || '');
      if (districtId) {
        const ilceler = await webPublicClient.get('/districts', { params: { city_id: cityId } });
        ilce = String(kayitListesi(ilceler.data).find((d) => Number(d.id) === Number(districtId))?.name || '');
      }
    }
  } catch {
    // Ad bulunamazsa başlık yalnızca işletme adıyla kurulur.
  }
  return { il, ilce };
});

/** İşletmenin Menuland'de gösterilen bir menüsü var mı (günlük menüde ürün ya da sabit menüde kategori)? */
async function menuVarMi(business: { id: number; slug: string }): Promise<boolean> {
  const mod = await getMenuMode(business.id, business.slug);
  if (mod?.menu_mode === 'daily') return Array.isArray(mod.today_items) && mod.today_items.length > 0;
  if (mod?.menu_mode === 'fixed') {
    const sabit = await getFixedMenu(business.id, business.slug);
    return Array.isArray(sabit?.data?.categories) && sabit.data.categories.length > 0;
  }
  return false;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id: urlParam } = await params;
  const business = await getBusinessData(extractIdFromSlug(urlParam));
  if (!business?.name) {
    return { title: 'İşletme Bulunamadı', robots: { index: false, follow: true } };
  }
  // Pasif (listeden kaldırılmış) işletmenin sayfası açılmaya devam eder ama dizinden çıkar (16.11.2026).
  const pasif = business.is_active !== undefined && business.is_active !== null && Number(business.is_active) === 0;
  const [{ il, ilce }, menuVar] = await Promise.all([
    getPlaceNames(business.city_id, business.district_id),
    menuVarMi(business),
  ]);
  const yer = [ilce, il].filter(Boolean).join(', ');
  // Başlık ve açıklama yalnızca sayfada gerçekten olanı söyler (24.11.2026): menüsü olmayan işletmede menü,
  // adresi olmayan işletmede adres vaat edilmez. Sayfa yine dizinde kalır.
  const olanlar = sayfadaOlanlar(business, menuVar);
  const title = isletmeBasligi(business.name, yer, olanlar);
  const kategoriler = kategoriAdlariniAl(business.categories).slice(0, 3).join(', ');
  const description = kisalt(isletmeAciklamasi(business.name, yer, kategoriler, olanlar), 158);
  const url = getBusinessUrl(business);
  const gorsel = business.image_url_1 || business.image_url_medium || business.image_url;
  return {
    title,
    description,
    alternates: { canonical: url },
    ...(pasif ? { robots: { index: false, follow: true } } : {}),
    // Safari'nin uygulama şeridindeki "Aç" düğmesi aynı işletmeyi uygulamada açar (8.12.2026). Bağlantı sayısal
    // biçimdedir, çünkü uygulama yalnızca /business/<numara> biçimini tanıyor (mobil app/_layout.tsx).
    itunes: { appId: APP_STORE_ID, appArgument: `${SITE_URL}/business/${business.id}` },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      siteName: 'Menuland',
      locale: 'tr_TR',
      images: gorsel ? [{ url: gorsel, alt: business.name }] : [DEFAULT_OG_IMAGE],
    },
  };
}

const SCHEMA_GUN_NO: Record<string, number> = {
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
  Sunday: 7,
};
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** "2026-12-05" → "5 Aralık"; okunamazsa null. */
function gunAy(tarih: unknown): string | null {
  const eslesme = typeof tarih === 'string' ? /^(\d{4})-(\d{2})-(\d{2})/.exec(tarih) : null;
  if (!eslesme) return null;
  const ay = Number(eslesme[2]);
  const gun = Number(eslesme[3]);
  return ay >= 1 && ay <= 12 && gun >= 1 && gun <= 31 ? `${gun} ${AYLAR[ay - 1]}` : null;
}

const anaDugme =
  'inline-flex items-center justify-center gap-2 rounded-full bg-[#D63F00] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#AD3300] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]';
// Telefonda simge üstte, yazı altta; geniş ekranda çerçeveli düğme.
const eylemDugmesi =
  'group flex w-full min-w-0 flex-col items-center gap-1.5 rounded-sm text-xs font-bold text-[#1C1917] transition-colors hover:text-[#D63F00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00] lg:w-auto lg:flex-row lg:gap-2 lg:rounded-full lg:border lg:border-zinc-300 lg:bg-white lg:px-4 lg:py-2.5 lg:text-sm lg:hover:border-[#D63F00]';
const eylemSimgesi =
  'flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF4ED] text-[#D63F00] transition-colors group-hover:bg-[#FDCEAC] lg:h-auto lg:w-auto lg:bg-transparent lg:group-hover:bg-transparent [&>svg]:h-5 [&>svg]:w-5 lg:[&>svg]:h-4 lg:[&>svg]:w-4';

/** Bilgiler bölümündeki başlıklı parça (çalışma saatleri, adres, iletişim…). */
function BilgiParcasi({ baslik, children, id }: { baslik: string; children: ReactNode; id?: string }) {
  return (
    <div id={id} className="flex scroll-mt-24 flex-col gap-2 border-t border-zinc-200 pt-4">
      <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-500">{baslik}</h3>
      {children}
    </div>
  );
}

export default async function BusinessDetail({ params }: PageProps) {
  const { id: urlParam } = await params;
  const id = extractIdFromSlug(urlParam);

  // Tüm bilgileri paralel olarak çek
  const [businessData, commentsRes, campaignsRes] = await Promise.all([
    getBusinessData(id),
    webPublicClient.get(`/comments/${id}`).catch(() => ({ data: [] })),
    webPublicClient.get(`/businesses/${id}/campaigns`).catch(() => ({ data: [] })),
  ]);

  if (!businessData) {
    notFound();
  }

  const business = businessData;
  const yorumlar = yorumlariDuzenle(commentsRes.data);
  const kampanyalar = kampanyalariDuzenle(campaignsRes.data);

  // Menü verilerini çek
  let menuMode: 'daily' | 'fixed' | 'none' = 'none';
  let dailyMenuData: { today_items?: unknown[]; today_date?: string } | null = null;
  let fixedMenuData: { categories?: unknown[] } | null = null;

  try {
    const modeRes = await getMenuMode(business.id, business.slug);
    menuMode = modeRes?.menu_mode || 'none';

    if (menuMode === 'daily') {
      dailyMenuData = modeRes;
    } else if (menuMode === 'fixed') {
      const fixedRes = await getFixedMenu(business.id, business.slug);
      fixedMenuData = fixedRes?.data ?? null;
    }
  } catch (e) {
    console.log('Menü yüklenirken hata oluştu:', e);
  }

  const businessImages = [
    business.image_url_1,
    business.image_url_2,
    business.image_url_3,
    business.image_url_4,
    business.image_url_5,
    business.image_url_6,
    business.image_url_7,
    business.image_url_8,
    business.image_url_9,
    business.image_url_10,
  ].filter((adres): adres is string => typeof adres === 'string' && /^https?:\/\//i.test(adres));

  if (businessImages.length === 0) {
    const yedek = business.image_url_medium || business.image_url;
    if (typeof yedek === 'string' && /^https?:\/\//i.test(yedek)) businessImages.push(yedek);
  }
  const ilkKopya = businessImages[0] === business.image_url_1 ? ilkFotografinKopyasi(business) : null;
  if (businessImages[0]) {
    // İlk fotoğraf sayfanın en büyük öğesi: tarayıcı görsel sunucusuyla bağlantıyı HTML okunurken açsın.
    try {
      preconnect(new URL(businessImages[0]).origin);
    } catch {
      // Adres okunamazsa ön bağlantı kurulmaz; fotoğraf yine iner.
    }
  }

  const [{ il, ilce }, bulunduguSayfalar] = await Promise.all([
    getPlaceNames(business.city_id, business.district_id),
    isletmeninSayfalari(business),
  ]);
  const isletmeYolu = getBusinessUrl(business);
  const sayfaUrl = `${SITE_URL}${isletmeYolu}`;
  // Gezinti izi: şehir ve ilçe sayfası varsa Ana Sayfa > Ordu > Altınordu > İşletme; yoksa eskisi gibi Tüm Mekanlar.
  const izParcalari: Array<{ ad: string; url: string }> = [{ ad: 'Ana Sayfa', url: `${SITE_URL}/` }];
  if (bulunduguSayfalar.sehir) {
    izParcalari.push({ ad: bulunduguSayfalar.sehir.ad, url: `${SITE_URL}${bulunduguSayfalar.sehir.yol}` });
    if (bulunduguSayfalar.ilce) {
      izParcalari.push({ ad: bulunduguSayfalar.ilce.ad, url: `${SITE_URL}${bulunduguSayfalar.ilce.yol}` });
    }
  } else {
    izParcalari.push({ ad: 'Tüm Mekanlar', url: `${SITE_URL}/all-businesses` });
  }
  izParcalari.push({ ad: business.name, url: sayfaUrl });

  const menuKategorileri = menuMode === 'fixed' ? sabitMenu(fixedMenuData) : [];
  const gunlukUrunler = menuMode === 'daily' ? gunlukMenu(dailyMenuData) : [];
  // Menü var sayılır: günlük menüde bugün ürün ya da sabit menüde kategori. (Başlık ve açıklama menuVarMi ile aynı kuralı
  // kullanır; kategori var ama hepsi kapalıysa menü bölümü "menü yok" yazar.)
  const menuVar =
    (menuMode === 'daily' && Array.isArray(dailyMenuData?.today_items) && dailyMenuData.today_items.length > 0) ||
    (menuMode === 'fixed' && Array.isArray(fixedMenuData?.categories) && fixedMenuData.categories.length > 0);
  const menuGosterilir = menuKategorileri.length > 0 || gunlukUrunler.length > 0;
  const urunSayisi = menuKategorileri.reduce((toplam, k) => toplam + k.urunler.length, 0);
  // Menuland'de menüsü olmayan işletmenin kendi menü bağlantısı (varsa yönlendirme sayfasıyla gösterilir)
  const disMenuBilgisi = menuVar ? null : disMenu(business.menu_url);
  // Reklam (Yandex, 26.11.2026) yalnızca Menuland menüsü olmayan, aktif işletmenin sayfasında. Menüsü Menuland'de
  // olan işletmeler müşterimizdir; sayfalarında rakip bir işletmenin reklamı çıkmasın.
  const pasif = business.is_active !== undefined && business.is_active !== null && Number(business.is_active) === 0;
  const reklamUygun = !menuVar && !pasif;
  // Sokak adresi 16.11.2026 göçüyle gelen "adres" alanında; eski kayıtlarda "address" de olabilir.
  const adres: string | null = String(business.adres || business.address || '').trim() || null;
  const enlem = Number(business.latitude);
  const boylam = Number(business.longitude);
  const konumVar = Number.isFinite(enlem) && Number.isFinite(boylam) && enlem !== 0 && boylam !== 0;
  const yolTarifi = konumVar ? yolTarifiAdresi(enlem, boylam) : null;
  const yer = [ilce, il].filter(Boolean).join(', ');
  // Çalışma saatleri (kayıtta varsa) ve aranabilir telefon bağlantısı (24.11.2026)
  const saatler = calismaSaatleri(business.working_hours);
  const saatOzetleri: CalismaGunuOzet[] = saatler.map((s) => ({
    no: SCHEMA_GUN_NO[s.schemaGun] || 1,
    ad: s.gun,
    metin: tumGunAcik(s.acilis, s.kapanis) ? '24 saat açık' : s.metin,
    acilis: s.acilis,
    kapanis: s.kapanis,
  }));
  const telBaglanti = telefonBaglantisi(business.phone);
  const instagram = instagramHesabi(business.instagram_url);
  const site = webSitesi(business.website);
  const olanakGruplari = olanaklariDuzenle(business.attributes);
  const rezervasyon =
    business.accepts_reservations === 1 || business.accepts_reservations === '1' || business.accepts_reservations === true;
  const gelAl = business.has_takeaway === 1 || business.has_takeaway === '1' || business.has_takeaway === true;
  const gelAlHazirlik = Number(business.takeaway_prep_time);
  const gelAlEnAz = fiyatMetni(business.takeaway_min_amount);
  const gelAlNotu = String(business.takeaway_note || '').trim();
  const yorum = yorumOzeti(yorumlar);
  const tanitim = String(business.description || '').trim();
  const tanitimBasi = kisaTanitim(tanitim);
  // Kısa tanıtım üstte tam görünür; uzunsa üstte başı, "Hakkında" bölümünde tamamı.
  const tanitimUzun = tanitimBasi !== null && tanitimBasi !== tanitim.replace(/\s+/g, ' ');
  const kategoriAdlari = kategoriAdlariniAl(business.categories);
  const ustEtiket = [String(business.category_text || '').trim() || kategoriAdlari[0], yer].filter(Boolean).join(' · ');
  const gunlukMenuTarihi = menuMode === 'daily' ? gunAy(dailyMenuData?.today_date) : null;

  const isletmeJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'FoodEstablishment',
        '@id': `${sayfaUrl}#isletme`,
        name: business.name,
        url: sayfaUrl,
        description: business.description || undefined,
        image: businessImages.length > 0 ? businessImages : undefined,
        telephone: business.phone || undefined,
        // Sokak adresi kayıtta yoksa da il ve ilçe yazılır (6.12.2026). Google işletme bilgisinde adresi zorunlu
        // sayıyor; önceden adressiz kayıtlarda (ör. yalnızca konumu olan işletmeler) adres alanı hiç çıkmıyordu.
        address:
          adres || ilce || il
            ? {
                '@type': 'PostalAddress',
                streetAddress: adres || undefined,
                addressLocality: ilce || undefined,
                addressRegion: il || undefined,
                addressCountry: 'TR',
              }
            : undefined,
        geo: konumVar ? { '@type': 'GeoCoordinates', latitude: enlem, longitude: boylam } : undefined,
        // priceRange bilerek yazılmaz (5.12.2026): kayıtlardaki price_range neredeyse hep aynı varsayılan değer.
        // Menü başka sitedeyse o adres yazılır (6.12.2026); başlıkta "Menü" geçen sayfa menünün yerini de söyler.
        hasMenu: menuGosterilir ? `${sayfaUrl}#menu` : disMenuBilgisi?.adres,
        openingHoursSpecification: saatler.some((s) => s.acilis)
          ? saatler
              .filter((s) => s.acilis && s.kapanis)
              .map((s) => ({
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: `https://schema.org/${s.schemaGun}`,
                opens: s.acilis,
                closes: s.kapanis,
              }))
          : undefined,
        sameAs: business.instagram_url ? [business.instagram_url] : undefined,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: izParcalari.map((p, sira) => ({
          '@type': 'ListItem',
          position: sira + 1,
          name: p.ad,
          item: p.url,
        })),
      },
    ],
  };

  // Üstteki işlemler: ziyaretçinin bu sayfaya en sık geldiği işler (menü, arama, yol tarifi, rezervasyon).
  const menuEylemi: { href: string; etiket: string; dis: 'link' | 'a' | 'ic' } | null = menuGosterilir
    ? { href: '#menu', etiket: 'Menüyü gör', dis: 'ic' }
    : disMenuBilgisi
      ? disMenuBilgisi.menuland
        ? { href: disMenuBilgisi.adres, etiket: 'Menüyü görüntüle', dis: 'a' }
        : { href: disMenuSayfasi(isletmeYolu), etiket: 'Menüyü görüntüle', dis: 'link' }
      : null;
  const eylemler: Array<{ href: string; etiket: string; simge: ReactNode; yeniSekme?: boolean }> = [
    ...(telBaglanti ? [{ href: telBaglanti, etiket: 'Ara', simge: <Phone aria-hidden="true" /> }] : []),
    ...(yolTarifi ? [{ href: yolTarifi, etiket: 'Yol tarifi', simge: <Navigation aria-hidden="true" />, yeniSekme: true }] : []),
    ...(rezervasyon ? [{ href: '#rezervasyon', etiket: 'Rezervasyon', simge: <CalendarCheck aria-hidden="true" /> }] : []),
    ...(gelAl ? [{ href: '#gel-al', etiket: 'Gel-Al', simge: <ShoppingBag aria-hidden="true" /> }] : []),
  ];

  const sorular: Array<{ soru: string; cevap: ReactNode }> = [
    {
      soru: `${business.name} nerede?`,
      cevap: (
        <>
          {`Konum: ${yer || 'kayıtta yok'}.`}
          {adres ? ` Adres: ${adres}.` : ''}
          {yolTarifi ? ' Yol tarifi için sayfanın üstündeki “Yol tarifi” düğmesine dokunun.' : ''}
        </>
      ),
    },
    ...(telBaglanti
      ? [
          {
            soru: `${business.name} telefon numarası nedir?`,
            cevap: (
              <>
                {'Telefon: '}
                <a href={telBaglanti} className="font-semibold text-[#D63F00] hover:underline">
                  {telefonMetni(business.phone)}
                </a>
                .
              </>
            ),
          },
        ]
      : []),
    {
      soru: `${business.name} menüsü var mı?`,
      cevap: menuGosterilir
        ? 'Evet. Menüsü ve fiyatları bu sayfada, “Menü ve fiyatlar” bölümünde.'
        : disMenuBilgisi
          ? `Menüsü ${disMenuBilgisi.alanAdi} adresinde yayınlanıyor; bu sayfadaki “Menüyü görüntüle” düğmesiyle açabilirsiniz.`
          : "Menüsü henüz Menuland'e eklenmedi.",
    },
    ...(saatler.length > 0 ? [{ soru: `${business.name} çalışma saatleri nedir?`, cevap: `${saatOzeti(saatler)}.` }] : []),
    ...(rezervasyon
      ? [
          {
            soru: `${business.name} rezervasyon alıyor mu?`,
            cevap: 'Evet. Bu sayfadan ya da Menuland uygulamasından rezervasyon talebi gönderebilirsiniz.',
          },
        ]
      : []),
    ...(gelAl
      ? [
          {
            soru: `${business.name} Gel-Al siparişi alıyor mu?`,
            cevap: 'Evet. Gel-Al siparişini Menuland uygulamasından verebilirsiniz.',
          },
        ]
      : []),
  ];

  const sahiplenmeMesaji = disMenuBilgisi
    ? `Merhaba, ${business.name} (#${business.id}) işletmesinin sahibiyim. Menümü Menuland'e taşımak istiyorum.`
    : `Merhaba, ${business.name} (#${business.id}) işletmesinin sahibiyim. Menümü Menuland'e eklemek istiyorum.`;

  const iletisimVar = Boolean(telBaglanti || instagram || site);

  return (
    <div className="flex flex-col gap-12 pb-6 sm:gap-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(isletmeJsonLd) }} />

      {/* Künye: ad, açık-kapalı durumu, puan, kısa tanıtım ve en sık kullanılan işlemler; yanında (telefonda üstünde)
          fotoğraflar. */}
      <section aria-labelledby="isletme-adi" className="flex flex-col gap-5">
        <GezintiIzi
          parcalar={[
            { ad: 'Ana Sayfa', yol: '/' },
            ...(bulunduguSayfalar.sehir
              ? [
                  { ad: bulunduguSayfalar.sehir.ad, yol: bulunduguSayfalar.sehir.yol },
                  ...(bulunduguSayfalar.ilce ? [{ ad: bulunduguSayfalar.ilce.ad, yol: bulunduguSayfalar.ilce.yol }] : []),
                ]
              : [{ ad: 'Tüm Mekanlar', yol: '/all-businesses' }]),
            { ad: business.name },
          ]}
        />

        <div className="grid gap-6 lg:grid-cols-12 lg:items-center lg:gap-12">
          {businessImages.length > 0 && (
            <div className="min-w-0 lg:order-2 lg:col-span-7">
              <IsletmeGalerisi ad={business.name} gorseller={businessImages} ilkKopya={ilkKopya} />
            </div>
          )}

          <div className={`flex min-w-0 flex-col gap-4 ${businessImages.length > 0 ? 'lg:order-1 lg:col-span-5' : 'lg:col-span-8'}`}>
            {ustEtiket && <CizgiliEtiket>{ustEtiket}</CizgiliEtiket>}
            <h1
              id="isletme-adi"
              className="text-[2.35rem] font-black leading-[1.04] tracking-tight text-[#1C1917] text-balance sm:text-5xl lg:text-[3.4rem]"
            >
              {business.name}
            </h1>

            <div className="flex flex-col gap-1.5">
              {saatOzetleri.length > 0 && <AcikDurumu gunler={saatOzetleri} />}
              <a
                href="#yorumlar"
                className="inline-flex w-fit items-center gap-1.5 rounded-sm text-sm text-zinc-600 transition-colors hover:text-[#D63F00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
              >
                {yorum ? (
                  <>
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                    <span className="font-bold text-[#1C1917]">{yorum.ortalama}</span>
                    <span>· {yorum.sayi} yorum</span>
                  </>
                ) : (
                  <span className="underline decoration-[#FDCEAC] decoration-2 underline-offset-4">Henüz yorum yok, ilk yorumu siz yazın</span>
                )}
              </a>
            </div>

            {tanitimBasi && (
              <p className="max-w-xl text-base leading-relaxed text-zinc-600">
                {tanitimBasi}{' '}
                {tanitimUzun && (
                  <a href="#hakkinda" className="whitespace-nowrap font-bold text-[#D63F00] hover:underline">
                    Devamını okuyun
                  </a>
                )}
              </p>
            )}

            <div className="flex flex-col gap-4 pt-1 lg:flex-row lg:flex-wrap lg:items-center lg:gap-2">
              {menuEylemi &&
                (menuEylemi.dis === 'link' ? (
                  <Link href={menuEylemi.href} rel="nofollow" prefetch={false} className={anaDugme}>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" /> {menuEylemi.etiket}
                  </Link>
                ) : (
                  <a href={menuEylemi.href} className={anaDugme}>
                    {menuEylemi.dis === 'a' ? (
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                    )}{' '}
                    {menuEylemi.etiket}
                  </a>
                ))}
              <ul className="flex gap-2 lg:flex-wrap">
                {eylemler.map((e) => (
                  <li key={e.etiket} className="flex min-w-0 flex-1 lg:flex-none">
                    <a
                      href={e.href}
                      className={eylemDugmesi}
                      {...(e.yeniSekme ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      <span className={eylemSimgesi}>{e.simge}</span>
                      <span className="max-w-full truncate">{e.etiket}</span>
                    </a>
                  </li>
                ))}
                <li className="flex min-w-0 flex-1 lg:flex-none">
                  <PaylasDugmesi ad={business.name} className={eylemDugmesi} simgeSinifi={eylemSimgesi} />
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-12 lg:grid-cols-12 lg:gap-x-12 lg:gap-y-14">
        {/* Menü (telefonda künyenin hemen altında) */}
        <div className="flex min-w-0 flex-col gap-12 lg:col-span-8">
          <section id="menu" aria-labelledby="menu-baslik" className="flex scroll-mt-24 flex-col gap-5">
            <BolumBasligi id="menu-baslik" etiket={menuMode === 'daily' && menuGosterilir ? 'Günlük menü' : 'Menü'} baslik="Menü ve fiyatlar" />

            {menuKategorileri.length > 0 && (
              <>
                <p className="-mt-1 text-sm text-zinc-500">
                  {menuKategorileri.length} kategori · {urunSayisi} ürün
                </p>
                <MenuBetiksizGorunum />
                <MenuAraclari
                  listeId="menu-listesi"
                  kategoriler={menuKategorileri.map((k) => ({ id: k.id, ad: k.ad, sayi: k.urunler.length }))}
                  toplamUrun={urunSayisi}
                  aramaAcik={urunSayisi >= 12}
                >
                  <SabitMenuListesi id="menu-listesi" kategoriler={menuKategorileri} />
                </MenuAraclari>
              </>
            )}

            {gunlukUrunler.length > 0 && (
              <>
                <p className="-mt-1 text-sm text-zinc-500">
                  {gunlukMenuTarihi ? `${gunlukMenuTarihi} tarihli günlük menü` : 'Günlük menü'} · {gunlukUrunler.length} ürün
                </p>
                <MenuBetiksizGorunum />
                <MenuAraclari listeId="menu-listesi" kategoriler={[]} toplamUrun={gunlukUrunler.length} aramaAcik={gunlukUrunler.length >= 12}>
                  <GunlukMenuListesi id="menu-listesi" urunler={gunlukUrunler} />
                </MenuAraclari>
              </>
            )}

            {!menuGosterilir && (
              <div className="flex flex-col gap-4">
                {disMenuBilgisi ? (
                  <p className="max-w-2xl text-base leading-relaxed text-zinc-600">
                    {business.name} menüsünü kendi bağlantısında yayınlıyor. Menü{' '}
                    <span className="font-semibold text-[#1C1917]">{disMenuBilgisi.alanAdi}</span> adresinde açılır; üstteki
                    “Menüyü görüntüle” düğmesini kullanabilirsiniz.
                  </p>
                ) : (
                  <p className="max-w-2xl text-base leading-relaxed text-zinc-600">
                    Bu işletmenin menüsü henüz Menuland&apos;e eklenmedi.
                    {telBaglanti ? ' Menüyü ve fiyatları sormak için işletmeyi arayabilirsiniz.' : ''}
                  </p>
                )}
                {/* Sahiplenme çağrısı (16.11.2026): mesajda işletmenin adı ve numarası gider; Akın elle doğrular. */}
                <p className="text-sm text-zinc-500">
                  Bu işletme sizin mi?{' '}
                  <a
                    href={whatsappBaglantisi(sahiplenmeMesaji, 'WEB-SAHIPLEN')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#D63F00] hover:underline"
                  >
                    {disMenuBilgisi ? "Menünüzü Menuland'e taşıyalım" : 'Menünüzü ücretsiz ekleyelim'}
                  </a>
                  {' · '}
                  <a
                    href={`${KURUMSAL_URL}/?utm_source=menuland.net&utm_medium=isletme-sayfasi`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-zinc-600 hover:text-[#D63F00] hover:underline"
                  >
                    İşletmeler için Menuland
                  </a>
                </p>
              </div>
            )}
          </section>

          {kampanyalar.length > 0 && (
            <section aria-labelledby="kampanya-baslik" className="flex flex-col gap-5">
              <BolumBasligi id="kampanya-baslik" etiket="Fırsatlar" baslik="Kampanyalar" />
              <ul className="grid gap-x-8 sm:grid-cols-2">
                {kampanyalar.map((k) => (
                  <li key={k.id} className="flex items-center gap-4 border-b border-zinc-200 py-4">
                    {k.gorsel && (
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#FFF4ED]">
                        <SonraYuklenenGorsel src={k.gorsel} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      </div>
                    )}
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="font-bold text-[#1C1917]">{k.ad}</p>
                      <p className="text-sm">
                        {k.eskiFiyat && <span className="mr-2 text-zinc-400 line-through">{k.eskiFiyat}</span>}
                        {k.yeniFiyat && <span className="font-black tabular-nums text-[#D63F00]">{k.yeniFiyat}</span>}
                      </p>
                      {k.puan && (
                        <p className="text-xs text-zinc-500">Uygulamada {k.puan} PuanLand puanıyla da alınabilir.</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {reklamUygun && <ReklamAlani yer="isletme-menu-alti" il={Number(business.city_id) || 0} />}
        </div>

        {/* Bilgiler: geniş ekranda sağ sütun, telefonda menünün altında */}
        <aside aria-labelledby="bilgiler-baslik" className="flex min-w-0 flex-col gap-8 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1">
          <div className="flex flex-col gap-5">
            {/* Başlığın altındaki çizgiyi ilk bilgi parçasının üst çizgisi çizer. */}
            <div className="flex flex-col gap-2">
              <CizgiliEtiket>Gitmeden önce</CizgiliEtiket>
              <h2 id="bilgiler-baslik" className="text-2xl font-black tracking-tight text-[#1C1917] sm:text-3xl">
                Bilgiler
              </h2>
            </div>

            {saatOzetleri.length > 0 && (
              <BilgiParcasi baslik="Çalışma saatleri">
                <HaftalikSaatler gunler={saatOzetleri} />
              </BilgiParcasi>
            )}

            {(adres || yer || yolTarifi) && (
              <BilgiParcasi baslik="Adres">
                {adres && <p className="text-sm leading-relaxed text-[#1C1917]">{adres}</p>}
                {yer && <p className="text-sm text-zinc-600">{yer}</p>}
                {yolTarifi && (
                  <a
                    href={yolTarifi}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-fit items-center gap-1.5 text-sm font-bold text-[#D63F00] hover:underline"
                  >
                    Yol tarifi alın <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
              </BilgiParcasi>
            )}

            {iletisimVar && (
              <BilgiParcasi baslik="İletişim">
                <ul className="flex flex-col gap-1.5 text-sm">
                  {telBaglanti && (
                    <li>
                      <a href={telBaglanti} className="font-bold tabular-nums text-[#1C1917] hover:text-[#D63F00]">
                        {telefonMetni(business.phone)}
                      </a>
                    </li>
                  )}
                  {instagram && (
                    <li>
                      <a href={instagram.adres} target="_blank" rel="noopener noreferrer nofollow" className="text-zinc-700 hover:text-[#D63F00] hover:underline">
                        Instagram{instagram.ad ? `: ${instagram.ad}` : ''}
                      </a>
                    </li>
                  )}
                  {site && (
                    <li>
                      <a href={site.adres} target="_blank" rel="noopener noreferrer nofollow" className="text-zinc-700 hover:text-[#D63F00] hover:underline">
                        Web sitesi: {site.alanAdi}
                      </a>
                    </li>
                  )}
                </ul>
              </BilgiParcasi>
            )}

            {olanakGruplari.length > 0 && (
              <BilgiParcasi baslik="Olanaklar">
                <dl className="flex flex-col gap-2 text-sm">
                  {olanakGruplari.map((g) => (
                    <div key={g.baslik} className="flex flex-col gap-0.5">
                      <dt className="font-bold text-[#1C1917]">{g.baslik}</dt>
                      <dd className="leading-relaxed text-zinc-600">{g.adlar.join(' · ')}</dd>
                    </div>
                  ))}
                </dl>
              </BilgiParcasi>
            )}

            {gelAl && (
              <BilgiParcasi baslik="Gel-Al siparişi" id="gel-al">
                <p className="text-sm leading-relaxed text-zinc-700">
                  Bu işletmeye Menuland uygulamasından Gel-Al siparişi verebilirsiniz; siparişinizi hazır olunca alırsınız.
                </p>
                {(gelAlHazirlik > 0 || gelAlEnAz) && (
                  <p className="text-sm text-zinc-600">
                    {[
                      gelAlHazirlik > 0 ? `Hazırlık yaklaşık ${Math.round(gelAlHazirlik)} dakika` : null,
                      gelAlEnAz ? `En az sipariş ${gelAlEnAz}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
                {gelAlNotu && <p className="text-sm text-zinc-600">{gelAlNotu}</p>}
                <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold">
                  <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className="text-[#D63F00] hover:underline">
                    App Store
                  </a>
                  <a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener noreferrer" className="text-[#D63F00] hover:underline">
                    Google Play
                  </a>
                </p>
              </BilgiParcasi>
            )}
          </div>

          {rezervasyon && <ReservationSection businessId={Number(business.id)} />}

          {reklamUygun && <ReklamAlani yer="isletme-yan" il={Number(business.city_id) || 0} yalnizGenisEkran />}
        </aside>

        {/* Hakkında ve yorumlar */}
        <div className="flex min-w-0 flex-col gap-12 lg:col-span-8">
          {tanitimUzun && (
            <section id="hakkinda" aria-labelledby="hakkinda-baslik" className="flex scroll-mt-24 flex-col gap-4">
              <BolumBasligi id="hakkinda-baslik" etiket="Tanışın" baslik={`${business.name} hakkında`} />
              <p className="max-w-3xl whitespace-pre-line text-base leading-relaxed text-zinc-700">{tanitim}</p>
            </section>
          )}

          {/* Yorumlar: liste sunucuda çizilir; yazma, silme ve bildirme giriş yapmış bireysel hesapla (26.11.2026). */}
          <YorumBolumu isletmeId={Number(business.id)} isletmeAdi={business.name} yorumlar={yorumlar} yazilabilir={!pasif} />
          {/* Sayfa 3 saniye açık kalırsa admin istatistiğine 'Web sitesi' olarak bir kez sayılır (9.12.2026). */}
          <GoruntulenmeSayaci isletmeId={Number(business.id)} />
        </div>
      </div>

      {/* Kısaca: kayıttaki bilgilerden kurulan sorular ve cevaplar (24.11.2026). Verisi olmayan soru gösterilmez. */}
      <section aria-labelledby="kisaca-baslik" className="flex flex-col gap-2">
        <BolumBasligi id="kisaca-baslik" etiket="Sık sorulanlar" baslik="Kısaca" />
        <dl className="grid gap-x-10 sm:grid-cols-2">
          {sorular.map((s) => (
            <div key={s.soru} className="flex flex-col gap-1.5 border-b border-zinc-200 py-4">
              <dt className="text-base font-bold text-[#1C1917]">{s.soru}</dt>
              <dd className="text-sm leading-relaxed text-zinc-600">{s.cevap}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Aynı ildeki benzer mekânlar (en az bir kategorisi ortak); konum varsa en yakından (24.11.2026). */}
      {bulunduguSayfalar.benzerler.length > 0 && (
        <nav aria-labelledby="benzer-baslik" className="flex flex-col gap-2">
          <BolumBasligi
            id="benzer-baslik"
            etiket="Bunlara da bakın"
            baslik={bulunduguSayfalar.benzerler.some((b) => b.km !== null) ? 'Yakındaki benzer mekânlar' : 'Benzer mekânlar'}
          />
          <ul className="grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {bulunduguSayfalar.benzerler.map((b) => (
              <li key={b.id} className="border-b border-zinc-200">
                <Link
                  href={getBusinessUrl({ id: b.id, slug: b.slug, name: b.ad })}
                  className="group flex items-center justify-between gap-3 rounded-sm py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00]"
                >
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-base font-bold text-[#1C1917] transition-colors group-hover:text-[#D63F00]">{b.ad}</span>
                    <span className="truncate text-xs text-zinc-500">
                      {[b.ilce, b.km !== null ? mesafeMetni(b.km) : null, b.menulu ? 'Menüsü Menuland’de' : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#D63F00] motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* Bu mekânın yer aldığı ilçe, kategori ve şehir sayfaları */}
      {bulunduguSayfalar.sehir && (
        <nav aria-label="Bu mekânın yer aldığı sayfalar" className="flex flex-wrap items-baseline gap-x-3 gap-y-2 text-sm">
          <span className="font-semibold text-zinc-500">Bu mekân şu sayfalarda:</span>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {[
              ...(bulunduguSayfalar.ilce ? [{ ad: `${bulunduguSayfalar.ilce.ad} Mekanları`, yol: bulunduguSayfalar.ilce.yol }] : []),
              ...bulunduguSayfalar.kategoriler.slice(0, 6).map((k) => ({ ad: k.baslik, yol: k.yol })),
              { ad: `${bulunduguSayfalar.sehir.ad} Mekanları`, yol: bulunduguSayfalar.sehir.yol },
            ].map((b) => (
              <li key={b.yol}>
                <Link
                  href={b.yol}
                  className="rounded-sm font-semibold text-[#1C1917] underline decoration-[#FDCEAC] decoration-2 underline-offset-[5px] transition-colors hover:text-[#D63F00] hover:decoration-[#FF4D00]"
                >
                  {b.ad}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* Bilgi düzeltme ya da kaldırma isteği (16.11.2026): elle girilen işletmeler için itiraz yolu. */}
      <p className="border-t border-zinc-200 pt-6 text-center text-xs text-zinc-500">
        Bu sayfadaki bilgi yanlış mı ya da işletme sahibi olarak kaldırılmasını mı istiyorsunuz?{' '}
        <a
          href={whatsappBaglantisi(`Merhaba, ${business.name} (#${business.id}) sayfasındaki bilgiyle ilgili yazıyorum.`, 'WEB-DUZELT')}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[#D63F00] hover:underline"
        >
          Bize yazın
        </a>
      </p>
    </div>
  );
}

