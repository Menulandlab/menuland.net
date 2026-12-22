'use server';

import { cookies } from 'next/headers';
import { API_URL } from '@/lib/site';
import { isletmeNumarasi } from '@/lib/isletmeKaydi';
import { htmlMi } from '@/lib/apiHtmlKorumasi';

/**
 * Rezervasyon sihirbazının talebi (k105, c133, 21.12.2026).
 *
 * Talep bu sunucu eyleminden gönderilir: giriş yapmış ziyaretçinin jetonu httpOnly çerezdedir (authToken), tarayıcı
 * onu göremez. Jeton varsa API rezervasyonu hesaba yazar (onaylanınca PuanLand puanı); yoksa talep hesapsızdır ve
 * API e-posta adresi ister. Kullanıcı numarası gövdeyle gönderilmez; API onu yalnızca jetondan okur (c95).
 *
 * İstek bilerek yeniden denenmez: bir POST iki kez giderse aynı rezervasyon iki kez yazılabilir.
 * API gerçek ziyaretçinin IP adresini görmez (istek Vercel sunucusundan gider); bu yüzden kötüye kullanıma karşı
 * sınırlar telefon, e-posta ve hesapla konur (karar 6).
 */

export interface RezervasyonGirdisi {
  isletmeNo: number;
  tarih: string;
  saat: string;
  kisi: number;
  alanKodu?: string | null;
  ad: string;
  soyad: string;
  telefonUlke: string;
  telefon: string;
  eposta?: string;
  alerjiVar: boolean;
  alerjiNotu?: string;
  alerjiRizasi: boolean;
  ozelGunler: string[];
  faturaIstiyor: boolean;
  not?: string;
  kurallarOnay: boolean;
  /** Gizli tuzak alan: insan görmez, botlar doldurur. */
  webSitesi?: string;
  /** Sihirbazın açılmasından gönderime kadar geçen saniye. */
  doldurmaSn: number;
}

export type RezervasyonSonucu =
  | { ok: true; girisli: boolean; epostaGidecek: boolean; whatsappAdresi: string | null }
  | { ok: false; mesaj: string; hatalar: string[]; kod: string | null; epostaIstendi: boolean };

const GENEL_HATA = 'Talebiniz şu anda gönderilemedi. Lütfen biraz sonra yeniden deneyin.';

function metin(deger: unknown, uzunluk: number): string {
  return typeof deger === 'string' ? deger.trim().slice(0, uzunluk) : '';
}

function basarisiz(mesaj: string, hatalar: string[] = [], kod: string | null = null): RezervasyonSonucu {
  return { ok: false, mesaj, hatalar, kod, epostaIstendi: hatalar.some((h) => /e-posta/i.test(h)) };
}

export async function rezervasyonGonder(g: RezervasyonGirdisi): Promise<RezervasyonSonucu> {
  const isletmeNo = isletmeNumarasi(g?.isletmeNo);
  if (isletmeNo === null) return basarisiz('İşletme bulunamadı.');

  const jetonHam = (await cookies()).get('authToken')?.value;
  const jeton = jetonHam && jetonHam.length < 4096 ? jetonHam : null;

  const govde = {
    business_id: isletmeNo,
    surum: 2,
    kanal: 'web',
    // Sihirbaz hazır WhatsApp mesajını açabiliyor; işletme WhatsApp'tan yanıtlamıyorsa API bunu yok sayar (k114).
    whatsapp: true,
    web_sitesi: metin(g.webSitesi, 200),
    doldurma_sn: Number.isFinite(Number(g.doldurmaSn)) ? Math.floor(Number(g.doldurmaSn)) : 0,
    tarih: metin(g.tarih, 10),
    saat: metin(g.saat, 5),
    person_count: Math.floor(Number(g.kisi)) || 0,
    alan_kodu: g.alanKodu ? metin(g.alanKodu, 40) : null,
    ad: metin(g.ad, 50),
    soyad: metin(g.soyad, 50),
    telefon_ulke: metin(g.telefonUlke, 5) || '+90',
    telefon: metin(g.telefon, 30),
    eposta: metin(g.eposta, 150),
    alerji_var: g.alerjiVar === true,
    alerji_notu: g.alerjiVar === true ? metin(g.alerjiNotu, 500) : '',
    alerji_rizasi: g.alerjiVar === true && g.alerjiRizasi === true,
    ozel_gunler: Array.isArray(g.ozelGunler) ? g.ozelGunler.filter((k) => typeof k === 'string').slice(0, 5) : [],
    fatura_istiyor: g.faturaIstiyor === true,
    customer_note: metin(g.not, 1000),
    kurallar_onay: g.kurallarOnay === true,
  };

  let yanit: Response;
  try {
    yanit = await fetch(`${API_URL}/reservation/create`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}),
      },
      body: JSON.stringify(govde),
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    return basarisiz(GENEL_HATA);
  }

  const ham = await yanit.text().catch(() => '');
  if (htmlMi(ham)) {
    console.warn(`[rezervasyon] API JSON yerine HTML döndürdü (HTTP ${yanit.status}).`);
    return basarisiz(GENEL_HATA);
  }
  let veri: { success?: unknown; message?: unknown; hatalar?: unknown; error_code?: unknown; data?: { whatsapp_url?: unknown } | null } = {};
  try {
    veri = JSON.parse(ham);
  } catch {
    return basarisiz(GENEL_HATA);
  }

  if (yanit.ok && veri.success === true) {
    const wa = veri.data?.whatsapp_url;
    return {
      ok: true,
      girisli: jeton !== null && !govde.eposta,
      epostaGidecek: govde.eposta !== '',
      whatsappAdresi: typeof wa === 'string' && wa.startsWith('https://wa.me/') ? wa : null,
    };
  }
  if (yanit.status >= 400 && yanit.status < 500) {
    const hatalar = Array.isArray(veri.hatalar) ? veri.hatalar.filter((h): h is string => typeof h === 'string').slice(0, 10) : [];
    const mesaj = typeof veri.message === 'string' && veri.message.length <= 600 ? veri.message : GENEL_HATA;
    return basarisiz(mesaj, hatalar, typeof veri.error_code === 'string' ? veri.error_code : null);
  }
  return basarisiz(GENEL_HATA);
}
