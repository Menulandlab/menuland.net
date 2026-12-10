import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { APP_STORE_ID, DEFAULT_OG_IMAGE } from "@/lib/site";
import { AuthProvider } from "../context/AuthContext";
import UstSerit from "../components/UstSerit";
import Header from "../components/Header";
import Footer from "../components/Footer";
import WhatsAppSupportButton from "../components/WhatsAppSupportButton";
import ProtectionProvider from "../components/ProtectionProvider";
import { LocationProvider } from "../context/LocationContext";
import CookieConsent from "../components/CookieConsent";
import { ADSENSE_YAYINCI } from "@/lib/reklam";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://www.menuland.net'),
  title: {
    default: "Menuland - Dijital Menü, Keşif ve Sadakat Platformu",
    template: "%s | Menuland",
  },
  description: "En yakın restoranların güncel menülerini, fiyatlarını keşfedin, rezervasyon yapın, lezzet rehberlerini inceleyin ve PuanLand ile indirim kazanın.",
  keywords: ["dijital menü", "qr menü", "restoran menüleri", "lezzet rehberi", "menuland", "menü fiyatları"],
  openGraph: {
    title: "Menuland - Dijital Menü, Keşif ve Sadakat Platformu",
    description: "En yakın restoranların güncel menülerini, fiyatlarını keşfedin ve lezzet rehberlerini inceleyin.",
    url: "https://www.menuland.net",
    siteName: "Menuland",
    locale: "tr_TR",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
  },
  // iPhone ve iPad'de Safari'nin uygulama şeridi (8.12.2026): Google'dan gelen ziyaretçiyi uygulamaya taşır.
  // İşletme sayfası kendi şeridini aynı işletmeyi uygulamada açacak bağlantıyla verir (app/business/[id]/page.tsx).
  itunes: {
    appId: APP_STORE_ID,
  },
  // Google AdSense site doğrulaması (meta etiketi yöntemi): ileride yeniden başvurmak için duruyor, çerez
  // kullanmaz ve AdSense betiği yüklenmez. Reklamlar 26.11.2026'dan beri Yandex'ten gelir ve betik yalnızca
  // ziyaretçi reklam çerezlerine onay verirse yüklenir (components/ReklamAlani.tsx).
  // ChatGPT İşletme Merkezi site doğrulaması (10.12.2026, menulandapp hesabı): etiket ana sayfada kalıcı durur;
  // kaldırılırsa OpenAI doğrulamayı yeniden yaptığında Menuland profilinin site bağlantısı düşebilir.
  other: {
    "google-adsense-account": ADSENSE_YAYINCI,
    "business-profile-verification": "8hQPM3Z9_v8VaXwI9DOSCF_7qI8LR4ocd-PG1wtm-ok",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

// iOS Safari'de doğru viewport ölçeklendirmesi için
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
      <body className="min-h-screen flex flex-col bg-white text-zinc-900">
        <ProtectionProvider>
          <AuthProvider>
            <LocationProvider>
              <UstSerit />
              <Header />
              <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {children}
              </main>
              <Footer />
              <WhatsAppSupportButton />
            </LocationProvider>
          </AuthProvider>
        </ProtectionProvider>
        <CookieConsent />
      </body>
    </html>
  );
}
