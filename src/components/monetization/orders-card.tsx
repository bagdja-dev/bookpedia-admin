'use client';

import { useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/admin/status-badge';
import { apiClient } from '@/lib/api-client';
import type { ContentOrderReportPage, ContentOrderStatus } from '@/lib/types';
import type { MonetizationOrderFilter } from '@/lib/monetization-order-filter';

type Filter = MonetizationOrderFilter;

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'PAID', label: 'Lunas' },
  { value: 'PENDING', label: 'Menunggu' },
  { value: 'stale', label: 'Tertahan > 1 jam' },
  { value: 'FAILED', label: 'Gagal' },
];

const STATUS: Record<ContentOrderStatus, { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' }> = {
  INITIALIZING: { label: 'Disiapkan', tone: 'neutral' },
  PENDING: { label: 'Menunggu', tone: 'warning' },
  PAID: { label: 'Lunas', tone: 'success' },
  FAILED: { label: 'Gagal', tone: 'danger' },
  EXPIRED: { label: 'Kedaluwarsa', tone: 'neutral' },
  CANCELLED: { label: 'Dibatalkan', tone: 'neutral' },
};

const PAGE_SIZE = 20;
const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

function queryFor(filter: Filter, page: number): string {
  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (filter === 'stale') params.set('stale', 'true');
  else if (filter !== 'all') params.set('status', filter);
  return params.toString();
}

/** Daftar order monetisasi Platform — untuk memantau penjualan & order tertahan. */
export function MonetizationOrdersCard({ platformId, initialFilter = 'all' }: { platformId: string; initialFilter?: Filter }) {
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ContentOrderReportPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await apiClient<ContentOrderReportPage>(`/platforms/${platformId}/monetization/orders?${queryFor(filter, page)}`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Daftar order gagal dimuat.');
    } finally {
      setLoading(false);
    }
  }, [platformId, filter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Order</CardTitle>
        <CardDescription>
          Pembelian dan langganan pembaca. Order tertahan biasanya berarti pembeli belum membayar, atau pembagian dana
          gagal (misalnya wallet penulis nonaktif) — id pembayaran bisa dipakai untuk penelusuran di Bagdja Pay. Kolom Platform = harga dikurangi bagian penulis, sebelum fee Bagdja Pay.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <Button
              key={item.value}
              size="sm"
              variant={filter === item.value ? 'default' : 'outline'}
              onClick={() => {
                setFilter(item.value);
                setPage(1);
              }}
            >
              {item.label}
            </Button>
          ))}
        </div>

        {error && <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">{error}</p>}

        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Waktu</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Studio</TableHead>
                <TableHead className="text-right">Harga</TableHead>
                <TableHead className="text-right">Penulis</TableHead>
                <TableHead className="text-right" title="Harga dikurangi bagian penulis, sebelum fee Bagdja Pay">Platform</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
                    {loading ? 'Memuat…' : 'Belum ada order.'}
                  </TableCell>
                </TableRow>
              )}
              {data?.data.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="whitespace-nowrap text-xs">{dateFormat.format(new Date(order.createdAt))}</TableCell>
                  <TableCell className="min-w-48">
                    <p className="text-sm">{order.itemTitle}</p>
                    {order.paymentRequestId && (
                      <p className="font-mono text-[11px] text-muted-foreground" title="Id pembayaran Bagdja Pay">{order.paymentRequestId}</p>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">{order.libraryName}</TableCell>
                  <TableCell className="text-right text-sm tabular-nums">{rupiah.format(order.price)}</TableCell>
                  <TableCell className="text-right text-sm tabular-nums">
                    {rupiah.format(order.authorAmount)}
                    <span className="block text-[11px] text-muted-foreground">{order.authorSharePercentage}%</span>
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums">
                    {rupiah.format(order.price - order.authorAmount)}
                    <span className="block text-[11px] text-muted-foreground">{100 - order.authorSharePercentage}%</span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge label={STATUS[order.status].label} tone={STATUS[order.status].tone} />
                    {order.status === 'PAID' && !order.accessGranted && (
                      <span className="mt-1 block text-[11px] text-amber-700">Akses belum diberikan</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-3">
            <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>Sebelumnya</Button>
            <span className="text-sm text-muted-foreground">Halaman {page} / {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages || loading} onClick={() => setPage(page + 1)}>Berikutnya</Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
