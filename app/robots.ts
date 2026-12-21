import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // _rsc: Next.js'in sayfa geçişinde çektiği veri dosyaları (?_rsc=...). Sayfanın kendisi değiller; Googlebot isteklerinin
        // yaklaşık %58'i bunlara gidiyordu ve 1.660 sayfa taranmayı bekliyordu (Alim'in 20.12.2026 Search Console raporu).
        // Sayfa içeriği HTML'de olduğu için bu dosyaları kapatmak sayfanın Google'daki görünümünü değiştirmez.
        disallow: ['/profil', '/rezervasyonlarim', '/actions/', '/sifre-yenile', '/*?_rsc=', '/*&_rsc='],
      },
      // SEO araçlarının tarayıcıları (Ahrefs, Semrush, Majestic, Moz ve benzerleri) siteye ziyaretçi getirmiyor ama her
      // sayfayı tarayıp sunucu süresi harcıyor; bunlara site kapalı. Google, Bing, Yandex ve yapay zekâ arama botları
      // yukarıdaki genel kuralla açık kalır.
      {
        userAgent: [
          'AhrefsBot',
          'AhrefsSiteAudit',
          'SemrushBot',
          'SiteAuditBot',
          'MJ12bot',
          'DotBot',
          'rogerbot',
          'BLEXBot',
          'DataForSeoBot',
          'Barkrowler',
          'serpstatbot',
          'SEOkicks',
          'MegaIndex',
        ],
        disallow: '/',
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
