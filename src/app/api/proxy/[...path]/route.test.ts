import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { GET, POST } from './route';

type Call = { url: string; init: { method: string; headers: Headers; body?: ArrayBuffer } };
let calls: Call[] = [];
let answer: () => Response;

beforeEach(() => {
  calls = [];
  answer = () => Response.json({ durum: 1, icerik: 'ok' });
  globalThis.fetch = (async (url: string, init: Call['init']) => { calls.push({ url, init }); return answer(); }) as unknown as typeof fetch;
  Object.assign(process.env, {
    ARMOYU_API_KEY: 'yeni-anahtar', ARMOYU_API_URL: 'https://yeni.test/',
    ARMOYU_LEGACY_API_KEY: 'eski-anahtar', ARMOYU_LEGACY_API_URL: 'eski.test',
  });
});

const send = (path: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}) => {
  const req = new NextRequest(`https://site.test/api/proxy${path}`, init);
  const params = Promise.resolve({ path: path.split('?')[0].split('/').filter(Boolean) });
  return (init.method === 'POST' ? POST : GET)(req, { params });
};

test('/v1 yeni backend\'e kendi anahtarıyla gider, sorgu korunur', async () => {
  const res = await send('/v1/social?page=2');
  assert.deepEqual(await res.json(), { durum: 1, icerik: 'ok' });
  assert.equal(calls[0].url, 'https://yeni.test/v1/social?page=2');
  assert.equal(calls[0].init.headers.get('apikey'), 'yeni-anahtar');
});

test('diğer yollar eski API\'ye gider; istemcinin sahte anahtarı gerçeğiyle değişir', async () => {
  await send('/botlar/sahte/0/0/liste');
  await send('/0/0/liste');
  for (const call of calls) {
    assert.equal(call.url, 'https://eski.test/botlar/eski-anahtar/0/0/liste');
    assert.equal(call.init.headers.get('X-API-KEY'), 'eski-anahtar');
  }
});

test('oturum başlığı ve gövde iletilir, çerez iletilmez', async () => {
  await send('/v1/social', { method: 'POST', body: '{"a":1}', headers: { authorization: 'Bearer jeton', cookie: 'gizli=1', 'content-type': 'application/json' } });
  const { init } = calls[0];
  assert.equal(init.method, 'POST');
  assert.equal(init.headers.get('authorization'), 'Bearer jeton');
  assert.equal(init.headers.get('cookie'), null);
  assert.equal(new TextDecoder().decode(init.body), '{"a":1}');
});

test('hata durum kodu korunur, JSON olmayan yanıt sarılır', async () => {
  answer = () => Response.json({ durum: 0 }, { status: 401 });
  assert.equal((await send('/v1/me')).status, 401);
  answer = () => new Response('<html>502</html>', { status: 502 });
  const res = await send('/v1/me');
  assert.equal(res.status, 502);
  assert.equal((await res.json()).durum, 0);
});

test('ağ hatasında ve eksik ayarda anahtar sızmaz', async (t) => {
  const logged = t.mock.method(console, 'error', () => {});
  answer = () => { throw new TypeError('fetch failed'); };
  const down = await send('/0/0/liste');
  assert.equal(down.status, 500);
  assert.ok(!(await down.text()).includes('eski-anahtar'));
  assert.ok(!JSON.stringify(logged.mock.calls.map((c) => c.arguments.map(String))).includes('eski-anahtar'));

  delete process.env.ARMOYU_API_KEY;
  assert.equal((await send('/v1/me')).status, 500);
  assert.equal(calls.length, 1, 'Anahtar yokken istek atılmaz');
});
