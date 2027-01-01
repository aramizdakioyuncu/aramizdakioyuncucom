import test from 'node:test';
import assert from 'node:assert/strict';
import { discountOf, effectivePrice, formatPrice, gamesRequest, sortStores, youtubeEmbed, type StoreLink } from './gamesApi';

const store = (name: string, price: number | null, salePrice: number | null = null): StoreLink => ({ name, url: '', price, salePrice, currency: 'TRY' });

test('fiyat ve indirim', () => {
  assert.equal(effectivePrice(store('a', 100, 0)), 0, 'Bedava indirim liste fiyatına düşmez');
  assert.equal(effectivePrice(store('a', 100)), 100);
  assert.equal(discountOf(store('a', 200, 150)), 25);
  assert.equal(discountOf(store('a', 200, 0)), 100);
  assert.equal(discountOf(store('a', 200, 250)), 0);
  assert.equal(discountOf(store('a', null, 50)), 0);
  assert.equal(formatPrice(null), '');
  assert.equal(formatPrice(0), 'Ücretsiz');
  assert.match(formatPrice(1299.9), /1\.299,90/);
});

test('mağazalar ucuzdan pahalıya, fiyatsız sona; gelen dizi değişmez', () => {
  const stores = [store('fiyatsız', null), store('pahalı', 300), store('indirimli', 400, 100)];
  assert.deepEqual(sortStores(stores).map((s) => s.name), ['indirimli', 'pahalı', 'fiyatsız']);
  assert.equal(stores[0].name, 'fiyatsız');
});

test('yalnızca YouTube adresi gömülür', () => {
  const embed = 'https://www.youtube.com/embed/dQw4w9WgXcQ';
  for (const url of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ?t=5', 'https://youtube.com/shorts/dQw4w9WgXcQ', embed]) assert.equal(youtubeEmbed(url), embed);
  assert.equal(youtubeEmbed('https://vimeo.com/123456'), null);
});

test('gamesRequest içeriği döndürür, durum 1 değilse sunucunun mesajıyla hata verir', async () => {
  const api = (answer: unknown) => ({ client: { get: async (path: string) => { assert.equal(path, '/v1/games/x'); return answer; } } });
  assert.equal(await gamesRequest(api({ durum: 1, icerik: 'veri' }), 'get', '/x'), 'veri');
  await assert.rejects(gamesRequest(api({ durum: 0, aciklama: 'Oyun yok' }), 'get', '/x'), /Oyun yok/);
  await assert.rejects(gamesRequest(api(undefined), 'get', '/x'), /İstek başarısız/);
});
