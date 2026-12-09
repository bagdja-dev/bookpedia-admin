import { redirect } from 'next/navigation';

/** Donasi Platform dipindah ke Platform Settings → Pertumbuhan & Pendapatan (9 Des 2026). */
export default function DonationsRedirectPage() {
  redirect('/dashboard/platform-settings/donations');
}
