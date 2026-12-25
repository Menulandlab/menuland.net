'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { TANITIM_API_URL } from '@/lib/satilanReklam';

type Sure = 'gun' | 'hafta' | 'ay';
type Fiyat = Record<Sure, number>;
export interface Katalog {
  alanlar: Array<{ kod: 'il' | 'turkiye'; ad: string; aciklama: string; fiyat: Record<string, Fiyat> }>;
  iller: Array<{ id: number; ad: string; yogun: boolean; gorulme: number; bos_tarih: string | null }>;
  olcum: { gun: number; toplam: number };
}

const SURELER: Array<[Sure, string]> = [['gun', '1 gün'], ['hafta', '1 hafta'], ['ay', '30 gün']];
const PANEL = 'https://isletme.menuland.net/ads/';
const FIRMA_HESABI = 'https://isletme.menuland.net/firma-hesabi/';
const tl = (t: number) => `${t.toLocaleString('tr-TR')} TL`;
const alanStili = 'w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-base text-[#1C1917] focus:border-[#D63F00] focus:outline-none focus:ring-1 focus:ring-[#D63F00]';

export default function ReklamVer({ ilkKatalog }: { ilkKatalog: Katalog | null }) {
  const [katalog, setKatalog] = useState(ilkKatalog);
  const [il, setIl] = useState(34);
  const [alan, setAlan] = useState<'il' | 'turkiye'>('il');
  const [sure, setSure] = useState<Sure>('hafta');
  const [durum, setDurum] = useState<'form' | 'gidiyor' | 'gitti'>('form');
  const [hata, setHata] = useState('');

  useEffect(() => {
    // Liste sayfasındaki "Reklam verin" bağlantısı ili adresin sonunda taşır (#il-55)
    const m = window.location.hash.match(/^#il-(\d{1,2})$/);
    if (!m || Number(m[1]) < 1 || Number(m[1]) > 81) return;
    const kare = requestAnimationFrame(() => setIl(Number(m[1])));
    return () => cancelAnimationFrame(kare);
  }, []);
  useEffect(() => {
    if (katalog) return;
    fetch(`${TANITIM_API_URL}/katalog.php`)
      .then((y) => y.json())
      .then((v) => v?.status === 'success' && setKatalog(v))
      .catch(() => {});
  }, [katalog]);

  if (!katalog) return <p className="text-sm text-zinc-600">Fiyatlar yükleniyor. Görünmezse 0850 840 13 02 numarasından bize ulaşabilirsiniz.</p>;

  const sehir = katalog.iller.find((s) => s.id === il) ?? katalog.iller[0];
  const fiyatlar = (kod: 'il' | 'turkiye'): Fiyat => {
    const f = katalog.alanlar.find((a) => a.kod === kod)!.fiyat;
    return kod === 'il' ? f[sehir.yogun ? 'yogun' : 'diger'] : f.hepsi;
  };
  const gorulme = (kod: 'il' | 'turkiye') => (kod === 'il' ? sehir.gorulme : katalog.olcum.toplam);

  const gonder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setDurum('gidiyor');
    setHata('');
    try {
      const y = await fetch(`${TANITIM_API_URL}/talep.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(f), alan, il_id: sehir.id, sure }),
      });
      const v = await y.json();
      if (v?.status !== 'success') throw new Error(v?.message);
      setDurum('gitti');
    } catch (h) {
      setHata((h instanceof Error && h.message) || 'Talebiniz gönderilemedi. Lütfen 0850 840 13 02 numarasını arayın.');
      setDurum('form');
    }
  };

  return (
    <>
      <section aria-labelledby="fiyatlar" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="fiyatlar" className="text-2xl font-black tracking-tight text-[#1C1917]">Fiyatlar</h2>
          <label className="flex items-center gap-2 text-sm text-zinc-600">
            İliniz
            <select value={sehir.id} onChange={(e) => setIl(Number(e.target.value))} className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-base text-[#1C1917]">
              {[...katalog.iller].sort((a, b) => a.ad.localeCompare(b.ad, 'tr')).map((s) => (
                <option key={s.id} value={s.id}>{s.ad}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-col">
          {katalog.alanlar.map((a) => (
            <div key={a.kod} className="grid gap-4 border-t border-zinc-200 py-6 md:grid-cols-[1fr_auto] md:gap-10">
              <div className="flex flex-col gap-1.5">
                <h3 className="text-lg font-bold text-[#1C1917]">{a.kod === 'il' ? `${sehir.ad} il reklamı` : a.ad}</h3>
                <p className="max-w-lg text-sm leading-relaxed text-zinc-600">{a.aciklama}</p>
                {katalog.olcum.gun > 0 && gorulme(a.kod) > 0 && (
                  <p className="text-sm text-[#1C1917]">
                    Bu alanlar son {katalog.olcum.gun} günde <strong className="tabular-nums">{gorulme(a.kod).toLocaleString('tr-TR')}</strong> kez görüldü.
                  </p>
                )}
                {a.kod === 'il' && sehir.bos_tarih && (
                  <p className="text-sm font-semibold text-[#AD3300]">Şu anda dolu. İlk boş gün: {new Date(`${sehir.bos_tarih}T00:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}.</p>
                )}
              </div>
              <dl className="grid grid-cols-3 gap-4 self-start md:w-80">
                {SURELER.map(([k, ad]) => (
                  <div key={k} className="flex flex-col">
                    <dt className="text-sm text-zinc-600">{ad}</dt>
                    <dd className="whitespace-nowrap text-xl font-black tabular-nums text-[#1C1917]">{tl(fiyatlar(a.kod)[k])}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
        <p className="text-sm text-zinc-600">Fiyatlara KDV dahildir.</p>
      </section>

      <section aria-labelledby="basvuru" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id="basvuru" className="text-2xl font-black tracking-tight text-[#1C1917]">Reklamınızı başlatın</h2>
        </div>
        <div className="grid gap-8 md:grid-cols-2 md:gap-12">
          <div className="flex flex-col items-start gap-3 border-t border-zinc-200 pt-5">
            <h3 className="text-lg font-bold text-[#1C1917]">Restoranınız ya da kafeniz Menuland üyesiyse</h3>
            <p className="text-sm leading-relaxed text-zinc-600">Reklamınızı işletme panelinizdeki Reklam Ver sayfasından hazırlayın. Ayrı bir hesap gerekmez.</p>
            <a href={PANEL} className="mt-auto rounded-full border border-[#D63F00] px-6 py-2.5 text-base font-bold text-[#D63F00] transition-colors hover:bg-[#FFF4ED]">İşletme paneline gidin</a>
          </div>
          <div className="flex flex-col items-start gap-3 border-t border-zinc-200 pt-5">
            <h3 className="text-lg font-bold text-[#1C1917]">Başka bir firmaysanız</h3>
            <p className="text-sm leading-relaxed text-zinc-600">Gıda, ekipman, etkinlik, yazılım ya da başka bir alanda olabilirsiniz. Reklam hesabınızı yalnızca e-postanızla açın; reklamınızı hazırlayın, ödeyin, sonuçlarını izleyin.</p>
            <a href={FIRMA_HESABI} className="mt-auto rounded-full bg-[#D63F00] px-6 py-2.5 text-base font-bold text-white transition-colors hover:bg-[#AD3300]">Reklam hesabı açın</a>
          </div>
        </div>
        <div className="flex flex-col gap-1.5 pt-4">
          <h3 className="text-lg font-bold text-[#1C1917]">Konuşarak ilerlemek isterseniz</h3>
          <p className="text-sm text-zinc-600">Formu doldurun, sizi bir iş günü içinde arayalım.</p>
        </div>
        {durum === 'gitti' ? (
          <p role="status" className="border-t border-zinc-200 pt-5 text-base text-[#1C1917]">
            <strong>Talebiniz bize ulaştı.</strong> Bir iş günü içinde sizi arayacağız.
          </p>
        ) : (
          <form onSubmit={gonder} className="grid gap-5 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#1C1917]">
              Reklam alanı
              <select value={alan} onChange={(e) => setAlan(e.target.value as 'il' | 'turkiye')} className={alanStili}>
                <option value="il">{sehir.ad} il reklamı</option>
                <option value="turkiye">Türkiye geneli reklam</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#1C1917]">
              Süre
              <select value={sure} onChange={(e) => setSure(e.target.value as Sure)} className={alanStili}>
                {SURELER.map(([k, ad]) => (
                  <option key={k} value={k}>{ad}, {tl(fiyatlar(alan)[k])}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#1C1917]">
              Firma ya da işletme adı
              <input name="firma" required minLength={2} maxLength={150} autoComplete="organization" className={alanStili} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#1C1917]">
              Ad soyad
              <input name="ad" required minLength={3} maxLength={120} autoComplete="name" className={alanStili} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#1C1917]">
              Telefon
              <input name="telefon" type="tel" required autoComplete="tel" className={alanStili} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#1C1917]">
              E-posta (isteğe bağlı)
              <input name="eposta" type="email" autoComplete="email" className={alanStili} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#1C1917] sm:col-span-2">
              Not (isteğe bağlı)
              <textarea name="notu" rows={3} maxLength={500} className={alanStili} />
            </label>
            {/* Otomatik form dolduranlar için; insanlar görmez */}
            <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            <div className="flex flex-col gap-3 sm:col-span-2">
              {hata && <p role="alert" className="text-sm font-semibold text-red-700">{hata}</p>}
              <button type="submit" disabled={durum === 'gidiyor'} className="self-start rounded-full bg-[#D63F00] px-7 py-3 text-base font-bold text-white transition-colors hover:bg-[#AD3300] disabled:opacity-60">
                {durum === 'gidiyor' ? 'Gönderiliyor…' : 'Talebi gönder'}
              </button>
              <p className="text-xs leading-relaxed text-zinc-500">
                Bilgilerinizi yalnızca talebinizi yanıtlamak için kullanırız.{' '}
                <Link href="/kvkk#reklam-talebi" className="underline">Aydınlatma metni</Link>
              </p>
            </div>
          </form>
        )}
      </section>
    </>
  );
}
