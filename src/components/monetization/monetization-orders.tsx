'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, Building2, PenLine, ShoppingBag, Wallet, type LucideIcon } from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/loading-spinner';
import { PageHeader } from '@/components/admin/page-header';
import { EmptyState } from '@/components/admin/empty-state';
import { ErrorState } from '@/components/admin/error-state';
import { usePlatformContext } from '@/context/platform-context';
import { apiClient } from '@/lib/api-client';
import type { MonetizationOrderFilter } from '@/lib/monetization-order-filter';
import type { MonetizationSettings } from '@/lib/types';

import { MonetizationOrdersCard } from './orders-card';

const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

function SummaryCard({ label, value, hint, icon: Icon, tone }: { label: string; value: string; hint?: string; icon: LucideIcon; tone?: 'warning' }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
        <CardDescription>{label}</CardDescription>
        <Icon className={tone === 'warning' ? 'h-4 w-4 text-amber-600' : 'h-4 w-4 text-muted-foreground'} />
      </CardHeader>
      <CardContent>
        <p className="text-xl font-semibold tabular-nums">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

/** Halaman root Pertumbuhan & Pendapatan → Order Monetisasi (khusus Owner, sama dengan endpoint-nya). */
export function MonetizationOrders({ initialFilter }: { initialFilter: MonetizationOrderFilter }) {
  const { activePlatform, isOwner, loading } = usePlatformContext();
  // Disimpan bersama platformId supaya ringkasan Platform lain tidak tampil saat berganti Platform.
  const [loaded, setLoaded] = useState<{ platformId: string; summary: MonetizationSettings['summary'] } | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const loadSummary = useCallback(async (platformId: string) => {
    setSummaryError(null);
    try {
      const settings = await apiClient<MonetizationSettings>(`/platforms/${platformId}/monetization`);
      setLoaded({ platformId, summary: settings.summary });
    } catch (cause) {
      setSummaryError(cause instanceof Error ? cause.message : 'Ringkasan gagal dimuat.');
    }
  }, []);

  useEffect(() => {
    if (!activePlatform || !isOwner) return;
    void loadSummary(activePlatform.id);
  }, [activePlatform, isOwner, loadSummary]);

  if (loading) return <LoadingSpinner label="Memuat Platform…" />;
  if (!activePlatform) return <p className="text-sm text-muted-foreground">Pilih Platform terlebih dahulu.</p>;
  if (!isOwner) {
    return (
      <EmptyState
        title="Khusus Owner"
        description="Order monetisasi hanya dapat dilihat oleh Owner organisasi pemilik Platform."
      />
    );
  }

  const summary = loaded?.platformId === activePlatform.id ? loaded.summary : null;
  const platformAmount = summary ? summary.grossPaidAmount - summary.authorPaidAmount : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Order Monetisasi"
        description={<>Pembelian Book dan langganan pembaca di <strong>{activePlatform.nama}</strong>.</>}
      />

      {summaryError ? (
        <ErrorState title="Ringkasan gagal dimuat" description={summaryError} onRetry={() => void loadSummary(activePlatform.id)} />
      ) : !summary ? (
        <LoadingSpinner label="Memuat ringkasan…" />
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          <SummaryCard label="Penjualan kotor" value={rupiah.format(summary.grossPaidAmount)} hint="Total harga pembelian lunas" icon={Wallet} />
          <SummaryCard label="Bagian penulis" value={rupiah.format(summary.authorPaidAmount)} hint="Sudah masuk ke wallet penulis" icon={PenLine} />
          <SummaryCard label="Bagian Platform" value={rupiah.format(platformAmount)} hint="Sebelum fee Bagdja Pay" icon={Building2} />
          <SummaryCard label="Pembelian lunas" value={summary.paidOrderCount.toLocaleString('id-ID')} icon={ShoppingBag} />
          <SummaryCard label="Book berbayar" value={summary.monetizedBookCount.toLocaleString('id-ID')} hint={`${summary.activePriceCount.toLocaleString('id-ID')} harga aktif`} icon={BookOpen} />
          <SummaryCard
            label="Tertahan > 1 jam"
            value={summary.stalePendingOrderCount.toLocaleString('id-ID')}
            hint={summary.stalePendingOrderCount > 0 ? 'Pilih filter Tertahan di bawah' : undefined}
            icon={AlertTriangle}
            tone={summary.stalePendingOrderCount > 0 ? 'warning' : undefined}
          />
        </div>
      )}

      <MonetizationOrdersCard key={activePlatform.id} platformId={activePlatform.id} initialFilter={initialFilter} />
    </div>
  );
}
