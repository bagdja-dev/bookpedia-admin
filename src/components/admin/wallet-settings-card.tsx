'use client';

import { useCallback, useEffect, useState } from 'react';
import { Link2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api-client';
import type { InitializedOrganizationWallet, PlatformOwnerWalletSettings } from '@/lib/types';

interface Props {
  platformId: string;
  /** Naik setiap kali Platform dipindah organisasi — memicu muat ulang pengaturan. */
  reloadKey?: number;
  /** Dipanggil setelah wallet ditautkan/dilepas. */
  onChanged?: () => void;
}

/**
 * Wallet Setting: siapkan wallet IDR organisasi pemilik Platform lalu
 * tautkan sebagai penerima dana Platform (donasi & penjualan konten).
 */
export function WalletSettingsCard({ platformId, reloadKey = 0, onChanged }: Props) {
  const [settings, setSettings] = useState<PlatformOwnerWalletSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [initialized, setInitialized] = useState<InitializedOrganizationWallet | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setInitialized(null);
    try {
      setSettings(await apiClient<PlatformOwnerWalletSettings>(`/platforms/${platformId}/owner-wallet`));
    } catch (error) {
      setSettings(null);
      setLoadError(error instanceof Error ? error.message : 'Gagal memuat Wallet Setting.');
    } finally {
      setLoading(false);
    }
  }, [platformId]);

  useEffect(() => {
    // Memulai request API; state diperbarui saat respons tiba.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load, reloadKey]);

  const orgSlug = settings?.selectedOrgSlug ?? '';
  const orgName = settings?.organizations.find((organization) => organization.orgId === orgSlug)?.name ?? orgSlug;

  async function initializeWallet() {
    setInitializing(true);
    try {
      const wallet = await apiClient<InitializedOrganizationWallet>(`/platforms/${platformId}/owner-wallet/initialize`, {
        method: 'POST',
      });
      setInitialized(wallet);
      toast.success('Wallet IDR organisasi berhasil disiapkan.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyiapkan wallet organisasi.');
    } finally {
      setInitializing(false);
    }
  }

  async function assignWallet() {
    if (!orgSlug) return;
    setSubmitting(true);
    try {
      const next = await apiClient<PlatformOwnerWalletSettings>(`/platforms/${platformId}/owner-wallet`, {
        method: 'PUT',
        body: JSON.stringify({ orgSlug }),
      });
      setSettings(next);
      toast.success('Wallet organisasi berhasil ditautkan ke Platform.');
      onChanged?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menautkan wallet organisasi.');
    } finally {
      setSubmitting(false);
    }
  }

  async function clearWallet() {
    if (!window.confirm('Lepaskan wallet penerima dari Platform ini? Donasi dan penjualan konten tidak bisa diterima sampai wallet ditautkan lagi.')) return;
    setSubmitting(true);
    try {
      await apiClient(`/platforms/${platformId}/owner-wallet`, { method: 'DELETE' });
      setSettings((current) => (current ? { ...current, ownerWalletId: null } : current));
      toast.success('Wallet penerima dilepaskan dari Platform.');
      onChanged?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal melepaskan wallet.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="wallet-setting" aria-labelledby="wallet-setting-heading" className="space-y-3 rounded-xl border bg-card p-4 shadow-sm sm:p-6">
      <div>
        <h2 id="wallet-setting-heading" className="flex items-center gap-2 text-base font-semibold">
          <Link2 className="h-4 w-4" aria-hidden="true" /> Wallet Setting
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Wallet IDR organisasi pemilik yang menerima donasi dan bagian Platform dari penjualan konten. Siapkan wallet
          terlebih dahulu, lalu tautkan ke Platform.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat organisasi dan wallet…</p>
      ) : loadError ? (
        <div className="space-y-2">
          <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">{loadError}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void load()}>Coba lagi</Button>
        </div>
      ) : (
        <>
          {orgSlug && (
            <p className="text-xs text-muted-foreground">
              Organisasi pemilik: <span className="font-medium text-foreground">{orgName}</span> ({orgSlug})
            </p>
          )}
          {settings?.walletError && (
            <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
              {settings.walletError}
            </p>
          )}
          {settings?.ownerWalletId ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
              <div className="min-w-0">
                <p className="text-sm font-medium">{settings.walletError ? 'Wallet tertaut saat ini' : 'Wallet penerima Platform'}</p>
                <p className="break-all font-mono text-xs text-muted-foreground">{settings.ownerWalletId}</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => void clearWallet()} disabled={submitting}>
                Lepaskan wallet
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Belum ada wallet penerima yang ditautkan.</p>
          )}

          {initialized && (
            <p role="status" className="break-all rounded-md border p-3 text-xs text-muted-foreground">
              Wallet IDR organisasi siap digunakan ({initialized.currencyCode}):{' '}
              <span className="font-mono">{initialized.walletId}</span>
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => void initializeWallet()} disabled={!orgSlug || submitting || initializing}>
              {initializing ? 'Menyiapkan wallet…' : 'Inisialisasi wallet IDR'}
            </Button>
            <Button type="button" onClick={() => void assignWallet()} disabled={!orgSlug || submitting || initializing}>
              {submitting ? 'Menyimpan…' : 'Tautkan ke Platform'}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
