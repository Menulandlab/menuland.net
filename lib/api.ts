import axios from 'axios';
import { API_URL } from './site';
import { axiosHtmlKorumasiEkle } from './apiHtmlKorumasi';

const DIRECT_BASE_URL = API_URL;

// Sunucu tarafında doğrudan API'ye git (CORS yok)
// Tarayıcı tarafında Next.js proxy üzerinden git (CORS sorunu olmaz)
const CLIENT_BASE_URL = typeof window !== 'undefined' ? '/api-proxy' : DIRECT_BASE_URL;

/**
 * Halka açık (Public) API istekleri için Axios Client
 * - Sunucu bileşenlerinde: doğrudan API
 * - İstemci bileşenlerinde: /api-proxy üzerinden (CORS koruması)
 * - API JSON yerine HTML sayfası döndürürse bir kez yeniden dener, yine HTML ise hata verir (c120).
 */
export const webPublicClient = axiosHtmlKorumasiEkle(
  axios.create({
    baseURL: CLIENT_BASE_URL,
    timeout: 15000,
    headers: {
      'Content-Type': 'application/json',
    },
  }),
);

/**
 * Sunucu tarafı için her zaman doğrudan API
 */
export const getWebPrivateClient = (token?: string) =>
  axiosHtmlKorumasiEkle(
    axios.create({
      baseURL: DIRECT_BASE_URL,
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    }),
  );
