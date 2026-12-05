'use client';

import { useSyncExternalStore } from 'react';
import { saatDakikasi as dakika, tumGunAcik } from '@/lib/calismaSaati';

/**
 * "Şu an açık mı?" satırı ve haftalık saat listesi (5.12.2026).
 *
 * İşletme sayfası bir gün önbellekte kaldığı için açık-kapalı durumu sunucuda yazılamaz (dünün durumu görünürdü). Durum
 * ziyaretçinin tarayıcısında, Türkiye saatine göre hesaplanır ve dakikada bir tazelenir. Sunucu çıktısında satırın
 * yeri ayrılır; böylece durum yazılınca altındaki içerik kaymaz. Kayıtta bugünün saati yoksa durum yazılmaz.
 */

export interface CalismaGunuOzet {
  /** 1 = Pazartesi … 7 = Pazar */
  no: number;
  ad: string;
  /** "09:00–23:00" ya da "Kapalı" */
  metin: string;
  acilis: string | null;
  kapanis: string | null;
}

const GUN_NO: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
let bicimleyici: Intl.DateTimeFormat | null = null;

/** Türkiye saatiyle şu an: gün × 10000 + günün dakikası (ör. Cuma 21.30 → 51290). Değer dakikada bir değişir. */
function istanbulAni(): number {
  bicimleyici ??= new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Istanbul',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const parcalar = bicimleyici.formatToParts(new Date());
  const al = (tur: string) => parcalar.find((p) => p.type === tur)?.value || '';
  return (GUN_NO[al('weekday')] || 1) * 10000 + Number(al('hour')) * 60 + Number(al('minute'));
}

function abone(dinleyici: () => void) {
  const zamanlayici = window.setInterval(dinleyici, 30_000);
  const gorunurluk = () => {
    if (document.visibilityState === 'visible') dinleyici();
  };
  document.addEventListener('visibilitychange', gorunurluk);
  return () => {
    window.clearInterval(zamanlayici);
    document.removeEventListener('visibilitychange', gorunurluk);
  };
}

/** Sunucuda ve ilk çizimde null; tarayıcıda Türkiye saatiyle şu an. */
function useIstanbulAni(): number | null {
  const an = useSyncExternalStore(abone, istanbulAni, () => -1);
  return an < 0 ? null : an;
}

function aralik(gun: CalismaGunuOzet | undefined) {
  if (!gun?.acilis || !gun.kapanis) return null;
  if (tumGunAcik(gun.acilis, gun.kapanis)) {
    return { acilis: 0, kapanis: 24 * 60, acilisMetni: gun.acilis, kapanisMetni: gun.kapanis, tumGun: true };
  }
  const acilis = dakika(gun.acilis);
  let kapanis = dakika(gun.kapanis);
  // Gece yarısından sonra kapanan işletme (ör. 18:00–02:00)
  if (kapanis <= acilis) kapanis += 24 * 60;
  return { acilis, kapanis, acilisMetni: gun.acilis, kapanisMetni: gun.kapanis, tumGun: false };
}

export function acikDurumu(gunler: CalismaGunuOzet[], an: number): { acik: boolean; metin: string } | null {
  const bugun = Math.floor(an / 10000);
  const simdi = an % 10000;
  const gun = (no: number) => gunler.find((g) => g.no === ((((no - 1) % 7) + 7) % 7) + 1);

  const dun = aralik(gun(bugun - 1));
  if (dun && dun.kapanis > 24 * 60 && simdi < dun.kapanis - 24 * 60) {
    return { acik: true, metin: `Şu an açık · Kapanış ${dun.kapanisMetni}` };
  }
  const bugunKaydi = gun(bugun);
  if (!bugunKaydi) return null;
  const bugunAralik = aralik(bugunKaydi);
  if (bugunAralik?.tumGun) return { acik: true, metin: 'Şu an açık · Bugün 24 saat açık' };
  if (bugunAralik && simdi >= bugunAralik.acilis && simdi < bugunAralik.kapanis) {
    return { acik: true, metin: `Şu an açık · Kapanış ${bugunAralik.kapanisMetni}` };
  }
  if (bugunAralik && simdi < bugunAralik.acilis) {
    return { acik: false, metin: `Şu an kapalı · Açılış ${bugunAralik.acilisMetni}` };
  }
  for (let i = 1; i <= 7; i++) {
    const sonraki = gun(bugun + i);
    // Kaydı olmayan gün bilinmiyor demektir: sonraki açılış tahmin edilmez.
    if (!sonraki) break;
    const sonrakiAralik = aralik(sonraki);
    if (sonrakiAralik) {
      return { acik: false, metin: `Şu an kapalı · Açılış ${i === 1 ? 'yarın' : sonraki.ad} ${sonrakiAralik.acilisMetni}` };
    }
  }
  return { acik: false, metin: 'Şu an kapalı' };
}

export function AcikDurumu({ gunler }: { gunler: CalismaGunuOzet[] }) {
  const an = useIstanbulAni();
  const durum = an === null ? null : acikDurumu(gunler, an);
  return (
    <p className="min-h-5 text-sm font-bold" aria-live="polite">
      {durum && (
        <span className={`inline-flex items-center gap-2 ${durum.acik ? 'text-emerald-700' : 'text-[#B42318]'}`}>
          <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${durum.acik ? 'bg-emerald-600' : 'bg-[#D92D20]'}`} />
          {durum.metin}
        </span>
      )}
    </p>
  );
}

export function HaftalikSaatler({ gunler }: { gunler: CalismaGunuOzet[] }) {
  const an = useIstanbulAni();
  const bugun = an === null ? null : Math.floor(an / 10000);
  return (
    <ul className="flex flex-col">
      {gunler.map((g) => {
        const buGun = g.no === bugun;
        return (
          <li
            key={g.no}
            className={`flex items-baseline justify-between gap-4 border-b border-zinc-100 py-2 text-sm last:border-b-0 ${
              buGun ? 'font-bold text-[#1C1917]' : 'text-zinc-600'
            }`}
          >
            <span>
              {g.ad}
              {buGun && <span className="ml-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#AD3300]">Bugün</span>}
            </span>
            <span className="tabular-nums">{g.metin}</span>
          </li>
        );
      })}
    </ul>
  );
}
