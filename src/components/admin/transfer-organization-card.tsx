'use client';

import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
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
import { apiClient } from '@/lib/api-client';
import type { PlatformOwnerOrganization, TransferPlatformOrganizationResponse } from '@/lib/types';

interface Props {
  platformId: string;
  platformName: string;
  currentOrgId: string | null;
  /** Dipanggil setelah transfer berhasil — halaman memuat ulang Platform & wallet. */
  onTransferred: (result: TransferPlatformOrganizationResponse) => Promise<void> | void;
}

/**
 * Pindahkan Platform ke organisasi lain milik user. Kasus utama: Platform
 * yang masih berada di organisasi App Bookpedia — wallet organisasi itu
 * ditolak Bagdja Pay sebagai penerima bagian Platform (monetisasi).
 */
export function TransferOrganizationCard({ platformId, platformName, currentOrgId, onTransferred }: Props) {
  const [organizations, setOrganizations] = useState<PlatformOwnerOrganization[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [targetSlug, setTargetSlug] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [creating, setCreating] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [transferring, setTransferring] = useState(false);

  const candidates = useMemo(
    () => organizations.filter((organization) => organization.id !== currentOrgId),
    [organizations, currentOrgId],
  );
  const currentOrganization = organizations.find((organization) => organization.id === currentOrgId) ?? null;
  // Pilihan default: organisasi lain pertama (bila pilihan sekarang tidak valid).
  const target = candidates.find((organization) => organization.orgId === targetSlug) ?? candidates[0] ?? null;

  useEffect(() => {
    let active = true;
    apiClient<PlatformOwnerOrganization[]>('/platforms/owner-organizations')
      .then((result) => {
        if (active) setOrganizations(result);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : 'Gagal memuat organisasi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [platformId]);

  async function createOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const organization = await apiClient<PlatformOwnerOrganization>('/platforms/owner-organizations', {
        method: 'POST',
        body: JSON.stringify({
          name: newName.trim(),
          ...(newSlug.trim() ? { orgId: newSlug.trim() } : {}),
        }),
      });
      setOrganizations((current) => [...current.filter((item) => item.id !== organization.id), organization]);
      setTargetSlug(organization.orgId);
      setShowCreate(false);
      setNewName('');
      setNewSlug('');
      toast.success(`Organisasi "${organization.name}" dibuat.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal membuat organisasi.');
    } finally {
      setCreating(false);
    }
  }

  async function transfer() {
    if (!target) return;
    setTransferring(true);
    try {
      const result = await apiClient<TransferPlatformOrganizationResponse>(
        `/platforms/${platformId}/transfer-organization`,
        { method: 'POST', body: JSON.stringify({ orgSlug: target.orgId }) },
      );
      setConfirmOpen(false);
      toast.success(`Platform dipindahkan ke organisasi "${result.ownerOrgName}".`);
      await onTransferred(result);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal memindahkan Platform.');
    } finally {
      setTransferring(false);
    }
  }

  return (
    <section aria-labelledby="transfer-org-heading" className="space-y-3 rounded-xl border bg-card p-4 shadow-sm sm:p-6">
      <div>
        <h2 id="transfer-org-heading" className="flex items-center gap-2 text-base font-semibold">
          <ArrowRightLeft className="h-4 w-4" aria-hidden="true" /> Pindahkan ke organisasi lain
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Wallet IDR organisasi tujuan otomatis menjadi wallet penerima Platform (donasi dan bagian Platform dari penjualan
          konten). Gunakan organisasi milik Anda sendiri — organisasi App Bookpedia/Bagdja tidak bisa menerima bagian
          Platform.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat organisasi…</p>
      ) : loadError ? (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {loadError}
        </p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Organisasi saat ini: <span className="font-medium text-foreground">{currentOrganization ? `${currentOrganization.name} (${currentOrganization.orgId})` : '—'}</span>
          </p>

          {candidates.length > 0 ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="transfer-org-select">Organisasi tujuan</Label>
                <select
                  id="transfer-org-select"
                  value={target?.orgId ?? ''}
                  onChange={(event) => setTargetSlug(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {candidates.map((organization) => (
                    <option key={organization.id} value={organization.orgId}>
                      {organization.name} ({organization.orgId})
                    </option>
                  ))}
                </select>
              </div>
              <Button type="button" onClick={() => setConfirmOpen(true)} disabled={!target || transferring}>
                Pindahkan
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Belum ada organisasi lain yang Anda miliki. Buat organisasi baru di bawah.</p>
          )}

          {showCreate ? (
            <form onSubmit={createOrganization} className="space-y-3 rounded-md border p-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="transfer-new-org-name">Nama organisasi</Label>
                  <Input id="transfer-new-org-name" value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="Novello Media" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="transfer-new-org-slug">Slug (opsional)</Label>
                  <Input
                    id="transfer-new-org-slug"
                    value={newSlug}
                    onChange={(event) => setNewSlug(event.target.value.toLowerCase())}
                    placeholder="novello-media"
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" size="sm" disabled={creating || !newName.trim()}>
                  {creating ? 'Membuat…' : 'Buat organisasi'}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowCreate(false)} disabled={creating}>
                  Batal
                </Button>
              </div>
            </form>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={() => setShowCreate(true)}>
              Buat organisasi baru
            </Button>
          )}
        </>
      )}

      <Dialog open={confirmOpen} onOpenChange={(open) => !transferring && setConfirmOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pindahkan {platformName}?</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>
                  Platform akan dimiliki organisasi <strong className="text-foreground">{target?.name}</strong>, dan wallet
                  IDR organisasi itu menjadi penerima donasi serta bagian Platform dari penjualan konten.
                </p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>Saldo di wallet lama tidak ikut pindah — tarik atau gunakan dari organisasi lama.</li>
                  <li>Pembayaran yang sudah dibuat sebelum dipindah tetap masuk ke wallet lama.</li>
                  <li>Owner organisasi tujuan bisa mengelola Platform ini; staff Platform tidak berubah.</li>
                </ul>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)} disabled={transferring}>
              Batal
            </Button>
            <Button type="button" onClick={() => void transfer()} disabled={transferring || !target}>
              {transferring ? 'Memindahkan…' : 'Ya, pindahkan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
