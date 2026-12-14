'use client';

import { landingLocales, type LandingLocale } from '@/lib/landing-i18n';

export function LandingLanguageSwitcher({ locale, className = '' }: { locale: LandingLocale; className?: string }) {
  return (
    <select
      className={className}
      aria-label="Language"
      value={locale}
      onChange={(event) => {
        const nextLocale = event.target.value;
        document.cookie = `bagdja_bookpedia_locale=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
        window.location.assign(`/${nextLocale}`);
      }}
    >
      {landingLocales.map((code) => (
        <option key={code} value={code}>
          {code === 'id' ? 'Indonesia' : 'English'}
        </option>
      ))}
    </select>
  );
}
