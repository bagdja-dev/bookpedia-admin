'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, BadgeDollarSign, CheckCircle2, CircleDashed, Percent, ShoppingBag } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LoadingSpinner } from '@/components/loading-spinner';
import { ErrorState } from '@/components/admin/error-state';
import { StatusBadge } from '@/components/admin/status-badge';
import { usePlatformContext } from '@/context/platform-context';
import { apiClient } from '@/lib/api-client';
import type { MonetizationSettings, UpdateMonetizationSettingsInput } from '@/lib/types';


interface FormState {
  enabled: boolean;
  allowLibrarySubscription: boolean;
  allowSeriesSubscription: boolean;
  allowBookPurchase: boolean;
  authorSharePercentage: string;
}

const EXAMPLE_PRICE = 50_000;

const SALE_TYPES: Array<{
  key: 'allowLibrarySubscription' | 'allowSeriesSubscription' | 'allowBookPurchase';
  label: string;
  description: string;
}> = [
  {
    key: 'allowLibrarySubscription',
    label: 'Langganan Studio',
    description: 'Pembaca berlangganan seluruh karya satu Studio (bulanan, tahunan, atau lifetime).',
  },
  {
    key: 'allowSeriesSubscription',
    label: 'Langganan Series',
    description: 'Pembaca berlangganan semua Book dalam satu Series (bulanan, tahunan, atau lifetime).',
  },
  {
    key: 'allowBookPurchase',
    label: 'Beli Book',
    description: 'Pembaca membeli satu Book sekali bayar, termasuk chapter yang terbit kemudian.',
  },
];

const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

function toForm(settings: MonetizationSettings): FormState {
  return {
    enabled: settings.enabled,
    allowLibrarySubscription: settings.allowLibrarySubscription,
    allowSeriesSubscription: settings.allowSeriesSubscription,
    allowBookPurchase: settings.allowBookPurchase,
    authorSharePercentage: settings.authorSharePercentage?.toString() ?? '',
  };
}

function SetupItem({ ready, label, hint }: { ready: boolean; label: string; hint: string }) {
  return (
    <li className="flex items-start gap-3">
      {ready ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
      ) : (
        <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
      )}
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
    </li>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

/** Isi section Platform Settings → Monetisasi (header & navigasi dari PlatformSettingsPage). */
export function MonetizationSettings() {
  const { activePlatform, isOwner, loading: platformLoading } = usePlatformContext();
  const [settings, setSettings] = useState<MonetizationSettings | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [loadedPlatformId, setLoadedPlatformId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmOffOpen, setConfirmOffOpen] = useState(false);
  const loadRequestId = useRef(0);

  const loadSettings = useCallback(async () => {
    if (!activePlatform) return;
    const requestId = ++loadRequestId.current;
    setLoading(true);
    setLoadError(null);
    setError(null);
    setNotice(null);
    try {
      const response = await apiClient<MonetizationSettings>(`/platforms/${activePlatform.id}/monetization`);
      if (requestId !== loadRequestId.current) return;
      setSettings(response);
      setForm(toForm(response));
    } catch (cause: unknown) {
      if (requestId !== loadRequestId.current) return;
      setSettings(null);
      setForm(null);
      setLoadError(cause instanceof Error ? cause.message : 'Pengaturan monetisasi gagal dimuat.');
    } finally {
      if (requestId === loadRequestId.current) {
        setLoadedPlatformId(activePlatform.id);
        setLoading(false);
      }
    }
  }, [activePlatform]);

  useEffect(() => {
    if (!isOwner) return;
    void loadSettings();
    return () => {
      loadRequestId.current += 1;
    };
  }, [isOwner, loadSettings]);

  const share = form ? Number(form.authorSharePercentage) : NaN;
  const maxShare = settings?.maxAuthorSharePercentage ?? 95;
  const shareValid = Number.isFinite(share) && share > 0 && share <= maxShare;
  const authorExample = shareValid ? Math.floor((EXAMPLE_PRICE * share) / 100) : null;

  const dirty = useMemo(() => {
    if (!settings || !form) return false;
    const initial = toForm(settings);
    return (Object.keys(initial) as Array<keyof FormState>).some((key) => initial[key] !== form[key]);
  }, [settings, form]);

  const turningOff = Boolean(settings?.enabled && form && !form.enabled);

  async function save() {
    if (!activePlatform || !form) return;
    setConfirmOffOpen(false);
    setSaving(true);
    setError(null);
    setNotice(null);
    const body: UpdateMonetizationSettingsInput = {
      enabled: form.enabled,
      allowLibrarySubscription: form.allowLibrarySubscription,
      allowSeriesSubscription: form.allowSeriesSubscription,
      allowBookPurchase: form.allowBookPurchase,
      ...(form.authorSharePercentage.trim() ? { authorSharePercentage: share } : {}),
    };
    try {
      const response = await apiClient<MonetizationSettings>(`/platforms/${activePlatform.id}/monetization`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      setSettings(response);
      setForm(toForm(response));
      setNotice(
        turningOff
          ? 'Monetisasi dimatikan. Book yang dimonetisasi telah diturunkan dan pemiliknya diberi notifikasi.'
          : 'Pengaturan monetisasi berhasil disimpan.',
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pengaturan monetisasi gagal disimpan.');
    } finally {
      setSaving(false);
    }
  }

  function handleSave() {
    if (turningOff) setConfirmOffOpen(true);
    else void save();
  }

  if (platformLoading) return <LoadingSpinner label="Memuat Platform…" />;
  if (!activePlatform) return <p className="text-sm text-muted-foreground">Pilih Platform terlebih dahulu.</p>;
  if (!isOwner) {
    return (
      <ErrorState
        title="Khusus Owner Platform"
        description="Pengaturan monetisasi hanya dapat diubah oleh Owner organisasi pemilik Platform."
      />
    );
  }
  if (loading || loadedPlatformId !== activePlatform.id) return <LoadingSpinner label="Memuat pengaturan monetisasi…" />;
  if (loadError || !settings || !form) {
    return (
      <ErrorState
        title="Pengaturan monetisasi belum dapat dimuat"
        description={loadError ?? 'Data belum dimuat dari server.'}
        onRetry={() => void loadSettings()}
      />
    );
  }

  const canEnable = settings.setup.ownerWalletReady && shareValid;
  const { summary } = settings;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            <BadgeDollarSign className="h-5 w-5" /> Status
            <StatusBadge label={settings.enabled ? 'Aktif' : 'Nonaktif'} tone={settings.enabled ? 'success' : 'neutral'} />
          </CardTitle>
          <CardDescription>
            {`Izinkan Studio di ${activePlatform.nama} menjual langganan dan Book. Bagian penulis dibagi otomatis saat pembayaran lunas. Saat pertama diaktifkan, sistem menyiapkan akun penerimaan di Bagdja Pay.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
            <div>
              <p className="font-medium">Aktifkan monetisasi</p>
              <p className="text-sm text-muted-foreground">Studio dapat mengisi harga, pembaca dapat membeli.</p>
            </div>
            <input
              aria-label="Aktifkan monetisasi"
              type="checkbox"
              checked={form.enabled}
              disabled={saving || (!settings.enabled && !canEnable)}
              onChange={(event) => setForm({ ...form, enabled: event.target.checked })}
              className="h-4 w-4 accent-primary"
            />
          </div>

          <ul className="space-y-3">
            <SetupItem
              ready={settings.setup.ownerWalletReady}
              label="Wallet organisasi Platform"
              hint="Menerima bagian Platform setelah fee. Wajib sebelum monetisasi diaktifkan."
            />
            <SetupItem
              ready={settings.setup.tenantReady}
              label="Akun bagi hasil di Bagdja Pay"
              hint="Dibuat otomatis saat monetisasi pertama kali diaktifkan."
            />
            <SetupItem
              ready={settings.setup.productReady}
              label="Produk konten di Bagdja Pay"
              hint="Dibuat otomatis saat monetisasi pertama kali diaktifkan."
            />
          </ul>

          {!settings.setup.ownerWalletReady && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              Wallet organisasi belum diatur. Tautkan di{' '}
              <Link className="font-medium underline" href="/dashboard/wallet/settings">Wallet Setting</Link>{' '}
              terlebih dahulu.
            </p>
          )}
          {settings.enabled && form.enabled === false && (
            <p className="flex gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Mematikan monetisasi menghentikan semua penjualan dan menurunkan {summary.monetizedBookCount} Book berbayar
              dari katalog. Pembeli tetap bisa membaca. Studio harus menerbitkan ulang secara manual.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Percent className="h-5 w-5" /> Bagi hasil penulis</CardTitle>
          <CardDescription>
            Persen dari harga jual untuk pemilik Studio. Sisanya, setelah fee Bagdja, menjadi milik Platform. Perubahan
            hanya berlaku untuk pembelian baru.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-2 sm:max-w-xs">
            <Label htmlFor="author-share">Bagian penulis (%)</Label>
            <Input
              id="author-share"
              type="number"
              inputMode="decimal"
              min={0.01}
              max={maxShare}
              step={0.01}
              value={form.authorSharePercentage}
              disabled={saving}
              onChange={(event) => setForm({ ...form, authorSharePercentage: event.target.value })}
            />
            {form.authorSharePercentage.trim() !== '' && !shareValid && (
              <p className="text-xs text-red-600">Isi angka lebih dari 0 dan paling besar {maxShare}.</p>
            )}
          </div>
          {authorExample !== null && (
            <p className="text-sm text-muted-foreground">
              Contoh: Book seharga {rupiah.format(EXAMPLE_PRICE)} → penulis menerima {rupiah.format(authorExample)},
              Platform menerima sisanya setelah fee Bagdja.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShoppingBag className="h-5 w-5" /> Jenis penjualan</CardTitle>
          <CardDescription>
            Mematikan satu jenis menghentikan penjualan jenis itu tanpa menurunkan Book. Harga yang sudah diisi Studio
            perlu diaktifkan ulang oleh Studio.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {SALE_TYPES.map((type) => (
            <label key={type.key} className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
              <input
                type="checkbox"
                checked={form[type.key]}
                disabled={saving}
                onChange={(event) => setForm({ ...form, [type.key]: event.target.checked })}
                className="mt-1 h-4 w-4 accent-primary"
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{type.label}</span>
                <span className="block text-xs text-muted-foreground">{type.description}</span>
              </span>
            </label>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ringkasan</CardTitle>
          <CardDescription>Akumulasi pembelian lunas di Platform ini.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <SummaryStat label="Harga aktif" value={summary.activePriceCount.toLocaleString('id-ID')} />
            <SummaryStat label="Book berbayar" value={summary.monetizedBookCount.toLocaleString('id-ID')} />
            <SummaryStat label="Pembelian lunas" value={summary.paidOrderCount.toLocaleString('id-ID')} />
            <SummaryStat label="Penjualan kotor" value={rupiah.format(summary.grossPaidAmount)} />
            <SummaryStat label="Bagian penulis" value={rupiah.format(summary.authorPaidAmount)} />
            <SummaryStat label="Tertahan > 1 jam" value={summary.stalePendingOrderCount.toLocaleString('id-ID')} />
          </div>
          {summary.stalePendingOrderCount > 0 && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              Ada pembelian menunggu lebih dari 1 jam. Bisa jadi pembeli belum membayar, atau pembagian dana gagal
              (misalnya wallet penulis nonaktif). Periksa wallet penulis terkait.{' '}
              <Link href="/dashboard/monetization/orders?filter=stale" className="font-medium underline">
                Lihat order tertahan
              </Link>
            </p>
          )}
          <Link href="/dashboard/monetization/orders" className="inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">
            Lihat semua order di Pertumbuhan & Pendapatan → Order Monetisasi
          </Link>
        </CardContent>
      </Card>

      {error && <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">{error}</p>}
      {notice && <p className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" disabled={!dirty || saving} onClick={() => setForm(toForm(settings))}>
          Batalkan perubahan
        </Button>
        <Button disabled={!dirty || saving || (form.enabled && !shareValid)} onClick={handleSave}>
          {saving ? 'Menyimpan…' : 'Simpan'}
        </Button>
      </div>

      <Dialog open={confirmOffOpen} onOpenChange={setConfirmOffOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Matikan monetisasi?</DialogTitle>
            <DialogDescription>
              Semua penjualan berhenti dan {summary.monetizedBookCount} Book berbayar diturunkan dari katalog. Pemilik
              Studio diberi notifikasi. Pembeli tetap bisa membaca. Saat monetisasi diaktifkan lagi, Studio perlu
              menerbitkan ulang Book dan mengaktifkan harga secara manual.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOffOpen(false)}>Batal</Button>
            <Button variant="destructive" onClick={() => void save()}>Matikan monetisasi</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
