// Oyunlar (Phatsa Oyunlar eklentisi) — backend /v1/games uçları

export type StoreLink = { name: string; url: string; price: number | null; salePrice: number | null; currency: string };
export type Dlc = { id: string; title: string; description: string; cover: string; releaseDate: string | null; price: number | null; salePrice: number | null; storeUrl: string; stores: StoreLink[]; owned: boolean };
export type Friend = { userId: string; username: string; displayName: string; avatar: string; platform: string; dlcCount: number };
export type Comment = { id: string; userId: string; username: string; displayName: string; avatar: string; body: string; createdAt: string; canDelete: boolean };

export type GameSummary = {
  id: string; slug: string; title: string; summary: string; developer: string; genres: string[]; platforms: string[];
  releaseDate: string | null; cover: string; banner: string; price: number | null; salePrice: number | null; currency: string;
  ownerCount: number; commentCount: number;
};
export type GameDetail = GameSummary & {
  description: string; publisher: string; trailer: string;
  media: { kind: 'image' | 'video'; url: string; caption: string | null }[];
  stores: StoreLink[]; dlcs: Dlc[]; owned: boolean; friends: Friend[]; eventCount: number;
};

type Envelope<T> = { durum: number; aciklama: string; icerik: T };

/**
 * Oturum yenilemeli istek (core'un istemcisi). shortcut: core'da oyun servisi yok, özel `client` alanı kullanılıyor;
 * core'a GamesService eklenince bu fonksiyon kalkar.
 */
export async function gamesRequest<T>(api: unknown, method: 'get' | 'post' | 'delete', path: string, body?: unknown): Promise<T> {
  const client = (api as { client: Record<string, (p: string, b?: unknown) => Promise<Envelope<T>>> }).client;
  const res = await client[method](`/v1/games${path}`, body);
  if (res?.durum !== 1) throw new Error(res?.aciklama || 'İstek başarısız.');
  return res.icerik;
}

/** İndirimdeyse indirimli fiyat, yoksa liste fiyatı; fiyat girilmemişse null */
export const effectivePrice = (p: { price: number | null; salePrice: number | null }) => p.salePrice ?? p.price;

export const discountOf = (p: { price: number | null; salePrice: number | null }) =>
  p.price && p.salePrice !== null && p.salePrice < p.price ? Math.round((1 - p.salePrice / p.price) * 100) : 0;

export const formatPrice = (amount: number | null, currency = 'TRY') =>
  amount === null ? '' : amount === 0 ? 'Ücretsiz' : new Intl.NumberFormat('tr-TR', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);

/** Mağazalar en ucuzdan pahalıya; fiyatı girilmemiş mağaza sona */
export const sortStores = (stores: StoreLink[]) =>
  [...stores].sort((a, b) => (effectivePrice(a) ?? Infinity) - (effectivePrice(b) ?? Infinity));

export const formatDate = (d: string | null) => (d ? new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

/** YouTube bağlantısını gömülebilir adrese çevirir; başka adresse null */
export const youtubeEmbed = (url: string) => {
  const id = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/)?.[1];
  return id ? `https://www.youtube.com/embed/${id}` : null;
};
