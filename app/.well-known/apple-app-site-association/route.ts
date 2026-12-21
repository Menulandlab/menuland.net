import { NextResponse } from 'next/server';

// İçerik yalnızca bu dosya değişince değişir; derlemede bir kez üretilir.
export const dynamic = 'force-static';

/**
 * iOS evrensel bağlantıları (apple-app-site-association), 21.12.2026.
 *
 * Uygulama (com.mycompany.menuland, ekip 8BXSQ3D7J6) applinks:menuland.net ve applinks:www.menuland.net istiyordu,
 * ama bu dosya yoktu (404). Bu yüzden iPhone'da menuland.net bağlantıları hep Safari'de açılıyordu.
 *
 * Yalnızca uygulamanın doğru açabildiği bağlantılar verilir:
 * - /business/<sayı> (ör. /business/101): uygulamanın paylaş düğmesi bu biçimi üretir; uygulama bu sayfayı açar.
 * - /business/<ad>-<sayı> (sitenin kendi biçimi) VERİLMEZ: yayındaki uygulama (2.4.3/2.4.4) numarayı adın sonundan
 *   ayıklamıyor; API'ye "midyeci-yasin-101" gidiyor ve işletme sayfası boş açılıyor. Uygulama biçimli adresi
 *   çözmeyi öğrenince bu dışlama kaldırılabilir.
 * - /business/<...>/<...> (ör. /business/101/rezervasyon) VERİLMEZ: uygulamada karşılığı yok.
 * Sıra önemli: ilk eşleşen kural uygulanır.
 *
 * Not: menuland.net (www'suz) Vercel'de www'ya 308 ile yönlendiği için Apple yalnızca www.menuland.net'i doğrular.
 * Android'in assetlinks.json dosyası bilerek eklenmedi: Android bağlantı kuralı (/business ön eki) biçimli adresleri
 * dışlayamıyor; doğrulanırsa sitedeki biçimli bağlantılar Android'de uygulamada boş sayfa açar.
 */
const UYGULAMA = '8BXSQ3D7J6.com.mycompany.menuland';

const icerik = {
  applinks: {
    details: [
      {
        appIDs: [UYGULAMA],
        components: [
          { '/': '/business/*-*', exclude: true, comment: 'Sitenin ad-numara biçimi: uygulama henüz çözemiyor' },
          { '/': '/business/*/*', exclude: true, comment: 'Alt sayfalar (ör. rezervasyon): uygulamada karşılığı yok' },
          { '/': '/business/*', comment: 'Sayı biçimli işletme sayfası: uygulamada açılır' },
        ],
      },
    ],
  },
};

export function GET() {
  return NextResponse.json(icerik, {
    headers: { 'Cache-Control': 'public, max-age=3600' },
  });
}
