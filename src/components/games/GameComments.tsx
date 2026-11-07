'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Trash2, Loader2 } from 'lucide-react';
import { useArmoyu, useAuth } from '@armoyu/ui';
import { gamesRequest, type Comment } from './gamesApi';

const MAX = 1000;
const when = (iso: string) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });

/** Oyun yorumları: okuma herkese, yazma giriş ister, silme yalnızca yazar (gizlemeyi panel yapar) */
export function GameComments({ gameId }: { gameId: string }) {
  const { api } = useArmoyu();
  const { user, setIsLoginModalOpen } = useAuth();
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => gamesRequest<Comment[]>(api, 'get', `/${gameId}/comments`)
    .then(setComments, (e) => setError(e.message)), [api, gameId]);

  useEffect(() => { load(); }, [load, user?.id]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      setError('');
      await load();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return setIsLoginModalOpen(true);
    if (!text.trim() || busy) return;
    if (await run(() => gamesRequest(api, 'post', `/${gameId}/comments`, { body: text.trim() }))) setText('');
  };

  return (
    <div className="space-y-4">
      <form onSubmit={send} className="space-y-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => { if (!user) setIsLoginModalOpen(true); }}
          maxLength={MAX}
          rows={3}
          placeholder={user ? 'Bu oyun hakkında ne düşünüyorsun?' : 'Yorum yazmak için giriş yap'}
          aria-label="Yorum"
          className="w-full p-4 rounded-2xl bg-armoyu-card-bg border border-armoyu-card-border text-sm text-armoyu-text outline-none focus:border-armoyu-primary resize-none"
        />
        <div className="flex items-center justify-end gap-3">
          {text.length > MAX * 0.8 && <span className="text-[10px] font-bold text-armoyu-text-muted">{text.length}/{MAX}</span>}
          <button type="submit" disabled={busy || !text.trim()} className="px-5 py-2 rounded-xl bg-armoyu-primary text-white text-[10px] font-black uppercase tracking-widest disabled:opacity-40">
            {busy ? 'Gönderiliyor…' : 'Gönder'}
          </button>
        </div>
      </form>

      {error && <p role="alert" className="text-xs font-bold text-red-500">{error}</p>}
      {!comments && !error && <Loader2 className="animate-spin text-armoyu-text-muted" size={18} />}
      {comments?.length === 0 && <p className="text-sm font-bold text-armoyu-text-muted">Henüz yorum yok. İlk yorumu sen yaz.</p>}

      {comments?.map((c) => (
        <div key={c.id} className="group flex gap-3 p-4 rounded-2xl bg-armoyu-card-bg border border-armoyu-card-border">
          <img src={c.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${c.username || c.userId}`} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Link href={`/oyuncular/${c.username}`} className="text-sm font-black text-armoyu-text hover:text-armoyu-primary truncate">{c.displayName}</Link>
              <span className="text-[10px] font-bold text-armoyu-text-muted">{when(c.createdAt)}</span>
              {c.canDelete && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => gamesRequest(api, 'delete', `/comments/${c.id}`))}
                  aria-label="Yorumu sil"
                  className="ml-auto opacity-0 group-hover:opacity-100 focus:opacity-100 text-armoyu-text-muted hover:text-red-500 transition-opacity"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
            <p className="text-sm text-armoyu-text-muted leading-relaxed whitespace-pre-line break-words">{c.body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
