'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AlertTriangle, ChevronRight, Wallet } from 'lucide-react';

import { apiClient, ApiError } from '@/lib/api-client';
import type { PlatformWalletLedger, PlatformWalletTransaction } from '@/lib/types';

type CardState = {
  platformId: string;
  ledger: PlatformWalletLedger | null;
  error: string | null;
};

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
}

function lastMutationLabel(transaction: PlatformWalletTransaction | undefined): string | null {
  if (!transaction) return null;
  const currency = transaction.currency ?? 'IDR';
  const sign = transaction.amount > 0 ? '+' : '';
  const when = transaction.created_at
    ? new Date(transaction.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
    : '';
  return `Mutasi terakhir ${sign}${formatCurrency(transaction.amount, currency)}${when ? ` · ${when}` : ''}`;
}

/**
 * Kartu saldo wallet Platform di Dashboard (Owner). Klik → detail
 * `/dashboard/wallet` (transaksi, top-up, withdraw).
 */
export function PlatformWalletCard({ platformId }: { platformId: string }) {
  const [state, setState] = useState<CardState | null>(null);

  useEffect(() => {
    let cancelled = false;
    void apiClient<PlatformWalletLedger>(`/platforms/${platformId}/owner-wallet/ledger?page=1&size=1`)
      .then((ledger) => {
        if (!cancelled) setState({ platformId, ledger, error: null });
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setState({ platformId, ledger: null, error: cause instanceof ApiError ? cause.message : 'Saldo belum dapat dimuat.' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [platformId]);

  const current = state?.platformId === platformId ? state : null;
  const wallet = current?.ledger?.wallet ?? null;
  const problem = current?.error ?? current?.ledger?.walletError ?? null;
  const notLinked = current && !problem && !wallet;
  const href = notLinked ? '/dashboard/wallet/settings' : '/dashboard/wallet';

  return (
    <Link
      href={href}
      aria-label={notLinked ? 'Atur wallet Platform' : 'Lihat detail wallet Platform'}
      className="group flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm transition-colors hover:border-primary/40 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between sm:p-6"
    >
      <div className="flex min-w-0 items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Wallet className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Saldo wallet Platform</p>
          {!current ? (
            <p className="mt-1 text-3xl font-semibold tracking-tight text-muted-foreground">…</p>
          ) : problem ? (
            <p className="mt-1 flex items-start gap-2 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {problem}
            </p>
          ) : notLinked ? (
            <p className="mt-1 text-sm">Belum ada wallet yang ditautkan. Atur di Wallet Setting.</p>
          ) : wallet ? (
            <>
              <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
                {formatCurrency(wallet.balance, wallet.currencyCode)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {wallet.heldBalance > 0 && <>Tertahan {formatCurrency(wallet.heldBalance, wallet.currencyCode)} · </>}
                {lastMutationLabel(current.ledger?.transactions.data[0]) ?? 'Belum ada transaksi'}
              </p>
            </>
          ) : null}
        </div>
      </div>
      <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
        {notLinked ? 'Atur wallet' : 'Lihat detail'}
        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  );
}
