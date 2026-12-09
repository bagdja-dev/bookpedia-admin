/** Filter daftar order monetisasi — dipakai halaman Order Monetisasi (server) & kartu order (client). */
export type MonetizationOrderFilter = 'all' | 'PAID' | 'PENDING' | 'stale' | 'FAILED';

export function isMonetizationOrderFilter(value: string | undefined): value is MonetizationOrderFilter {
  return value === 'all' || value === 'PAID' || value === 'PENDING' || value === 'stale' || value === 'FAILED';
}
