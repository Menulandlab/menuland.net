/**
 * Çalışma saati yardımcıları (5.12.2026). Hem sunucuda (işletme sayfası) hem tarayıcıda
 * (components/isletme/CalismaSaatleri.tsx) kullanıldığı için ayrı ve bağımsız bir dosyada durur.
 */

/** "09:30" → 570 */
export function saatDakikasi(saat: string): number {
  const [s, d] = saat.split(':').map(Number);
  return s * 60 + d;
}

/** 00:00–00:00 ya da 00:00–23:59 gibi kayıtlar bütün gün açık demektir. */
export function tumGunAcik(acilis: string | null, kapanis: string | null): boolean {
  if (!acilis || !kapanis) return false;
  const a = saatDakikasi(acilis);
  const k = saatDakikasi(kapanis);
  return a === k || (a === 0 && k >= 23 * 60 + 59);
}
