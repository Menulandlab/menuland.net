import { API_URL } from './site';

/**
 * "Yakınımdaki mekânlar" (14.12.2026): tarayıcı konum izniyle kullanıcıya en yakın işletmeler.
 *
 * Mesafeyi API hesaplar (GET /businesses?siralama=mesafe&lat=..&lon=..; yalnızca onaylı ve aktif işletmeler, her satırda
 * mesafe_km). Gizlilik için API'ye konumun yalnızca virgülden sonra iki basamağı gider (yaklaşık 1 km'lik bölge); tam konum
 * tarayıcıda kalır ve gelen listenin mesafeleri tarayıcıda tam konuma göre yeniden hesaplanıp sıralanır. Konum hiçbir yere
 * kaydedilmez. İstek Vercel'den geçmez: API tarayıcıya açık (CORS *), sitenin /api-proxy yolu kullanılmaz.
 *
 * Bu dosya hem sunucu hem tarayıcı bileşenlerinde kullanılır; tarayıcıya özgü bir şey içermez.
 */

/** API'den istenen en yakın işletme sayısı (API en çok 200 verir). Bölge yuvarlandığı için listede pay bırakılır. */
export const YAKIN_ISTEK_SAYISI = 120;

/** Konumu yaklaşık 1 km'lik bölgeye yuvarlar (enlemde 0,01° ≈ 1,1 km). */
export function bolgeyeYuvarla(deger: number): number {
  return Math.round(deger * 100) / 100;
}

/** İki nokta arasındaki kuş uçuşu mesafe (km). */
export function kusUcusuKm(enlem1: number, boylam1: number, enlem2: number, boylam2: number): number {
  const rad = (x: number) => (x * Math.PI) / 180;
  const h =
    Math.sin(rad(enlem2 - enlem1) / 2) ** 2 +
    Math.cos(rad(enlem1)) * Math.cos(rad(enlem2)) * Math.sin(rad(boylam2 - boylam1) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** "250 m", "1,4 km", "12 km". 50 metrenin altı "50 m" yazılır; konum ölçümü o kadar kesin değildir. */
export function mesafeMetni(km: number): string {
  if (!Number.isFinite(km)) return '';
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  if (km < 10) return `${km.toLocaleString('tr-TR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} km`;
  return `${Math.round(km).toLocaleString('tr-TR')} km`;
}

/** API'nin en yakın işletmeler adresi. Kategori, liste kategorisinin numarasıdır (business_categories). */
export function yakinIstekAdresi(enlem: number, boylam: number, kategoriId?: number | null): string {
  const parametreler = new URLSearchParams({
    siralama: 'mesafe',
    lat: String(bolgeyeYuvarla(enlem)),
    lon: String(bolgeyeYuvarla(boylam)),
    limit: String(YAKIN_ISTEK_SAYISI),
    alanlar: 'liste',
  });
  if (kategoriId) parametreler.set('category_id', String(kategoriId));
  return `${API_URL}/businesses?${parametreler.toString()}`;
}

/**
 * Yakınımdaki sayfasında seçilebilen kategoriler, gösterim sırasıyla. Adlar API'deki liste kategorileriyle
 * (GET /businesslistingcategories) birebir eşleştirilir; yönetim panelinden adı değişen kategori sessizce atlanır.
 * Kısa ad, düğmede gösterilen addır.
 */
export const YAKIN_KATEGORILERI: Array<{ ad: string; kisa?: string }> = [
  { ad: 'Kahvaltı' },
  { ad: 'Kahve' },
  { ad: 'Kafe' },
  { ad: 'Tatlı' },
  { ad: 'Akşam Yemeği' },
  { ad: 'Öğle Yemeği' },
  { ad: 'Ev Yemekleri' },
  { ad: 'Döner & Kebap' },
  { ad: 'Lahmacun & Pide' },
  { ad: 'Burger' },
  { ad: 'Pizza' },
  { ad: 'Balık Ürünler', kisa: 'Balık' },
  { ad: 'Ocakbaşı' },
  { ad: 'Serpme Kahvaltı' },
  { ad: 'Fast Food' },
  { ad: 'Çiğ Köfte' },
  { ad: 'Mantı & Hamur İşleri' },
  { ad: 'Waffle & Pancake' },
  { ad: 'Dondurma' },
  { ad: 'Çay Bahçesi' },
  { ad: 'Teras / Manzaralı' },
  { ad: 'Sahil Mekanları', kisa: 'Sahil' },
  { ad: 'Aileye Uygun' },
  { ad: '24 Saat Açık' },
];
