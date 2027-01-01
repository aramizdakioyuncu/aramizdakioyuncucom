import test from 'node:test';
import assert from 'node:assert/strict';
import { GET } from './route';

async function config(url?: string, key?: string) {
  delete process.env.PHATSA_URL;
  delete process.env.PHATSA_PUBLISHABLE_KEY;
  if (url) process.env.PHATSA_URL = url;
  if (key) process.env.PHATSA_PUBLISHABLE_KEY = key;
  return GET().json();
}

test('gizli anahtar girilirse tarayıcıya gönderilmez', async () => {
  assert.deepEqual(await config('https://panel.test', 'sk_gizli'), { enabled: false });
});

test('eksik ayarda kapalı; adresin sonundaki /api/v1 atılır', async () => {
  assert.deepEqual(await config(), { enabled: false });
  assert.deepEqual(await config('https://panel.test'), { enabled: false });
  for (const url of ['https://panel.test', 'https://panel.test/', 'https://panel.test/api/v1/']) {
    assert.deepEqual(await config(url, 'pk_acik'), { enabled: true, url: 'https://panel.test', key: 'pk_acik' });
  }
});
