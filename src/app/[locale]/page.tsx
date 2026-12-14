import { notFound } from 'next/navigation';

import { LandingPage } from '@/app/page';
import { isLandingLocale, landingLocales, type LandingLocale } from '@/lib/landing-i18n';

export function generateStaticParams() {
  return landingLocales.map((locale) => ({ locale }));
}

export default async function LocaleLandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLandingLocale(locale)) notFound();
  return <LandingPage locale={locale as LandingLocale} />;
}
