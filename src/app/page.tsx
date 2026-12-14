import Image from 'next/image';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Merriweather, Plus_Jakarta_Sans, Sora } from 'next/font/google';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  Settings,
  Users,
} from 'lucide-react';

import { AuthErrorNotice } from '@/components/auth-error-notice';
import { LandingLanguageSwitcher } from '@/components/landing-language-switcher';
import type { LandingLocale } from '@/lib/landing-i18n';
import styles from './page.module.css';

const sora = Sora({
  subsets: ['latin'],
  variable: '--font-sora',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const merriweather = Merriweather({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-merriweather',
  display: 'swap',
});

const FREE_SIGNUP_HREF = '/auth/login?next=%2Fdashboard%2Fplatforms%2Fnew';

const benefits = [
  {
    icon: '📝',
    title: 'Zero-Tech Publishing',
    description:
      'Upload .docx langsung jadi buku cantik. Drag-drop bab, auto format pakai Merriweather yang enak dibaca. Tidak ada shortcode aneh, tidak ada plugin konflik.',
    features: ['Import DOCX & Google Docs', 'Auto chapter & TOC', 'Typography editorial siap pakai'],
  },
  {
    icon: '💸',
    title: 'Monetisasi Built-in',
    description:
      'Langganan bulanan pembaca, jual per bab, donasi, split royalty transparan. Beda dari platform lain yang potong 50%, kami cuma 10% di early bird — bahkan 0% di Pro nanti.',
    features: ['Langganan & pay-per-chapter', 'QRIS, VA, eWallet lokal', 'Laporan transparan real-time'],
  },
  {
    icon: '📖',
    title: 'Reader Experience Juara',
    description:
      'Bukan sekadar PDF viewer. Mode baca nyaman, progress tracking, bookmark, dark mode baca, catatan. Pembaca betah, retensi naik 3x.',
    features: ['Mode baca fokus & nyaman', 'Progress & bookmark', 'Komentar per paragraf'],
  },
];

const includedFeatures = [
  {
    icon: '🧱',
    title: 'Homepage Sections',
    description: 'Drag & drop hero, buku unggulan, testimoni pembaca. Seperti Notion, tapi untuk landing buku.',
  },
  {
    icon: '🎨',
    title: 'Platform Settings',
    description: 'Atur kategori, tema warna, font pairing, logo. Ganti dalam 2 klik, preview langsung.',
  },
  {
    icon: '👥',
    title: 'Staff Invite & Role',
    description: 'Undang editor, admin CS, penulis tamu. Role jelas: Owner, Editor, Support.',
  },
  {
    icon: '📊',
    title: 'Analytics Pembaca',
    description: 'Tau bab mana yang paling dibaca, jam berapa orang baca, dari mana traffic-nya.',
  },
  {
    icon: '🇮🇩',
    title: 'Payment Gateway Indonesia',
    description: 'QRIS, Virtual Account BCA/BNI/Mandiri, GoPay, OVO, Dana — auto split.',
  },
  {
    icon: '🔍',
    title: 'SEO Otomatis + Domain Custom',
    description: 'Sitemap, meta, OG image auto. Nanti bisa pakai domain sendiri tanpa pindah hosting.',
  },
];

const plans = [
  {
    name: 'Early Bird FREE',
    status: 'AKTIF SEKARANG',
    price: 'Rp 0',
    period: '/bulan selamanya',
    description: 'Untuk 500 pendaftar pertama. Lock harga selamanya, tanpa syarat.',
    features: [
      'Unlimited buku & bab',
      '1 staff / editor',
      'Subdomain bookpedia.my.id',
      'Payment QRIS + VA',
      'Komisi platform 10%',
      'Support Discord prioritas',
    ],
    action: 'Klaim Slot Gratis',
    featured: true,
  },
  {
    name: 'Starter',
    status: 'DATANG 2026 Q3',
    price: 'Rp 99rb',
    period: '/bulan',
    description: 'Untuk yang sudah punya pembaca tetap dan mau brand sendiri.',
    features: [
      'Custom domain',
      '3 staff & role',
      'Analytics lengkap',
      'SEO & newsletter',
      'Komisi 5%',
      'Hapus watermark',
    ],
    action: 'Segera Hadir',
  },
  {
    name: 'Pro',
    status: 'UNTUK PENERBIT & AGENCY',
    price: 'Rp 249rb',
    period: '/bulan',
    description: 'White-label penuh, API, dan 0% komisi. Kamu punya semuanya.',
    features: [
      'Unlimited staff',
      'White-label & API',
      'Priority support',
      'Custom integrasi',
      '0% komisi platform',
      'Onboarding call',
    ],
    action: 'Segera Hadir',
  },
];

const steps = [
  {
    number: '01',
    icon: '⚡',
    title: 'Daftar 2 Menit',
    description: 'Pakai email, pilih nama penerbit, langsung masuk dashboard. Tidak perlu kartu kredit.',
  },
  {
    number: '02',
    icon: '📤',
    title: 'Upload Naskah',
    description: 'Drag .docx atau paste dari Google Docs. Bab otomatis ke-detect, format Merriweather langsung jadi.',
  },
  {
    number: '03',
    icon: '💳',
    title: 'Share Link & Dapat Bayaran',
    description: 'Atur harga langganan atau per bab, connect QRIS, share link. Pembaca bayar, kamu dapat notifikasi.',
  },
];

const faqs = [
  {
    question: 'Apakah benar gratis? Tidak ada jebakan?',
    answer:
      'Ya, benar-benar gratis untuk 500 pendaftar pertama. Tanpa kartu kredit, tanpa trial 14 hari. Kamu dapat subdomain bookpedia.my.id, unlimited buku, dan komisi hanya 10%. Kami butuh feedback jujur, bukan uang kamu di awal. Setelah 500 slot habis, pendaftaran baru akan masuk ke waitlist Starter berbayar.',
  },
  {
    question: 'Nanti kalau berbayar, yang daftar sekarang gimana?',
    answer:
      'Tetap gratis selamanya. Ini yang kami sebut grandfathered. Selama akun kamu aktif dan patuh ToS, tidak akan ditagih. Kami hanya akan monetisasi dari pendaftar baru setelah fase early access. Jadi klaim sekarang = lock harga Rp 0/bulan for life.',
  },
  {
    question: 'Bedanya dengan Gramedia Digital / Google Play Books apa?',
    answer:
      'Mereka adalah marketplace — brand mereka, data pembaca mereka, algoritma mereka. Bookpedia adalah platform milikmu sendiri. Brand-mu, domain-mu (nanti), data email pembaca-mu, harga-mu. Kamu yang kontrol. Kami hanya sediakan teknologinya, seperti Shopify tapi untuk buku.',
  },
  {
    question: 'Perlu coding? Bisa pakai domain sendiri?',
    answer:
      'Tidak perlu coding sama sekali. Semua drag & drop. Untuk custom domain, fitur akan rilis di paket Starter (Rp 99rb/bulan) nanti. Tapi yang daftar FREE sekarang akan dapat diskon 50% selamanya saat upgrade, kalau mau pakai domain sendiri. Setup domain kami bantu — cuma ganti DNS 2 menit.',
  },
  {
    question: 'Bagaimana dengan hak cipta & pembayaran?',
    answer:
      'Hak cipta 100% tetap milik kamu. Kami hanya platform. Pembayaran masuk langsung ke rekening kamu via gateway Indonesia (Midtrans/Xendit) — kami tidak pegang uang pembaca. Laporan transparan, pencairan H+1. Kontrak jelas, tidak ada klaim kepemilikan naskah.',
  },
];

const benefitsEn = [
  {
    icon: '📝',
    title: 'Zero-Tech Publishing',
    description:
      'Turn a DOCX file directly into a polished book. Drag and drop chapters, then auto-format with readable Merriweather typography. No confusing shortcodes or conflicting plugins.',
    features: ['DOCX & Google Docs import', 'Automatic chapters & table of contents', 'Ready-to-use editorial typography'],
  },
  {
    icon: '💸',
    title: 'Built-in Monetization',
    description:
      'Offer reader subscriptions, sell individual chapters, accept donations, and split royalties transparently. Unlike marketplaces that take a large cut, early-bird plans keep the platform fee at 10%.',
    features: ['Subscriptions & pay-per-chapter', 'QRIS, VA, and local e-wallets', 'Real-time transparent reporting'],
  },
  {
    icon: '📖',
    title: 'A Reader-First Experience',
    description:
      'More than a PDF viewer. Comfortable reading mode, progress tracking, bookmarks, dark mode, and notes keep readers engaged.',
    features: ['Focused, comfortable reading', 'Progress tracking & bookmarks', 'Paragraph-level comments'],
  },
];

const includedFeaturesEn = [
  { icon: '🧱', title: 'Homepage Sections', description: 'Drag and drop heroes, featured books, and reader testimonials. It is like Notion, but built for book landing pages.' },
  { icon: '🎨', title: 'Platform Settings', description: 'Configure categories, colors, font pairs, and logos. Change your theme in two clicks with instant preview.' },
  { icon: '👥', title: 'Staff Invites & Roles', description: 'Invite editors, customer-support admins, and guest writers with clear Owner, Editor, and Support roles.' },
  { icon: '📊', title: 'Reader Analytics', description: 'Understand which chapters are read most, when readers engage, and where traffic comes from.' },
  { icon: '🇮🇩', title: 'Indonesian Payment Gateways', description: 'QRIS, BCA/BNI/Mandiri Virtual Accounts, GoPay, OVO, and DANA with automatic splitting.' },
  { icon: '🔍', title: 'Automatic SEO + Custom Domain', description: 'Automatic sitemap, metadata, and social images. Use a custom domain without moving hosting.' },
];

const plansEn = [
  {
    name: 'Early Bird FREE',
    status: 'ACTIVE NOW',
    price: 'Rp 0',
    period: '/month forever',
    description: 'Available to the first 500 registrants. Lock the price forever, with no conditions.',
    features: ['Unlimited books & chapters', '1 staff / editor', 'Subdomain on bookpedia.my.id', 'QRIS + VA payments', '10% platform fee', 'Priority Discord support'],
    action: 'Claim Free Slot',
    featured: true,
  },
  {
    name: 'Starter',
    status: 'COMING 2026 Q3',
    price: 'Rp 99k',
    period: '/month',
    description: 'For publishers who already have loyal readers and want their own brand.',
    features: ['Custom domain', '3 staff & roles', 'Full analytics', 'SEO & newsletter', '5% fee', 'Remove watermark'],
    action: 'Coming Soon',
  },
  {
    name: 'Pro',
    status: 'FOR PUBLISHERS & AGENCIES',
    price: 'Rp 249k',
    period: '/month',
    description: 'Full white-label, API access, and 0% platform commission.',
    features: ['Unlimited staff', 'White-label & API', 'Priority support', 'Custom integrations', '0% platform commission', 'Onboarding call'],
    action: 'Coming Soon',
  },
];

const stepsEn = [
  { number: '01', icon: '⚡', title: 'Sign Up in 2 Minutes', description: 'Use your email, choose a publisher name, and enter the dashboard. No credit card required.' },
  { number: '02', icon: '📤', title: 'Upload Your Manuscript', description: 'Drag in a DOCX file or paste from Google Docs. Chapters are detected and formatted with Merriweather automatically.' },
  { number: '03', icon: '💳', title: 'Share Links & Get Paid', description: 'Set a subscription or per-chapter price, connect QRIS, and share the link. Readers pay and you receive notifications.' },
];

const faqsEn = [
  {
    question: 'Is it really free? Are there any tricks?',
    answer: 'Yes. It is genuinely free for the first 500 registrants. No credit card and no 14-day trial. You receive a bookpedia.my.id subdomain, unlimited books, and a 10% commission. After 500 slots, new registrations join the paid Starter waitlist.',
  },
  {
    question: 'What happens if paid plans are introduced?',
    answer: 'Early registrants remain free forever. That is the grandfathered plan. As long as your account is active and follows the terms, it will not be billed. We only monetize new registrations after early access.',
  },
  {
    question: 'How is it different from Gramedia Digital or Google Play Books?',
    answer: 'Those are marketplaces: their brand, reader data, and algorithms. Bookpedia is a platform you control. Your brand, future custom domain, reader email data, and pricing remain yours.',
  },
  {
    question: 'Do I need to code or can I use a custom domain?',
    answer: 'No coding is required. Everything uses visual controls. Custom domains arrive with Starter, while current FREE registrants receive a permanent 50% upgrade discount.',
  },
  {
    question: 'How are copyright and payments handled?',
    answer: 'Copyright remains entirely yours. Payments go directly to your account through Indonesian gateways. Bookpedia does not hold reader funds, and payout and contract terms remain transparent.',
  },
];

export const metadata = {
  title: 'Bookpedia — Platform Penerbitan Buku yang Akhirnya Ramah Penulis',
  description:
    'Bikin website buku profesional seperti punya tim tech sendiri. Upload naskah, atur bab, terima pembayaran. Tanpa coding. Dari Garut untuk penulis Indonesia.',
  openGraph: {
    title: 'Bookpedia — Platform Penerbitan Buku yang Akhirnya Ramah Penulis',
    description:
      'Bikin website buku profesional seperti punya tim tech sendiri. Upload naskah, atur bab, terima pembayaran. Tanpa coding. Dari Garut untuk penulis Indonesia.',
    type: 'website',
    locale: 'id_ID',
    siteName: 'Bookpedia',
  },
  twitter: {
    card: 'summary',
    title: 'Bookpedia — Platform Penerbitan Buku yang Akhirnya Ramah Penulis',
    description:
      'Bikin website buku profesional seperti punya tim tech sendiri. Upload naskah, atur bab, terima pembayaran. Tanpa coding. Dari Garut untuk penulis Indonesia.',
  },
};

function Logo({ footer = false }: { footer?: boolean }) {
  return (
    <span className={styles.logo}>
      <Image src="/bookpedia-logo.png" alt="" width={42} height={42} priority={!footer} />
      <span className={styles.logoName}>Bookpedia</span>
    </span>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  light = false,
}: {
  eyebrow: string;
  title: ReactNode;
  description: string;
  light?: boolean;
}) {
  return (
    <div className={`${styles.sectionHeading} ${light ? styles.sectionHeadingLight : ''}`}>
      {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
      <h2>{title}</h2>
      <p className={styles.sectionDescription}>{description}</p>
    </div>
  );
}

function AdminPreview({ locale = 'id' }: { locale?: LandingLocale }) {
  return (
    <div className={styles.previewFrame} id="admin-preview">
      <div className={styles.browserBar}>
        <div className={styles.browserDots} aria-hidden="true"><i /><i /><i /></div>
        <div className={styles.addressBar}>bookpedia.my.id/admin/buku/cara-menulis</div>
        <span className={styles.autosave}><i /> Auto-save • Merriweather</span>
      </div>
      <div className={styles.previewApp}>
        <aside className={styles.previewSidebar}>
          <div className={styles.previewBrand}><Logo /></div>
          <p>{locale === 'en' ? 'My Publisher' : 'Penerbit Saya'}</p>
          <span><LayoutDashboard /> Dashboard</span>
          <span className={styles.previewNavActive}><BookOpen /> {locale === 'en' ? 'My Books' : 'Buku Saya'}</span>
          <span><Users /> {locale === 'en' ? 'Readers' : 'Pembaca'}</span>
          <span><CreditCard /> {locale === 'en' ? 'Payments' : 'Pembayaran'}</span>
          <span><Settings /> {locale === 'en' ? 'Settings' : 'Pengaturan'}</span>
          <div className={styles.storageLabel}>{locale === 'en' ? 'Storage' : 'Penyimpanan'} <b>68%</b></div>
          <div className={styles.storageTrack}><i /></div>
          <small>68% dari unlimited (FREE)</small>
        </aside>
        <div className={styles.previewContent}>
          <div className={styles.previewPageTitle}>
            <div><small>{locale === 'en' ? 'ACTIVE BOOK' : 'BUKU AKTIF'}</small><strong>{locale === 'en' ? 'How to Write a Novel in 30 Days — Revised Edition' : 'Cara Menulis Novel dalam 30 Hari — Edisi Revisi'}</strong></div>
            <span>{locale === 'en' ? '24 CHAPTERS' : '24 BAB'}</span>
          </div>
          <div className={styles.previewMetrics}>
            <div><small>📚 PEMBACA</small><strong>1.240</strong></div>
            <div><small>PENDAPATAN</small><strong>Rp 2,4jt</strong></div>
            <div><small>SELESAI</small><strong>68%</strong></div>
          </div>
          <div className={styles.chapterList}>
            <div><span>Bab 1 • Kenapa Menulis Itu Habit</span><b>100%</b></div>
            <div><span>Bab 2 • Outline yang Anti Buntu</span><b>100%</b></div>
            <div><span>Bab 3 • Draft Kasar Tanpa Sensor</span><b>92%</b></div>
            <div><span>Bab 4 • Revisi Ala Editor Indie</span><b>—</b></div>
          </div>
          <div className={styles.paymentNotice}><span>↗</span><div><small>{locale === 'en' ? 'PAYMENT RECEIVED' : 'PEMBAYARAN MASUK'}</small><strong>{locale === 'en' ? '+Rp 150.000 from a new reader' : '+Rp 150.000 dari pembaca baru'}</strong></div></div>
        </div>
      </div>
    </div>
  );
}

export async function LandingPage({ locale: propLocale }: { locale?: LandingLocale } = {}) {
  const headerStore = await headers();
  const cookieStore = await cookies();
  const routeLocale = headerStore.get('x-bagdja-bookpedia-locale');
  const locale: LandingLocale =
    propLocale ??
    (routeLocale === 'en' ||
    (!routeLocale && cookieStore.get('bagdja_bookpedia_locale')?.value === 'en')
      ? 'en'
      : 'id');
  const activeBenefits = locale === 'en' ? benefitsEn : benefits;
  const activeIncludedFeatures = locale === 'en' ? includedFeaturesEn : includedFeatures;
  const activePlans = locale === 'en' ? plansEn : plans;
  const activeSteps = locale === 'en' ? stepsEn : steps;
  const activeFaqs = locale === 'en' ? faqsEn : faqs;
  const navCopy = locale === 'en'
    ? { features: 'Features', benefits: 'Benefits', pricing: 'Pricing', faq: 'FAQ', login: 'Sign in', signup: 'Try Free', home: 'Bookpedia — Home', ariaNav: 'Main navigation', ariaPageNav: 'Page navigation' }
    : { features: 'Fitur', benefits: 'Keunggulan', pricing: 'Harga', faq: 'FAQ', login: 'Masuk', signup: 'Coba Gratis', home: 'Bookpedia — Beranda', ariaNav: 'Navigasi utama', ariaPageNav: 'Navigasi halaman' };
  return (
    <main className={`${styles.page} ${sora.variable} ${plusJakartaSans.variable} ${merriweather.variable}`}>
      <Suspense fallback={null}><AuthErrorNotice /></Suspense>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" aria-label={navCopy.home}><Logo /></Link>
          <span className={styles.location}>GARUT • ID</span>
          <nav className={styles.mainNav} aria-label={navCopy.ariaNav}>
            <a href="#fitur">{navCopy.features}</a>
            <a href="#keunggulan">{navCopy.benefits}</a>
            <a href="#harga">{navCopy.pricing}</a>
            <a href="#faq">{navCopy.faq}</a>
          </nav>
          <div className={styles.headerActions}>
            <LandingLanguageSwitcher locale={locale} className={styles.localeSwitcher} />
            <Link className={styles.loginButton} href="/auth/login">{navCopy.login}</Link>
            <Link className={styles.smallPrimaryButton} href={FREE_SIGNUP_HREF}>{navCopy.signup}</Link>
          </div>
          <nav className={styles.mobileNav} aria-label={navCopy.ariaPageNav}>
            <a href="#fitur">{navCopy.features}</a>
            <a href="#keunggulan">{navCopy.benefits}</a>
            <a href="#harga">{navCopy.pricing}</a>
            <a href="#faq">{navCopy.faq}</a>
          </nav>
        </div>
      </header>

      <section className={styles.hero}>
        <div className={styles.promo}>🎉 <span>{locale === 'en' ? '100% free for the first 500 registrants — no credit card required' : 'Gratis 100% untuk 500 pendaftar pertama - tanpa kartu kredit'}</span></div>
        <div className={styles.heroCopy}>
          <h1>
            {locale === 'en' ? 'A Publishing Platform' : 'Platform Penerbitan'}
            <br className={styles.heroBreak} />
            <span className={styles.heroAccent}>{locale === 'en' ? 'for Books That' : 'Buku yang Akhirnya'}</span>
            <br />
            <span className={styles.heroMuted}>{locale === 'en' ? 'Welcome Writers' : 'Ramah Penulis'}</span>
          </h1>
          <p>
            {locale === 'en'
              ? 'Create a professional book website with the capability of a full tech team. Upload manuscripts, organize chapters, and accept payments — without coding.'
              : 'Bikin website buku profesional seperti punya tim tech sendiri. Upload naskah, atur bab, terima pembayaran. Tanpa coding. Dari Garut untuk penulis Indonesia.'}
          </p>
          <div className={styles.heroActions}>
            <Link className={styles.primaryButton} href={FREE_SIGNUP_HREF}>{locale === 'en' ? 'Start Free Now' : 'Mulai Gratis Sekarang'} <ArrowRight /></Link>
            <a className={styles.secondaryButton} href="#admin-preview">{locale === 'en' ? 'View Admin Demo' : 'Lihat Demo Admin'}</a>
          </div>
          <div className={styles.socialProof}>
            <div className={styles.avatarStack} aria-hidden="true"><span>A</span><span>R</span><span>K</span></div>
            <p><strong>{locale === 'en' ? 'Trusted by 120+ indie writers & small publishers' : 'Dipercaya 120+ penulis indie & penerbit kecil'}</strong><br /><span>{locale === 'en' ? 'Rated 4.9/5 by early testers on Discord' : 'Rating 4.9/5 dari early tester di Discord'}</span></p>
          </div>
        </div>
        <AdminPreview locale={locale} />
      </section>

      <section className={styles.positioning}>
        <div className={styles.positioningInner}>
          <div className={styles.positionTitle}>
            <p className={styles.eyebrow}>BRAND POSITION</p>
            <span className={styles.positionQuote}>Built for writers,<br />not web admins</span>
            <h2>{locale === 'en' ? 'For Writers Tired of Managing a Website' : 'Untuk Penulis yang Capek Jadi Admin Website'}</h2>
          </div>
          <div className={styles.positionCopy}>
            <p className={styles.eyebrow}>POSITIONING STATEMENT</p>
            <p className={styles.positionDescription}>
              {locale === 'en'
                ? 'For indie writers, small publishers, and education creators who want their own reading platform, Bookpedia is an all-in-one publishing platform that makes publishing as easy as writing in Google Docs.'
                : 'Untuk penulis indie, penerbit kecil, dan creator edukasi di Indonesia yang ingin punya platform baca sendiri, Bookpedia adalah platform penerbitan all-in-one yang membuat penerbitan semudah nulis di Google Docs. Tidak seperti WordPress + plugin yang ribet, kami fokus ke pengalaman baca yang enak dan admin yang super user-friendly.'}
            </p>
            <div className={styles.audienceGrid}>
              <div><strong>{locale === 'en' ? 'Indie Writers' : 'Penulis Indie'}</strong><span>{locale === 'en' ? 'Own 1–3 books and sell without a marketplace.' : 'Punya 1-3 buku, jual langsung tanpa marketplace.'}</span></div>
              <div><strong>{locale === 'en' ? 'Small Publishers' : 'Penerbit Kecil'}</strong><span>{locale === 'en' ? 'Manage 20+ titles, staff, and royalties.' : 'Kelola 20+ judul, atur staff & royalty.'}</span></div>
              <div><strong>{locale === 'en' ? 'Course Creators' : 'Creator Kelas'}</strong><span>{locale === 'en' ? 'Sell chapters as premium learning modules.' : 'Jual bab sebagai modul belajar premium.'}</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section} id="keunggulan">
        <SectionHeading
          eyebrow="USP • WHY US"
          title={locale === 'en' ? <>3 Reasons Writers Choose<br />Bookpedia</> : <>3 Alasan Penulis Pindah<br />ke Bookpedia</>}
          description={locale === 'en' ? 'We do not try to do everything. We focus on the three things writers need most.' : 'Kami tidak coba jadi semua hal. Kami fokus jadi yang terbaik di 3 hal yang penulis butuh hari ini.'}
        />
        <div className={styles.benefitGrid}>
          {activeBenefits.map((benefit) => (
            <article className={styles.benefitCard} key={benefit.title}>
              <span className={styles.emojiIcon} aria-hidden="true">{benefit.icon}</span>
              <h3>{benefit.title}</h3>
              <p>{benefit.description}</p>
              <ul>{benefit.features.map((feature) => <li key={feature}><Check />{feature}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.includedSection} id="fitur">
        <div className={styles.section}>
          <SectionHeading
            eyebrow="FITUR LENGKAP • TANPA RIBET"
            title={locale === 'en' ? <>Everything you need,<br />already included</> : <>Semua yang kamu butuh,<br />sudah di dalam</>}
            description={locale === 'en' ? 'No plugin stack and no developer required. Bookpedia includes the homepage builder, payments, SEO, and staff invites.' : 'Tidak perlu 12 plugin. Tidak perlu developer. Bookpedia sudah include homepage builder, payment, SEO, sampai invite staff.'}
          />
          <div className={styles.includedGrid}>
            {activeIncludedFeatures.map((feature) => (
              <article className={styles.includedCard} key={feature.title}>
                <span className={styles.featureEmoji} aria-hidden="true">{feature.icon}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section} id="harga">
        <SectionHeading
          eyebrow="STRATEGI PRICING • JUJUR"
          title={locale === 'en' ? 'Free First, Grow Together' : 'Gratis Dulu, Tumbuh Bareng'}
          description={locale === 'en' ? 'Early adopters in the first 500 slots get the FREE plan forever. Future plans follow a subscription model, but grandfathered registrations remain free.' : 'Saat ini FREE selamanya untuk 500 early adopter. Nanti kami akan beralih ke model langganan seperti sewa website — mirip Shopify untuk penulis. Yang daftar sekarang di-lock FREE selamanya (grandfathered).'}
        />
        <div className={styles.pricingGrid}>
          {activePlans.map((plan) => (
            <article className={`${styles.planCard} ${plan.featured ? styles.featuredPlan : ''}`} key={plan.name}>
              {plan.featured && <div className={styles.popularBadge}>{locale === 'en' ? '🔥 MOST POPULAR • NOW' : '🔥 PALING POPULER • SAAT INI'}</div>}
              <div className={styles.planHeader}>
                <h3>{plan.name}</h3>
                <span className={styles.planStatus}>{plan.status}</span>
              </div>
              <p className={styles.price}>{plan.price}<span>{plan.period}</span></p>
              <p className={styles.planDescription}>{plan.description}</p>
              <ul className={styles.planFeatures}>
                {plan.features.map((feature) => <li key={feature}><Check />{feature}</li>)}
              </ul>
              {plan.featured ? (
                <>
                  <Link className={styles.planPrimaryButton} href={FREE_SIGNUP_HREF}>{plan.action}</Link>
                  <p className={styles.slotsRemaining}>{locale === 'en' ? '214 slots remaining • live update' : 'Sisa 214 slot • update real-time'}</p>
                </>
              ) : <button className={styles.planSecondaryButton} type="button" disabled>{plan.action}</button>}
            </article>
          ))}
        </div>
        <aside className={styles.pricingNote}><span>💡</span><p>{locale === 'en' ? 'Why start free? We believe validation from real writers is more valuable than early revenue. The first 500 people help shape the product and keep FREE access forever as our thanks.' : 'Kenapa gratis dulu? Kami percaya validasi dari penulis nyata lebih berharga dari revenue awal. 500 orang pertama akan shaping produk bareng tim Garut — dan dapat grandfathered FREE selamanya sebagai terima kasih. Strategi ini mirip Notion & Figma di awal.'}</p></aside>
      </section>

      <section className={styles.processSection}>
        <div className={styles.section}>
          <SectionHeading
            eyebrow=""
            title={locale === 'en' ? <>From a messy manuscript<br />to a reading platform<br />in 15 minutes</> : <>Dari naskah berantakan<br />jadi platform baca<br />dalam 15 menit</>}
            description={locale === 'en' ? 'No long onboarding calls. Go live today without waiting for a tech team.' : 'Tidak ada onboarding call yang lama. Kamu bisa live hari ini juga, tanpa nunggu tim tech.'}
            light
          />
          <div className={styles.stepsGrid}>
            {activeSteps.map((step) => (
              <article className={styles.stepCard} key={step.number}>
                <span className={styles.stepNumber}>{step.number}</span>
                <span className={styles.stepEmoji} aria-hidden="true">{step.icon}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.faqSection} id="faq">
        <div className={styles.faqLayout}>
          <div className={styles.faqIntro}>
            <p className={styles.eyebrow}>{locale === 'en' ? 'FAQ • FREQUENTLY ASKED' : 'FAQ • YANG SERING DITANYA'}</p>
            <h2>{locale === 'en' ? 'Straight answers, no marketing fluff' : 'Jujur saja, tanpa marketing fluff'}</h2>
            <p className={styles.faqLead}>{locale === 'en' ? 'Still unsure? Ask directly on Discord. The team usually responds within two working hours.' : 'Kalau masih ragu, tanya langsung di Discord. Tim Garut bales cepat — biasanya di bawah 2 jam jam kerja.'}</p>
            <aside className={styles.migrationNote}><span>💬</span><div><strong>{locale === 'en' ? 'Need migration help?' : 'Butuh bantuan migrasi?'}</strong><p>{locale === 'en' ? 'Send us your manuscript and old website link. We will migrate it free for the first 50 registrants.' : 'Kirim naskah & link website lama, kami bantu pindahin gratis untuk 50 pendaftar pertama.'}</p></div></aside>
          </div>
          <div className={styles.faqList}>
            {activeFaqs.map((faq, index) => (
              <details className={styles.faqItem} key={faq.question} open={index === 0}>
                <summary>{faq.question}<ChevronRight aria-hidden="true" /></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.finalCta} id="final-cta">
        <div className={styles.finalCtaInner}>
          <div className={styles.finalCtaContent}>
            <p className={styles.eyebrow}>{locale === 'en' ? '214 FREE SLOTS REMAINING' : '214 SLOT GRATIS TERSISA'}</p>
            <h2>{locale === 'en' ? <>Ready for Your Own<br />Book Platform?</> : <>Siap Punya Platform<br />Buku Sendiri?</>}</h2>
            <p className={styles.finalCtaDescription}>{locale === 'en' ? 'Join 120+ writers who moved beyond WordPress complexity. Set up in 2 minutes, no credit card, with custom domains coming later.' : 'Bergabung dengan 120+ penulis yang sudah pindah dari ribetnya WordPress. Setup 2 menit, tanpa kartu kredit, bisa custom domain nanti.'}</p>
            <Link className={styles.finalCtaButton} href={FREE_SIGNUP_HREF}>{locale === 'en' ? 'Claim Free Access' : 'Klaim Gratis'} <ArrowRight /></Link>
            <p className={styles.reassurance}>{locale === 'en' ? 'No credit card • 2-minute setup • Custom domain later' : 'Tanpa kartu kredit • Setup 2 menit • Bisa custom domain nanti'}</p>
          </div>
          <div className={styles.checklistCard}>
            <div className={styles.checklistHeading}><div><span className={styles.liveDot} /> LIVE</div><strong>LIVE CHECKLIST • EARLY ADOPTER</strong></div>
            <div className={styles.checklistRow}><span className={styles.doneCheck}>✓</span><span>Akun dibuat</span><b>DONE</b></div>
            <div className={styles.checklistRow}><span className={styles.doneCheck}>✓</span><span>Subdomain aktif</span><b>DONE</b></div>
            <div className={styles.checklistRow}><span className={styles.pendingCheck}>○</span><span>Upload bab pertama</span></div>
            <div className={styles.checklistRow}><span className={styles.pendingCheck}>○</span><span>Atur pembayaran</span></div>
            <div className={styles.checklistConfetti}>🎉</div>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerMain}>
          <div><p className={styles.footerMade}>{locale === 'en' ? '🎉 Made in Garut for creators' : '🎉 Dibuat di Garut untuk Indonesia'}</p><Logo footer /><p className={styles.copyright}>{locale === 'en' ? '© 2026 — Made in Garut, West Java • Focus on writing. Let us handle the technology.' : '© 2026 — Made in Garut, West Java • Fokus Nulis. Biar Kami yang Urus Tekninya.'}</p></div>
          <nav className={styles.footerLinks} aria-label="Tautan informasi">
            <a href="#">Privacy</a><a href="#">Terms</a><a href="#">Discord</a>
          </nav>
        </div>
      </footer>
    </main>
  );
}

export default async function HomePage() {
  const cookieStore = await cookies();
  redirect(cookieStore.get('bagdja_bookpedia_locale')?.value === 'en' ? '/en' : '/id');
}
