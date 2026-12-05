import { NextResponse } from 'next/server';
import { docsCategories } from '@/src/data/docs-data';
import { tumSehirler, yerVerisi, EN_AZ_YER, bulunmaEki } from '@/lib/sehirSayfalari';
import { APP_STORE_URL, GOOGLE_PLAY_URL, INSTAGRAM_URL, KURUMSAL_URL, SITE_URL } from '@/lib/site';

// Bir saat önbellekten sunulur; şehir listesi saatte bir tazelenir.
export const revalidate = 3600;

/**
 * llms.txt: yapay zekâ modellerinin ve arama asistanlarının Menuland'i doğru anlatması için kısa tanıtım.
 *
 * 6.12.2026'da yeniden yazıldı. Yalnızca doğrulanmış bilgi yazılır (Hakkımızda sayfasıyla aynı). Önceki metindeki
 * doğrulanmamış iddialar ("mevzuata uygun", "anlık izleme", "indirim kuponuna dönüştürme") çıkarıldı; Türkiye geneli
 * kapsam, sayfa yapısı, bilgilerin kaynağı ve düzeltme yolu eklendi.
 */
export async function GET() {
  let text = `# Menuland

> Menuland, Türkiye genelinde restoran, kafe ve diğer yeme-içme işletmelerini keşfetmeye, menülerine ve fiyatlarına bakmaya, rezervasyon yapmaya ve gel-al siparişi vermeye yarayan bir dijital menü ve keşif platformudur. Web sitesinden (${SITE_URL}) ve iOS ile Android için çıkan Menuland uygulamasından kullanılır. İşletmeler menülerini Menuland panelinde kendileri hazırlar ve günceller.

## Sitede ne var
- İşletme sayfaları (${SITE_URL}/business/...): adres ve konum, varsa telefon ve çalışma saatleri, fotoğraflar, yorumlar ve aynı ildeki benzer işletmeler. Menüsü Menuland'de olan işletmelerde menünün tamamı fiyatlarıyla sayfada yazılıdır. Menüsü başka bir sitede olan işletmelerde o sayfaya bağlantı verilir.
- İl sayfaları (${SITE_URL}/istanbul gibi): ildeki işletmeler, ilçeler ve kategoriler. İlçe ve kategori sayfaları ${SITE_URL}/istanbul/kadikoy ya da ${SITE_URL}/ordu/kahvalti gibi adreslerdedir; uzun listeler /2, /3 gibi sayfalara bölünür.
- Blog (${SITE_URL}/blog): yeme-içme gündemi, şehir rehberleri ve "Hesap Lütfen" fiyat derlemeleri. Fiyat derlemeleri işletmelerin kendi menülerinden yapılır; yöntem yazıda anlatılır.
- Kılavuzlar (${SITE_URL}/docs): işletmeler için Menuland panelinin kullanım kılavuzları.

## Bilgiler nereden geliyor
- İşletme bilgileri (ad, adres, telefon, çalışma saatleri) işletmenin kendisinden, kendi web sitesinden ya da sosyal medya hesabından alınır. Zincir işletmelerin şube bilgileri markanın kendi web sitesinden alınır.
- Menüsü Menuland'de olan işletmelerde menüyü ve fiyatları işletmenin kendisi girer ve günceller.
- Yorumları Menuland kullanıcıları yazar.
- Rehber ve blog yazılarını Menuland ekibi hazırlar. Gündem yazıları yapay zekâ desteğiyle, yazıda belirtilen kaynaklardan derlenir.
- Yanlış bir bilgi, her işletme sayfasındaki "Bu sayfadaki bilgi yanlış mı?" bağlantısıyla bildirilir. Ayrıntılar: ${SITE_URL}/hakkimizda

## Kullanıcılar için
- İl, ilçe ve kategoriye göre işletme bulma; menülere ve fiyatlara bakma.
- Rezervasyon ve gel-al sipariş: Menuland uygulamasından, yalnızca bu hizmetleri açan işletmelerde.
- PuanLand: Menuland uygulamasının puan programı.

## İşletmeler için
- Menuland panelinde menü hazırlama ve güncelleme, masada QR menü (altı dilde görüntülenebilir), gel-al sipariş, rezervasyon, garson çağırma ve PuanLand.
- Menü girişi şu an ücretsizdir.
- Bilgi: ${KURUMSAL_URL}
`;

  text += `\n## Kullanım kılavuzları\n`;
  docsCategories.forEach((cat) => {
    text += `\n### ${cat.title}\n`;
    cat.articles.forEach((art) => {
      text += `- [${art.title}](${SITE_URL}/docs/${art.categorySlug}/${art.slug}): ${art.summary}\n`;
    });
  });

  // Açık iller ve gezilecek yerler sayfaları (16.11.2026). API'ye ulaşılamazsa bu bölüm boş kalır.
  const satirlar: string[] = [];
  for (const s of (await tumSehirler().catch(() => [])).filter((x) => x.acik)) {
    satirlar.push(`- [${s.ad} Mekanları](${SITE_URL}/${s.slug}): ${s.ad}${bulunmaEki(s.ad)} Menuland'de listelenen ${s.isletmeSayisi} işletme, ilçe ve kategori sayfaları.`);
    if (s.yerSayisi >= EN_AZ_YER && (await yerVerisi(s.slug).catch(() => null))) {
      satirlar.push(`- [${s.ad}${bulunmaEki(s.ad)} Gezilecek Yerler](${SITE_URL}/${s.slug}/gezilecek-yerler): Menuland Keşfet'teki yerler, kategorilere göre.`);
    }
  }
  const sehirSatirlari = satirlar.join('\n');

  text += `\n## İller ve rehberler
- [Şehirler](${SITE_URL}/sehirler): Menuland'in açık olduğu iller ve henüz açılmayan iller.
${sehirSatirlari ? `${sehirSatirlari}\n` : ''}- [Şehrini Keşfet](${SITE_URL}/kesfet): İl ve ilçeye göre restoran, kafe ve gezilecek yerler.
- [Tüm Mekanlar](${SITE_URL}/all-businesses): Menuland'de listelenen işletmeler.
- [Kategoriler](${SITE_URL}/all-categories): Kahvaltı, kahve, akşam yemeği gibi kategorilere göre işletmeler.
- [Blog](${SITE_URL}/blog): Yeme-içme gündemi, şehir rehberleri ve fiyat derlemeleri.
`;

  text += `\n## Resmî bağlantılar
- Web sitesi: ${SITE_URL}
- Hakkımızda ve künye: ${SITE_URL}/hakkimizda
- İşletmeler için: ${KURUMSAL_URL}
- İşletme paneli: https://isletme.menuland.net
- iOS uygulaması: ${APP_STORE_URL}
- Android uygulaması: ${GOOGLE_PLAY_URL}
- Instagram: ${INSTAGRAM_URL}
- İşleten şirket: MLD Yazılım
- İletişim: ${SITE_URL}/iletisim · info@menuland.net
`;

  return new NextResponse(text, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
