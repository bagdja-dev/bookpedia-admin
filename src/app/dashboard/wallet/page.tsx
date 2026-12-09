'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Settings,
  Wallet,
  X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LoadingSpinner } from '@/components/loading-spinner';
import { PageHeader } from '@/components/admin/page-header';
import { ErrorState } from '@/components/admin/error-state';
import { EmptyState } from '@/components/admin/empty-state';
import { usePlatformContext } from '@/context/platform-context';
import { apiClient, ApiError } from '@/lib/api-client';
import type {
  PlatformWalletLedger,
  PlatformWalletTransaction,
  PlatformWalletTopupResponse,
  PlatformWalletWithdrawalSessionResponse,
} from '@/lib/types';

const PAGE_SIZE = 25;

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

function WalletTransactionRow({ transaction }: { transaction: PlatformWalletTransaction }) {
  const currency = transaction.currency ?? 'IDR';
  const settledAmount = Number(transaction.metadata?.held_delta);
  const amount = transaction.type === 'WITHDRAWAL_SETTLED'
    && Number.isFinite(settledAmount)
    && settledAmount < 0
    ? settledAmount
    : transaction.amount;
  const isCredit = amount > 0;
  const isWithdrawalHold = transaction.type === 'WITHDRAWAL_HOLD';
  const isWithdrawalSettled = transaction.type === 'WITHDRAWAL_SETTLED';
  const amountColor = isWithdrawalHold
    ? 'text-amber-600'
    : isWithdrawalSettled
      ? 'text-destructive'
      : isCredit
        ? 'text-emerald-700'
        : 'text-destructive';

  return (
    <tr className="border-b last:border-0">
      <td className="px-3 py-3">
        <div className="font-medium">{transaction.description || transaction.type}</div>
        <div className="text-xs text-muted-foreground">{transaction.type}</div>
        {(transaction.external_id || transaction.reference_id) && (
          <div className="mt-1 break-all font-mono text-xs text-muted-foreground">
            Ref: {transaction.external_id || transaction.reference_id}
          </div>
        )}
      </td>
      <td className={`px-3 py-3 text-right font-medium ${amountColor}`}>
        {isCredit ? '+' : ''}
        {formatCurrency(amount, currency)}
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">
        {formatDate(transaction.created_at)}
      </td>
    </tr>
  );
}

export default function PlatformWalletPage() {
  const { activePlatform, loading: platformLoading } = usePlatformContext();
  const [ledger, setLedger] = useState<PlatformWalletLedger | null>(null);
  const [loadedPlatformId, setLoadedPlatformId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [topupOpen, setTopupOpen] = useState(false);
  const [topupAmount, setTopupAmount] = useState('');
  const [topupLoading, setTopupLoading] = useState(false);
  const [topupError, setTopupError] = useState<string | null>(null);
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const requestId = useRef(0);

  const loadLedger = useCallback(async () => {
    if (!activePlatform) {
      setLedger(null);
      setLoadedPlatformId(null);
      return;
    }

    const currentRequestId = ++requestId.current;
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        size: String(PAGE_SIZE),
      });
      const response = await apiClient<PlatformWalletLedger>(
        `/platforms/${activePlatform.id}/owner-wallet/ledger?${params.toString()}`,
      );
      if (currentRequestId !== requestId.current) return;
      setLedger(response);
      setLoadedPlatformId(activePlatform.id);
    } catch (error) {
      if (currentRequestId !== requestId.current) return;
      setLedger(null);
      setLoadedPlatformId(activePlatform.id);
      setLoadError(error instanceof ApiError ? error.message : 'Gagal memuat wallet Platform.');
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, [activePlatform, page]);

  useEffect(() => {
    // This starts an async API request; state updates happen when its response arrives.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadLedger();
    return () => {
      requestId.current += 1;
    };
  }, [loadLedger]);

  async function submitTopup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activePlatform) return;
    const amount = Number(topupAmount);
    if (!Number.isSafeInteger(amount) || amount < 1000) {
      setTopupError('Nominal top-up minimum Rp1.000 dan harus berupa bilangan bulat.');
      return;
    }

    setTopupLoading(true);
    setTopupError(null);
    try {
      const response = await apiClient<PlatformWalletTopupResponse>(
        `/platforms/${activePlatform.id}/owner-wallet/topup`,
        { method: 'POST', body: JSON.stringify({ amount }) },
      );
      if (!response.checkoutUrl) throw new Error('Tautan pembayaran tidak tersedia.');
      window.location.assign(response.checkoutUrl);
    } catch (error) {
      setTopupError(error instanceof ApiError ? error.message : 'Gagal membuat checkout top-up.');
    } finally {
      setTopupLoading(false);
    }
  }

  async function openHostedWithdrawal() {
    if (!activePlatform) return;
    setWithdrawError(null);
    setWithdrawLoading(true);
    try {
      const session = await apiClient<PlatformWalletWithdrawalSessionResponse>(
        `/platforms/${activePlatform.id}/owner-wallet/withdrawal-session`,
        { method: 'POST' },
      );
      if (!session.url) throw new Error('Tautan penarikan tidak tersedia.');
      window.location.assign(session.url);
    } catch (error) {
      setWithdrawError(error instanceof ApiError ? error.message : 'Gagal membuka halaman withdraw Bagdja Pay.');
    } finally {
      setWithdrawLoading(false);
    }
  }

  if (platformLoading) return <LoadingSpinner label="Memuat Platform…" />;

  if (!activePlatform) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Belum ada Platform aktif</CardTitle>
          <CardDescription>Buat atau pilih Platform terlebih dahulu.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (loadedPlatformId !== activePlatform.id || loading) {
    return <LoadingSpinner label="Memuat wallet Platform…" />;
  }

  const wallet = ledger?.wallet ?? null;
  const transactions = ledger?.transactions;
  const total = transactions?.meta.totalItems ?? 0;
  const pageCount = Math.max(1, transactions?.meta.totalPages ?? 1);

  return (
    <div className="space-y-6">
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Dashboard
      </Link>
      <PageHeader
        title="Wallet Platform"
        description={<>Saldo dan transaksi wallet penerima dana <strong>{activePlatform.nama}</strong>.</>}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/dashboard/wallet/settings">
                <Settings className="h-4 w-4" /> Setting wallet
              </Link>
            </Button>
            <Button type="button" variant="outline" disabled={loading || !wallet || !!ledger?.walletError} onClick={() => {
              setTopupError(null);
              setTopupOpen(true);
            }}>
              <ArrowDownToLine className="h-4 w-4" /> Top-up
            </Button>
            <Button type="button" variant="outline" disabled={loading || withdrawLoading || !wallet || !!ledger?.walletError} onClick={() => void openHostedWithdrawal()}>
              <ArrowUpFromLine className="h-4 w-4" /> {withdrawLoading ? 'Membuka Bagdja Pay…' : 'Withdraw'}
            </Button>
            <Button type="button" variant="outline" disabled={loading} onClick={() => void loadLedger()}>
              <RefreshCw className="h-4 w-4" /> Muat ulang
            </Button>
          </div>
        }
      />

      {withdrawError && (
        <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive">
          {withdrawError}
        </p>
      )}

      {loadError ? (
        <ErrorState
          title="Saldo wallet gagal dimuat"
          description={loadError}
          onRetry={() => void loadLedger()}
        />
      ) : ledger?.walletError ? (
        <Card>
          <CardHeader>
            <CardTitle>Wallet belum dapat digunakan</CardTitle>
            <CardDescription>{ledger.walletError}</CardDescription>
          </CardHeader>
        </Card>
      ) : !wallet ? (
        <Card>
          <CardHeader>
            <CardTitle>Belum ada wallet yang ditautkan</CardTitle>
            <CardDescription>
              Tautkan wallet organisasi pemilik Platform di Setting wallet untuk melihat saldo dan transaksinya.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/dashboard/wallet/settings">Buka Setting wallet</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardDescription>Saldo wallet</CardDescription>
                <Wallet className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold">
                  {formatCurrency(wallet.balance, wallet.currencyCode)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Wallet ID <span className="font-mono">{wallet.id}</span>
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardDescription>Saldo tertahan</CardDescription>
                <Wallet className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold">
                  {formatCurrency(wallet.heldBalance, wallet.currencyCode)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Dana yang sedang ditahan di wallet ini.
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Transaksi wallet</CardTitle>
              <CardDescription>
                Mutasi terbaru pada wallet platform ini, langsung dari Payment Service.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? <LoadingSpinner label="Memuat transaksi…" /> : transactions?.data.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="px-3 py-2 font-medium">Transaksi</th>
                        <th className="px-3 py-2 text-right font-medium">Nominal</th>
                        <th className="px-3 py-2 font-medium">Waktu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.data.map((transaction) => (
                        <WalletTransactionRow key={transaction.id} transaction={transaction} />
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  title="Belum ada transaksi"
                  description="Transaksi wallet akan muncul di sini setelah ada mutasi."
                />
              )}

              <div className="flex items-center justify-between gap-3 border-t pt-4">
                <p className="text-sm text-muted-foreground">
                  {total === 0
                    ? '0 transaksi'
                    : `${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} dari ${total} transaksi`}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" /> Sebelumnya
                  </Button>
                  <span className="text-sm text-muted-foreground">{page} / {pageCount}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= pageCount || loading}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Berikutnya <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {topupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-topup-title"
            className="w-full max-w-md rounded-xl border bg-background p-6 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="wallet-topup-title" className="text-lg font-semibold">Top-up wallet</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Buat checkout pembayaran untuk wallet {activePlatform.nama}.
                </p>
              </div>
              <Button type="button" variant="ghost" size="icon" aria-label="Tutup" disabled={topupLoading} onClick={() => setTopupOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <form className="space-y-4" onSubmit={(event) => void submitTopup(event)}>
              <label className="block space-y-1.5 text-sm font-medium" htmlFor="wallet-topup-amount">
                Nominal top-up (IDR)
                <Input
                  id="wallet-topup-amount"
                  type="number"
                  min={1000}
                  step={1}
                  required
                  value={topupAmount}
                  onChange={(event) => setTopupAmount(event.target.value)}
                  disabled={topupLoading}
                  placeholder="Contoh: 100000"
                />
              </label>
              {topupError && <p role="alert" className="text-sm text-destructive">{topupError}</p>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" disabled={topupLoading} onClick={() => setTopupOpen(false)}>
                  Batal
                </Button>
                <Button type="submit" disabled={topupLoading}>
                  {topupLoading ? 'Menyiapkan checkout…' : 'Lanjutkan pembayaran'}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
