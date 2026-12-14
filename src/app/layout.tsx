import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Bookpedia Admin",
  description: "Admin Console untuk Bagdja Bookpedia — kelola Platform, staff, dan domain custom",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerStore = await headers();
  const cookieStore = await cookies();
  const routeLocale = headerStore.get("x-bagdja-bookpedia-locale");
  const locale =
    routeLocale === "en" ||
    (!routeLocale && cookieStore.get("bagdja_bookpedia_locale")?.value === "en")
      ? "en"
      : "id";
  return (
    <html lang={locale}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var locale=window.location.pathname==='/' ? '' : window.location.pathname.split('/')[1]; if(locale==='en'||locale==='id'){document.documentElement.lang=locale;document.cookie='bagdja_bookpedia_locale='+locale+'; path=/; max-age=31536000; SameSite=Lax';}})();",
          }}
        />
      </head>
      <body className="antialiased">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
