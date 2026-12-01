'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';

import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/loading-spinner';
import { PageHeader } from '@/components/admin/page-header';
import { TransferOrganizationCard } from '@/components/admin/transfer-organization-card';
import { WalletSettingsCard } from '@/components/admin/wallet-settings-card';
import { usePlatformContext } from '@/context/platform-context';

/** Setting wallet Platform: wallet penerima dana + pindah organisasi pemilik. */
export default function PlatformWalletSettingsPage() {
  const { activePlatform, loading, isOwner, refresh } = usePlatformContext();
  const [reloadKey, setReloadKey] = useState(0);

  if (loading) return <LoadingSpinner label="Memuat Platform…" />;

  if (!activePlatform || !isOwner) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{activePlatform ? 'Khusus Owner Platform' : 'Belum ada Platform aktif'}</CardTitle>
          <CardDescription>
            {activePlatform
              ? 'Hanya Owner organisasi pemilik Platform yang dapat mengatur wallet.'
              : 'Buat atau pilih Platform terlebih dahulu.'}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/dashboard/wallet" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Wallet Platform
      </Link>
      <PageHeader
        title="Setting wallet"
        description={<>Atur wallet penerima dana dan organisasi pemilik <strong>{activePlatform.nama}</strong>.</>}
      />

      <WalletSettingsCard platformId={activePlatform.id} reloadKey={reloadKey} />
      <TransferOrganizationCard
        platformId={activePlatform.id}
        platformName={activePlatform.nama}
        currentOrgId={activePlatform.ownerOrgId}
        onTransferred={async () => {
          await refresh();
          setReloadKey((key) => key + 1);
        }}
      />
    </div>
  );
}
