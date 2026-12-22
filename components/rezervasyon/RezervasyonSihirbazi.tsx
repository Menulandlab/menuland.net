'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Loader2, Mail, MessageCircle, Phone } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { girisAdresi } from '@/lib/guvenliYol';
import CizgiliEtiket from '@/components/blog/CizgiliEtiket';
import { rezervasyonGonder, type RezervasyonSonucu } from '@/app/actions/rezervasyon';
import {
  AYLAR,
  GUNLER_KISA,
  KAPALI_NEDENLERI,
  ULKE_KODLARI,
  ayTablosu,
  gunKapaliMi,
  kisaTarih,
  tarihDegeri,
  uzunTarih,
  type FormBilgisi,
  type SaatDurumu,
  type SaatlerYaniti,
} from '@/lib/rezervasyon';

/**
 * Dört adımlı rezervasyon (k105, c133, 21.12.2026): Tarih → Saat → Misafir → Tamamla.
 * Ayarlar ve müsaitlik canlı olarak API'den okunur (/api-proxy); talep sunucu eylemiyle gönderilir.
 * Hesapsız ziyaretçi de rezervasyon yapabilir (işletmeler bu sayfayı Instagram profiline koyar); o zaman e-posta istenir
 * ve onay ya da ret bilgisi e-postayla gider. Giriş yapan kullanıcının rezervasyonu hesabına yazılır.
 * İşletme WhatsApp'tan yanıtlıyorsa (k114) e-posta istenmez; talep kaydedilince ziyaretçi hazır mesajı WhatsApp'tan
 * işletmeye kendisi gönderir. Bağlantı gerçek bir <a> olmalı: iPhone, kod ile açılan pencereyi engelliyor.
 */

type Adim = 1 | 2 | 3 | 4;
type Durum = 'yukleniyor' | 'hazir' | 'kapali' | 'hata';

interface Props {
  isletmeNo: number;
  isletmeAdi: string;
  isletmeYolu: string;
  /** Form okunamazsa gösterilecek işletme telefonu. */
  yedekTelefon?: string | null;
}

const anaDugme =
  'inline-flex items-center justify-center gap-2 rounded-full bg-[#D63F00] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#AD3300] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00] disabled:cursor-not-allowed disabled:opacity-50';
const ikinciDugme =
  'inline-flex items-center justify-center gap-2 rounded-full border border-zinc-300 px-5 py-2.5 text-sm font-bold text-[#1C1917] transition-colors hover:border-[#D63F00] hover:text-[#D63F00]';
const girdi =
  'w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-base text-[#1C1917] transition-colors focus:border-[#FF4D00] focus:outline-none focus:ring-1 focus:ring-[#FF4D00]';
const etiket = 'mb-1 block text-[11px] font-bold uppercase tracking-wider text-zinc-500';

async function apiOku<T>(yol: string): Promise<{ durum: number; veri: T | null; kod?: string }> {
  const yanit = await fetch(`/api-proxy${yol}`, { cache: 'no-store', headers: { Accept: 'application/json' } });
  const metin = await yanit.text();
  if (metin.trimStart().startsWith('<')) throw new Error('html');
  const json = JSON.parse(metin) as { success?: boolean; data?: T; error_code?: string };
  return { durum: yanit.status, veri: json.success ? (json.data ?? null) : null, kod: json.error_code };
}

function telBaglanti(tel: string): string {
  const rakam = tel.replace(/[^\d+]/g, '');
  return `tel:${rakam.startsWith('+') ? rakam : rakam.startsWith('0') ? `+9${rakam}` : `+90${rakam}`}`;
}

/** Sihirbazın açılmasından bu yana geçen saniye (tuzak denetimi: insan formu birkaç saniyede bitiremez). */
function gecenSaniye(baslangic: number): number {
  return baslangic > 0 ? (Date.now() - baslangic) / 1000 : 0;
}

function simdi(): number {
  return Date.now();
}

function adSoyadAyir(tam: string | undefined): { ad: string; soyad: string } {
  const parcalar = String(tam || '').trim().split(/\s+/).filter(Boolean);
  if (parcalar.length < 2) return { ad: parcalar[0] || '', soyad: '' };
  return { ad: parcalar.slice(0, -1).join(' '), soyad: parcalar[parcalar.length - 1] };
}

export default function RezervasyonSihirbazi({ isletmeNo, isletmeAdi, isletmeYolu, yedekTelefon }: Props) {
  const { user, isAuthenticated, isLoading: oturumYukleniyor } = useAuth();
  const baslangic = useRef(0);
  const ust = useRef<HTMLDivElement>(null);
  const saklamaAnahtari = `menuland_rezervasyon_${isletmeNo}`;

  const [form, setForm] = useState<FormBilgisi | null>(null);
  const [formDurumu, setFormDurumu] = useState<Durum>('yukleniyor');
  const [adim, setAdim] = useState<Adim>(1);

  const [gorunenAy, setGorunenAy] = useState<{ yil: number; ay: number } | null>(null);
  const [tarih, setTarih] = useState<string | null>(null);
  const [saatler, setSaatler] = useState<SaatlerYaniti | null>(null);
  const [saatDurumu, setSaatDurumu] = useState<Durum | 'bos'>('bos');
  const [saat, setSaat] = useState<SaatDurumu | null>(null);
  const [alan, setAlan] = useState<string | null>(null);
  const [kisi, setKisi] = useState<number | null>(null);

  // Giriş yapan kullanıcıda ad, soyad ve telefon hesaptan dolu gelir; ziyaretçi değiştirirse onun yazdığı kullanılır.
  const hesap = adSoyadAyir(user?.name);
  const [adGirdisi, setAd] = useState<string | null>(null);
  const [soyadGirdisi, setSoyad] = useState<string | null>(null);
  const [telefonGirdisi, setTelefon] = useState<string | null>(null);
  const ad = adGirdisi ?? hesap.ad;
  const soyad = soyadGirdisi ?? hesap.soyad;
  const telefon = telefonGirdisi ?? (user?.phone ? String(user.phone) : '');
  const [ulke, setUlke] = useState('+90');
  const [eposta, setEposta] = useState('');
  const [epostaZorunlu, setEpostaZorunlu] = useState(false);
  const [alerjiVar, setAlerjiVar] = useState<boolean | null>(null);
  const [alerjiNotu, setAlerjiNotu] = useState('');
  const [alerjiRizasi, setAlerjiRizasi] = useState(false);
  const [ozelGunler, setOzelGunler] = useState<string[]>([]);
  const [fatura, setFatura] = useState<boolean | null>(null);
  const [not, setNot] = useState('');
  const [kuralOnaylari, setKuralOnaylari] = useState<boolean[]>([]);
  const [tuzak, setTuzak] = useState('');

  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState<{ mesaj: string; hatalar: string[]; saateDon: boolean } | null>(null);
  const [sonuc, setSonuc] = useState<Extract<RezervasyonSonucu, { ok: true }> | null>(null);
  const [whatsappAcildi, setWhatsappAcildi] = useState(false);
  const [geriYukleme, setGeriYukleme] = useState<{ tarih: string; saat: string; alan: string | null; kisi: number } | null>(null);

  // ---- form bilgisi (okumaSayaci "Yeniden dene" ile artar)
  const [okumaSayaci, setOkumaSayaci] = useState(0);
  useEffect(() => {
    let iptal = false;
    baslangic.current = simdi();
    (async () => {
      try {
        const { durum, veri } = await apiOku<FormBilgisi>(`/reservation/form/${isletmeNo}`);
        if (iptal) return;
        if (durum === 404) {
          setFormDurumu('kapali');
          return;
        }
        if (!veri) throw new Error('bos');
        setForm(veri);
        const b = tarihDegeri(veri.bugun);
        setGorunenAy({ yil: b.getUTCFullYear(), ay: b.getUTCMonth() });
        setKuralOnaylari(veri.kurallar.map(() => false));
        setFormDurumu('hazir');
        // Girişten dönen ziyaretçinin seçimleri (girişe gitmeden önce saklandı)
        try {
          const ham = sessionStorage.getItem(saklamaAnahtari);
          if (ham) {
            sessionStorage.removeItem(saklamaAnahtari);
            const s = JSON.parse(ham);
            if (s && typeof s.tarih === 'string' && typeof s.saat === 'string') setGeriYukleme(s);
          }
        } catch {
          // Saklama alanı kapalıysa ziyaretçi seçimleri yeniden yapar.
        }
      } catch {
        if (!iptal) setFormDurumu('hata');
      }
    })();
    return () => {
      iptal = true;
    };
  }, [isletmeNo, okumaSayaci, saklamaAnahtari]);

  const formuOku = () => {
    setFormDurumu('yukleniyor');
    setOkumaSayaci((n) => n + 1);
  };

  const yukariKaydir = () => {
    requestAnimationFrame(() => {
      const ogeler = ust.current?.getBoundingClientRect();
      if (ogeler && ogeler.top < 0) ust.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const adimaGit = (a: Adim) => {
    setAdim(a);
    setHata(null);
    yukariKaydir();
  };

  // ---- saatler
  const saatleriOku = useCallback(
    async (gun: string): Promise<SaatlerYaniti | null> => {
      setSaatDurumu('yukleniyor');
      setSaatler(null);
      try {
        const { veri } = await apiOku<SaatlerYaniti>(`/reservation/slots/${isletmeNo}?date=${gun}`);
        if (!veri) throw new Error('bos');
        setSaatler(veri);
        setSaatDurumu('hazir');
        return veri;
      } catch {
        setSaatDurumu('hata');
        return null;
      }
    },
    [isletmeNo],
  );

  useEffect(() => {
    if (!geriYukleme) return;
    (async () => {
      const g = geriYukleme;
      setGeriYukleme(null);
      setTarih(g.tarih);
      const veri = await saatleriOku(g.tarih);
      const bulunan = veri?.donemler.flatMap((d) => d.saatler).find((s) => s.saat === g.saat && s.musait);
      if (!bulunan) {
        setAdim(2);
        return;
      }
      setSaat(bulunan);
      setAlan(g.alan);
      setKisi(g.kisi);
      setAdim(4);
    })();
  }, [geriYukleme, saatleriOku]);

  const tarihSec = (gun: string) => {
    setTarih(gun);
    setSaat(null);
    setAlan(null);
    setKisi(null);
    saatleriOku(gun);
    adimaGit(2);
  };

  const saatSec = (s: SaatDurumu) => {
    setSaat(s);
    // Seçili alanda bu saatte yer yoksa alan ve kişi seçimi sıfırlanır.
    if (alan && !s.alanlar.find((x) => x.kod === alan)?.musait) setAlan(null);
    setKisi(null);
    adimaGit(3);
  };

  // ---- misafir
  const alanVar = (form?.alanlar.length ?? 0) > 0;
  const enFazla = useMemo(() => {
    if (!form || !saat) return 0;
    if (alanVar) {
      if (!alan) return 0;
      return Math.min(form.en_fazla_kisi, saat.alanlar.find((x) => x.kod === alan)?.en_fazla ?? 0);
    }
    return Math.min(form.en_fazla_kisi, saat.en_fazla);
  }, [form, saat, alan, alanVar]);
  const alanAdi = form?.alanlar.find((x) => x.kod === alan)?.ad ?? null;

  // ---- gönderim
  const girisliGonderim = isAuthenticated && !epostaZorunlu;
  const whatsappla = form?.whatsapp === true;
  const epostaGerekli = !girisliGonderim && !whatsappla;
  const eksikler = (): string[] => {
    const h: string[] = [];
    if (!ad.trim()) h.push('Adınızı yazın');
    if (!soyad.trim()) h.push('Soyadınızı yazın');
    if (telefon.replace(/\D/g, '').length < 7) h.push('Telefon numaranızı yazın');
    if (epostaGerekli) {
      if (!eposta.trim()) h.push('Onay bilgisini gönderebilmemiz için e-posta adresinizi yazın');
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta.trim())) h.push('Geçerli bir e-posta adresi yazın');
    }
    if (form?.sorular.alerji && alerjiVar === true) {
      if (!alerjiNotu.trim()) h.push('Alerji ya da beslenme tercihinizi yazın');
      else if (!alerjiRizasi) h.push('Alerji bilginizin işletmeyle paylaşılması için açık rıza kutusunu işaretleyin');
    }
    if (kuralOnaylari.some((x) => !x)) h.push('İşletmenin kurallarını onaylayın');
    return h;
  };

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !tarih || !saat || !kisi) return;
    const eksik = eksikler();
    if (eksik.length) {
      setHata({ mesaj: 'Lütfen eksikleri tamamlayın.', hatalar: eksik, saateDon: false });
      return;
    }
    setGonderiliyor(true);
    setHata(null);
    try {
      const s = await rezervasyonGonder({
        isletmeNo,
        tarih,
        saat: saat.saat,
        kisi,
        alanKodu: alan,
        ad,
        soyad,
        telefonUlke: ulke,
        telefon,
        eposta: epostaGerekli ? eposta : '',
        alerjiVar: alerjiVar === true,
        alerjiNotu,
        alerjiRizasi,
        ozelGunler,
        faturaIstiyor: fatura === true,
        not,
        kurallarOnay: kuralOnaylari.every(Boolean),
        webSitesi: tuzak,
        doldurmaSn: gecenSaniye(baslangic.current),
      });
      if (s.ok) {
        setSonuc(s);
        yukariKaydir();
        return;
      }
      if (s.epostaIstendi && !epostaGerekli) {
        setEpostaZorunlu(true);
        // İşletme bu arada WhatsApp'tan yanıtlamayı kapattıysa e-posta alanı açılır.
        if (whatsappla) setForm({ ...form, whatsapp: false });
      }
      const saateDon = s.kod === 'DOLU' || s.kod === 'SAAT_KAPALI';
      setHata({ mesaj: s.hatalar.length ? 'Talebiniz gönderilemedi.' : s.mesaj, hatalar: s.hatalar, saateDon });
    } catch {
      setHata({ mesaj: 'Talebiniz şu anda gönderilemedi. Lütfen biraz sonra yeniden deneyin.', hatalar: [], saateDon: false });
    } finally {
      setGonderiliyor(false);
    }
  };

  const saateDon = () => {
    if (tarih) saatleriOku(tarih);
    setSaat(null);
    setKisi(null);
    adimaGit(2);
  };

  const giriseGit = () => {
    try {
      if (tarih && saat && kisi) {
        sessionStorage.setItem(saklamaAnahtari, JSON.stringify({ tarih, saat: saat.saat, alan, kisi }));
      }
    } catch {
      // Saklanamazsa giriş sonrası seçimler yeniden yapılır.
    }
    window.location.href = girisAdresi(`/business/${isletmeNo}/rezervasyon`);
  };

  // ------------------------------------------------------------------ görünüm

  if (formDurumu === 'yukleniyor') {
    return (
      <div className="flex items-center gap-2 py-16 text-sm text-zinc-500" role="status">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Rezervasyon takvimi yükleniyor…
      </div>
    );
  }
  if (formDurumu === 'kapali' || formDurumu === 'hata' || !form || !gorunenAy) {
    return (
      <div className="flex flex-col gap-4 border-t-2 border-[#1C1917] pt-5">
        <p className="text-base leading-relaxed text-zinc-700">
          {formDurumu === 'kapali'
            ? `${isletmeAdi} şu anda Menuland üzerinden rezervasyon almıyor.`
            : 'Rezervasyon takvimi şu anda açılamadı.'}
          {yedekTelefon ? ' Rezervasyon için işletmeyi arayabilirsiniz.' : ''}
        </p>
        <div className="flex flex-wrap gap-3">
          {formDurumu === 'hata' && (
            <button type="button" onClick={formuOku} className={anaDugme}>
              Yeniden dene
            </button>
          )}
          {yedekTelefon && (
            <a href={telBaglanti(yedekTelefon)} className={ikinciDugme}>
              <Phone className="h-4 w-4" aria-hidden="true" /> {yedekTelefon}
            </a>
          )}
          <Link href={isletmeYolu} className={ikinciDugme}>
            İşletme sayfasına dön
          </Link>
        </div>
      </div>
    );
  }

  if (sonuc) {
    const wa = sonuc.whatsappAdresi;
    const telefonu = form.buyuk_grup.telefon || yedekTelefon || '';
    return (
      <div ref={ust} className="flex scroll-mt-24 flex-col gap-5 border-t-2 border-[#1C1917] pt-6" role="status">
        {wa && !whatsappAcildi ? (
          <MessageCircle className="h-10 w-10 text-[#D63F00]" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="h-10 w-10 text-emerald-600" aria-hidden="true" />
        )}
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-black tracking-tight text-[#1C1917]">
            {!wa ? 'Talebiniz işletmeye iletildi' : whatsappAcildi ? 'WhatsApp açıldı' : 'Son adım: Mesajınızı WhatsApp’tan gönderin'}
          </h2>
          {wa ? (
            <p className="text-base leading-relaxed text-zinc-700">
              {whatsappAcildi
                ? `Hazır mesajı gönderdiyseniz işiniz bitti. ${isletmeAdi} size WhatsApp'tan yanıt verecek; rezervasyonunuz işletme onaylayınca kesinleşir.`
                : `Mesajınız hazır. Aşağıdaki düğme ${isletmeAdi} ile WhatsApp sohbetini açar; mesajı gönderdiğinizde talebiniz işletmeye ulaşır.`}
            </p>
          ) : (
            <p className="text-base leading-relaxed text-zinc-700">
              {isletmeAdi} talebinizi onayladığında size haber vereceğiz.{' '}
              {sonuc.epostaGidecek
                ? `Onay ya da ret bilgisini ${eposta.trim()} adresine e-postayla göndereceğiz.`
                : 'Durumunu Menuland uygulamasından ve Rezervasyonlarım sayfasından takip edebilirsiniz.'}
            </p>
          )}
          {!wa && sonuc.girisli && (
            <p className="text-sm font-semibold text-emerald-800">Rezervasyonunuz onaylanınca 50 PuanLand puanı kazanacaksınız.</p>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-zinc-200 py-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Tarih</dt>
            <dd className="mt-0.5 font-semibold text-[#1C1917]">{tarih ? uzunTarih(tarih) : ''}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Saat</dt>
            <dd className="mt-0.5 font-semibold text-[#1C1917]">{saat?.saat}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Misafir</dt>
            <dd className="mt-0.5 font-semibold text-[#1C1917]">{kisi} kişi</dd>
          </div>
          {alanAdi && (
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Alan</dt>
              <dd className="mt-0.5 font-semibold text-[#1C1917]">{alanAdi}</dd>
            </div>
          )}
        </dl>
        <div className="flex flex-wrap gap-3">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => setWhatsappAcildi(true)} className={whatsappAcildi ? ikinciDugme : anaDugme}>
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> {whatsappAcildi ? 'WhatsApp’ı yeniden aç' : 'WhatsApp’ta aç ve gönder'}
            </a>
          )}
          <Link href={isletmeYolu} className={wa && !whatsappAcildi ? ikinciDugme : anaDugme}>
            İşletme sayfasına dön
          </Link>
          {sonuc.girisli && (
            <Link href="/rezervasyonlarim" className={ikinciDugme}>
              Rezervasyonlarım
            </Link>
          )}
        </div>
        {wa && (
          <p className="text-sm leading-relaxed text-zinc-500">
            {telefonu ? (
              <>
                WhatsApp kullanmıyorsanız işletmeyi arayabilirsiniz:{' '}
                <a href={telBaglanti(telefonu)} className="font-semibold text-[#AD3300] underline underline-offset-2">
                  {telefonu}
                </a>
                .{' '}
              </>
            ) : null}
            Alerjiniz ya da özel beslenme ihtiyacınız varsa işletmeye sohbette ayrıca yazın.
          </p>
        )}
      </div>
    );
  }

  const adimlar: { no: Adim; ad: string; deger: string | null; acik: boolean }[] = [
    { no: 1, ad: 'Tarih', deger: tarih ? kisaTarih(tarih) : null, acik: true },
    { no: 2, ad: 'Saat', deger: saat?.saat ?? null, acik: !!tarih },
    { no: 3, ad: 'Misafir', deger: kisi ? `${kisi} kişi${alanAdi ? ` · ${alanAdi}` : ''}` : null, acik: !!saat },
    { no: 4, ad: 'Tamamla', deger: null, acik: !!kisi },
  ];

  return (
    <div ref={ust} className="flex scroll-mt-24 flex-col gap-6">
      {/* Adımlar */}
      <ol className="grid grid-cols-4 border-y border-zinc-200" aria-label="Rezervasyon adımları">
        {adimlar.map((a) => {
          const etkin = adim === a.no;
          return (
            <li key={a.no} className="min-w-0">
              <button
                type="button"
                disabled={!a.acik || etkin}
                onClick={() => adimaGit(a.no)}
                aria-current={etkin ? 'step' : undefined}
                className={`flex w-full min-w-0 flex-col items-start gap-0.5 border-b-2 px-1 py-3 text-left transition-colors sm:px-3 ${
                  etkin ? 'border-[#FF4D00]' : 'border-transparent'
                } ${a.acik && !etkin ? 'hover:bg-orange-50/60' : ''} disabled:cursor-default`}
              >
                <span className={`text-[10px] font-bold uppercase tracking-[0.14em] ${etkin ? 'text-[#AD3300]' : 'text-zinc-500'}`}>
                  {a.no}. {a.ad}
                </span>
                <span className={`w-full truncate text-sm font-semibold ${a.deger ? 'text-[#1C1917]' : 'text-zinc-300'}`}>
                  {a.deger ?? '—'}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* 1. Tarih */}
      {adim === 1 && (
        <Takvim
          form={form}
          ay={gorunenAy}
          ayDegistir={setGorunenAy}
          secili={tarih}
          sec={tarihSec}
        />
      )}

      {/* 2. Saat */}
      {adim === 2 && tarih && (
        <section aria-labelledby="saat-baslik" className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <CizgiliEtiket kucuk>{uzunTarih(tarih)}</CizgiliEtiket>
            <h2 id="saat-baslik" className="text-xl font-black tracking-tight text-[#1C1917]">Saat seçin</h2>
          </div>
          {saatDurumu === 'yukleniyor' && (
            <p className="flex items-center gap-2 text-sm text-zinc-500" role="status">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Saatler yükleniyor…
            </p>
          )}
          {saatDurumu === 'hata' && (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-zinc-700">Saatler şu anda okunamadı.</p>
              <button type="button" onClick={() => saatleriOku(tarih)} className={ikinciDugme}>
                Yeniden dene
              </button>
            </div>
          )}
          {saatDurumu === 'hazir' && saatler && !saatler.acik && (
            <div className="flex flex-col items-start gap-3">
              <p className="text-base text-zinc-700">{KAPALI_NEDENLERI[saatler.neden ?? 'saat_kalmadi']} Lütfen başka bir gün seçin.</p>
              <button type="button" onClick={() => adimaGit(1)} className={ikinciDugme}>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Başka gün seçin
              </button>
            </div>
          )}
          {saatDurumu === 'hazir' &&
            saatler?.acik &&
            saatler.donemler.map((d) => (
              <div key={d.ad} className="flex flex-col gap-3">
                <h3 className="text-sm font-bold text-[#1C1917]">{d.ad}</h3>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
                  {d.saatler.map((s) => {
                    const secili = saat?.saat === s.saat;
                    return (
                      <button
                        key={s.saat}
                        type="button"
                        disabled={!s.musait}
                        onClick={() => saatSec(s)}
                        aria-pressed={secili}
                        aria-label={`${s.saat}, ${s.musait ? 'müsait' : 'dolu'}`}
                        className={`flex flex-col items-center rounded-xl border px-2 py-2.5 transition-colors ${
                          secili
                            ? 'border-[#D63F00] bg-[#D63F00] text-white'
                            : s.musait
                              ? 'border-zinc-300 text-[#1C1917] hover:border-[#D63F00]'
                              : 'cursor-not-allowed border-zinc-200 bg-zinc-50 text-zinc-400'
                        }`}
                      >
                        <span className="text-base font-bold">{s.saat}</span>
                        <span className={`text-[11px] font-semibold ${secili ? 'text-white/90' : s.musait ? 'text-emerald-700' : 'text-zinc-400'}`}>
                          {s.musait ? 'müsait' : 'dolu'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
        </section>
      )}

      {/* 3. Misafir */}
      {adim === 3 && saat && (
        <section aria-labelledby="misafir-baslik" className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <CizgiliEtiket kucuk>{tarih ? `${kisaTarih(tarih)} · ${saat.saat}` : saat.saat}</CizgiliEtiket>
            <h2 id="misafir-baslik" className="text-xl font-black tracking-tight text-[#1C1917]">Kaç kişi geleceksiniz?</h2>
          </div>

          {alanVar && (
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-bold text-[#1C1917]">Alan seçin</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {form.alanlar.map((x) => {
                  const durum = saat.alanlar.find((y) => y.kod === x.kod);
                  const musait = !!durum?.musait;
                  const secili = alan === x.kod;
                  return (
                    <button
                      key={x.kod}
                      type="button"
                      disabled={!musait}
                      aria-pressed={secili}
                      onClick={() => {
                        setAlan(x.kod);
                        if (kisi && durum && kisi > Math.min(form.en_fazla_kisi, durum.en_fazla)) setKisi(null);
                      }}
                      className={`flex flex-col items-start rounded-xl border px-4 py-3 text-left transition-colors ${
                        secili
                          ? 'border-[#D63F00] bg-[#D63F00] text-white'
                          : musait
                            ? 'border-zinc-300 text-[#1C1917] hover:border-[#D63F00]'
                            : 'cursor-not-allowed border-zinc-200 bg-zinc-50 text-zinc-400'
                      }`}
                    >
                      <span className="text-base font-bold">{x.ad}</span>
                      <span className={`text-[11px] font-semibold ${secili ? 'text-white/90' : musait ? 'text-emerald-700' : 'text-zinc-400'}`}>
                        {musait ? 'müsait' : 'dolu'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-bold text-[#1C1917]">Misafir sayısı</h3>
            {alanVar && !alan ? (
              <p className="text-sm text-zinc-500">Önce bir alan seçin.</p>
            ) : (
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {Array.from({ length: form.en_fazla_kisi }, (_, i) => i + 1).map((n) => {
                  const uygun = n <= enFazla;
                  const secili = kisi === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={!uygun}
                      aria-pressed={secili}
                      aria-label={`${n} kişi${uygun ? '' : ', bu saatte yer yok'}`}
                      onClick={() => setKisi(n)}
                      className={`rounded-xl border py-3 text-base font-bold transition-colors ${
                        secili
                          ? 'border-[#D63F00] bg-[#D63F00] text-white'
                          : uygun
                            ? 'border-zinc-300 text-[#1C1917] hover:border-[#D63F00]'
                            : 'cursor-not-allowed border-zinc-200 bg-zinc-50 text-zinc-300'
                      }`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 border-l-2 border-[#FF4D00] bg-orange-50/60 px-4 py-3">
            <p className="text-sm font-bold text-[#1C1917]">Kalabalık bir grup musunuz?</p>
            <p className="text-sm text-zinc-700">
              {form.en_fazla_kisi} kişiden kalabalık gruplar için işletmeyle doğrudan iletişime geçin.
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
              {(form.buyuk_grup.telefon || yedekTelefon) && (
                <a href={telBaglanti(form.buyuk_grup.telefon || String(yedekTelefon))} className="inline-flex items-center gap-1.5 text-[#AD3300] hover:underline">
                  <Phone className="h-4 w-4" aria-hidden="true" /> {form.buyuk_grup.telefon || yedekTelefon}
                </a>
              )}
              {form.buyuk_grup.eposta && (
                <a href={`mailto:${form.buyuk_grup.eposta}`} className="inline-flex items-center gap-1.5 text-[#AD3300] hover:underline">
                  <Mail className="h-4 w-4" aria-hidden="true" /> {form.buyuk_grup.eposta}
                </a>
              )}
            </div>
          </div>

          <div>
            <button type="button" disabled={!kisi || (alanVar && !alan)} onClick={() => adimaGit(4)} className={anaDugme}>
              Devam et <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* 4. Tamamla */}
      {adim === 4 && saat && kisi && (
        <form onSubmit={gonder} noValidate aria-labelledby="tamamla-baslik" className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <CizgiliEtiket kucuk>
              {tarih ? `${kisaTarih(tarih)} · ${saat.saat} · ${kisi} kişi${alanAdi ? ` · ${alanAdi}` : ''}` : ''}
            </CizgiliEtiket>
            <h2 id="tamamla-baslik" className="text-xl font-black tracking-tight text-[#1C1917]">Bilgileriniz</h2>
          </div>

          {!oturumYukleniyor && !isAuthenticated && (
            <p className="text-sm leading-relaxed text-zinc-600">
              Menuland hesabınız varsa{' '}
              <button type="button" onClick={giriseGit} className="font-bold text-[#AD3300] underline underline-offset-2">
                giriş yapın
              </button>
              : {whatsappla
                ? 'bilgileriniz dolu gelir ve talebiniz hesabınızda görünür.'
                : 'bilgileriniz dolu gelir ve onaylanan rezervasyondan 50 PuanLand puanı kazanırsınız.'}{' '}
              Hesap açmadan da devam edebilirsiniz.
            </p>
          )}

          {/* Botlar için gizli alan; insan görmez ve doldurmaz */}
          <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
            <label>
              Web siteniz
              <input type="text" tabIndex={-1} autoComplete="off" value={tuzak} onChange={(e) => setTuzak(e.target.value)} />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rz-ad" className={etiket}>
                Ad <span className="text-[#FF4D00]">*</span>
              </label>
              <input id="rz-ad" className={girdi} autoComplete="given-name" maxLength={50} value={ad} onChange={(e) => setAd(e.target.value)} />
            </div>
            <div>
              <label htmlFor="rz-soyad" className={etiket}>
                Soyad <span className="text-[#FF4D00]">*</span>
              </label>
              <input id="rz-soyad" className={girdi} autoComplete="family-name" maxLength={50} value={soyad} onChange={(e) => setSoyad(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="rz-telefon" className={etiket}>
                Telefon <span className="text-[#FF4D00]">*</span>
              </label>
              <div className="flex gap-2">
                <select
                  aria-label="Ülke kodu"
                  className={`${girdi.replace('w-full ', '')} w-28 shrink-0 sm:w-44`}
                  value={ulke}
                  onChange={(e) => setUlke(e.target.value)}
                >
                  {ULKE_KODLARI.map((u) => (
                    <option key={u.kod + u.ad} value={u.kod}>
                      {u.kod} {u.ad}
                    </option>
                  ))}
                </select>
                <input
                  id="rz-telefon"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  className={`${girdi} min-w-0 flex-1`}
                  placeholder={ulke === '+90' ? '5XX XXX XX XX' : ''}
                  maxLength={20}
                  value={telefon}
                  onChange={(e) => setTelefon(e.target.value)}
                />
              </div>
            </div>
            {epostaGerekli && (
              <div className="sm:col-span-2">
                <label htmlFor="rz-eposta" className={etiket}>
                  E-posta <span className="text-[#FF4D00]">*</span>
                </label>
                <input
                  id="rz-eposta"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  className={girdi}
                  maxLength={150}
                  value={eposta}
                  onChange={(e) => setEposta(e.target.value)}
                />
                <p className="mt-1 text-xs text-zinc-500">Talebiniz onaylandığında ya da reddedildiğinde bu adrese e-posta göndereceğiz.</p>
              </div>
            )}
          </div>

          {form.sorular.alerji && (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 text-sm font-bold text-[#1C1917]">Alerjiniz ya da özel beslenme ihtiyacınız var mı?</legend>
              <EvetHayir ad="alerji" deger={alerjiVar} degistir={(v) => { setAlerjiVar(v); if (!v) { setAlerjiNotu(''); setAlerjiRizasi(false); } }} />
              {alerjiVar && (
                <div className="flex flex-col gap-3">
                  <textarea
                    aria-label="Alerji ya da beslenme bilgisi"
                    className={`${girdi} resize-none`}
                    rows={2}
                    maxLength={500}
                    placeholder="Örn: Fıstık alerjim var; glutensiz beslenirim."
                    value={alerjiNotu}
                    onChange={(e) => setAlerjiNotu(e.target.value)}
                  />
                  <label className="flex items-start gap-3 text-sm leading-relaxed text-zinc-700">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 shrink-0 accent-[#D63F00]"
                      checked={alerjiRizasi}
                      onChange={(e) => setAlerjiRizasi(e.target.checked)}
                    />
                    <span>
                      Yazdığım alerji ve beslenme bilgisinin (sağlık verisi) yalnızca bu rezervasyon için {form.isletme.ad} ile
                      paylaşılmasına ve rezervasyon saatinden 30 gün sonra silinmek üzere saklanmasına açık rıza veriyorum.{' '}
                      <Link href="/kvkk#alerji-acik-riza" target="_blank" className="font-semibold text-[#AD3300] underline underline-offset-2">
                        Açık rıza metni
                      </Link>
                    </span>
                  </label>
                  <p className="text-xs text-zinc-500">Rıza vermek zorunda değilsiniz; bu durumda alerjinizi işletmeye telefonla bildirebilirsiniz.</p>
                </div>
              )}
            </fieldset>
          )}

          {form.sorular.ozel_gun && form.ozel_gun_secenekleri.length > 0 && (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 text-sm font-bold text-[#1C1917]">
                Özel bir gün mü? <span className="font-normal text-zinc-500">(isteğe bağlı)</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {form.ozel_gun_secenekleri.map((o) => {
                  const secili = ozelGunler.includes(o.kod);
                  return (
                    <button
                      key={o.kod}
                      type="button"
                      aria-pressed={secili}
                      onClick={() => setOzelGunler((l) => (secili ? l.filter((k) => k !== o.kod) : [...l, o.kod]))}
                      className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                        secili ? 'border-[#D63F00] bg-[#D63F00] text-white' : 'border-zinc-300 text-[#1C1917] hover:border-[#D63F00]'
                      }`}
                    >
                      {o.ad}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {form.sorular.fatura && (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 text-sm font-bold text-[#1C1917]">Fatura istiyor musunuz?</legend>
              <EvetHayir ad="fatura" deger={fatura} degistir={setFatura} />
            </fieldset>
          )}

          <div>
            <label htmlFor="rz-not" className={etiket}>
              Eklemek istedikleriniz <span className="font-normal normal-case tracking-normal">(isteğe bağlı)</span>
            </label>
            <textarea id="rz-not" className={`${girdi} resize-none`} rows={2} maxLength={1000} value={not} onChange={(e) => setNot(e.target.value)} placeholder="Örn: Pencere kenarı olursa seviniriz." />
          </div>

          {form.bilgi_kutulari.length > 0 && (
            <div className="flex flex-col gap-3">
              {form.bilgi_kutulari.map((b, i) => (
                <div key={i} className="border-l-2 border-zinc-300 pl-4">
                  <p className="text-sm font-bold text-[#1C1917]">{b.baslik}</p>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-zinc-700">{b.metin}</p>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs leading-relaxed text-zinc-500">
            Bilgileriniz, rezervasyonunuzun {form.isletme.ad} tarafından değerlendirilmesi ve size durumunun bildirilmesi için
            işlenir.{' '}
            <Link href="/kvkk#rezervasyon" target="_blank" className="font-semibold text-[#AD3300] underline underline-offset-2">
              Aydınlatma Metni
            </Link>
            &apos;ni okudum ve anladım.
          </p>

          {form.kurallar.length > 0 && (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 text-sm font-bold text-[#1C1917]">İşletmenin kuralları</legend>
              {form.kurallar.map((k, i) => (
                <label key={i} className="flex items-start gap-3 text-sm leading-relaxed text-zinc-700">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 shrink-0 accent-[#D63F00]"
                    checked={!!kuralOnaylari[i]}
                    onChange={(e) => setKuralOnaylari((l) => l.map((x, j) => (j === i ? e.target.checked : x)))}
                  />
                  <span>{k}</span>
                </label>
              ))}
            </fieldset>
          )}

          {hata && (
            <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
              <p className="flex items-start gap-2 font-semibold">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {hata.mesaj}
              </p>
              {hata.hatalar.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-10">
                  {hata.hatalar.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              )}
              {hata.saateDon && (
                <button type="button" onClick={saateDon} className="self-start font-bold text-red-900 underline underline-offset-2">
                  Başka bir saat seçin
                </button>
              )}
            </div>
          )}

          <div>
            <button type="submit" disabled={gonderiliyor} className={`${anaDugme} w-full sm:w-auto`}>
              {gonderiliyor ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {whatsappla ? 'WhatsApp mesajımı hazırla' : 'Rezervasyonumu Tamamla'}
            </button>
            <p className="mt-2 text-xs text-zinc-500">
              {whatsappla
                ? `${form.isletme.ad} rezervasyonları WhatsApp'tan yanıtlıyor. Sonraki ekranda WhatsApp'ı açıp hazır mesajı gönderirsiniz. İşletme onaylayana kadar rezervasyonunuz kesinleşmiş sayılmaz.`
                : 'Talebiniz işletmenin onayına gönderilir; onaylanana kadar kesinleşmiş sayılmaz.'}
            </p>
          </div>
        </form>
      )}
    </div>
  );
}

function EvetHayir({ ad, deger, degistir }: { ad: string; deger: boolean | null; degistir: (v: boolean) => void }) {
  return (
    <div className="flex gap-2" role="radiogroup" aria-label={ad}>
      {[
        { v: true, yazi: 'Evet' },
        { v: false, yazi: 'Hayır' },
      ].map((s) => (
        <button
          key={s.yazi}
          type="button"
          role="radio"
          aria-checked={deger === s.v}
          onClick={() => degistir(s.v)}
          className={`min-w-24 rounded-full border px-5 py-2 text-sm font-semibold transition-colors ${
            deger === s.v ? 'border-[#D63F00] bg-[#D63F00] text-white' : 'border-zinc-300 text-[#1C1917] hover:border-[#D63F00]'
          }`}
        >
          {s.yazi}
        </button>
      ))}
    </div>
  );
}

function Takvim({
  form,
  ay,
  ayDegistir,
  secili,
  sec,
}: {
  form: FormBilgisi;
  ay: { yil: number; ay: number };
  ayDegistir: (a: { yil: number; ay: number }) => void;
  secili: string | null;
  sec: (gun: string) => void;
}) {
  const tatiller = useMemo(() => new Map(form.tatiller.map((t) => [t.tarih, t])), [form.tatiller]);
  const satirlar = ayTablosu(ay.yil, ay.ay);
  const bugun = tarihDegeri(form.bugun);
  const son = tarihDegeri(form.son_tarih);
  const oncekiVar = ay.yil > bugun.getUTCFullYear() || (ay.yil === bugun.getUTCFullYear() && ay.ay > bugun.getUTCMonth());
  const sonrakiVar = ay.yil < son.getUTCFullYear() || (ay.yil === son.getUTCFullYear() && ay.ay < son.getUTCMonth());
  const kaydir = (n: number) => {
    const t = new Date(Date.UTC(ay.yil, ay.ay + n, 1));
    ayDegistir({ yil: t.getUTCFullYear(), ay: t.getUTCMonth() });
  };
  const ayinKapaliGunleri = form.kapali_tarihler.filter((k) => k.aciklama && k.bitis.slice(0, 7) >= `${ay.yil}-${String(ay.ay + 1).padStart(2, '0')}` && k.baslangic.slice(0, 7) <= `${ay.yil}-${String(ay.ay + 1).padStart(2, '0')}`);
  const ayinTatilleri = form.tatiller.filter((t) => t.tarih.startsWith(`${ay.yil}-${String(ay.ay + 1).padStart(2, '0')}`));

  return (
    <section aria-labelledby="tarih-baslik" className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CizgiliEtiket kucuk>Tarih seçin</CizgiliEtiket>
          <h2 id="tarih-baslik" className="text-xl font-black tracking-tight text-[#1C1917]">
            {AYLAR[ay.ay]} {ay.yil}
          </h2>
        </div>
        <div className="flex gap-1">
          <button type="button" disabled={!oncekiVar} onClick={() => kaydir(-1)} aria-label="Önceki ay" className="rounded-full p-2 text-[#1C1917] hover:bg-zinc-100 disabled:opacity-25">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" disabled={!sonrakiVar} onClick={() => kaydir(1)} aria-label="Sonraki ay" className="rounded-full p-2 text-[#1C1917] hover:bg-zinc-100 disabled:opacity-25">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <table className="w-full table-fixed border-collapse" role="grid">
        <thead>
          <tr>
            {GUNLER_KISA.map((g) => (
              <th key={g} scope="col" className="pb-2 text-center text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                {g}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {satirlar.map((satir, i) => (
            <tr key={i}>
              {satir.map((gun, j) => {
                if (!gun) return <td key={j} />;
                const neden = gunKapaliMi(form, gun);
                const tatil = tatiller.get(gun);
                const seciliMi = secili === gun;
                const bugunMu = gun === form.bugun;
                return (
                  <td key={j} className="p-0.5 text-center">
                    <button
                      type="button"
                      disabled={neden !== null}
                      onClick={() => sec(gun)}
                      aria-pressed={seciliMi}
                      aria-label={`${uzunTarih(gun)}${tatil ? `, ${tatil.ad}` : ''}${neden ? `, ${KAPALI_NEDENLERI[neden].replace(/\.$/, '').toLocaleLowerCase('tr')}` : ''}`}
                      title={tatil ? `Resmî tatil veya bayram günü: ${tatil.ad}${tatil.yarim_gun ? ' (yarım gün)' : ''}` : undefined}
                      className={`relative mx-auto flex h-11 w-full max-w-12 flex-col items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                        seciliMi
                          ? 'bg-[#D63F00] text-white'
                          : neden
                            ? 'cursor-not-allowed text-zinc-300'
                            : 'text-[#1C1917] hover:bg-orange-50'
                      } ${bugunMu && !seciliMi ? 'ring-1 ring-zinc-300' : ''}`}
                    >
                      {Number(gun.slice(8))}
                      {tatil && (
                        <span aria-hidden="true" className={`absolute bottom-1.5 h-1 w-1 rounded-full ${seciliMi ? 'bg-white' : 'bg-[#FF4D00]'}`} />
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex flex-col gap-1.5 text-xs text-zinc-600">
        {ayinTatilleri.length > 0 && (
          <p className="flex items-start gap-2">
            <span aria-hidden="true" className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#FF4D00]" />
            <span>
              Resmî tatil veya bayram günü: {ayinTatilleri.map((t) => `${Number(t.tarih.slice(8))} ${AYLAR[ay.ay]} ${t.ad}${t.yarim_gun ? ' (yarım gün)' : ''}`).join('; ')}.
              İşletme o gün açıksa rezervasyon yapabilirsiniz.
            </span>
          </p>
        )}
        {ayinKapaliGunleri.map((k, i) => (
          <p key={i}>
            {k.baslangic === k.bitis ? kisaTarih(k.baslangic) : `${kisaTarih(k.baslangic)} – ${kisaTarih(k.bitis)}`}: {k.aciklama}
          </p>
        ))}
        <p>Soluk günlerde rezervasyon alınmıyor.</p>
      </div>
    </section>
  );
}
