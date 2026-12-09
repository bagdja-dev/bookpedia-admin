import { redirect } from 'next/navigation';

/** Monetisasi dipindah ke Platform Settings → Pertumbuhan & Pendapatan (9 Des 2026). */
export default function MonetizationRedirectPage() {
  redirect('/dashboard/platform-settings/monetization');
}
