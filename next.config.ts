import type { NextConfig } from "next";
import path from "path";
import webpack from "webpack";

const nextConfig: NextConfig = {
  // Yerel ağdan mobil test için IP erişimine izin ver
  allowedDevOrigins: ['192.168.1.111', '192.168.*'],
  typescript: {
    // Mobil taraftaki React Native'e özel TS hatalarının web derlemesini bozmasını önlemek için
    ignoreBuildErrors: true,
  },
  // Adresi değişen blog yazıları kalıcı olarak yeni adrese yönlenir. Eski adres Google'da kalmıştı, Google hâlâ
  // istiyordu ve 404 alıyordu (23.11.2026).
  async redirects() {
    return [
      {
        source: '/blog/disarida-yeme-icme-deneyiminde-yeni-donem-menuland-akilli-sehir-rehberi-ve-isletme-ekosistemi',
        destination: '/blog/menuland-akilli-sehir-rehberi-ve-isletme-ekosistemi',
        permanent: true,
      },
      // Kurumsal sitenin adresleri bu sitede aranıyordu ve 404 veriyordu (Search Console, 20.12.2026).
      { source: '/indir', destination: 'https://kurumsal.menuland.net/indir', permanent: true },
      { source: '/kullanim-sartlari', destination: '/kullanim-kosullari', permanent: true },
    ];
  },
  // Mobil cihazlarda CORS sorununu önlemek için API isteklerini proxy'le
  async rewrites() {
    return [
      {
        source: '/api-proxy/:path*',
        destination: `${process.env.MENULAND_API_URL || 'https://api.service.menuland.net'}/:path*`,
      },
    ];
  },
  webpack: (config, { dev, config: ayarlar }) => {
    config.resolve.alias["@react-native-async-storage/async-storage"] = path.resolve(
      __dirname,
      "./lib/asyncStorageMock.ts"
    );
    
    config.plugins.push(
      new webpack.DefinePlugin({
        __DEV__: JSON.stringify(dev),
      })
    );

    // Derleme önbelleği yayın kimliğine bağlanır (6.12.2026). Next 16.2.9, webpack önbelleğinin sürüm anahtarına
    // yayın kimliğini (deploymentId) katmıyor. Vercel önceki yayının önbelleğini geri yükleyince next/font'un ürettiği
    // stil dosyası eski kimliği taşıyordu (?dpl=<eski>), sayfadaki önceden indirme bağlantıları ise yenisini. Adresler
    // tutmadığı için yazı tipi iki kez ve geç iniyor, ana sayfa başlığı yazı tipi değişince kayıyordu.
    // Kimlik, Next'in çözdüğü ayardan okunur (NEXT_DEPLOYMENT_ID ya da deploymentId, hangisi verildiyse).
    const yayinKimligi = ayarlar.deploymentId;
    if (!dev && yayinKimligi && config.cache && typeof config.cache === 'object' && 'version' in config.cache) {
      config.cache.version = `${config.cache.version}|${yayinKimligi}`;
    }

    return config;
  },
};

export default nextConfig;
