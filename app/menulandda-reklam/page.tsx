import Link from 'next/link';
import { TANITIM_API_URL } from '@/lib/satilanReklam';
import ReklamVer, { type Katalog } from './ReklamVer';

export const metadata = {
  title: 'Reklam Verin: Alanlar ve Fiyatlar',
  alternates: { canonical: '/menulandda-reklam' },
  description: "Restoranlar, kafeler ve firmalar için: tek bir ilde ya da Türkiye genelinde reklam. Günlük, haftalık ve aylık reklam fiyatları, gerçek görülme sayıları ve başvuru formu.",
};

/** Fiyatlar tek yerden (api.isletme) gelir. Derlemede okunamazsa sayfa yine açılır, tarayıcı yeniden dener. */
async function katalogAl(): Promise<Katalog | null> {
  try {
    const y = await fetch(`${TANITIM_API_URL}/katalog.php`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
    const v = await y.json();
    return v?.status === 'success' ? v : null;
  } catch {
    return null;
  }
}

const ADIMLAR: Array<[string, string]> = [
  ['Reklamınızı hazırlayın', 'Bir fotoğraf, kısa bir başlık ve bir cümle yeterli. Tasarım gerekmez.'],
  ['Biz inceleyelim', 'Bir iş günü içinde bakarız. Düzeltilmesi gereken bir şey varsa yazarız.'],
  ['Onaydan sonra ödeyin', 'Onaylanmayan reklam için sizden ödeme alınmaz.'],
  ['Yayına girsin', 'Reklamınız ödemeden hemen sonra ya da seçtiğiniz günde başlar. Süre saat olarak işler; bir gün, 24 saattir.'],
  ['Sonucu görün', 'Reklamınızın kaç kez görüldüğünü ve tıklandığını gün gün izlersiniz.'],
];

const SORULAR: Array<[string, string]> = [
  ['İptal edersem ne olur?', 'Reklam başlamadıysa ödediğinizin tamamı iade edilir. Başladıysa geçen her gün günlük fiyattan sayılır, kalan tutar iade edilir.'],
  ['Şirketim stopaj kesiyor, ne ödeyeceğim?', 'Şirketler ve gerçek usulde vergilendirilen işletmeler, internet reklamında KDV hariç tutarın %15\'ini stopaj olarak vergi dairesine yatırır. Ödeme adımında durumunuzu seçersiniz; karttan stopaj düşülmüş tutar çekilir ve toplam maliyetiniz değişmez.'],
  ['Kendiliğinden yenilenir mi?', 'Hayır. Kartınızdan otomatik çekim yapılmaz. Süre bitmeden e-posta göndeririz; isterseniz yenilersiniz ve reklamınız ara vermeden sürer.'],
  ['Aynı yerde kaç reklam olur?', 'Bir ilde ya da Türkiye genelinde aynı anda en çok üç reklam yayınlanır ve sırayla gösterilir. Yer doluysa ilk boş günü söyleriz.'],
  ['Görülme nasıl sayılır?', 'Reklamın en az yarısı ekranda bir saniye kaldığında bir görülme sayılır. Arama motoru robotları sayılmaz.'],
  ['Hangi reklamlar yayınlanmaz?', 'Alkol, tütün, bahis ve sağlık iddiası içeren reklamları, başka bir işletmeyi kötüleyen ya da doğru olmayan ifadeleri yayınlamayız.'],
];

export default async function ReklamVerSayfasi() {
  const katalog = await katalogAl();
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-14 py-6">
      <header className="flex flex-col gap-4">
        <h1 className="text-4xl font-black tracking-tight text-[#1C1917] text-balance">Yer arayanlar sizi görsün</h1>
        <p className="max-w-2xl text-base leading-relaxed text-zinc-600">
          Menuland&apos;e gelenler o anda yemek yiyecek ya da kahve içecek bir yer arıyor. Restoranınızı, kafenizi ya da firmanızı tek bir ilde ya da Türkiye genelinde, bir günden başlayan sürelerle öne çıkarabilirsiniz.
        </p>
      </header>

      <ReklamVer ilkKatalog={katalog} />

      <section aria-labelledby="nasil" className="flex flex-col gap-5">
        <h2 id="nasil" className="text-2xl font-black tracking-tight text-[#1C1917]">Nasıl işler?</h2>
        <ol className="flex flex-col">
          {ADIMLAR.map(([ad, metin], i) => (
            <li key={ad} className="grid grid-cols-[2rem_1fr] gap-x-3 border-t border-zinc-200 py-4 sm:grid-cols-[2rem_14rem_1fr]">
              <span className="font-bold tabular-nums text-[#D63F00]">{i + 1}</span>
              <span className="font-bold text-[#1C1917]">{ad}</span>
              <span className="col-start-2 text-sm leading-relaxed text-zinc-600 sm:col-start-3">{metin}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="sorular" className="flex flex-col gap-5">
        <h2 id="sorular" className="text-2xl font-black tracking-tight text-[#1C1917]">Merak edilenler</h2>
        <dl className="flex flex-col">
          {SORULAR.map(([soru, cevap]) => (
            <div key={soru} className="border-t border-zinc-200 py-4">
              <dt className="font-bold text-[#1C1917]">{soru}</dt>
              <dd className="mt-1 max-w-2xl text-sm leading-relaxed text-zinc-600">{cevap}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-zinc-600">
          Ayrıntılar{' '}
          <a href="https://isletme.menuland.net/yayin-kosullari/" className="font-semibold text-[#D63F00] hover:underline">
            reklam yayın koşullarında
          </a>
          . Başka bir sorunuz varsa{' '}
          <Link href="/iletisim" className="font-semibold text-[#D63F00] hover:underline">
            bize yazın
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
