/**
 * Kontrak `bookpedia-api` untuk Platform/Staff/Domain — persis
 * `PlatformResponseDto`/`PlatformStaffResponseDto`/dst yang sudah dibangun
 * di backend (§4.1). JANGAN diubah sepihak dari sisi admin; kontrak ini
 * ditentukan backend.
 */

/** Fase 7 — grain rating: "book" = satu rating per Book, "chapter" = rating terpisah tiap Chapter (diagregasi ke Book saat ditampilkan). */
export type RatingMode = 'book' | 'chapter';
/** `both` = auto save + tombol Simpan tampil bersamaan. */
export type StudioEditMode = 'auto' | 'manual' | 'both';

export type DonationLocation = 'home' | 'book_detail' | 'chapter_end' | 'footer' | 'reader_menu';

export interface DonationOption {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  type: 'fixed' | 'custom';
  amount?: number;
  multiple?: number;
  isActive: boolean;
  isPopular: boolean;
}

export interface DonationSettings {
  enabled: boolean;
  title: string;
  description: string;
  disclaimer: string;
  buttonLabel: string;
  locations: DonationLocation[];
  options: DonationOption[];
}

export interface DonationSettingsResponse {
  settings: DonationSettings;
  recipientConfigured: boolean;
}

export interface PlatformDonation {
  id: string;
  status: string;
  amount: number;
  currency: string;
  optionTitle: string;
  donorName: string | null;
  donorEmail: string | null;
  createdAt: string;
  paidAt: string | null;
}

export interface PlatformDonationListResponse {
  items: PlatformDonation[];
  total: number;
  page: number;
  limit: number;
  summary: {
    paidCount: number;
    paidAmount: number;
    uniqueDonorCount: number;
    pendingCount: number;
  };
}

export interface PlatformColors {
  bg: string;
  surface: string;
  foreground: string;
  muted: string;
  border: string;
  terracotta: string;
  terracottaForeground: string;
  mustard: string;
  olive: string;
  // Warna spesifik per bagian — opsional, kosong = ikut palet umum di atas.
  headerBg?: string;
  headerText?: string;
  headerBorder?: string;
  cardBg?: string;
  cardBorder?: string;
  cardTitle?: string;
  cardText?: string;
  cardChipBg?: string;
  footerBg?: string;
  footerText?: string;
  buttonBg?: string;
  buttonText?: string;
  statusOngoing?: string;
  statusCompleted?: string;
  statusDraft?: string;
  ratingStar?: string;
  readingBg?: string;
  readingText?: string;
}

export interface CatalogSectionConfig {
  /** UUID permanen dari server — acuan daftar Book section mode `manual`. */
  id?: string;
  key: string;
  title: string;
  enabled: boolean;
  type?: 'top' | 'new_updated';
  /** `manual` = Book dipilih satu per satu (GET/PUT /platforms/:id/homepage-sections/:sectionId/books). */
  queryType?: 'predefined' | 'custom' | 'manual';
  /** Halaman "Lihat semua" — /list/{slug}; kosong = dibuat server dari judul. */
  slug?: string;
  /** Slug lama (dikelola server, untuk redirect) — tidak perlu dikirim. */
  previousSlugs?: string[];
  /** Deskripsi yang tampil di atas daftar pada halaman list. */
  description?: string;
  /** SEO halaman list (token {{title}} {{platform}} {{prefix}} {{suffix}}). */
  seoH1?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoOgTitle?: string;
  seoOgDescription?: string;
  seoOgType?: 'website' | 'book' | 'profile';
  seoPrefix?: string;
  seoSuffix?: string;
  /** og:image kartu sosmed; kosong = cover Book pertama. */
  seoOgImageUrl?: string;
  predefinedQuery?: 'top' | 'new_updated';
  customQuery?: {
    genre?: string | string[];
    category?: string | string[];
    tag?: string;
    library?: string;
    search?: string;
    sort?: 'updated' | 'views' | 'title';
    sortRules?: Array<{ field: 'updated' | 'views' | 'title'; direction: 'asc' | 'desc' }>;
  };
  layout: 'grid' | 'slider';
  limit: number;
  lazyLoad?: boolean;
  pageSize?: number;
}

/** Key font kurasi teks bacaan — sama dengan API & reader app. */
export type ReadingFontFamily =
  | 'source-serif-4'
  | 'merriweather'
  | 'lora'
  | 'literata'
  | 'noto-serif'
  | 'georgia'
  | 'pt-serif'
  | 'crimson-pro'
  | 'eb-garamond'
  | 'libre-baskerville'
  | 'inter'
  | 'nunito'
  | 'noto-sans'
  | 'roboto'
  | 'open-sans'
  | 'plus-jakarta-sans'
  | 'atkinson-hyperlegible';

/** Tipografi teks bacaan Platform (isi Chapter, sinopsis, preview share, editor Studio). */
export interface ReadingTypography {
  fontFamily: ReadingFontFamily;
  /** px */
  fontSize: number;
  lineHeight: number;
  /** em */
  paragraphSpacing: number;
  /** em, 0 = tanpa indentasi */
  firstLineIndent: number;
}

export interface PlatformAdSlotSettings {
  enabled: boolean;
  script: string;
}

export interface PlatformAdSlots {
  borderColor: string;
  homepage: PlatformAdSlotSettings;
  bookDetail: PlatformAdSlotSettings;
  chapterReader: PlatformAdSlotSettings;
}

export interface Platform {
  id: string;
  nama: string;
  slug: string;
  ownerOrgId: string | null;
  ownerOrgName: string | null;
  tagline: string | null;
  motto: string | null;
  seoSiteTitleSuffix: string | null;
  logoUrl: string | null;
  faviconUrl: string | null;
  notificationSoundUrl: string | null;
  colors: PlatformColors;
  lockStudio: boolean;
  studioEditMode: StudioEditMode;
  rendererKey: string;
  homepageSections: CatalogSectionConfig[];
  adSlots: PlatformAdSlots;
  domain: string | null;
  domainVerifiedAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  /** Fase 5 (SEO) — jumlah Chapter pertama tiap Book yang bisa dibaca tanpa login. 0 = SEMUA Chapter gratis (bukan "nol Chapter gratis"). */
  maxFreeChapters: number;
  /** Penulis boleh menggratiskan chapter tertentu di luar batas (cuplikan). OFF = hanya maxFreeChapters. */
  allowManualFreeChapter: boolean;
  /** Tampilkan badge status cerita (draft/ongoing/completed) di halaman publik. Tidak mempengaruhi Studio. */
  showBookStatus: boolean;
  /** Tampilkan disclaimer pada halaman detail Book publik Platform ini. */
  enableDisclaimer: boolean;
  /** Fase 6 — batas jumlah Tag yang boleh dilekatkan ke satu Book. */
  maxTagsPerBook: number;
  /** Verifikasi Google Search Console ("HTML file" method) — nama file persis dari Google. */
  searchConsoleVerificationFilename: string | null;
  searchConsoleVerificationContent: string | null;
  /** TWA Digital Asset Links — package name app Android (dibalas di /.well-known/assetlinks.json). */
  androidPackageName: string | null;
  /** Link listing app Android ini di Google Play Store. */
  playStoreUrl: string | null;
  adsensePublisherId: string | null;
  /** Background halaman login.bagdja.com saat login dari Platform ini. */
  loginBackgroundUrl: string | null;
  /** TWA Digital Asset Links — SHA-256 sertifikat penanda tangan, format AA:BB:... */
  androidSha256CertFingerprints: string[];
  /** Fase 7 — nyala/mati fitur rating Book/Chapter. */
  enableRating: boolean;
  /** Fase 7 — grain rating saat ini. */
  ratingMode: RatingMode;
  /** Fase 8 — nyala/mati tombol Like di ChapterEngagementBar. */
  enableLike: boolean;
  /** Fase 8 — nyala/mati tombol Comment (mock) di ChapterEngagementBar. */
  enableComment: boolean;
  /** Fase 8 — nyala/mati tombol Share di ChapterEngagementBar. */
  enableShare: boolean;
  /** Perlindungan konten — blok klik kanan + salin/potong di isi Chapter. */
  blockContentCopy: boolean;
  /** Konten Chapter — gambar diizinkan di isi Chapter (default false). */
  enableChapterImage: boolean;
  /** Konten Chapter — tabel diizinkan di isi Chapter (default false). */
  enableChapterTable: boolean;
  /** Konten Chapter — tautan diizinkan di isi Chapter (default false). */
  enableChapterLink: boolean;
  /** Konten Chapter fase 2 — template bab, navigasi bagian, callout, referensi. */
  enableChapterStructure: boolean;
  /** Konten Chapter fase 2 — lampiran file unduhan (privat). */
  enableChapterAttachment: boolean;
  /** Konten Chapter fase 3 — blok interaktif, Workbook pembaca, Tugas Pembaca. */
  enableInteractiveBlock: boolean;
  /** Konten Chapter fase 4 — video unggahan (privat) & embed YouTube. */
  enableChapterVideo: boolean;
  /** Template anatomi bab efektif (default 8 bagian bila belum diatur). */
  chapterTemplate: ChapterTemplateSection[];
  /** Perlindungan konten — atribusi (potongan + tautan sumber) saat isi Chapter disalin. */
  copyAttributionEnabled: boolean;
  /** Panjang maksimal potongan yang tersalin (20–2000). */
  copyAttributionMaxChars: number;
  /** Share Chapter — panjang maksimal potongan paragraf di halaman preview (100–2000). */
  chapterPreviewMaxChars: number;
  seoDefaultH1: string | null;
  seoDefaultTitle: string | null;
  seoDefaultDescription: string | null;
  seoDefaultOgTitle: string | null;
  seoDefaultOgDescription: string | null;
  seoDefaultOgType: 'website' | 'book' | 'profile' | null;
  seoPrefix: string | null;
  seoSuffix: string | null;
  aboutContent: string | null;
  termsAndConditions: string | null;
  privacyPolicy: string | null;
  /** Halaman Kontak (/contact) — kosong = baris tidak ditampilkan. */
  contactPhone: string | null;
  contactWhatsapp: string | null;
  contactEmail: string | null;
  /** Tipografi teks bacaan (selalu lengkap dari API). */
  readingTypography: ReadingTypography;
}

export interface PlatformOwnerOrganization {
  id: string;
  name: string;
  orgId: string;
}

export interface PlatformOwnerWalletSettings {
  ownerWalletId: string | null;
  ownerWalletOrgId?: string;
  walletError?: string;
  selectedOrgSlug?: string;
  organizations: PlatformOwnerOrganization[];
}

export interface TransferPlatformOrganizationResponse {
  platformId: string;
  previousOrgId: string | null;
  ownerOrgId: string;
  ownerOrgSlug: string;
  ownerOrgName: string;
  ownerWalletId: string;
  monetizationTenantSynced: boolean;
}

export interface InitializedOrganizationWallet {
  walletId: string;
  orgId: string;
  currencyCode: string;
  isActive: boolean;
}

export interface PlatformWalletTransaction {
  id: string;
  amount: number;
  type: string;
  reference_id: string | null;
  external_id: string | null;
  description: string | null;
  metadata: { held_delta?: number | string } | null;
  created_at: string | null;
  currency: string | null;
}

export interface PlatformWalletLedger {
  wallet: {
    id: string;
    balance: number;
    heldBalance: number;
    currencyCode: string;
    isActive: boolean;
  } | null;
  walletError?: string;
  transactions: {
    data: PlatformWalletTransaction[];
    meta: {
      totalItems: number;
      itemCount: number;
      itemsPerPage: number;
      totalPages: number;
      currentPage: number;
    };
  };
}

export interface PlatformWalletTopupResponse {
  success: boolean;
  paymentRequestId: string;
  refNumber: string;
  checkoutUrl: string;
  expiryTime: string;
}

export interface PlatformWalletWithdrawalSessionResponse {
  sessionToken: string;
  url: string;
  expiresAt: string;
}

export interface PlatformsResponse {
  isOwner: boolean;
  ownedOrganizations: PlatformOwnerOrganization[];
  platforms: Platform[];
}

export interface PlatformAnalyticsItem {
  date: string;
  userGrowth: number;
  readingGrowth: number;
  totalUsers: number;
}

export interface PlatformAnalyticsBook {
  title: string;
  author: string;
  views: number;
  progress: number;
}

export interface PlatformRecentActivity {
  title: string;
  detail: string;
  activityAt: string;
  type: string;
  userName: string;
  avatarUrl: string | null;
}

export interface PlatformAnalyticsResponse {
  items: PlatformAnalyticsItem[];
  topBooks: PlatformAnalyticsBook[];
  recentActivities: PlatformRecentActivity[];
  totalBooks: number;
  totalLibraries: number;
  publishedBooks: number;
  totalReaders: number;
  totalViews: number;
  totalComments: number;
  totalLikes: number;
  averageRating: number;
}

export interface PlatformUserActivity {
  userId: string;
  email: string | null;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  readingCount: number;
  ratingCount: number;
  likeCount: number;
  highlightCount: number;
  libraryCount: number;
  lastActivityAt: string;
}

export interface PlatformUserActivityResponse {
  items: PlatformUserActivity[];
  total: number;
  page: number;
  limit: number;
}

export interface PlatformUserReadingItem {
  bookId: string;
  bookSlug: string;
  bookTitle: string;
  bookCoverUrl: string | null;
  lastChapterId: string;
  lastChapterOrderIndex: number;
  lastChapterTitle: string;
  lastReadAt: string;
}

export interface PlatformUserReadingResponse {
  userId: string;
  email: string | null;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  readingList: PlatformUserReadingItem[];
}

export interface CreatePlatformPayload {
  ownerOrgId?: string;
  nama: string;
  slug: string;
  tagline?: string | null;
  motto?: string | null;
  seoSiteTitleSuffix?: string | null;
  logoUrl?: string;
  faviconUrl?: string;
  notificationSoundUrl?: string;
  colors: PlatformColors;
  lockStudio?: boolean;
  studioEditMode?: StudioEditMode;
  rendererKey?: string;
  homepageSections?: CatalogSectionConfig[];
  adSlots?: PlatformAdSlots;
  adsensePublisherId?: string | null;
  maxFreeChapters?: number;
  allowManualFreeChapter?: boolean;
  showBookStatus?: boolean;
  enableDisclaimer?: boolean;
  maxTagsPerBook?: number;
  enableRating?: boolean;
  ratingMode?: RatingMode;
  enableLike?: boolean;
  enableComment?: boolean;
  enableShare?: boolean;
  blockContentCopy?: boolean;
  enableChapterImage?: boolean;
  enableChapterTable?: boolean;
  enableChapterLink?: boolean;
  enableChapterStructure?: boolean;
  enableChapterAttachment?: boolean;
  enableInteractiveBlock?: boolean;
  enableChapterVideo?: boolean;
  chapterTemplate?: ChapterTemplateSection[] | null;
  copyAttributionEnabled?: boolean;
  copyAttributionMaxChars?: number;
  chapterPreviewMaxChars?: number;
  seoDefaultH1?: string;
  seoDefaultTitle?: string;
  seoDefaultDescription?: string;
  seoDefaultOgTitle?: string;
  seoDefaultOgDescription?: string;
  seoDefaultOgType?: 'website' | 'book' | 'profile';
  seoPrefix?: string;
  seoSuffix?: string;
  aboutContent?: string | null;
  termsAndConditions?: string;
  privacyPolicy?: string;
  contactPhone?: string | null;
  contactWhatsapp?: string | null;
  contactEmail?: string | null;
  readingTypography?: ReadingTypography | null;
}

/** Book di section homepage mode manual (`HomepageSectionBookDto`). */
export interface HomepageSectionBook {
  id: string;
  judul: string;
  slug: string;
  coverUrl: string | null;
  libraryNama: string;
  /** false = sedang tidak published, tersimpan tapi tidak tampil di homepage. */
  isVisible: boolean;
}

/** Bagian `BookCatalogDto` publik yang dipakai picker Book. */
export interface CatalogBookSearchResult {
  id: string;
  judul: string;
  slug: string;
  coverUrl: string | null;
  library: { nama: string };
  genre?: { nama: string } | null;
}

export interface UpdatePlatformPayload {
  nama?: string;
  slug?: string;
  tagline?: string | null;
  motto?: string | null;
  seoSiteTitleSuffix?: string | null;
  logoUrl?: string;
  faviconUrl?: string;
  notificationSoundUrl?: string;
  colors?: PlatformColors;
  lockStudio?: boolean;
  studioEditMode?: StudioEditMode;
  rendererKey?: string;
  homepageSections?: CatalogSectionConfig[];
  adSlots?: PlatformAdSlots;
  isActive?: boolean;
  maxFreeChapters?: number;
  allowManualFreeChapter?: boolean;
  showBookStatus?: boolean;
  enableDisclaimer?: boolean;
  maxTagsPerBook?: number;
  searchConsoleVerificationFilename?: string | null;
  searchConsoleVerificationContent?: string | null;
  androidPackageName?: string | null;
  playStoreUrl?: string | null;
  adsensePublisherId?: string | null;
  loginBackgroundUrl?: string | null;
  androidSha256CertFingerprints?: string[];
  enableRating?: boolean;
  ratingMode?: RatingMode;
  enableLike?: boolean;
  enableComment?: boolean;
  enableShare?: boolean;
  blockContentCopy?: boolean;
  enableChapterImage?: boolean;
  enableChapterTable?: boolean;
  enableChapterLink?: boolean;
  enableChapterStructure?: boolean;
  enableChapterAttachment?: boolean;
  enableInteractiveBlock?: boolean;
  enableChapterVideo?: boolean;
  chapterTemplate?: ChapterTemplateSection[] | null;
  copyAttributionEnabled?: boolean;
  copyAttributionMaxChars?: number;
  chapterPreviewMaxChars?: number;
  seoDefaultH1?: string | null;
  seoDefaultTitle?: string | null;
  seoDefaultDescription?: string | null;
  seoDefaultOgTitle?: string | null;
  seoDefaultOgDescription?: string | null;
  seoDefaultOgType?: 'website' | 'book' | 'profile' | null;
  seoPrefix?: string | null;
  seoSuffix?: string | null;
  aboutContent?: string | null;
  termsAndConditions?: string | null;
  privacyPolicy?: string | null;
  contactPhone?: string | null;
  contactWhatsapp?: string | null;
  contactEmail?: string | null;
  readingTypography?: ReadingTypography | null;
}

export type PlatformBuildJobStatus = 'queued' | 'validating' | 'building' | 'signing' | 'uploading' | 'success' | 'failed' | 'cancelled';

export type PlatformBuildType = 'release' | 'debug';
export type PlatformBuildOutputFormat = 'aab' | 'apk';

export interface PlatformBuildConfig {
  id: string;
  platform_id: string;
  environment: 'dev' | 'staging' | 'prod';
  version_name: string;
  version_code: number;
  keystore_profile_id: string | null;
  build_flags: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface PlatformKeystoreProfile {
  id: string;
  platform_id: string | null;
  name: string;
  alias: string;
  /** true = password tersimpan terenkripsi di Bookpedia; buka lewat GET .../passwords. */
  has_passwords: boolean;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

/** Password keystore asli (hanya saat Owner membukanya atau mengubahnya). */
export interface PlatformKeystorePasswords {
  storePassword: string;
  keyPassword: string;
}

export interface PlatformBuildJob {
  id: string;
  platform_id: string;
  config_id: string | null;
  external_job_id: string | null;
  status: PlatformBuildJobStatus;
  progress: number;
  stage: string | null;
  build_type?: PlatformBuildType | null;
  output_format?: PlatformBuildOutputFormat | null;
  bundle_id?: string | null;
  /** SHA-256 sertifikat penanda tangan artifact; otomatis masuk ke Android App Links Platform. */
  signing_cert_sha256?: string | null;
  artifact_url: string | null;
  log_url: string | null;
  error_message: string | null;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
  updated_at: string;
  config?: PlatformBuildConfig | null;
}

/** Mode tampilan TWA (Android Browser Helper DISPLAY_MODE). */
export type PlatformBuildDisplayMode = 'standalone' | 'fullscreen' | 'fullscreen-sticky';

export interface CreatePlatformBuildJobPayload {
  platformId: string;
  configId?: string | null;
  displayMode?: PlatformBuildDisplayMode;
  buildType?: PlatformBuildType;
  outputFormat?: PlatformBuildOutputFormat;
  appName?: string;
  bundleId?: string;
  targetUrl?: string;
  iconUrl?: string;
  splashImageUrl?: string;
  versionName?: string;
  versionCode?: number;
  theme?: Record<string, unknown>;
  buildConfig?: Record<string, unknown>;
  signing?: Record<string, unknown>;
}

export interface PlatformStaff {
  id: string;
  platformId: string;
  userId: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PlatformStaffInvitationStatus = 'pending' | 'expired';

export interface PlatformStaffInvitationListItem {
  id: string;
  email: string;
  status: PlatformStaffInvitationStatus;
  createdAt: string;
  expiresAt: string;
}

export interface InvitePlatformStaffPayload {
  email: string;
}

/** Response invite — SATU-SATUNYA tempat `token` terekspos (dipakai bikin link accept manual). */
export interface PlatformStaffInvitationResponse {
  id: string;
  platformId: string;
  email: string;
  token: string;
  expiresAt: string;
  createdAt: string;
}

export interface DomainVerificationResponse {
  recordName: string;
  recordValue: string;
  dnsTarget: { recordType: 'A'; recordName: string; recordValue: string };
}

export interface DomainCheckResponse {
  verified: boolean;
  domain_verified_at: string | null;
}

export interface DeletedResponse {
  deleted: boolean;
}

export interface Genre {
  id: string;
  platformId: string | null;
  nama: string;
  slug: string;
}

export interface Category {
  id: string;
  platformId: string;
  nama: string;
  slug: string;
  genres: Genre[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateCategoryPayload {
  nama: string;
  slug: string;
}

export interface UpdateCategoryPayload {
  nama?: string;
  slug?: string;
}

export interface AttachGenrePayload {
  genreId: string;
}

export interface CreateGenrePayload {
  nama: string;
  slug: string;
}

export interface UpdateGenrePayload {
  nama?: string;
  slug?: string;
}

export interface DisclaimerTemplate {
  id: string;
  platformId: string;
  nama: string;
  content: string;
  isActive: boolean;
  isDefault?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDisclaimerTemplatePayload {
  nama: string;
  content: string;
  isActive?: boolean;
  isDefault?: boolean;
}

export interface UpdateDisclaimerTemplatePayload {
  nama?: string;
  content?: string;
  isActive?: boolean;
  isDefault?: boolean;
}

export interface DeletedResponse {
  deleted: boolean;
}

export interface DisclaimerTemplate {
  id: string;
  platformId: string;
  nama: string;
  content: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDisclaimerTemplatePayload {
  nama: string;
  content: string;
  isActive?: boolean;
}

export interface UpdateDisclaimerTemplatePayload {
  nama?: string;
  content?: string;
  isActive?: boolean;
}

/** Sinkron dengan bookpedia-api `MonetizationSettingsResponseDto`. */
export interface MonetizationSettings {
  platformId: string;
  enabled: boolean;
  allowLibrarySubscription: boolean;
  allowSeriesSubscription: boolean;
  allowBookPurchase: boolean;
  authorSharePercentage: number | null;
  maxAuthorSharePercentage: number;
  setup: {
    ownerWalletReady: boolean;
    tenantReady: boolean;
    productReady: boolean;
  };
  summary: {
    activePriceCount: number;
    monetizedBookCount: number;
    paidOrderCount: number;
    grossPaidAmount: number;
    authorPaidAmount: number;
    stalePendingOrderCount: number;
  };
}

/** Sinkron dengan bookpedia-api `UpdateMonetizationSettingsDto`. */
export interface UpdateMonetizationSettingsInput {
  enabled?: boolean;
  allowLibrarySubscription?: boolean;
  allowSeriesSubscription?: boolean;
  allowBookPurchase?: boolean;
  authorSharePercentage?: number;
}

/** Sinkron dengan bookpedia-api `dto/report.dto.ts`. */
export type ContentOrderStatus = 'INITIALIZING' | 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED' | 'CANCELLED';

export interface ContentOrderReportItem {
  id: string;
  libraryId: string;
  libraryName: string;
  itemTitle: string;
  scopeType: 'library' | 'series' | 'book';
  plan: 'monthly' | 'yearly' | 'lifetime';
  price: number;
  authorAmount: number;
  authorSharePercentage: number;
  status: ContentOrderStatus;
  accessGranted: boolean;
  paymentRequestId: string | null;
  createdAt: string;
  paidAt: string | null;
}

export interface ContentOrderReportPage {
  data: ContentOrderReportItem[];
  total: number;
  page: number;
  limit: number;
}

/** Satu bagian template anatomi bab (Pengaturan Platform → Konten Chapter). */
export interface ChapterTemplateSection {
  title: string;
  hint: string;
}
