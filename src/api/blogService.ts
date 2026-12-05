import { publicApiClient } from './client';
import { blogPosts as fallbackBlogPosts, BlogPost } from '@/src/data/blog-posts';

export interface BlogPostItem {
  id?: number;
  slug: string;
  title: string;
  excerpt: string;
  content?: string;
  author: string;
  date: string;
  published_at?: string;
  image: string;
  category: string;
  readTime: string;
  read_time?: string;
  cta_card?: 'business' | 'user' | 'none';
  view_count?: number;
}

export interface BlogCategoryCount {
  category: string;
  post_count: number;
}

/**
 * Düz metin olarak girilmiş içerikleri otomatik paragraflara (<p>) ve başlıklara dönüştürür.
 * İçerikte zaten <p> veya <div> etiketleri varsa orijinal yapıyı korur.
 */
export function formatBlogContent(content?: string): string {
  if (!content) return '';
  const trimmedContent = content.trim();

  // Zaten <p> veya <div> etiketleri içeriyorsa dokunma
  if (/<\/(p|div)>/i.test(trimmedContent)) {
    return trimmedContent;
  }

  // Paragraf ayracı (\n\n veya daha fazla satır başı)
  const blocks = trimmedContent.split(/\n\s*\n+/);
  return blocks
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return '';

      // Başında tek başına <strong>...</strong> olan blokları <h2> başlık ve takip eden paragrafa dönüştür
      const strongHeadingMatch = trimmed.match(
        /^<strong>([\s\S]+?)<\/strong>(?:\n+([\s\S]+))?$/i
      );
      if (strongHeadingMatch) {
        const heading = strongHeadingMatch[1].trim();
        const rest = (strongHeadingMatch[2] || '').trim();
        let html = `<h2>${heading}</h2>`;
        if (rest) {
          html += `\n<p>${rest.replace(/\n/g, '<br />')}</p>`;
        }
        return html;
      }

      // Zaten bir blok elementi ise (h2, h3, ul, ol, blockquote, img, table). Tablo 6.12.2026'da eklendi: yoksa
      // paragrafa sarılıyordu ve tarayıcı paragrafı tablodan önce kapatıyordu.
      if (/^<(h[1-6]|p|div|ul|ol|blockquote|img|figure|table)/i.test(trimmed)) {
        return trimmed;
      }

      return `<p>${trimmed.replace(/\n/g, '<br />')}</p>`;
    })
    .filter(Boolean)
    .join('\n\n');
}

/**
 * Normalizes an API post or fallback post to ensure consistent fields
 */
function normalizePost(post: any): BlogPostItem {
  const rawReadTime = String(post.read_time || post.readTime || '5 dk').trim();
  const readTime = rawReadTime.endsWith('dk') ? rawReadTime : `${rawReadTime} dk`;
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt || '',
    content: post.content || '',
    author: post.author || 'Menuland Ekibi',
    date: post.published_at || post.date || new Date().toISOString(),
    published_at: post.published_at || post.date,
    image: post.image || '/img/blog/default.jpg',
    category: post.category || 'Gastronomi',
    readTime: readTime,
    read_time: readTime,
    cta_card: (post.cta_card as any) || (post.category === 'Şehir Rehberi' ? 'user' : 'business'),
    view_count: Number(post.view_count || 0),
  };
}

/**
 * Tüm yayınlanmış blog yazılarını çeker (API + Fallback güvencesi)
 */
export async function getBlogPosts(params?: {
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<BlogPostItem[]> {
  try {
    const res = await publicApiClient.get('/blog-posts', {
      params: {
        category: params?.category,
        search: params?.search,
        page: params?.page || 1,
        limit: params?.limit || 50,
      },
      timeout: 8000,
    });

    if (res.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
      return res.data.data.map(normalizePost);
    }
  } catch (error: any) {
    console.warn('[blogService] API call failed, falling back to static blog posts:', error?.message || 'Network/Server Error');
  }

  // Fallback to static articles
  let filtered = [...fallbackBlogPosts];
  if (params?.category) {
    filtered = filtered.filter(
      (p) => p.category.toLowerCase() === params.category!.toLowerCase()
    );
  }
  if (params?.search) {
    const q = params.search.toLowerCase();
    filtered = filtered.filter(
      (p) => p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q)
    );
  }

  return filtered.map(normalizePost);
}

/**
 * Yayımlanmış bütün yazılar, en yeniden en eskiye (5.12.2026).
 *
 * API bir istekte en çok 100 yazı veriyor. Blog gündem yazılarıyla günde birkaç yazı büyüyeceği için /blog sayfası ve
 * site haritası yazıları sayfa sayfa ister; en çok 10 sayfa (1.000 yazı) okunur. Bir sayfa alınamazsa o ana kadar
 * gelen yazılar kullanılır. Hiç yazı gelmezse getBlogPosts'taki gibi sabit yazılara düşülür.
 */
export async function tumBlogYazilari(): Promise<BlogPostItem[]> {
  const SAYFA_BOYU = 100;
  const EN_COK_SAYFA = 10;
  const yazilar: BlogPostItem[] = [];
  const gorulen = new Set<string>();

  for (let sayfa = 1; sayfa <= EN_COK_SAYFA; sayfa++) {
    try {
      const res = await publicApiClient.get('/blog-posts', {
        params: { page: sayfa, limit: SAYFA_BOYU },
        timeout: 8000,
      });
      const veri: unknown[] | null = res.data?.success && Array.isArray(res.data.data) ? res.data.data : null;
      if (!veri) break;
      for (const ham of veri) {
        const yazi = normalizePost(ham);
        // Sayfalar okunurken yeni yazı eklenirse aynı yazı iki sayfada görünebilir.
        if (!yazi.slug || gorulen.has(yazi.slug)) continue;
        gorulen.add(yazi.slug);
        yazilar.push(yazi);
      }
      const toplamSayfa = Number(res.data?.pagination?.totalPages) || 1;
      if (sayfa >= toplamSayfa || veri.length < SAYFA_BOYU) break;
    } catch (error) {
      const neden = error instanceof Error ? error.message : 'Ağ ya da sunucu hatası';
      console.warn(`[blogService] Blog yazılarının ${sayfa}. sayfası alınamadı:`, neden);
      break;
    }
  }

  if (yazilar.length > 0) return yazilar;
  return fallbackBlogPosts.map(normalizePost);
}

/**
 * Slug değerine göre tekil bir makale detayını çeker
 */
export async function getBlogPostBySlug(slug: string): Promise<{
  post: BlogPostItem | null;
  related: BlogPostItem[];
}> {
  try {
    const res = await publicApiClient.get(`/blog-posts/${slug}`, {
      timeout: 8000,
    });

    if (res.data?.success && res.data?.data) {
      const normalized = normalizePost(res.data.data);
      const related = Array.isArray(res.data.related)
        ? res.data.related.map(normalizePost)
        : [];
      return { post: normalized, related };
    }
  } catch (error: any) {
    console.warn(`[blogService] API call failed for slug ${slug}, falling back to static post`);
  }

  // Fallback to static articles
  const post = fallbackBlogPosts.find((p) => p.slug === slug);
  if (!post) {
    return { post: null, related: [] };
  }

  const normalized = normalizePost(post);
  const related = fallbackBlogPosts
    .filter((p) => p.slug !== slug)
    .slice(0, 3)
    .map(normalizePost);

  return { post: normalized, related };
}

/**
 * Aktif kategorileri çeker
 */
export async function getBlogCategories(): Promise<BlogCategoryCount[]> {
  try {
    const res = await publicApiClient.get('/blog-posts/categories', {
      timeout: 5000,
    });
    if (res.data?.success && Array.isArray(res.data.data)) {
      return res.data.data;
    }
  } catch (error) {
    console.warn('[blogService] API categories failed, fallback to defaults');
  }

  // Static fallback categories calculation
  const counts: Record<string, number> = {};
  fallbackBlogPosts.forEach((p) => {
    counts[p.category] = (counts[p.category] || 0) + 1;
  });

  return Object.entries(counts).map(([category, count]) => ({
    category,
    post_count: count,
  }));
}
