import { unstable_cache } from 'next/cache';
import { getBlogPosts } from '@/src/api/blogService';
import { blogPosts as sabitYazilar } from '@/src/data/blog-posts';

/**
 * Ana sayfadaki "Blog" bölümü için en yeni yazılar (27.11.2026).
 *
 * Ana sayfa önceden src/data/blog-posts.ts içindeki sabit yazıların ilk üçünü gösteriyordu; blogda yayınlanan yeni
 * yazılar ana sayfada hiç görünmüyordu. Artık yazılar /blog sayfasıyla aynı API'den gelir. Ana sayfa her istekte
 * çizildiği için (konum çerezleri) liste ayrıca önbelleğe alınır ve beş dakikada bir yenilenir (5.12.2026'ya kadar
 * saatte bir; /blog listesiyle aynı süre). API yanıt vermezse getBlogPosts sabit yazılara düşer; önbellek de hata
 * verirse yine sabit yazılar gösterilir.
 */
export type AnaSayfaBlogYazisi = {
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  category: string;
  /** Yayın tarihi (ISO); kartta "5 Ara 2026" olarak yazılır. */
  date: string;
  readTime: string;
};

const YENILEME_SANIYE = 300;

function kisalt(yazi: {
  slug: string;
  title: string;
  excerpt?: string;
  image?: string;
  category?: string;
  date?: string;
  readTime?: string;
}): AnaSayfaBlogYazisi {
  return {
    slug: yazi.slug,
    title: yazi.title,
    excerpt: yazi.excerpt || '',
    image: yazi.image || '/img/blog/default.jpg',
    category: yazi.category || 'Gastronomi',
    date: yazi.date || '',
    readTime: yazi.readTime || '5 dk',
  };
}

// Önbellek anahtarı 5.12.2026'da v2 oldu: girdiye tarih eklendi, tarihsiz eski girdiler okunmasın.
const sonYazilariGetir = unstable_cache(
  async (adet: number): Promise<AnaSayfaBlogYazisi[]> =>
    (await getBlogPosts({ limit: adet })).slice(0, adet).map(kisalt),
  ['ana-sayfa-son-blog-yazilari-v2'],
  { revalidate: YENILEME_SANIYE }
);

export async function sonBlogYazilari(adet = 3): Promise<AnaSayfaBlogYazisi[]> {
  try {
    const yazilar = await sonYazilariGetir(adet);
    if (yazilar.length > 0) return yazilar;
  } catch {
    // Önbellek ya da API hatasında aşağıdaki sabit yazılar gösterilir.
  }
  return sabitYazilar.slice(0, adet).map(kisalt);
}
