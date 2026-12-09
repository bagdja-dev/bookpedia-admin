import { PageHeader } from '@/components/admin/page-header';
import { DonationHistory } from '@/components/donations/donation-history';

/** Pertumbuhan & Pendapatan → Riwayat Donasi. Pengaturan donasi ada di Platform Settings. */
export default function DonationHistoryPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Riwayat Donasi" />
      <DonationHistory />
    </div>
  );
}
