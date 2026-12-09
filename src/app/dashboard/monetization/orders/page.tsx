import { MonetizationOrders } from '@/components/monetization/monetization-orders';
import { isMonetizationOrderFilter } from '@/lib/monetization-order-filter';

export default async function MonetizationOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter } = await searchParams;
  return <MonetizationOrders initialFilter={isMonetizationOrderFilter(filter) ? filter : 'all'} />;
}
