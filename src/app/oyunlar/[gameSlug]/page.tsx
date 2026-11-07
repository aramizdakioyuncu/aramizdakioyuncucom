'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ExternalLink, Play, Plus, Check, Users, CalendarDays, Package, Gamepad2, Loader2 } from 'lucide-react';
import { PageWidth, useArmoyu, useAuth } from '@armoyu/ui';
import {
  gamesRequest, effectivePrice, discountOf, formatPrice, formatDate, sortStores, youtubeEmbed,
  type GameDetail, type StoreLink,
} from '@/components/games/gamesApi';
import { GameComments } from '@/components/games/GameComments';

function PriceRow({ store, currency }: { store: StoreLink; currency: string }) {
  const discount = discountOf(store);
  return (
    <a
      href={store.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-armoyu-card-border hover:border-armoyu-primary transition-colors"
    >
      <span className="font-black text-sm text-armoyu-text">{store.name}</span>
      <span className="flex items-center gap-2">
        {discount > 0 && <span className="bg-green-600 text-white text-[10px] font-black px-2 py-1 rounded-lg">-%{discount}</span>}
        {discount > 0 && <span className="text-xs line-through text-armoyu-text-muted">{formatPrice(store.price, store.currency || currency)}</span>}
        <span className="font-black text-armoyu-primary">{formatPrice(effectivePrice(store), store.currency || currency)}</span>
        <ExternalLink size={14} className="text-armoyu-text-muted" />
      </span>
    </a>
  );
}

/** Fragman ya da video: YouTube gömülür, diğer adresler video etiketiyle oynar */
function Video({ url }: { url: string }) {
  const embed = youtubeEmbed(url);
  return embed
    ? <iframe src={embed} title="Fragman" allow="encrypted-media; picture-in-picture; fullscreen" className="w-full h-full" />
    : <video src={url} controls className="w-full h-full" />;
}

export default function GameDetailPage() {
  const { gameSlug } = useParams<{ gameSlug: string }>();
  const { api } = useArmoyu();
  const { user, setIsLoginModalOpen } = useAuth();
  const [game, setGame] = useState<GameDetail | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [platform, setPlatform] = useState('');
  const [shot, setShot] = useState(0);

  const load = useCallback(() => gamesRequest<GameDetail>(api, 'get', `/${encodeURIComponent(gameSlug)}`)
    .then((g) => { setGame(g); setError(''); }, (e) => setError(e.message)), [api, gameSlug]);

  // Giriş / çıkışta sahiplik ve arkadaşlar yeniden gelir
  useEffect(() => { load(); }, [load, user?.id]);

  if (error && !game) {
    return (
      <main className="py-24 text-center space-y-4">
        <p className="font-black text-armoyu-text">{error}</p>
        <Link href="/oyunlar" className="text-armoyu-primary font-bold">Tüm oyunlar</Link>
      </main>
    );
  }
  if (!game) return <main className="py-24 flex justify-center"><Loader2 className="animate-spin text-armoyu-primary" /></main>;

  const stores = sortStores(game.stores);
  const best = stores[0];
  const media = [...(game.trailer ? [{ kind: 'video' as const, url: game.trailer, caption: 'Fragman' }] : []), ...game.media];
  const current = media[shot];
  const hero = game.banner || game.cover;
  const facts = [['Geliştirici', game.developer], ['Yayıncı', game.publisher], ['Çıkış', formatDate(game.releaseDate)], ['Platform', game.platforms.join(', ')]].filter(([, v]) => v);

  /** Kütüphane / DLC değişikliği; sonra sayfa verisi yenilenir */
  const act = async (method: 'post' | 'delete', path: string, body?: unknown) => {
    if (!user) return setIsLoginModalOpen(true);
    setBusy(true);
    setNotice('');
    try {
      await gamesRequest(api, method, path, body);
      await load();
    } catch (e) {
      setNotice((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <main className="pb-20 bg-armoyu-bg min-h-screen">
      <PageWidth width="max-w-[1280px]" />

      <section className="relative h-[46vh] min-h-[360px] overflow-hidden bg-gradient-to-br from-armoyu-primary/40 to-black">
        {hero && <img src={hero} alt="" className="absolute inset-0 w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-armoyu-bg via-armoyu-bg/70 to-black/30" />
        <div className="relative h-full mx-auto px-4 flex flex-col justify-end pb-10 gap-5">
          <Link href="/oyunlar" className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-white/80 hover:text-white w-fit">
            <ArrowLeft size={14} strokeWidth={3} /> Tüm oyunlar
          </Link>
          <div className="flex items-end gap-5">
            <div className="w-20 h-28 md:w-28 md:h-40 rounded-3xl border-4 border-armoyu-bg overflow-hidden shadow-2xl bg-armoyu-card-bg shrink-0 flex items-center justify-center">
              {game.cover ? <img src={game.cover} alt={`${game.title} kapağı`} className="w-full h-full object-cover" /> : <Gamepad2 size={36} className="text-armoyu-text-muted" aria-hidden />}
            </div>
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap gap-2">
                {game.genres.map((g) => (
                  <span key={g} className="bg-armoyu-primary text-white text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl">{g}</span>
                ))}
              </div>
              <h1 className="text-3xl md:text-6xl font-black uppercase italic tracking-tighter text-armoyu-text">{game.title}</h1>
              {game.summary && <p className="text-sm font-bold text-armoyu-text-muted">{game.summary}</p>}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto px-4 mt-8 flex flex-col lg:flex-row gap-10">
        <div className="flex-1 min-w-0 space-y-10">
          {current && (
            <section className="space-y-3">
              <div className="relative aspect-video rounded-[28px] overflow-hidden border border-armoyu-card-border bg-black">
                {current.kind === 'video' ? <Video url={current.url} /> : <img src={current.url} alt={current.caption || `${game.title} görseli`} className="w-full h-full object-cover" />}
              </div>
              {media.length > 1 && (
                <div className="grid grid-cols-5 gap-2">
                  {media.map((m, i) => (
                    <button
                      key={m.url + i}
                      type="button"
                      onClick={() => setShot(i)}
                      aria-label={m.caption || (m.kind === 'video' ? `Video ${i + 1}` : `Görsel ${i + 1}`)}
                      className={`relative aspect-video rounded-xl overflow-hidden border-2 bg-black ${shot === i ? 'border-armoyu-primary' : 'border-transparent opacity-70 hover:opacity-100'}`}
                    >
                      {m.kind === 'image' && <img src={m.url} alt="" className="w-full h-full object-cover" />}
                      {m.kind === 'video' && <Play size={16} className="absolute inset-0 m-auto text-white" fill="currentColor" />}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {(game.description || facts.length > 0) && (
            <section className="space-y-3">
              <h2 className="text-2xl font-black uppercase italic tracking-tighter text-armoyu-text">Hakkında</h2>
              {game.description && <p className="text-armoyu-text-muted font-medium leading-relaxed whitespace-pre-line">{game.description}</p>}
              <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 text-sm">
                {facts.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[10px] font-black uppercase tracking-widest text-armoyu-text-muted">{k}</dt>
                    <dd className="font-bold text-armoyu-text">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {game.dlcs.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-2xl font-black uppercase italic tracking-tighter text-armoyu-text flex items-center gap-2">
                <Package size={22} /> DLC&apos;ler <span className="text-armoyu-text-muted text-base">({game.dlcs.length})</span>
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                {game.dlcs.map((d) => {
                  const dStores = sortStores(d.stores);
                  const buyUrl = dStores[0]?.url || d.storeUrl;
                  return (
                    <div key={d.id} className="flex gap-4 p-3 rounded-2xl bg-armoyu-card-bg border border-armoyu-card-border">
                      <div className="w-32 aspect-video rounded-xl overflow-hidden shrink-0 bg-armoyu-card-border flex items-center justify-center">
                        {d.cover ? <img src={d.cover} alt="" className="w-full h-full object-cover" /> : <Package size={24} className="text-armoyu-text-muted" aria-hidden />}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="font-black text-sm text-armoyu-text">{d.title}</h3>
                        {d.description && <p className="text-xs text-armoyu-text-muted line-clamp-2">{d.description}</p>}
                        <div className="flex items-center justify-between gap-2 pt-1">
                          {game.owned ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => act(d.owned ? 'delete' : 'post', `/dlcs/${d.id}/library`)}
                              className={`text-[10px] font-black uppercase tracking-widest flex items-center gap-1 ${d.owned ? 'text-green-600' : 'text-armoyu-text-muted hover:text-armoyu-text'}`}
                            >
                              {d.owned ? <><Check size={12} /> Sende var</> : <><Plus size={12} /> Bende var</>}
                            </button>
                          ) : buyUrl ? (
                            <a href={buyUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] font-black uppercase tracking-widest text-armoyu-primary">Mağazada gör</a>
                          ) : <span />}
                          <span className="text-sm font-black text-armoyu-text">{formatPrice(effectivePrice(dStores[0] ?? d), game.currency)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <h2 className="text-2xl font-black uppercase italic tracking-tighter text-armoyu-text">Yorumlar</h2>
            <GameComments gameId={game.id} />
          </section>
        </div>

        <aside className="lg:w-[360px] shrink-0 space-y-6">
          <div className="p-5 rounded-[28px] bg-armoyu-card-bg border border-armoyu-card-border space-y-4 lg:sticky lg:top-24">
            {effectivePrice(best ?? game) !== null && (
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-armoyu-text-muted">{stores.length > 1 ? 'En uygun fiyat' : 'Fiyat'}</p>
                <p className="flex items-baseline gap-2">
                  {discountOf(best ?? game) > 0 && <span className="text-sm line-through text-armoyu-text-muted">{formatPrice((best ?? game).price, game.currency)}</span>}
                  <span className="text-3xl font-black text-armoyu-primary">{formatPrice(effectivePrice(best ?? game), best?.currency || game.currency)}</span>
                </p>
              </div>
            )}
            {best && (
              <a
                href={best.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-4 rounded-2xl bg-armoyu-primary text-white text-sm font-black uppercase tracking-widest shadow-xl shadow-armoyu-primary/30"
              >
                {effectivePrice(best) === 0 ? 'Ücretsiz oyna' : 'Satın al'} · {best.name} <ExternalLink size={16} />
              </a>
            )}

            {!game.owned && user && game.platforms.length > 1 && (
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                aria-label="Hangi platformda"
                className="w-full px-4 py-3 rounded-2xl bg-armoyu-bg border border-armoyu-card-border text-xs font-bold text-armoyu-text"
              >
                <option value="">Platform (isteğe bağlı)</option>
                {game.platforms.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            )}
            <button
              type="button"
              disabled={busy}
              aria-pressed={game.owned}
              onClick={() => act(game.owned ? 'delete' : 'post', `/${game.id}/library`, game.owned ? undefined : { platform: platform || (game.platforms.length === 1 ? game.platforms[0] : '') })}
              className={`group flex items-center justify-center gap-2 w-full py-3 rounded-2xl border text-xs font-black uppercase tracking-widest disabled:opacity-60 ${game.owned ? 'border-green-600 text-green-600' : 'border-armoyu-card-border text-armoyu-text'}`}
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : game.owned
                ? <><Check size={16} className="group-hover:hidden" /><span className="group-hover:hidden">Kütüphanende</span><span className="hidden group-hover:inline">Kütüphaneden çıkar</span></>
                : <><Plus size={16} /> Bende var</>}
            </button>
            {notice && <p role="alert" className="text-xs font-bold text-red-500">{notice}</p>}

            {stores.length > 1 && (
              <div className="space-y-2 pt-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-armoyu-text-muted">Tüm mağazalar</p>
                {stores.map((s) => <PriceRow key={s.name + s.url} store={s} currency={game.currency} />)}
              </div>
            )}
            {game.ownerCount > 0 && (
              <p className="text-[10px] font-bold text-armoyu-text-muted flex items-center gap-1"><Users size={12} /> {game.ownerCount} oyuncunun kütüphanesinde</p>
            )}
          </div>

          {user && (
            <div className="p-5 rounded-[28px] bg-armoyu-card-bg border border-armoyu-card-border space-y-3">
              <h2 className="font-black uppercase tracking-tight text-armoyu-text flex items-center gap-2"><Users size={18} /> Oynayan arkadaşların</h2>
              {game.friends.length === 0 ? (
                <p className="text-xs text-armoyu-text-muted font-bold">Arkadaşlarından bu oyuna sahip olan yok.</p>
              ) : game.friends.map((f) => (
                <Link key={f.userId} href={`/oyuncular/${f.username}`} className="flex items-center gap-3 p-2 rounded-xl hover:bg-armoyu-primary/5">
                  <img src={f.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${f.username || f.userId}`} alt="" className="w-10 h-10 rounded-full bg-armoyu-card-border object-cover" />
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-sm text-armoyu-text truncate">{f.displayName}</span>
                    <span className="block text-[10px] font-bold text-armoyu-text-muted">
                      {[f.platform, game.dlcs.length > 0 ? `${f.dlcCount}/${game.dlcs.length} DLC` : ''].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}

          <Link href="/etkinlikler" className="flex items-center justify-between p-5 rounded-[28px] bg-armoyu-card-bg border border-armoyu-card-border hover:border-armoyu-primary">
            <span className="font-black uppercase tracking-tight text-armoyu-text flex items-center gap-2"><CalendarDays size={18} /> Etkinlikler</span>
            <span className="text-sm font-black text-armoyu-primary">{game.eventCount > 0 ? `${game.eventCount} yaklaşan` : 'Yok'}</span>
          </Link>
        </aside>
      </div>
    </main>
  );
}
