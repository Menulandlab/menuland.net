import type { Metadata } from 'next';

/**
 * Giriş sayfası arama sonuçlarında çıkmaz (6.12.2026). Sayfa 'use client' olduğu için başlık ve robots bilgisi bu
 * düzen dosyasında. Bağlantılar izlenmeye devam eder (follow).
 */
export const metadata: Metadata = {
  title: 'Giriş yap',
  robots: { index: false, follow: true },
};

export default function GirisDuzeni({ children }: { children: React.ReactNode }) {
  return children;
}
