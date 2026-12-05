'use client';

import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';

/**
 * İşletme sayfasını paylaşma düğmesi (5.12.2026). Telefonda sistemin paylaşım penceresi açılır; desteklemeyen
 * tarayıcıda bağlantı panoya kopyalanır.
 */
export default function PaylasDugmesi({ ad, className, simgeSinifi }: { ad: string; className: string; simgeSinifi: string }) {
  const [kopyalandi, setKopyalandi] = useState(false);

  async function paylas() {
    const adres = window.location.href.split('#')[0];
    if (navigator.share) {
      try {
        await navigator.share({ title: `${ad} | Menuland`, url: adres });
      } catch {
        // Ziyaretçi paylaşımı kapattı; yapılacak bir şey yok.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(adres);
      setKopyalandi(true);
      window.setTimeout(() => setKopyalandi(false), 2000);
    } catch {
      // Pano izni yok: tarayıcının adres çubuğu yine kullanılabilir.
    }
  }

  return (
    <button type="button" onClick={paylas} className={className}>
      <span className={simgeSinifi}>{kopyalandi ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}</span>
      <span className="max-w-full truncate" aria-live="polite">
        {kopyalandi ? 'Kopyalandı' : 'Paylaş'}
      </span>
    </button>
  );
}
