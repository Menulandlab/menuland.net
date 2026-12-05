'use client';

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from 'next/navigation';
import { createReservationAction } from '../app/actions/auth';
import { girisAdresi } from '@/lib/guvenliYol';
import CizgiliEtiket from '@/components/blog/CizgiliEtiket';
import { User, Phone, Users, MessageSquare, AlertCircle, CheckCircle } from 'lucide-react';

interface ReservationSectionProps {
  businessId: number;
  /** İşletme sayfasının yolu (/business/<ad>-<no>); girişten sonra bu sayfanın rezervasyon bölümüne dönülür. */
  isletmeYolu: string;
}

/**
 * Rezervasyon talebi (işletme sayfası). 5.12.2026'da sayfanın dergi düzenine geçti: turuncu degrade kart yerine kalın
 * çizgiyle başlayan kutusuz bölüm. Girişten dönüş adresi düzeltildi: önceden işletme numarası adrese iki kez yazılıyordu.
 */
export default function ReservationSection({ businessId, isletmeYolu }: ReservationSectionProps) {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();

  // Form states
  // Ad alanı giriş yapan kullanıcının adıyla dolu gelir; ziyaretçi değiştirirse onun yazdığı kullanılır.
  const [adGirdisi, setCustomerName] = useState<string | null>(null);
  const customerName = adGirdisi ?? user?.name ?? '';
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [personCount, setPersonCount] = useState('2');
  const [customerNote, setCustomerNote] = useState('');

  // Status states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const todayStr = React.useMemo(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }, []);

  const handleLoginRedirect = () => {
    router.push(girisAdresi(`${isletmeYolu}#rezervasyon`));
  };

  const handleReservationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!customerName.trim()) {
      setError('Lütfen adınızı giriniz.');
      return;
    }
    if (!customerPhone.trim()) {
      setError('Lütfen telefon numaranızı giriniz.');
      return;
    }
    const phoneDigits = customerPhone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setError('Geçerli bir telefon numarası giriniz.');
      return;
    }
    if (!selectedDate) {
      setError('Lütfen tarih seçiniz.');
      return;
    }
    if (!selectedTime) {
      setError('Lütfen saat seçiniz.');
      return;
    }

    const combined = new Date(`${selectedDate}T${selectedTime}`);
    if (combined <= new Date()) {
      setError('Geçmiş bir tarih/saat seçemezsiniz.');
      return;
    }

    const count = parseInt(personCount);
    if (isNaN(count) || count < 1 || count > 50) {
      setError('Kişi sayısı 1-50 arasında olmalıdır.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Format time as expected: YYYY-MM-DD HH:MM:00
      const formattedDateTime = `${selectedDate} ${selectedTime}:00`;

      const response = await createReservationAction({
        business_id: businessId,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        reservation_time: formattedDateTime,
        person_count: count,
        customer_note: customerNote.trim() || undefined,
        user_id: user?.id || undefined,
      });

      if (response.success) {
        setSuccess(true);
        // Reset form
        setSelectedDate('');
        setSelectedTime('');
        setCustomerNote('');
      } else {
        setError(response.message || 'Rezervasyon oluşturulamadı.');
      }
    } catch {
      setError('Rezervasyon gönderilirken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const baslik = (
    <div className="flex flex-col gap-2">
      <CizgiliEtiket kucuk>Rezervasyon</CizgiliEtiket>
      <h2 className="text-2xl font-black tracking-tight text-[#1C1917]">Masa ayırtın</h2>
    </div>
  );
  const anaDugme =
    'inline-flex w-full items-center justify-center rounded-full bg-[#D63F00] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#AD3300] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF4D00] disabled:cursor-not-allowed disabled:opacity-60';

  if (!isAuthenticated) {
    return (
      <section id="rezervasyon" aria-label="Rezervasyon" className="flex scroll-mt-24 flex-col gap-4 border-t-2 border-[#1C1917] pt-5">
        {baslik}
        <p className="text-sm leading-relaxed text-zinc-600">
          Bu işletme Menuland üzerinden rezervasyon talebi alıyor. Talep göndermek için Menuland hesabınızla giriş yapın;
          talebinizin durumunu uygulamadan da takip edebilirsiniz.
        </p>
        <button type="button" onClick={handleLoginRedirect} className={anaDugme}>
          Giriş yapın ve rezervasyon isteyin
        </button>
      </section>
    );
  }

  if (success) {
    return (
      <section id="rezervasyon" aria-label="Rezervasyon" className="flex scroll-mt-24 flex-col gap-4 border-t-2 border-[#1C1917] pt-5">
        {baslik}
        <p className="flex items-start gap-2 text-sm font-semibold leading-relaxed text-emerald-800" role="status">
          <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Rezervasyon talebiniz iletildi. İşletme talebinizi onayladığında PuanLand puanı kazanacaksınız. Rezervasyon
          durumunuzu mobil uygulamamızdan takip edebilirsiniz.
        </p>
        <button
          type="button"
          onClick={() => {
            setSuccess(false);
            setShowForm(false);
          }}
          className="inline-flex w-full items-center justify-center rounded-full border border-zinc-300 px-5 py-3 text-sm font-bold text-[#1C1917] transition-colors hover:border-[#D63F00] hover:text-[#D63F00]"
        >
          Tamam
        </button>
      </section>
    );
  }

  if (!showForm) {
    return (
      <section id="rezervasyon" aria-label="Rezervasyon" className="flex scroll-mt-24 flex-col gap-4 border-t-2 border-[#1C1917] pt-5">
        {baslik}
        <p className="text-sm leading-relaxed text-zinc-600">
          Bu işletme Menuland üzerinden rezervasyon talebi alıyor. Tarih, saat ve kişi sayısını seçin; talebiniz
          işletmeye iletilir.
        </p>
        <button type="button" onClick={() => setShowForm(true)} className={anaDugme}>
          Rezervasyon isteyin
        </button>
      </section>
    );
  }

  return (
    <section id="rezervasyon" aria-label="Rezervasyon" className="flex scroll-mt-24 flex-col gap-5 border-t-2 border-[#1C1917] pt-5">
      <div className="flex items-end justify-between gap-3">
        {baslik}
        <button
          type="button"
          onClick={() => setShowForm(false)}
          className="text-sm font-bold text-zinc-500 transition-colors hover:text-[#1C1917]"
        >
          Vazgeç
        </button>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-150 rounded-2xl flex items-start gap-2 text-xs font-semibold text-red-700">
          <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleReservationSubmit} className="space-y-4">
        {/* Ad Soyad */}
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block">
            Ad Soyad <span className="text-[#FF4D00]">*</span>
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <User className="h-3.5 w-3.5 text-zinc-400" />
            </span>
            <input
              type="text"
              required
              placeholder="Adınız Soyadınız"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              disabled={isSubmitting}
              className="w-full bg-white border border-zinc-300 rounded-xl py-2.5 pl-9 pr-3 text-base focus:bg-white focus:border-[#FF4D00] focus:ring-1 focus:ring-[#FF4D00] focus:outline-none transition-all"
            />
          </div>
        </div>

        {/* Telefon */}
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block">
            Telefon Numarası <span className="text-[#FF4D00]">*</span>
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Phone className="h-3.5 w-3.5 text-zinc-400" />
            </span>
            <input
              type="tel"
              required
              placeholder="5XX XXX XX XX"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              disabled={isSubmitting}
              className="w-full bg-white border border-zinc-300 rounded-xl py-2.5 pl-9 pr-3 text-base focus:bg-white focus:border-[#FF4D00] focus:ring-1 focus:ring-[#FF4D00] focus:outline-none transition-all"
            />
          </div>
        </div>

        {/* Tarih & Saat */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block">
              Tarih <span className="text-[#FF4D00]">*</span>
            </label>
            <input
              type="date"
              required
              min={todayStr}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              disabled={isSubmitting}
              className="w-full bg-white border border-zinc-300 rounded-xl py-2.5 px-3 text-base focus:bg-white focus:border-[#FF4D00] focus:ring-1 focus:ring-[#FF4D00] focus:outline-none transition-all"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block">
              Saat <span className="text-[#FF4D00]">*</span>
            </label>
            <input
              type="time"
              required
              value={selectedTime}
              onChange={(e) => setSelectedTime(e.target.value)}
              disabled={isSubmitting}
              className="w-full bg-white border border-zinc-300 rounded-xl py-2.5 px-3 text-base focus:bg-white focus:border-[#FF4D00] focus:ring-1 focus:ring-[#FF4D00] focus:outline-none transition-all"
            />
          </div>
        </div>

        {/* Kişi Sayısı */}
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block">
            Kişi Sayısı <span className="text-[#FF4D00]">*</span>
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Users className="h-3.5 w-3.5 text-zinc-400" />
            </span>
            <input
              type="number"
              required
              min="1"
              max="50"
              placeholder="1-50 arası kişi sayısı"
              value={personCount}
              onChange={(e) => setPersonCount(e.target.value)}
              disabled={isSubmitting}
              className="w-full bg-white border border-zinc-300 rounded-xl py-2.5 pl-9 pr-3 text-base focus:bg-white focus:border-[#FF4D00] focus:ring-1 focus:ring-[#FF4D00] focus:outline-none transition-all"
            />
          </div>
        </div>

        {/* Not */}
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block">
            Özel İstek / Not (Opsiyonel)
          </label>
          <div className="relative">
            <span className="absolute top-2.5 left-3 pointer-events-none">
              <MessageSquare className="h-3.5 w-3.5 text-zinc-400" />
            </span>
            <textarea
              placeholder="Varsa alerji, pencere kenarı isteği vb. notlarınızı yazın."
              rows={2}
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
              disabled={isSubmitting}
              className="w-full bg-white border border-zinc-300 rounded-xl py-2.5 pl-9 pr-3 text-base focus:bg-white focus:border-[#FF4D00] focus:ring-1 focus:ring-[#FF4D00] focus:outline-none transition-all resize-none"
            />
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className={`${anaDugme} gap-1.5`}
        >
          {isSubmitting ? (
            <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            'Rezervasyon Talebini Gönder'
          )}
        </button>
      </form>
    </section>
  );
}
