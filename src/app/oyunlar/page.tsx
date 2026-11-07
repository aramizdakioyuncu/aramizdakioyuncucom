'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, Users, Gamepad2, MessageSquare, Loader2 } from 'lucide-react';
import { PageWidth, useArmoyu } from '@armoyu/ui';
import { gamesRequest, effectivePrice, discountOf, formatPrice, type GameSummary } from '@/components/games/gamesApi';

type Sort = 'new' | 'popular' | 'name' | 'price' | 'discount';

export default function GamesPage() {
  const { api } = useArmoyu();
  const [all, setAll] = useState<GameSummary[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState<string | null>(null);
  const [platform, setPlatform] = useState('');
  const [onlyFree, setOnlyFree] = useState(false);
  const [sort, setSort] = useState<Sort>('new');

  useEffect(() => {
    // shortcut: katalog tek istekte (en çok 100 oyun) gelir, arama / süzme tarayıcıda; katalog büyüyünce sunucu araması
    gamesRequest<GameSummary[]>(api, 'get', '?limit=100').then(setAll, (e) => setError(e.message));
  }, [api]);

  const games = all ?? [];
  const genres = useMemo(() => [...new Set(games.flatMap((g) => g.genres))].sort((a, b) => a.localeCompare(b, 'tr')), [games]);
  const platforms = useMemo(() => [...new Set(games.flatMap((g) => g.platforms))].sort((a, b) => a.localeCompare(b, 'tr')), [games]);

  const list = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr');
    const filtered = games.filter((g) =>
      (!q || [g.title, g.developer, ...g.genres].some((x) => x.toLocaleLowerCase('tr').includes(q)))
      && (!genre || g.genres.includes(genre))
      && (!platform || g.platforms.includes(platform))
      && (!onlyFree || effectivePrice(g) === 0),
    );
    const price = (g: GameSummary) => effectivePrice(g) ?? Infinity;
    const by: Record<Sort, ((a: GameSummary, b: GameSummary) => number) | null> = {
      new: null, // sunucu çıkış tarihine göre sıralı getirir
      popular: (a, b) => b.ownerCount - a.ownerCount,
      name: (a, b) => a.title.localeCompare(b.title, 'tr'),
      price: (a, b) => price(a) - price(b),
      discount: (a, b) => discountOf(b) - discountOf(a),
    };
    return by[sort] ? [...filtered].sort(by[sort]!) : filtered;
  }, [games, query, genre, platform, onlyFree, sort]);

  const chip = (active: boolean) =>
    `px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest border transition-colors ${
      active ? 'bg-armoyu-primary text-white border-armoyu-primary' : 'border-armoyu-card-border text-armoyu-text-muted hover:text-armoyu-text'
    }`;

  return (
    <main className="pb-20 bg-armoyu-bg min-h-screen">
      <PageWidth width="max-w-[1280px]" />

      <section className="relative overflow-hidden border-b border-armoyu-card-border">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-armoyu-primary/20 rounded-full blur-3xl" />
        <div className="mx-auto px-4 py-14 relative space-y-6">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-armoyu-primary flex items-center gap-2">
            <Gamepad2 size={14} strokeWidth={3} /> Oyun Kataloğu
          </p>
          <h1 className="text-4xl md:text-6xl font-black uppercase italic tracking-tighter text-armoyu-text">Oyunlar</h1>
          <p className="text-armoyu-text-muted font-medium max-w-2xl">
            Oyunları ara, mağaza fiyatlarını karşılaştır, hangi arkadaşının oynadığını gör ve kütüphanene ekle.
          </p>

          <label className="relative block max-w-2xl">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-armoyu-text-muted" size={20} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Oyun, geliştirici ya da tür ara…"
              aria-label="Oyun ara"
              className="w-full pl-14 pr-5 py-4 rounded-2xl bg-armoyu-card-bg border border-armoyu-card-border text-armoyu-text font-bold outline-none focus:border-armoyu-primary"
            />
          </label>
        </div>
      </section>

      <div className="mx-auto px-4 pt-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4 justify-between">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(!genre)} onClick={() => setGenre(null)}>Tümü</button>
            {genres.map((g) => (
              <button key={g} type="button" className={chip(genre === g)} onClick={() => setGenre(genre === g ? null : g)}>{g}</button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {platforms.length > 1 && (
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                aria-label="Platform"
                className="px-4 py-2 rounded-2xl bg-armoyu-card-bg border border-armoyu-card-border text-xs font-bold text-armoyu-text"
              >
                <option value="">Tüm platformlar</option>
                {platforms.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            )}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              aria-label="Sıralama"
              className="px-4 py-2 rounded-2xl bg-armoyu-card-bg border border-armoyu-card-border text-xs font-bold text-armoyu-text"
            >
              <option value="new">En yeni</option>
              <option value="popular">Popüler</option>
              <option value="name">A–Z</option>
              <option value="price">En ucuz</option>
              <option value="discount">En çok indirim</option>
            </select>
            <button type="button" className={chip(onlyFree)} onClick={() => setOnlyFree(!onlyFree)}>Ücretsiz</button>
          </div>
        </div>

        {error ? (
          <p role="alert" className="py-20 text-center text-red-500 font-bold">{error}</p>
        ) : !all ? (
          <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-armoyu-primary" /></div>
        ) : list.length === 0 ? (
          <p className="py-20 text-center text-armoyu-text-muted font-bold">
            {games.length === 0 ? 'Katalogda henüz oyun yok.' : query ? `"${query}" için oyun bulunamadı.` : 'Bu süzgeçlere uyan oyun yok.'}
          </p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {list.map((g) => {
              const discount = discountOf(g);
              return (
                <Link key={g.id} href={`/oyunlar/${g.slug}`} className="group rounded-[28px] overflow-hidden bg-armoyu-card-bg border border-armoyu-card-border hover:border-armoyu-primary transition-colors">
                  <div className="relative aspect-[3/4] overflow-hidden bg-gradient-to-br from-armoyu-primary/30 to-armoyu-card-border">
                    {g.cover
                      ? <img src={g.cover} alt={g.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      : <Gamepad2 size={48} className="absolute inset-0 m-auto text-white/40" aria-hidden />}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent" />
                    {discount > 0 && (
                      <span className="absolute top-3 left-3 bg-green-600 text-white text-[10px] font-black px-3 py-1.5 rounded-xl">-%{discount}</span>
                    )}
                    <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-1">
                      {g.genres.map((x) => (
                        <span key={x} className="bg-white/15 backdrop-blur text-white text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg">{x}</span>
                      ))}
                    </div>
                  </div>
                  <div className="p-4 space-y-2">
                    <h2 className="font-black text-armoyu-text leading-tight line-clamp-1">{g.title}</h2>
                    <div className="flex items-baseline gap-2 min-h-5">
                      {discount > 0 && <span className="text-xs line-through text-armoyu-text-muted">{formatPrice(g.price, g.currency)}</span>}
                      <span className="text-sm font-black text-armoyu-primary">{formatPrice(effectivePrice(g), g.currency)}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] font-bold text-armoyu-text-muted">
                      {g.ownerCount > 0 && <span className="flex items-center gap-1"><Users size={12} /> {g.ownerCount} oyuncu</span>}
                      {g.commentCount > 0 && <span className="flex items-center gap-1"><MessageSquare size={12} /> {g.commentCount} yorum</span>}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
