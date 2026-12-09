'use client';

import { useEffect } from 'react';
import { SAYIM_SURESI_MS, WEB_SAYAC_URL, YINELEME_ARALIGI_MS } from '@/lib/goruntulenme';

/** Bu sekmede son sayılan zaman (işletme numarasına göre). Yalnızca bellekte durur; sayfa yenilenince sıfırlanır. */
const sonSayim = new Map<number, number>();

/**
 * İşletme sayfası en az 3 saniye ekranda açık kalırsa bir kez sayılır; arka plandaki sekmede süre işlemez.
 * Aynı sekmede aynı işletmeye 5 dakika içinde dönülürse yeniden sayılmaz. Tarayıcıda hiçbir şey saklanmaz.
 * Yalnızca menuland.net'te sayar: önizleme ve yerel adresler sayılmaz (yerel deneme NEXT_PUBLIC_WEB_SAYAC_URL ile).
 * Gövde form biçiminde gider; tarayıcı CORS ön isteği yapmaz. Kişisel veri gönderilmez (lib/goruntulenme.ts).
 */
export default function GoruntulenmeSayaci({ isletmeId }: { isletmeId: number }) {
  useEffect(() => {
    if (!isletmeId || navigator.webdriver) return;
    const canli = /(^|\.)menuland\.net$/.test(window.location.hostname);
    if (!canli && !process.env.NEXT_PUBLIC_WEB_SAYAC_URL) return;

    let zamanlayici: ReturnType<typeof setTimeout> | undefined;
    let sayildi = false;

    const gonder = () => {
      if (sayildi) return;
      sayildi = true;
      const simdi = Date.now();
      const onceki = sonSayim.get(isletmeId);
      if (onceki !== undefined && simdi - onceki < YINELEME_ARALIGI_MS) return;
      sonSayim.set(isletmeId, simdi);
      try {
        const govde = new URLSearchParams({ business_id: String(isletmeId) });
        if (typeof navigator.sendBeacon === 'function') {
          navigator.sendBeacon(WEB_SAYAC_URL, govde);
        } else {
          fetch(WEB_SAYAC_URL, { method: 'POST', body: govde, keepalive: true, mode: 'no-cors' }).catch(() => {});
        }
      } catch {
        // Sayım olmasa da sayfa çalışmaya devam eder.
      }
    };

    const izle = () => {
      if (sayildi) return;
      if (document.visibilityState === 'visible') {
        if (!zamanlayici) zamanlayici = setTimeout(gonder, SAYIM_SURESI_MS);
      } else if (zamanlayici) {
        clearTimeout(zamanlayici);
        zamanlayici = undefined;
      }
    };

    izle();
    document.addEventListener('visibilitychange', izle);
    return () => {
      document.removeEventListener('visibilitychange', izle);
      if (zamanlayici) clearTimeout(zamanlayici);
    };
  }, [isletmeId]);

  return null;
}
