/**
 * İşletme sayfası açılış sayacı (9.12.2026, Masa c122). İstek yalnızca işletme numarasını taşır; çerez, cihaz kimliği
 * ya da IP saklanmaz. Sunucu tarafı: service.menuland.net src/Support/WebGoruntulenme.php (işletme ve gün başına sayı).
 * NEXT_PUBLIC_WEB_SAYAC_URL ile başka bir adres verilebilir (yerel deneme).
 */
export const WEB_SAYAC_URL =
  process.env.NEXT_PUBLIC_WEB_SAYAC_URL || 'https://api.service.menuland.net/analytics/web-view';

/** Sayfa bu kadar süre ekranda açık kalırsa sayılır (uygulamadaki 3 saniye kuralıyla aynı). */
export const SAYIM_SURESI_MS = 3000;

/** Aynı sekmede aynı işletme bu süre içinde yeniden açılırsa yeniden sayılmaz (uygulamadaki 5 dakika kuralı). */
export const YINELEME_ARALIGI_MS = 5 * 60 * 1000;
