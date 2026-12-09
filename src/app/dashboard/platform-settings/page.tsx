'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, Copy, RefreshCw, X, Pencil, Trash2, ChevronDown, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ImageUpload } from '@/components/image-upload';
import { SeoTemplateField } from '@/components/seo-template-field';
import { PlatformColorSettings } from '@/components/platform-color-settings';
import { clampReadingTypography, DEFAULT_READING_TYPOGRAPHY, ReadingTypographySettings } from '@/components/reading-typography-settings';
import { AudioUpload } from '@/components/audio-upload';
import { LoadingSpinner } from '@/components/loading-spinner';
import { PlatformBuildsSection } from '@/components/platform-builds-section';
import { TermsAndConditionsEditor } from '@/components/terms-and-conditions-editor';
import { EmptyState } from '@/components/admin/empty-state';
import { ChapterTemplateEditor, DEFAULT_CHAPTER_TEMPLATE } from '@/components/admin/chapter-template-editor';
import { PageHeader } from '@/components/admin/page-header';
import { MonetizationSettings } from '@/components/monetization/monetization-settings';
import { DonationSettings } from '@/components/donations/donation-settings';
import { StatusBadge } from '@/components/admin/status-badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ACTIVE_PLATFORM_STORAGE_KEY, usePlatformContext } from '@/context/platform-context';
import { ApiError, apiClient, slugify } from '@/lib/api-client';
import { PLATFORM_SETTINGS_NAV_GROUPS, PLATFORM_SETTINGS_NAV_ITEMS, type PlatformSettingsSection } from '@/lib/platform-settings-navigation';
import type { ChapterTemplateSection } from '@/lib/types';
import type {
  CreatePlatformPayload,
  DomainVerificationResponse,
  Platform,
  PlatformAdSlots,
  PlatformColors,
  RatingMode,
  ReadingTypography,
  StudioEditMode,
  UpdatePlatformPayload,
  DisclaimerTemplate,
  CreateDisclaimerTemplatePayload,
  UpdateDisclaimerTemplatePayload,
  DeletedResponse,
} from '@/lib/types';

const DEFAULT_COLORS: PlatformColors = {
  bg: '#fbf6ee',
  surface: '#fffdf8',
  foreground: '#2c2114',
  muted: '#7a6c57',
  border: '#e6d9c3',
  terracotta: '#c1502e',
  terracottaForeground: '#fdf8f0',
  mustard: '#d79a2c',
  olive: '#6b7a4c',
};

const DEFAULT_AD_SLOTS: PlatformAdSlots = {
  borderColor: '#f97316',
  homepage: { enabled: false, script: '' },
  bookDetail: { enabled: false, script: '' },
  chapterReader: { enabled: false, script: '' },
};

const AD_SLOT_FIELDS = [
  { key: 'homepage', label: 'Beranda: setelah section katalog pertama' },
  { key: 'bookDetail', label: 'Detail buku: sebelum daftar chapter' },
  { key: 'chapterReader', label: 'Halaman baca: sebelum navigasi chapter' },
] as const;

const CHAPTER_CONTENT_FEATURES = [
  {
    key: 'enableChapterImage',
    label: 'Gambar',
    description: 'Penulis dapat mengunggah gambar ke isi Chapter (maks 5MB, wajib teks alternatif). Gambar dari situs lain tidak diterima.',
  },
  {
    key: 'enableChapterTable',
    label: 'Tabel',
    description: 'Penulis dapat menyisipkan tabel, mis. matriks atau worksheet. Di layar kecil tabel bisa digeser ke samping.',
  },
  {
    key: 'enableChapterStructure',
    label: 'Struktur bab',
    description: 'Template anatomi bab, navigasi antarbagian untuk pembaca, kotak berlabel (Fakta, Data, Pengalaman, Asumsi, Opini, Simulasi, Peringatan), dan daftar referensi di akhir Chapter.',
  },
  {
    key: 'enableChapterAttachment',
    label: 'Lampiran file',
    description: 'Penulis dapat melampirkan file unduhan (PDF, Word, Excel, PowerPoint, CSV; maks 20MB). File disimpan privat dan hanya bisa diunduh pembaca yang boleh membaca Chapter-nya.',
  },
  {
    key: 'enableInteractiveBlock',
    label: 'Blok interaktif',
    description: 'Penulis dapat menyisipkan checklist, isian, worksheet, unggah bukti, dan Tugas Lapangan. Isian pembaca pribadi dan terkumpul di Workbook mereka; penulis hanya menerima tugas yang dikirim pembaca.',
  },
  {
    key: 'enableChapterVideo',
    label: 'Video',
    description: 'Penulis dapat mengunggah video MP4/WebM (maks 200MB, disimpan privat dan hanya bisa diputar pembaca yang boleh membaca Chapter-nya) dan menyematkan video YouTube.',
  },
  {
    key: 'enableChapterLink',
    label: 'Tautan',
    description: 'Penulis dapat menautkan teks ke alamat https atau email. Tautan dibuka di tab baru.',
  },
] as const;

const SECTION_UPDATE_FIELDS: Record<PlatformSettingsSection, readonly (keyof UpdatePlatformPayload)[]> = {
  identity: ['nama', 'slug', 'tagline', 'motto', 'logoUrl', 'faviconUrl', 'notificationSoundUrl', 'loginBackgroundUrl', 'rendererKey'],
  'reader-colors': ['colors'],
  studio: ['studioEditMode'],
  adsense: ['adsensePublisherId'],
  'author-access': ['lockStudio'],
  'reader-rules': ['maxFreeChapters', 'allowManualFreeChapter', 'showBookStatus', 'enableDisclaimer', 'maxTagsPerBook', 'enableRating', 'ratingMode', 'enableLike', 'enableComment', 'enableShare', 'chapterPreviewMaxChars'],
  'content-protection': ['blockContentCopy', 'copyAttributionEnabled', 'copyAttributionMaxChars'],
  monetization: [],
  donations: [],
  'chapter-content': ['enableChapterImage', 'enableChapterTable', 'enableChapterLink', 'enableChapterStructure', 'enableChapterAttachment', 'enableInteractiveBlock', 'enableChapterVideo', 'chapterTemplate'],
  seo: ['seoSiteTitleSuffix', 'seoDefaultH1', 'seoDefaultTitle', 'seoDefaultDescription', 'seoDefaultOgTitle', 'seoDefaultOgDescription', 'seoDefaultOgType', 'seoPrefix', 'seoSuffix'],
  legal: ['aboutContent', 'termsAndConditions', 'privacyPolicy'],
  typography: ['readingTypography'],
  ads: ['adSlots'],
  contact: ['contactPhone', 'contactWhatsapp', 'contactEmail'],
  'search-console': ['searchConsoleVerificationFilename', 'searchConsoleVerificationContent'],
  android: ['playStoreUrl', 'androidPackageName', 'androidSha256CertFingerprints'],
  domain: [],
};

/** Section dengan form/aksi sendiri — dirender di luar form Platform, tanpa tombol Simpan Platform. */
const STANDALONE_SECTIONS: readonly PlatformSettingsSection[] = ['domain', 'monetization', 'donations'];

const SECTION_DESCRIPTIONS: Record<PlatformSettingsSection, string> = {
  identity: 'Kelola nama, alamat, aset brand, dan identitas publik Platform.',
  'reader-colors': 'Atur palet warna dan pratinjau tampilan reader Platform.',
  studio: 'Tentukan cara editor Chapter menyimpan perubahan penulis.',
  adsense: 'Atur ID Publisher Google AdSense untuk Platform.',
  'author-access': 'Atur pendaftaran dan akses penulis pada Studio.',
  'reader-rules': 'Kelola aturan akses chapter, status cerita, rating, dan interaksi pembaca.',
  'content-protection': 'Atur perlindungan ringan dan atribusi konten Chapter.',
  'chapter-content': 'Pilih jenis media yang boleh dipakai penulis di isi Chapter.',
  monetization: 'Atur penjualan langganan & Book oleh Studio, persen penulis, dan pantau order.',
  donations: 'Atur dukungan sukarela untuk biaya operasional Platform. Donasi ini bukan untuk penulis atau buku tertentu.',
  seo: 'Atur template metadata SEO untuk halaman publik Platform.',
  legal: 'Kelola halaman Tentang, kebijakan legal, dan template disclaimer.',
  typography: 'Atur font dan keterbacaan isi Chapter.',
  ads: 'Kelola slot iklan yang ditampilkan pada reader.',
  contact: 'Atur informasi kontak yang tampil di halaman publik.',
  'search-console': 'Masukkan file verifikasi Google Search Console.',
  android: 'Kelola konfigurasi aplikasi Android, Android App Links, build, dan keystore.',
  domain: 'Simpan dan verifikasi domain kustom untuk Platform.',
};

function selectUpdatePayload<K extends keyof UpdatePlatformPayload>(
  payload: UpdatePlatformPayload,
  fields: readonly K[],
): Pick<UpdatePlatformPayload, K> {
  return fields.reduce((result, field) => ({ ...result, [field]: payload[field] }), {} as Pick<UpdatePlatformPayload, K>);
}

interface FormState {
  nama: string;
  slug: string;
  tagline: string;
  motto: string;
  seoSiteTitleSuffix: string;
  logoUrl: string;
  loginBackgroundUrl: string;
  faviconUrl: string;
  notificationSoundUrl: string;
  colors: PlatformColors;
  lockStudio: boolean;
  studioEditMode: StudioEditMode;
  rendererKey: string;
  maxFreeChapters: string;
  allowManualFreeChapter: boolean;
  showBookStatus: boolean;
  enableDisclaimer: boolean;
  maxTagsPerBook: string;
  searchConsoleVerificationFilename: string;
  searchConsoleVerificationContent: string;
  androidPackageName: string;
  playStoreUrl: string;
  adsensePublisherId: string;
  /** Satu fingerprint per baris. */
  androidSha256CertFingerprints: string;
  enableRating: boolean;
  ratingMode: RatingMode;
  enableLike: boolean;
  enableComment: boolean;
  enableShare: boolean;
  blockContentCopy: boolean;
  enableChapterImage: boolean;
  enableChapterTable: boolean;
  enableChapterLink: boolean;
  enableChapterStructure: boolean;
  enableChapterAttachment: boolean;
  enableInteractiveBlock: boolean;
  enableChapterVideo: boolean;
  chapterTemplate: ChapterTemplateSection[];
  copyAttributionEnabled: boolean;
  copyAttributionMaxChars: string;
  chapterPreviewMaxChars: string;
  seoDefaultH1: string;
  seoDefaultTitle: string;
  seoDefaultDescription: string;
  seoDefaultOgTitle: string;
  seoDefaultOgDescription: string;
  seoDefaultOgType: 'website' | 'book' | 'profile';
  seoPrefix: string;
  seoSuffix: string;
  aboutContent: string;
  termsAndConditions: string;
  privacyPolicy: string;
  contactPhone: string;
  contactWhatsapp: string;
  contactEmail: string;
  readingTypography: ReadingTypography;
  adSlots: PlatformAdSlots;
}

const EMPTY_FORM: FormState = {
  nama: '',
  slug: '',
  tagline: '',
  motto: '',
  seoSiteTitleSuffix: 'Baca & Tulis Cerita',
  logoUrl: '',
  loginBackgroundUrl: '',
  faviconUrl: '',
  notificationSoundUrl: '',
  colors: DEFAULT_COLORS,
  lockStudio: false,
  studioEditMode: 'auto',
  rendererKey: 'reader',
  maxFreeChapters: '0',
  allowManualFreeChapter: false,
  showBookStatus: true,
  enableDisclaimer: true,
  maxTagsPerBook: '5',
  searchConsoleVerificationFilename: '',
  searchConsoleVerificationContent: '',
  androidPackageName: '',
  playStoreUrl: '',
  adsensePublisherId: '',
  androidSha256CertFingerprints: '',
  enableRating: true,
  ratingMode: 'book',
  enableLike: true,
  enableComment: true,
  enableShare: true,
  blockContentCopy: false,
  enableChapterImage: false,
  enableChapterTable: false,
  enableChapterLink: false,
  enableChapterStructure: false,
  enableChapterAttachment: false,
  enableInteractiveBlock: false,
  enableChapterVideo: false,
  chapterTemplate: DEFAULT_CHAPTER_TEMPLATE,
  copyAttributionEnabled: true,
  copyAttributionMaxChars: '200',
  chapterPreviewMaxChars: '400',
  seoDefaultH1: '{{title}}',
  seoDefaultTitle: '{{title}} — {{platform}}',
  seoDefaultDescription: 'Baca {{title}} di {{platform}}.',
  seoDefaultOgTitle: '',
  seoDefaultOgDescription: '',
  seoDefaultOgType: 'website',
  seoPrefix: '',
  seoSuffix: '',
  aboutContent: '',
  termsAndConditions: '',
  privacyPolicy: '',
  contactPhone: '',
  contactWhatsapp: '',
  contactEmail: '',
  readingTypography: DEFAULT_READING_TYPOGRAPHY,
  adSlots: DEFAULT_AD_SLOTS,
};

function platformToForm(platform: Platform): FormState {
  return {
    nama: platform.nama ?? '',
    slug: platform.slug ?? '',
    tagline: platform.tagline ?? '',
    motto: platform.motto ?? '',
    seoSiteTitleSuffix: platform.seoSiteTitleSuffix ?? '',
    logoUrl: platform.logoUrl ?? '',
    loginBackgroundUrl: platform.loginBackgroundUrl ?? '',
    faviconUrl: platform.faviconUrl ?? '',
    notificationSoundUrl: platform.notificationSoundUrl ?? '',
    colors: { ...DEFAULT_COLORS, ...platform.colors },
    lockStudio: platform.lockStudio ?? false,
    studioEditMode: platform.studioEditMode ?? 'auto',
    rendererKey: platform.rendererKey || 'reader',
    maxFreeChapters: String(platform.maxFreeChapters ?? 0),
    allowManualFreeChapter: platform.allowManualFreeChapter ?? false,
    showBookStatus: platform.showBookStatus ?? true,
    enableDisclaimer: platform.enableDisclaimer ?? true,
    maxTagsPerBook: String(platform.maxTagsPerBook ?? 5),
    searchConsoleVerificationFilename: platform.searchConsoleVerificationFilename ?? '',
    searchConsoleVerificationContent: platform.searchConsoleVerificationContent ?? '',
    androidPackageName: platform.androidPackageName ?? '',
    playStoreUrl: platform.playStoreUrl ?? '',
    adsensePublisherId: platform.adsensePublisherId ?? '',
    androidSha256CertFingerprints: (platform.androidSha256CertFingerprints ?? []).join('\n'),
    enableRating: platform.enableRating ?? true,
    ratingMode: platform.ratingMode ?? 'book',
    enableLike: platform.enableLike ?? true,
    enableComment: platform.enableComment ?? true,
    enableShare: platform.enableShare ?? true,
    blockContentCopy: platform.blockContentCopy ?? false,
    enableChapterImage: platform.enableChapterImage ?? false,
    enableChapterTable: platform.enableChapterTable ?? false,
    enableChapterLink: platform.enableChapterLink ?? false,
    enableChapterStructure: platform.enableChapterStructure ?? false,
    enableChapterAttachment: platform.enableChapterAttachment ?? false,
    enableInteractiveBlock: platform.enableInteractiveBlock ?? false,
    enableChapterVideo: platform.enableChapterVideo ?? false,
    chapterTemplate: platform.chapterTemplate?.length ? platform.chapterTemplate : DEFAULT_CHAPTER_TEMPLATE,
    copyAttributionEnabled: platform.copyAttributionEnabled ?? true,
    copyAttributionMaxChars: String(platform.copyAttributionMaxChars ?? 200),
    chapterPreviewMaxChars: String(platform.chapterPreviewMaxChars ?? 400),
    seoDefaultH1: platform.seoDefaultH1 ?? '',
    seoDefaultTitle: platform.seoDefaultTitle ?? '',
    seoDefaultDescription: platform.seoDefaultDescription ?? '',
    seoDefaultOgTitle: platform.seoDefaultOgTitle ?? '',
    seoDefaultOgDescription: platform.seoDefaultOgDescription ?? '',
    seoDefaultOgType: platform.seoDefaultOgType ?? 'website',
    seoPrefix: platform.seoPrefix ?? '',
    seoSuffix: platform.seoSuffix ?? '',
    aboutContent: platform.aboutContent ?? '',
    termsAndConditions: platform.termsAndConditions ?? '',
    privacyPolicy: platform.privacyPolicy ?? '',
    contactPhone: platform.contactPhone ?? '',
    contactWhatsapp: platform.contactWhatsapp ?? '',
    contactEmail: platform.contactEmail ?? '',
    readingTypography: { ...DEFAULT_READING_TYPOGRAPHY, ...(platform.readingTypography ?? {}) },
    adSlots: {
      borderColor: platform.adSlots?.borderColor ?? DEFAULT_AD_SLOTS.borderColor,
      homepage: { ...DEFAULT_AD_SLOTS.homepage, ...(platform.adSlots?.homepage ?? {}) },
      bookDetail: { ...DEFAULT_AD_SLOTS.bookDetail, ...(platform.adSlots?.bookDetail ?? {}) },
      chapterReader: { ...DEFAULT_AD_SLOTS.chapterReader, ...(platform.adSlots?.chapterReader ?? {}) },
    },
  };
}

/** Satu baris tabel DNS record (mis. TXT/A) — pola tampilan mirip panel "Domains" Vercel, dengan tombol salin per baris. Port persis bagdja-auction-admin. */
function DomainRecordRow({
  type,
  name,
  value,
  placeholder,
  fieldKey,
  copiedField,
  onCopy,
  last = false,
}: {
  type: string;
  name: string;
  value: string;
  placeholder?: string;
  fieldKey: string;
  copiedField: string | null;
  onCopy: (field: string, value: string) => void;
  last?: boolean;
}) {
  const isEmpty = !value;
  const copied = copiedField === fieldKey;

  return (
    <tr className={last ? '' : 'border-b'}>
      <td className="px-3 py-2 align-top font-mono text-xs">{type}</td>
      <td className="px-3 py-2 align-top font-mono text-xs break-all">{name}</td>
      <td className={`px-3 py-2 align-top font-mono text-xs break-all ${isEmpty ? 'text-muted-foreground' : ''}`}>{isEmpty ? (placeholder ?? '—') : value}</td>
      <td className="px-3 py-2 align-top">
        {!isEmpty && (
          <button type="button" onClick={() => onCopy(fieldKey, value)} className="text-muted-foreground hover:text-foreground" aria-label="Salin nilai">
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
          </button>
        )}
      </td>
    </tr>
  );
}

export function PlatformSettingsPage({ section = null }: { section?: PlatformSettingsSection | null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { platforms, activePlatform, isOwner, ownedOrganizations, loading, refresh } = usePlatformContext();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [savedFormState, setSavedFormState] = useState<{ platformId: string; form: FormState } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [faviconUploading, setFaviconUploading] = useState(false);
  const [loginBackgroundUploading, setLoginBackgroundUploading] = useState(false);
  const [notificationSoundUploading, setNotificationSoundUploading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const [verifyingDomain, setVerifyingDomain] = useState(false);
  const [checkingDomain, setCheckingDomain] = useState(false);
  const [removingDomain, setRemovingDomain] = useState(false);
  const [domainVerifyInfo, setDomainVerifyInfo] = useState<DomainVerificationResponse | null>(null);
  const [domainMessage, setDomainMessage] = useState<string | null>(null);
  const [domainError, setDomainError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Disclaimer templates state
  const [disclaimerTemplates, setDisclaimerTemplates] = useState<DisclaimerTemplate[]>([]);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [templateForm, setTemplateForm] = useState<{ nama: string; content: string; isActive: boolean; isDefault: boolean }>({ nama: '', content: '', isActive: true, isDefault: false });
  const [templateSubmitting, setTemplateSubmitting] = useState(false);
  const [ownerOrgId, setOwnerOrgId] = useState('');

  // Domain custom belum ada di form Platform (kolom `domain` di-set lewat
  // endpoint verify/check, bukan field yang diedit langsung di sini — beda
  // dari Market yang punya field `domain` di form utama). Verifikasi
  // menargetkan `selectedPlatform.domain` yang SUDAH persisted.
  const [domainInput, setDomainInput] = useState('');

  const isCreating = selectedId === null;

  const selectedPlatform = useMemo(() => platforms.find((p) => p.id === selectedId) ?? null, [platforms, selectedId]);
  const formIsDirty = Boolean(
    selectedPlatform
    && savedFormState?.platformId === selectedPlatform.id
    && JSON.stringify(form) !== JSON.stringify(savedFormState.form),
  );
  const isUploadingAsset = logoUploading || faviconUploading || notificationSoundUploading || loginBackgroundUploading;

  const savedDomain = selectedPlatform?.domain ?? '';

  // URL yang didaftarkan di Google Play Console — domain custom hanya dipakai
  // kalau sudah terverifikasi (sebelum itu belum di-resolve reader app).
  const privacyPolicyUrl = selectedPlatform
    ? `https://${selectedPlatform.domain && selectedPlatform.domainVerifiedAt ? selectedPlatform.domain : `${selectedPlatform.slug}.bookpedia.bagdja.com`}/privacy-policy`
    : null;

  // Selalu ikuti `activePlatform` (di-set Topbar switcher) — BUKAN cuma
  // sekali saat `selectedId` masih null (bug: ganti Platform lewat dropdown
  // sebelumnya tidak pernah men-sinkronkan ulang form ini). Dikunci ke
  // `activePlatform?.id` (bukan objeknya) supaya refresh() akibat aksi lain
  // (simpan form, verifikasi domain) TIDAK menimpa diam-diam edit yang
  // sedang berjalan kalau id-nya tidak berubah — panel domain sendiri sudah
  // baca `selectedPlatform` langsung (live dari `platforms`), tidak perlu
  // effect ini refire untuk itu.
  useEffect(() => {
    if (loading) return;

    if (searchParams.get('mode') === 'create') {
      setSelectedId(null);
      router.replace('/dashboard/platforms/new');
      return;
    }

    if (!section) {
      router.replace('/dashboard/platform-settings/identity');
      return;
    }

    if (!activePlatform) {
      setSelectedId(null);
      router.replace('/dashboard/platforms/new');
      return;
    }

    const savedForm = platformToForm(activePlatform);
    setSelectedId(activePlatform.id);
    setForm(savedForm);
    setSavedFormState({ platformId: activePlatform.id, form: savedForm });
    setOwnerOrgId(activePlatform.ownerOrgId ?? '');
    setSlugTouched(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, activePlatform?.id, router, searchParams, section]);

  // Ganti Platform yang diedit -> instruksi verifikasi domain Platform
  // sebelumnya tidak relevan lagi, jangan biarkan nyangkut di layar.
  useEffect(() => {
    setDomainVerifyInfo(null);
    setDomainMessage(null);
    setDomainError(null);
    setDomainInput(selectedPlatform?.domain ?? '');
  }, [selectedId, selectedPlatform?.domain]);

  // Fetch template disclaimer saat Platform aktif berubah
  useEffect(() => {
    if (!selectedPlatform) {
      setDisclaimerTemplates([]);
      return;
    }
    let cancelled = false;
    apiClient<DisclaimerTemplate[]>(`/platforms/${selectedPlatform.id}/disclaimer-templates`)
      .then((data) => {
        if (!cancelled) setDisclaimerTemplates(data ?? []);
      })
      .catch(() => {
        // Gagal diam-diam — template disclaimer bukan kritikal
      });
    return () => {
      cancelled = true;
    };
  }, [selectedPlatform?.id]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'nama' && !slugTouched) {
        next.slug = slugify(value as string);
      }
      return next;
    });
  }

  function updateColorField(key: keyof PlatformColors, value: string) {
    setForm((prev) => ({ ...prev, colors: { ...prev.colors, [key]: value } }));
  }

  function updateAdSlot(key: 'homepage' | 'bookDetail' | 'chapterReader', value: Partial<PlatformAdSlots['homepage']>) {
    setForm((prev) => ({ ...prev, adSlots: { ...prev.adSlots, [key]: { ...prev.adSlots[key], ...value } } }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    setSubmitting(true);
    try {
      const payload: CreatePlatformPayload & Partial<UpdatePlatformPayload> = {
        ...(isCreating ? { ownerOrgId } : {}),
        nama: form.nama.trim(),
        slug: form.slug.trim(),
        tagline: form.tagline.trim() || null,
        motto: form.motto.trim() || null,
        seoSiteTitleSuffix: form.seoSiteTitleSuffix.trim() || null,
        logoUrl: form.logoUrl.trim() || undefined,
        faviconUrl: form.faviconUrl.trim() || undefined,
        notificationSoundUrl: form.notificationSoundUrl.trim() || undefined,
        colors: form.colors,
        lockStudio: form.lockStudio,
        studioEditMode: form.studioEditMode,
        rendererKey: form.rendererKey.trim() || 'reader',
        maxFreeChapters: Math.max(0, Number(form.maxFreeChapters) || 0),
        allowManualFreeChapter: form.allowManualFreeChapter,
        showBookStatus: form.showBookStatus,
        enableDisclaimer: form.enableDisclaimer,
        maxTagsPerBook: Math.max(0, Number(form.maxTagsPerBook) || 0),
        enableRating: form.enableRating,
        ratingMode: form.ratingMode,
        enableLike: form.enableLike,
        enableComment: form.enableComment,
        enableShare: form.enableShare,
        blockContentCopy: form.blockContentCopy,
        enableChapterImage: form.enableChapterImage,
        enableChapterTable: form.enableChapterTable,
        enableChapterLink: form.enableChapterLink,
        enableChapterStructure: form.enableChapterStructure,
        enableChapterAttachment: form.enableChapterAttachment,
        enableInteractiveBlock: form.enableInteractiveBlock,
        enableChapterVideo: form.enableChapterVideo,
        chapterTemplate: form.chapterTemplate
          .map((item) => ({ title: item.title.trim(), hint: item.hint.trim() }))
          .filter((item) => item.title),
        copyAttributionEnabled: form.copyAttributionEnabled,
        copyAttributionMaxChars: Math.min(2000, Math.max(20, Math.round(Number(form.copyAttributionMaxChars)) || 200)),
        chapterPreviewMaxChars: Math.min(2000, Math.max(100, Math.round(Number(form.chapterPreviewMaxChars)) || 400)),
        seoDefaultH1: form.seoDefaultH1.trim() || undefined,
        seoDefaultTitle: form.seoDefaultTitle.trim() || undefined,
        seoDefaultDescription: form.seoDefaultDescription.trim() || undefined,
        seoDefaultOgTitle: form.seoDefaultOgTitle.trim() || undefined,
        seoDefaultOgDescription: form.seoDefaultOgDescription.trim() || undefined,
        seoDefaultOgType: form.seoDefaultOgType,
        seoPrefix: form.seoPrefix.trim() || undefined,
        seoSuffix: form.seoSuffix.trim() || undefined,
        aboutContent: form.aboutContent.trim() || null,
        termsAndConditions: form.termsAndConditions.trim(),
        privacyPolicy: form.privacyPolicy.trim(),
        contactPhone: form.contactPhone.trim() || null,
        contactWhatsapp: form.contactWhatsapp.trim() || null,
        contactEmail: form.contactEmail.trim() || null,
        readingTypography: clampReadingTypography(form.readingTypography),
        adSlots: form.adSlots,
        adsensePublisherId: form.adsensePublisherId.trim() || null,
        // Cuma relevan saat edit (Platform belum punya id saat create) —
        // dikirim null kalau dikosongkan supaya bisa "dihapus" dari form ini.
        ...(!isCreating
          ? {
              searchConsoleVerificationFilename: form.searchConsoleVerificationFilename.trim() || null,
              searchConsoleVerificationContent: form.searchConsoleVerificationContent.trim() || null,
              androidPackageName: form.androidPackageName.trim() || null,
              playStoreUrl: form.playStoreUrl.trim() || null,
              loginBackgroundUrl: form.loginBackgroundUrl.trim() || null,
              androidSha256CertFingerprints: form.androidSha256CertFingerprints
                .split(/[\n,]+/)
                .map((value) => value.trim())
                .filter(Boolean),
            }
          : {}),
      };

      if (isCreating) {
        if (!ownerOrgId) {
          toast.error('Pilih atau buat organisasi pemilik Platform terlebih dahulu.');
          return;
        }
        const created = await apiClient<Platform>('/platforms', { method: 'POST', body: JSON.stringify(payload) });
        toast.success(`Platform "${created.nama}" berhasil dibuat.`);

        // Jadikan Platform baru ini aktif SEBELUM router.replace — refresh()
        // baca localStorage lalu cocokkan ke daftar Platform hasil fetch
        // terbaru (yang sudah termasuk Platform ini). Harus di-await dulu
        // supaya `activePlatform` sudah ter-update ke Platform baru sebelum
        // halaman re-render setelah navigasi (kalau refresh() ditaruh di
        // bawah router.replace, form akan tampil data Platform lama
        // sesaat sebelum refresh selesai).
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(ACTIVE_PLATFORM_STORAGE_KEY, created.id);
        }
        await refresh();
        router.replace('/dashboard/platform-settings');
      } else if (selectedPlatform) {
        const updatePayload = section
          ? selectUpdatePayload(payload, SECTION_UPDATE_FIELDS[section])
          : payload;
        const updated = await apiClient<Platform>(`/platforms/${selectedPlatform.id}`, { method: 'PATCH', body: JSON.stringify(updatePayload) });
        const savedForm = platformToForm(updated);
        setForm(savedForm);
        setSavedFormState({ platformId: updated.id, form: savedForm });
        toast.success(`Platform "${updated.nama}" berhasil disimpan.`);
      }

      await refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.status === 403 ? 'Pilih organisasi yang Anda miliki sebagai Owner untuk membuat Platform.' : err.message);
      } else {
        toast.error(err instanceof Error ? err.message : 'Gagal menyimpan Platform.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveDomain() {
    if (!selectedPlatform || !domainInput.trim()) return;
    setSubmitting(true);
    try {
      await apiClient<Platform>(`/platforms/${selectedPlatform.id}`, { method: 'PATCH', body: JSON.stringify({ domain: domainInput.trim() }) });
      await refresh();
      // `savedDomain` (dari selectedPlatform.domain) baru ter-update setelah
      // refresh() selesai me-refetch — useEffect auto-verify di bawah akan
      // langsung jalan begitu itu terjadi.
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menyimpan domain.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyDomain() {
    if (!selectedPlatform) return;
    setVerifyingDomain(true);
    setDomainError(null);
    setDomainMessage(null);
    try {
      const info = await apiClient<DomainVerificationResponse>(`/platforms/${selectedPlatform.id}/domain/verify`, { method: 'POST' });
      setDomainVerifyInfo(info);
    } catch (err) {
      setDomainError(err instanceof ApiError ? err.message : 'Gagal memulai verifikasi domain.');
    } finally {
      setVerifyingDomain(false);
    }
  }

  async function handleCheckDomain() {
    if (!selectedPlatform) return;
    setCheckingDomain(true);
    setDomainError(null);
    setDomainMessage(null);
    try {
      await apiClient(`/platforms/${selectedPlatform.id}/domain/check`, { method: 'POST' });
      setDomainMessage('Domain berhasil diverifikasi.');
      await refresh();
    } catch (err) {
      setDomainError(err instanceof ApiError ? err.message : 'Gagal memeriksa status verifikasi.');
    } finally {
      setCheckingDomain(false);
    }
  }

  async function handleRemoveDomain() {
    if (!selectedPlatform) return;
    if (!window.confirm('Hapus domain kustom Platform ini? Verifikasi yang sudah ada juga akan direset.')) {
      return;
    }
    setRemovingDomain(true);
    setDomainError(null);
    setDomainMessage(null);
    try {
      await apiClient(`/platforms/${selectedPlatform.id}/domain`, { method: 'DELETE' });
      setDomainVerifyInfo(null);
      setDomainInput('');
      await refresh();
      toast.success('Domain kustom berhasil dihapus.');
    } catch (err) {
      setDomainError(err instanceof ApiError ? err.message : 'Gagal menghapus domain.');
    } finally {
      setRemovingDomain(false);
    }
  }

  async function fetchDisclaimerTemplates() {
    if (!selectedPlatform) return;
    const data = await apiClient<DisclaimerTemplate[]>(`/platforms/${selectedPlatform.id}/disclaimer-templates`);
    setDisclaimerTemplates(data ?? []);
  }

  async function handleCreateDisclaimerTemplate() {
    if (!selectedPlatform) return;
    setTemplateSubmitting(true);
    try {
      const payload: CreateDisclaimerTemplatePayload = { nama: templateForm.nama.trim(), content: templateForm.content.trim(), isActive: templateForm.isActive, isDefault: templateForm.isDefault };
      await apiClient<DisclaimerTemplate>(`/platforms/${selectedPlatform.id}/disclaimer-templates`, { method: 'POST', body: JSON.stringify(payload) });
      setTemplateForm({ nama: '', content: '', isActive: true, isDefault: false });
      setEditingTemplateId(null);
      await fetchDisclaimerTemplates();
      toast.success('Template disclaimer berhasil dibuat.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Gagal membuat template disclaimer.');
    } finally {
      setTemplateSubmitting(false);
    }
  }

  async function handleUpdateDisclaimerTemplate() {
    if (!selectedPlatform || !editingTemplateId) return;
    setTemplateSubmitting(true);
    try {
      const payload: UpdateDisclaimerTemplatePayload = { nama: templateForm.nama.trim(), content: templateForm.content.trim(), isActive: templateForm.isActive, isDefault: templateForm.isDefault };
      await apiClient<DisclaimerTemplate>(`/platforms/${selectedPlatform.id}/disclaimer-templates/${editingTemplateId}`, { method: 'PATCH', body: JSON.stringify(payload) });
      setTemplateForm({ nama: '', content: '', isActive: true, isDefault: false });
      setEditingTemplateId(null);
      await fetchDisclaimerTemplates();
      toast.success('Template disclaimer berhasil diperbarui.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Gagal memperbarui template disclaimer.');
    } finally {
      setTemplateSubmitting(false);
    }
  }

  async function handleDeleteDisclaimerTemplate(id: string) {
    if (!selectedPlatform) return;
    if (!window.confirm('Hapus template disclaimer ini? Book yang memilih template ini akan tidak menampilkan disclaimer.')) return;
    try {
      await apiClient<DeletedResponse>(`/platforms/${selectedPlatform.id}/disclaimer-templates/${id}`, { method: 'DELETE' });
      await fetchDisclaimerTemplates();
      toast.success('Template disclaimer berhasil dihapus.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menghapus template disclaimer.');
    }
  }

  function startEditTemplate(template: DisclaimerTemplate) {
    setEditingTemplateId(template.id);
    setTemplateForm({ nama: template.nama, content: template.content, isActive: template.isActive, isDefault: template.isDefault ?? false });
  }

  function cancelEditTemplate() {
    setEditingTemplateId(null);
    setTemplateForm({ nama: '', content: '', isActive: true, isDefault: false });
  }

  // Auto-tampilkan record DNS begitu domain tersimpan & belum terverifikasi
  // — pola sama Vercel (langsung tampil record begitu domain ditambahkan,
  // bukan nunggu user klik tombol "Verify" dulu). Idempotent di sisi backend
  // (reuse token lama), jadi aman dipanggil ulang tiap kali efek ini jalan.
  useEffect(() => {
    if (!savedDomain || !selectedPlatform || selectedPlatform.domainVerifiedAt) return;
    if (domainVerifyInfo || verifyingDomain) return;
    void handleVerifyDomain();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedDomain, selectedPlatform, domainVerifyInfo, verifyingDomain]);

  async function handleCopy(field: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 1500);
    } catch {
      // Clipboard API bisa gagal (context tidak secure/permission ditolak) —
      // non-kritikal, user masih bisa select-and-copy manual dari tabel.
    }
  }

  if (loading || !selectedPlatform) {
    return <LoadingSpinner label={loading ? 'Memuat data Platform…' : 'Membuka wizard pembuatan Platform…'} />;
  }

  if (!section) return <LoadingSpinner label="Membuka pengaturan Platform…" />;

  const sectionConfig = PLATFORM_SETTINGS_NAV_ITEMS.find((item) => item.section === section);
  const sectionLabel = sectionConfig?.label ?? 'Platform Settings';
  const sectionDescription = SECTION_DESCRIPTIONS[section];
  if (sectionConfig && 'ownerOnly' in sectionConfig && sectionConfig.ownerOnly && !isOwner) {
    return <EmptyState title="Pengaturan khusus Owner" description="Hanya Owner Platform yang dapat mengakses pengaturan ini." />;
  }
  // Section ini punya form/aksi sendiri, bukan bagian dari form Platform.
  const isPlatformFormSection = !STANDALONE_SECTIONS.includes(section);
  const sectionCanSave = SECTION_UPDATE_FIELDS[section].length > 0;
  const showSection = (sectionName: PlatformSettingsSection) => section === sectionName;

  return (
    <div>
      <div className="sticky top-0 z-20 -mx-4 -mt-4 border-b border-border bg-background/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <PageHeader
          title={sectionLabel}
          description={sectionDescription}
          actions={
            <>
              {isPlatformFormSection && (
                <StatusBadge
                  label={isUploadingAsset ? 'Upload berlangsung' : formIsDirty ? 'Draft belum disimpan' : 'Form tersimpan'}
                  tone={isUploadingAsset || formIsDirty ? 'warning' : 'success'}
                />
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="outline" className="gap-2">
                    Pengaturan
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="max-h-[min(70vh,32rem)] w-72 overflow-y-auto">
                  <DropdownMenuLabel>Platform Settings</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {PLATFORM_SETTINGS_NAV_GROUPS.map((group, groupIndex) => {
                    const items = group.items.filter((item) => !('ownerOnly' in item) || !item.ownerOnly || isOwner);
                    if (items.length === 0) return null;
                    return (
                      <Fragment key={group.id}>
                        {groupIndex > 0 && <DropdownMenuSeparator />}
                        <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
                        {items.map((item) => {
                          const Icon = item.icon;
                          return (
                            <DropdownMenuItem key={item.section} asChild>
                              <Link href={`/dashboard/platform-settings/${item.section}`} aria-current={section === item.section ? 'page' : undefined}>
                                <Icon className="h-4 w-4" aria-hidden="true" />
                                {item.label}
                              </Link>
                            </DropdownMenuItem>
                          );
                        })}
                      </Fragment>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
              {isPlatformFormSection && sectionCanSave && (
                <Button type="submit" form="platform-settings-form" disabled={submitting || isUploadingAsset}>
                  <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Menyimpan…' : 'Simpan'}
                </Button>
              )}
            </>
          }
        />
      </div>
      {isPlatformFormSection && (
      <Card>
        <CardHeader>
          <CardTitle>{`Edit Platform — ${form.nama || '...'}`}</CardTitle>
          <CardDescription>{sectionDescription} Perubahan baru diterapkan setelah disimpan.</CardDescription>
          <p className="text-xs text-muted-foreground">Kolom bertanda * wajib diisi; kolom lain bersifat opsional.</p>
        </CardHeader>
        <CardContent>
          <form id="platform-settings-form" onSubmit={handleSubmit} className="space-y-4">
            {showSection('identity') && (
            <section aria-labelledby="platform-identity-heading" className="space-y-4 rounded-xl border bg-background/50 p-4 sm:p-5">
              <div>
                <h2 id="platform-identity-heading" className="font-semibold">Identitas & aset brand</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Informasi yang membantu pembaca mengenali Platform. Upload aset langsung ke storage, tetapi URL-nya baru diterapkan ke Platform setelah disimpan.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="nama">Nama Platform *</Label>
                  <Input id="nama" value={form.nama} onChange={(e) => updateField('nama', e.target.value)} placeholder="Nama Platform" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="slug">Slug *</Label>
                  <Input
                    id="slug"
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      updateField('slug', slugify(e.target.value));
                    }}
                    placeholder="slug-platform"
                    required
                  />
                  {!isCreating && (
                    <p className="text-xs text-amber-700 dark:text-amber-300">Mengubah slug langsung mengubah subdomain publik Platform ini — link/bookmark lama ke subdomain sebelumnya akan berhenti berfungsi.</p>
                  )}
                </div>
                <ImageUpload
                  id="logoUrl"
                  label="Logo Platform"
                  folder="platforms"
                  value={form.logoUrl}
                  onChange={(url) => updateField('logoUrl', url)}
                  disabled={submitting}
                  onUploadingChange={setLogoUploading}
                  previewWidth={144}
                  previewHeight={64}
                />
                <ImageUpload
                  id="faviconUrl"
                  label="Favicon"
                  folder="platforms"
                  value={form.faviconUrl}
                  onChange={(url) => updateField('faviconUrl', url)}
                  disabled={submitting}
                  onUploadingChange={setFaviconUploading}
                  previewWidth={64}
                  previewHeight={64}
                />
                <AudioUpload
                  id="notificationSoundUrl"
                  label="Suara Notifikasi"
                  folder="platforms"
                  value={form.notificationSoundUrl}
                  onChange={(url) => updateField('notificationSoundUrl', url)}
                  disabled={submitting}
                  onUploadingChange={setNotificationSoundUploading}
                />
                {!isCreating && (
                  <div className="space-y-1.5">
                    <ImageUpload
                      id="loginBackgroundUrl"
                      label="Background Halaman Login"
                      folder="platforms"
                      value={form.loginBackgroundUrl}
                      onChange={(url) => updateField('loginBackgroundUrl', url)}
                      disabled={submitting}
                      onUploadingChange={setLoginBackgroundUploading}
                      previewWidth={192}
                      previewHeight={108}
                    />
                    <p className="text-xs text-muted-foreground">
                      Ditampilkan pada login.bagdja.com saat pembaca masuk dari Platform ini. Gunakan gambar landscape; kosongkan untuk background default Bookpedia.
                    </p>
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="rendererKey">Renderer Key</Label>
                  <Input id="rendererKey" value={form.rendererKey} onChange={(e) => updateField('rendererKey', e.target.value)} placeholder="reader" />
                  <p className="text-xs text-muted-foreground">
                    Renderer yang tersedia saat ini adalah &ldquo;reader&rdquo;.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tagline">Tagline</Label>
                  <Input id="tagline" value={form.tagline} onChange={(e) => updateField('tagline', e.target.value)} placeholder="Tagline untuk pembaca" maxLength={255} />
                  <p className="text-xs text-muted-foreground">Tampil di bawah nama atau logo pada renderer publik.</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="motto">Moto</Label>
                  <Input id="motto" value={form.motto} onChange={(e) => updateField('motto', e.target.value)} placeholder="Moto Platform" maxLength={255} />
                  <p className="text-xs text-muted-foreground">Tampil bersama tagline pada renderer publik.</p>
                </div>
              </div>
            </section>
            )}

            {showSection('studio') && (
            <div className="space-y-3 border-t pt-4">
              <div>
                <Label>Studio Settings</Label>
                <p className="text-xs text-muted-foreground">Atur cara editor Chapter menyimpan perubahan untuk semua penulis di Platform ini.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="studioEditMode">Mode Penyimpanan Editor</Label>
                <select
                  id="studioEditMode"
                  value={form.studioEditMode}
                  onChange={(e) => updateField('studioEditMode', e.target.value as StudioEditMode)}
                  className="flex h-9 w-full max-w-md rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                >
                  <option value="auto">Auto save (simpan otomatis setelah berhenti mengetik)</option>
                  <option value="both">Auto save + tombol Simpan</option>
                  <option value="manual">Manual (klik Edit lalu Simpan)</option>
                </select>
                <p className="text-xs text-muted-foreground">Mode Manual membuka Chapter dalam keadaan baca saja. Penulis harus klik Edit dan Simpan untuk menyimpan perubahan. Mode Auto save + tombol Simpan tetap menyimpan otomatis, dan penulis juga bisa klik Simpan kapan saja untuk menyimpan saat itu juga.</p>
              </div>
            </div>
            )}

            {showSection('reader-colors') && (
            <section aria-labelledby="reader-colors-heading" className="space-y-4 rounded-xl border bg-background/50 p-4 sm:p-5">
              <div>
                <h2 id="reader-colors-heading" className="font-semibold">Warna & tampilan reader</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Skema warna reader Platform ini. Warna umum dipakai di mana-mana; warna per bagian (header, kartu buku, footer, tombol, status, area baca) opsional untuk menimpanya.
                </p>
              </div>
              <PlatformColorSettings
                colors={form.colors}
                onChange={updateColorField}
                brandName={form.nama}
                tagline={form.tagline}
                motto={form.motto}
                logoUrl={form.logoUrl}
                faviconUrl={form.faviconUrl}
              />
            </section>
            )}

            {showSection('adsense') && (
            <div className="space-y-2 border-t pt-4">
              <Label htmlFor="adsensePublisherId">Google AdSense Publisher ID</Label>
              <Input
                id="adsensePublisherId"
                value={form.adsensePublisherId}
                onChange={(event) => updateField('adsensePublisherId', event.target.value)}
                placeholder="ca-pub-2126630801090914"
                maxLength={32}
                className="max-w-md font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Dirender sebagai meta tag verifikasi AdSense di &lt;head&gt; dan otomatis membuat file <code>/ads.txt</code> untuk domain Platform ini. Isi ID publisher (format <code>ca-pub-…</code>),
                bukan seluruh tag HTML.
              </p>
            </div>
            )}

            {showSection('author-access') && (
            <div className="flex items-start gap-2 border-t pt-4">
              <input type="checkbox" id="lockStudio" checked={form.lockStudio} onChange={(e) => updateField('lockStudio', e.target.checked)} className="mt-1" />
              <div>
                <Label htmlFor="lockStudio">Kunci Pendaftaran Penulis</Label>
                <p className="text-xs text-muted-foreground">
                  Kalau aktif, POST /libraries ditutup untuk Platform ini — TANPA pengecualian. Satu-satunya jalur saat terkunci adalah insert manual ke DB oleh tim Bagdja.
                </p>
              </div>
            </div>
            )}

            {showSection('reader-rules') && (
            <div className="space-y-1.5 border-t pt-4">
              <Label htmlFor="maxFreeChapters">Maximum Free Chapter</Label>
              <Input id="maxFreeChapters" type="number" min={0} value={form.maxFreeChapters} onChange={(e) => updateField('maxFreeChapters', e.target.value)} className="max-w-[160px]" />
              <p className="text-xs text-muted-foreground">
                Jumlah Chapter pertama tiap Book (di Platform ini) yang bisa dibaca TANPA login — untuk SEO & memberi calon pembaca &ldquo;coba baca&rdquo; sebelum daftar.{' '}
                <strong>Isi 0 = SEMUA Chapter gratis</strong> (bukan &ldquo;nol Chapter gratis&rdquo;). Penulis bisa override nilai ini per-Book (harus 0 atau lebih besar dari nilai di sini).
              </p>

              <div className="flex items-start gap-2 pt-3">
                <input
                  type="checkbox"
                  id="allowManualFreeChapter"
                  checked={form.allowManualFreeChapter}
                  onChange={(e) => updateField('allowManualFreeChapter', e.target.checked)}
                  className="mt-1"
                />
                <div>
                  <Label htmlFor="allowManualFreeChapter">Penulis boleh menggratiskan chapter tertentu</Label>
                  <p className="text-xs text-muted-foreground">
                    Penulis bisa menandai chapter mana pun di luar batas di atas sebagai gratis, misalnya sebagai cuplikan
                    untuk chapter berbayar sesudahnya. Kalau dinonaktifkan, status gratis dihitung{' '}
                    <strong>hanya dari Maximum Free Chapter</strong>. Tanda yang sudah dibuat penulis diabaikan tapi tidak
                    dihapus, jadi pilihan mereka kembali berlaku saat diaktifkan lagi.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 pt-3">
                <input type="checkbox" id="showBookStatus" checked={form.showBookStatus} onChange={(e) => updateField('showBookStatus', e.target.checked)} className="mt-1" />
                <div>
                  <Label htmlFor="showBookStatus">Tampilkan Status Cerita</Label>
                  <p className="text-xs text-muted-foreground">
                    Tampilkan badge status (Draft/Berlanjut/Tamat) di katalog, profil Library, dan detail Book yang dilihat pembaca. Nonaktifkan kalau tidak ingin status ini terlihat publik — penulis
                    di Studio tetap bisa melihat & mengubah status seperti biasa.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 pt-3">
                <input type="checkbox" id="enableDisclaimer" checked={form.enableDisclaimer} onChange={(e) => updateField('enableDisclaimer', e.target.checked)} className="mt-1" />
                <div>
                  <Label htmlFor="enableDisclaimer">Tampilkan Disclaimer</Label>
                  <p className="text-xs text-muted-foreground">
                    Tampilkan atau sembunyikan disclaimer di halaman detail Book publik pada Platform ini. Template disclaimer yang sudah dipilih tetap tersimpan dan akan tampil kembali saat fitur
                    diaktifkan.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 pt-3">
                <Label htmlFor="maxTagsPerBook">Maximum Tag per Book</Label>
                <Input id="maxTagsPerBook" type="number" min={0} value={form.maxTagsPerBook} onChange={(e) => updateField('maxTagsPerBook', e.target.value)} className="max-w-[160px]" />
                <p className="text-xs text-muted-foreground">
                  batas jumlah Tag bebas yang boleh dilekatkan penulis ke satu Book (autocomplete Tag dari yang sudah pernah dipakai penulis lain di Platform ini).
                </p>
              </div>

              <div className="space-y-3 pt-3">
                <div className="flex items-start gap-2">
                  <input type="checkbox" id="enableRating" checked={form.enableRating} onChange={(e) => updateField('enableRating', e.target.checked)} className="mt-1" />
                  <div>
                    <Label htmlFor="enableRating">Aktifkan Rating</Label>
                    <p className="text-xs text-muted-foreground">
                      Izinkan pembaca yang login memberi rating 1-5 bintang. Nonaktifkan untuk sembunyikan seluruh tampilan rating dari halaman publik — data lama tetap tersimpan, muncul lagi begitu
                      dinyalakan ulang.
                    </p>
                  </div>
                </div>

                {form.enableRating && (
                  <div className="space-y-1.5 pl-6">
                    <Label htmlFor="ratingMode">Mode Rating</Label>
                    <select
                      id="ratingMode"
                      value={form.ratingMode}
                      onChange={(e) => updateField('ratingMode', e.target.value as RatingMode)}
                      className="flex h-9 w-full max-w-[240px] rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                    >
                      <option value="book">Per Book (satu rating untuk keseluruhan cerita)</option>
                      <option value="chapter">Per Chapter (tiap Chapter dirating terpisah)</option>
                    </select>
                    <p className="text-xs text-muted-foreground">
                      <strong>Per Book</strong>: pembaca kasih satu rating untuk keseluruhan Book. <strong>Per Chapter</strong>: pembaca kasih rating tiap Chapter yang dibaca — lebih akuntabel karena
                      kualitas naskah bisa berubah di chapter-chapter berikutnya. Di kedua mode, halaman detail Book tetap menampilkan satu angka rating gabungan. Mengganti mode TIDAK menghapus data
                      rating mode sebelumnya (tetap tersimpan, berhenti menerima rating baru sampai mode diganti balik).
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-3">
                <p className="text-xs font-medium text-muted-foreground">Engagement Bar (Fase 8) — tombol di halaman baca Chapter, gaya TikTok/Shorts.</p>

                <div className="flex items-start gap-2">
                  <input type="checkbox" id="enableLike" checked={form.enableLike} onChange={(e) => updateField('enableLike', e.target.checked)} className="mt-1" />
                  <div>
                    <Label htmlFor="enableLike">Aktifkan Like</Label>
                    <p className="text-xs text-muted-foreground">Tombol Like (sekali-tap, terpisah dari Rating bintang di atas) di halaman baca Chapter. Wajib login untuk like.</p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <input type="checkbox" id="enableComment" checked={form.enableComment} onChange={(e) => updateField('enableComment', e.target.checked)} className="mt-1" />
                  <div>
                    <Label htmlFor="enableComment">Aktifkan Comment</Label>
                    <p className="text-xs text-muted-foreground">
                      Tombol Comment di halaman baca Chapter. Fase 8 ini masih tampilan mock (belum terhubung percakapan sungguhan) sambil menunggu Bagdja Chat Service selesai.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <input type="checkbox" id="enableShare" checked={form.enableShare} onChange={(e) => updateField('enableShare', e.target.checked)} className="mt-1" />
                  <div className="flex-1 space-y-2">
                    <div>
                      <Label htmlFor="enableShare">Aktifkan Share</Label>
                      <p className="text-xs text-muted-foreground">
                        Tombol Share di halaman baca Chapter. Yang dibagikan adalah halaman preview (/book/&#123;slug&#125;/chapter/&#123;n&#125;/preview): paragraf pertama Chapter + tombol login
                        untuk lanjut membaca — terbaca mesin pencari &amp; kartu sosmed.
                      </p>
                    </div>
                    <div className="max-w-xs space-y-1.5">
                      <Label htmlFor="chapterPreviewMaxChars">Panjang preview share (karakter)</Label>
                      <Input
                        id="chapterPreviewMaxChars"
                        type="number"
                        min={100}
                        max={2000}
                        value={form.chapterPreviewMaxChars}
                        onChange={(e) => updateField('chapterPreviewMaxChars', e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">100–2000 karakter dari paragraf pertama (dipotong di batas kata). Default 400.</p>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  Kalau Like, Comment, dan Share ketiganya dinonaktifkan, seluruh bar disembunyikan total di halaman baca (tidak ada elemen lain yang dipertahankan sendirian).
                </p>
              </div>
            </div>
            )}

            {showSection('chapter-content') && (
            <div className="space-y-3 border-t pt-4">
              <div>
                <Label>Konten Chapter</Label>
                <p className="text-xs text-muted-foreground">
                  Semua nonaktif secara default. Bila sebuah fitur dimatikan setelah terlanjur dipakai, isi yang sudah ada tetap tampil untuk pembaca, tetapi penulis hanya bisa menghapusnya — tidak bisa mengubah atau menambah yang baru.
                </p>
              </div>

              {CHAPTER_CONTENT_FEATURES.map((feature) => (
                <div key={feature.key} className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    id={feature.key}
                    checked={form[feature.key]}
                    onChange={(e) => updateField(feature.key, e.target.checked)}
                    className="mt-1"
                  />
                  <div>
                    <Label htmlFor={feature.key}>{feature.label}</Label>
                    <p className="text-xs text-muted-foreground">{feature.description}</p>
                  </div>
                </div>
              ))}

              {form.enableChapterStructure && (
                <div className="space-y-2 border-t pt-4">
                  <div>
                    <Label>Template anatomi bab</Label>
                    <p className="text-xs text-muted-foreground">
                      Penulis bisa menyisipkan template ini dari editor Chapter: setiap bagian menjadi judul (H2) beserta petunjuknya. Judul bagian juga menjadi navigasi untuk pembaca.
                    </p>
                  </div>
                  <ChapterTemplateEditor value={form.chapterTemplate} onChange={(value) => updateField('chapterTemplate', value)} disabled={submitting} />
                </div>
              )}
            </div>
            )}

            {showSection('content-protection') && (
            <div className="space-y-3 border-t pt-4">
              <div>
                <Label>Perlindungan konten</Label>
                <p className="text-xs text-muted-foreground">
                  Berlaku di isi Chapter pada halaman baca. Ini penghalang ringan untuk pembaca biasa — screenshot, view source, atau scraper tetap tidak bisa dicegah sepenuhnya. Seleksi teks tetap
                  aktif supaya fitur highlight berjalan.
                </p>
              </div>

              <div className="flex items-start gap-2">
                <input type="checkbox" id="blockContentCopy" checked={form.blockContentCopy} onChange={(e) => updateField('blockContentCopy', e.target.checked)} className="mt-1" />
                <div>
                  <Label htmlFor="blockContentCopy">Blok klik kanan &amp; salin</Label>
                  <p className="text-xs text-muted-foreground">
                    Menu klik kanan dan aksi salin/potong (Ctrl/Cmd+C, menu Salin) di isi Chapter tidak menghasilkan apa pun. Bila aktif, atribusi di bawah tidak dipakai.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  id="copyAttributionEnabled"
                  checked={form.copyAttributionEnabled}
                  disabled={form.blockContentCopy}
                  onChange={(e) => updateField('copyAttributionEnabled', e.target.checked)}
                  className="mt-1"
                />
                <div className="flex-1 space-y-2">
                  <div>
                    <Label htmlFor="copyAttributionEnabled">Atribusi saat menyalin</Label>
                    <p className="text-xs text-muted-foreground">
                      Teks yang disalin hanya berupa potongan, ditambah &ldquo;Baca selengkapnya&rdquo; dan tautan ke Chapter — kutipan yang beredar jadi promosi.
                    </p>
                  </div>
                  {form.copyAttributionEnabled && !form.blockContentCopy && (
                    <div className="max-w-xs space-y-1.5">
                      <Label htmlFor="copyAttributionMaxChars">Maksimal karakter yang tersalin</Label>
                      <Input
                        id="copyAttributionMaxChars"
                        type="number"
                        min={20}
                        max={2000}
                        value={form.copyAttributionMaxChars}
                        onChange={(e) => updateField('copyAttributionMaxChars', e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">20–2000 karakter. Default 200.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            )}

            {showSection('seo') && (
            <div className="space-y-3 border-t pt-4">
              <div>
                <Label>Default SEO</Label>
                <p className="text-xs text-muted-foreground">
                  Template default untuk halaman publik. Token: {'{{title}}'}, {'{{platform}}'}, {'{{library}}'}, {'{{author}}'}, {'{{bookType}}'}, {'{{prefix}}'}, {'{{suffix}}'}.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="seoSiteTitleSuffix">Akhiran judul situs (SEO)</Label>
                  <Input
                    id="seoSiteTitleSuffix"
                    value={form.seoSiteTitleSuffix}
                    onChange={(e) => updateField('seoSiteTitleSuffix', e.target.value)}
                    placeholder="Baca & Tulis Cerita"
                    maxLength={255}
                  />
                  <p className="text-xs text-muted-foreground">
                    Ditampilkan setelah nama Platform pada judul tab beranda. Kosongkan jika tidak ingin menampilkan akhiran.
                  </p>
                </div>
                <SeoTemplateField id="seoDefaultH1" label="Default H1" value={form.seoDefaultH1} onChange={(value) => updateField('seoDefaultH1', value)} placeholder="{{title}}" />
                <SeoTemplateField
                  id="seoDefaultTitle"
                  label="Default Title"
                  value={form.seoDefaultTitle}
                  onChange={(value) => updateField('seoDefaultTitle', value)}
                  placeholder="{{title}} — {{platform}}"
                />
                <div className="sm:col-span-2">
                  <SeoTemplateField
                    id="seoDefaultDescription"
                    label="Default Description"
                    value={form.seoDefaultDescription}
                    onChange={(value) => updateField('seoDefaultDescription', value)}
                    placeholder="Baca {{title}} di {{platform}}."
                    multiline
                  />
                </div>
                <SeoTemplateField
                  id="seoDefaultOgTitle"
                  label="Default OG Title"
                  value={form.seoDefaultOgTitle}
                  onChange={(value) => updateField('seoDefaultOgTitle', value)}
                  placeholder="Kosongkan untuk memakai title"
                />
                <div className="space-y-1.5">
                  <Label htmlFor="seoDefaultOgType">Default OG Type</Label>
                  <select
                    id="seoDefaultOgType"
                    value={form.seoDefaultOgType}
                    onChange={(e) => updateField('seoDefaultOgType', e.target.value as FormState['seoDefaultOgType'])}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                  >
                    <option value="website">website</option>
                    <option value="book">book</option>
                    <option value="profile">profile</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <SeoTemplateField
                    id="seoDefaultOgDescription"
                    label="Default OG Description"
                    value={form.seoDefaultOgDescription}
                    onChange={(value) => updateField('seoDefaultOgDescription', value)}
                    placeholder="Kosongkan untuk memakai description"
                    multiline
                  />
                </div>
                <SeoTemplateField id="seoPrefix" label="Prefix" value={form.seoPrefix} onChange={(value) => updateField('seoPrefix', value)} placeholder="Bagdja" />
                <SeoTemplateField id="seoSuffix" label="Suffix" value={form.seoSuffix} onChange={(value) => updateField('seoSuffix', value)} placeholder="Bookpedia" />
              </div>
            </div>
            )}

            {showSection('legal') && (
            <div className="space-y-3 border-t pt-4">
              <div>
                <Label htmlFor="aboutContent">Tentang Platform</Label>
                <p className="text-xs text-muted-foreground">
                  Konten ini tampil di halaman publik /about khusus Platform ini. Isi dengan informasi yang benar dan dapat diverifikasi. HTML didukung, misalnya &lt;h2&gt;, &lt;p&gt;, &lt;ul&gt;, &lt;li&gt;, &lt;strong&gt;, dan &lt;a&gt;.
                </p>
              </div>
              <TermsAndConditionsEditor value={form.aboutContent} onChange={(value) => updateField('aboutContent', value)} disabled={submitting} toolbarLabel="Format konten Tentang Platform" />
            </div>
            )}

            {showSection('legal') && (
            <div className="space-y-3 border-t pt-4">
              <div>
                <Label htmlFor="termsAndConditions">Terms &amp; Conditions</Label>
                <p className="text-xs text-muted-foreground">
                  Konten ini tampil di halaman publik khusus Platform ini. HTML didukung, misalnya &lt;h2&gt;, &lt;p&gt;, &lt;ul&gt;, &lt;li&gt;, &lt;strong&gt;, dan &lt;a&gt;.
                </p>
              </div>
              <TermsAndConditionsEditor value={form.termsAndConditions} onChange={(value) => updateField('termsAndConditions', value)} disabled={submitting} />
            </div>
            )}

            {showSection('legal') && (
            <div className="space-y-3 border-t pt-4">
              <div>
                <Label htmlFor="privacyPolicy">Kebijakan Privasi</Label>
                <p className="text-xs text-muted-foreground">
                  Tampil di halaman publik /privacy-policy. Wajib untuk Google Play Store — daftarkan URL di bawah pada Play Console (App content &rarr; Privacy policy). HTML didukung seperti Terms
                  &amp; Conditions.
                </p>
                {privacyPolicyUrl && (
                  <div className="mt-2 flex items-center gap-2">
                    <code className="min-w-0 truncate rounded bg-muted px-2 py-1 text-xs">{privacyPolicyUrl}</code>
                    <Button type="button" variant="outline" size="icon-sm" title="Salin URL" aria-label="Salin URL Kebijakan Privasi" onClick={() => handleCopy('privacyPolicyUrl', privacyPolicyUrl)}>
                      {copiedField === 'privacyPolicyUrl' ? <Check /> : <Copy />}
                    </Button>
                  </div>
                )}
              </div>
              <TermsAndConditionsEditor value={form.privacyPolicy} onChange={(value) => updateField('privacyPolicy', value)} disabled={submitting} toolbarLabel="Format konten Kebijakan Privasi" />
            </div>
            )}

            {showSection('legal') && (
            <div className="space-y-3 border-t pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Template Disclaimer</Label>
                  <p className="text-xs text-muted-foreground">
                    Template disclaimer yang bisa dipilih penulis saat membuat/mengedit Book. Tampil di halaman detail Book (di bawah sinopsis, di atas tombol aksi) sebagai "sesion disclaimer".
                    Template yang ditandai default akan tampil otomatis kalau Book tidak memilih template sendiri.
                  </p>
                </div>
                {!editingTemplateId && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingTemplateId('new');
                      setTemplateForm({ nama: '', content: '', isActive: true, isDefault: false });
                    }}
                    disabled={submitting || templateSubmitting}
                  >
                    + Tambah Template
                  </Button>
                )}
              </div>

              {editingTemplateId === 'new' || editingTemplateId !== null ? (
                <div className="space-y-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="dt-nama">Nama Template *</Label>
                    <Input
                      id="dt-nama"
                      value={templateForm.nama}
                      onChange={(e) => setTemplateForm((prev) => ({ ...prev, nama: e.target.value }))}
                      placeholder="mis. Disclaimer Cerita Dewasa"
                      disabled={submitting || templateSubmitting}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="dt-content">Konten Disclaimer *</Label>
                    <Textarea
                      id="dt-content"
                      value={templateForm.content}
                      onChange={(e) => setTemplateForm((prev) => ({ ...prev, content: e.target.value }))}
                      placeholder="Konten disclaimer yang akan ditampilkan di halaman detail Book. HTML didukung."
                      rows={4}
                      disabled={submitting || templateSubmitting}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        id="dt-is-active"
                        checked={templateForm.isActive}
                        onChange={(e) => setTemplateForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                        disabled={submitting || templateSubmitting}
                        className="mt-1"
                      />
                      <div>
                        <Label htmlFor="dt-is-active">Template aktif</Label>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        id="dt-is-default"
                        checked={templateForm.isDefault}
                        onChange={(e) => setTemplateForm((prev) => ({ ...prev, isDefault: e.target.checked }))}
                        disabled={submitting || templateSubmitting}
                        className="mt-1"
                      />
                      <div>
                        <Label htmlFor="dt-is-default">Template default Platform</Label>
                        <p className="text-[10px] text-[var(--reader-muted)]">Hanya satu default per Platform — tampil kalau Book tidak memilih template sendiri.</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" size="sm" onClick={cancelEditTemplate} disabled={submitting || templateSubmitting}>
                      Batal
                    </Button>
                    {editingTemplateId === 'new' ? (
                      <Button type="button" onClick={handleCreateDisclaimerTemplate} disabled={submitting || templateSubmitting || !templateForm.nama || !templateForm.content}>
                        {templateSubmitting ? 'Menyimpan…' : 'Buat Template'}
                      </Button>
                    ) : (
                      <Button type="button" onClick={handleUpdateDisclaimerTemplate} disabled={submitting || templateSubmitting || !templateForm.nama || !templateForm.content}>
                        {templateSubmitting ? 'Menyimpan…' : 'Simpan Perubahan'}
                      </Button>
                    )}
                  </div>
                </div>
              ) : null}

              <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                      <th className="px-3 py-2 font-medium">Nama</th>
                      <th className="px-3 py-2 font-medium">Konten (preview)</th>
                      <th className="px-3 py-2 font-medium text-center">Status</th>
                      <th className="px-3 py-2 font-medium text-right" />
                    </tr>
                  </thead>
                  <tbody>
                    {disclaimerTemplates.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-3 py-4 text-center text-xs text-muted-foreground">
                          Belum ada template disclaimer. Klik &ldquo;+ Tambah Template&rdquo; untuk membuat yang pertama.
                        </td>
                      </tr>
                    ) : (
                      disclaimerTemplates.map((t) => (
                        <tr key={t.id} className="border-b">
                          <td className="px-3 py-2">
                            <span className="font-medium text-[var(--reader-foreground)]">{t.nama}</span>
                            {t.isDefault && (
                              <span className="ml-2 inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                                Default
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-xs text-muted-foreground truncate max-w-[200px]">{t.content}</td>
                          <td className="px-3 py-2 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${t.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}
                            >
                              {t.isActive ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right text-xs">
                            {editingTemplateId === t.id ? (
                              <Button type="button" variant="outline" size="icon-sm" onClick={cancelEditTemplate} disabled={submitting || templateSubmitting}>
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon-sm"
                                  onClick={() => startEditTemplate(t)}
                                  disabled={submitting || templateSubmitting}
                                  aria-label={`Edit template ${t.nama}`}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="icon-sm"
                                  onClick={() => handleDeleteDisclaimerTemplate(t.id)}
                                  disabled={submitting || templateSubmitting}
                                  aria-label={`Hapus template ${t.nama}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            )}

            {showSection('typography') && (
            <div className="space-y-3 border-t pt-4">
              <div>
                <Label>Tipografi bacaan</Label>
                <p className="text-xs text-muted-foreground">Font, ukuran, jarak baris, jarak paragraf, dan indentasi untuk teks yang dibaca di Platform ini.</p>
              </div>
              <ReadingTypographySettings value={form.readingTypography} onChange={(value) => updateField('readingTypography', value)} disabled={submitting} />
            </div>
            )}

            {showSection('ads') && (
            <div className="space-y-4 border-t pt-4">
              <div>
                <Label>Iklan</Label>
                <p className="text-xs text-muted-foreground">
                  Aktifkan posisi iklan dan tempel snippet dari penyedia iklan. Script akan dieksekusi pada browser pengunjung; gunakan hanya kode dari sumber yang Anda percaya.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Input
                  id="ad-border-color"
                  type="color"
                  value={form.adSlots.borderColor}
                  onChange={(event) => setForm((prev) => ({ ...prev, adSlots: { ...prev.adSlots, borderColor: event.target.value } }))}
                  disabled={submitting}
                  className="h-10 w-14 cursor-pointer p-1"
                  aria-label="Warna border iklan"
                />
                <Label htmlFor="ad-border-color">Warna border slot iklan</Label>
                <span className="font-mono text-xs text-muted-foreground">{form.adSlots.borderColor}</span>
              </div>
              {AD_SLOT_FIELDS.map(({ key, label }) => (
                <div key={key} className="space-y-3 rounded-md border p-4">
                  <label htmlFor={`ad-${key}-enabled`} className="flex items-start gap-2 text-sm font-medium">
                    <input
                      id={`ad-${key}-enabled`}
                      type="checkbox"
                      checked={form.adSlots[key].enabled}
                      onChange={(event) => updateAdSlot(key, { enabled: event.target.checked })}
                      disabled={submitting}
                      className="mt-1"
                    />
                    <span>{label}</span>
                  </label>
                  <div className="space-y-1.5">
                    <Label htmlFor={`ad-${key}-script`}>Script iklan</Label>
                    <Textarea
                      id={`ad-${key}-script`}
                      value={form.adSlots[key].script}
                      onChange={(event) => updateAdSlot(key, { script: event.target.value })}
                      placeholder="Tempel snippet HTML atau script iklan di sini"
                      className="min-h-32 font-mono text-xs"
                      maxLength={50000}
                      disabled={submitting}
                    />
                    <p className="text-xs text-muted-foreground">Maksimal 50.000 karakter. Slot yang tidak aktif tidak dimuat di halaman publik.</p>
                  </div>
                </div>
              ))}
            </div>
            )}

            {showSection('contact') && (
            <div className="space-y-3 border-t pt-4">
              <div>
                <Label>Kontak</Label>
                <p className="text-xs text-muted-foreground">Tampil di halaman publik /contact (tautan &ldquo;Kontak&rdquo; di footer). Kolom yang dikosongkan tidak ditampilkan.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="contactPhone">No. telepon</Label>
                  <Input id="contactPhone" type="tel" value={form.contactPhone} onChange={(e) => updateField('contactPhone', e.target.value)} placeholder="+62 21 555 0123" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contactWhatsapp">No. WhatsApp</Label>
                  <Input id="contactWhatsapp" type="tel" value={form.contactWhatsapp} onChange={(e) => updateField('contactWhatsapp', e.target.value)} placeholder="0812 3456 7890" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contactEmail">Email</Label>
                  <Input id="contactEmail" type="email" value={form.contactEmail} onChange={(e) => updateField('contactEmail', e.target.value)} placeholder="halo@novello.id" />
                </div>
              </div>
            </div>
            )}

            {showSection('search-console') && !isCreating && (
              <div className="space-y-3 border-t pt-4">
                <div>
                  <Label>Verifikasi Google Search Console</Label>
                  <p className="text-xs text-muted-foreground">
                    Metode &ldquo;HTML file&rdquo; dari Search Console — paste nama file & isinya persis dari Google. Dibalas otomatis oleh app di domain manapun (subdomain atau custom domain) yang
                    resolve ke Platform ini.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="searchConsoleVerificationFilename">Nama File</Label>
                  <Input
                    id="searchConsoleVerificationFilename"
                    value={form.searchConsoleVerificationFilename}
                    onChange={(e) => updateField('searchConsoleVerificationFilename', e.target.value)}
                    placeholder="google9bbe81680154a078.html"
                    className="font-mono text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="searchConsoleVerificationContent">Isi File</Label>
                  <Textarea
                    id="searchConsoleVerificationContent"
                    value={form.searchConsoleVerificationContent}
                    onChange={(e) => updateField('searchConsoleVerificationContent', e.target.value)}
                    placeholder="google-site-verification: google9bbe81680154a078.html"
                    className="font-mono text-xs"
                    rows={2}
                  />
                </div>
              </div>
            )}

            {showSection('android') && !isCreating && (
              <div className="space-y-3 border-t pt-4">
                <div>
                  <Label>Android App Links (TWA)</Label>
                  <p className="text-xs text-muted-foreground">
                    Dibalas otomatis di <span className="font-mono">/.well-known/assetlinks.json</span> pada domain manapun yang resolve ke Platform ini. Wajib supaya app TWA tampil layar penuh tanpa
                    URL bar. Package name dan SHA-256 dari setiap build sukses di Platform Build terisi otomatis. Yang perlu ditambahkan manual hanya &ldquo;App signing key certificate&rdquo; dari
                    Play Console (Setup &rarr; App signing) setelah app diunggah ke Play Store.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="playStoreUrl">URL Google Play Store</Label>
                    <Input
                      id="playStoreUrl"
                      type="url"
                      value={form.playStoreUrl}
                      onChange={(e) => updateField('playStoreUrl', e.target.value)}
                      placeholder="https://play.google.com/store/apps/details?id=com.bagdja.novello"
                    />
                    <p className="text-xs text-muted-foreground">Jika diisi, link download akan tampil di footer reader app.</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="androidPackageName">Package Name</Label>
                    <Input
                      id="androidPackageName"
                      value={form.androidPackageName}
                      onChange={(e) => updateField('androidPackageName', e.target.value)}
                      placeholder="com.bagdja.novello"
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="androidSha256CertFingerprints">SHA-256 Certificate Fingerprints</Label>
                    <Textarea
                      id="androidSha256CertFingerprints"
                      value={form.androidSha256CertFingerprints}
                      onChange={(e) => updateField('androidSha256CertFingerprints', e.target.value)}
                      placeholder={'AA:BB:CC:...:FF\nsatu fingerprint per baris'}
                      className="font-mono text-xs"
                      rows={3}
                    />
                  </div>
                </div>
              </div>
            )}

            {sectionCanSave && (
            <div className="flex flex-col-reverse justify-between gap-3 border-t pt-4 sm:flex-row sm:items-center">
              <p className="text-xs text-muted-foreground">
                {formIsDirty ? 'Draft perubahan hanya diterapkan setelah disimpan.' : 'Tidak ada perubahan draft.'}
              </p>
              <div className="flex justify-end gap-2">
                {formIsDirty && savedFormState?.platformId === selectedPlatform.id && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting || isUploadingAsset}
                    onClick={() => {
                      setForm(savedFormState.form);
                      setSlugTouched(true);
                    }}
                  >
                    Buang perubahan
                  </Button>
                )}
                <Button type="submit" disabled={submitting || isUploadingAsset}>
                {submitting
                  ? 'Menyimpan…'
                  : isUploadingAsset
                    ? 'Menunggu upload…'
                    : isCreating
                      ? 'Buat Platform'
                      : 'Simpan Perubahan'}
                </Button>
              </div>
            </div>
            )}
          </form>
        </CardContent>
      </Card>
      )}

      {section === 'monetization' && !isCreating && (
        <div className="mt-4">
          <MonetizationSettings />
        </div>
      )}

      {section === 'donations' && !isCreating && (
        <div className="mt-4">
          <DonationSettings />
        </div>
      )}

      {section === 'domain' && !isCreating && selectedPlatform && (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Domain Kustom</CardTitle>
            <CardDescription>
              Opsional. Hubungkan domain milik Anda sendiri ke Platform ini (mis. teknobuku.com), lalu simpan dan verifikasi kepemilikannya lewat DNS. HTTPS/TLS tetap dikonfigurasi melalui penyedia domain Anda.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="domain">Domain</Label>
                <Input id="domain" value={domainInput} onChange={(e) => setDomainInput(e.target.value)} placeholder="teknobuku.com" disabled={Boolean(savedDomain)} />
              </div>
              {!savedDomain && (
                <Button type="button" variant="outline" disabled={!domainInput.trim() || submitting} onClick={handleSaveDomain}>
                  {submitting ? 'Menyimpan…' : 'Simpan & Verifikasi'}
                </Button>
              )}
            </div>

            {savedDomain && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{savedDomain}</span>
                  {selectedPlatform.domainVerifiedAt ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">Terverifikasi</span>
                  ) : (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">Verifikasi Diperlukan</span>
                  )}
                  <div className="ml-auto flex gap-2">
                    <Button type="button" variant="outline" size="sm" disabled={checkingDomain} onClick={handleCheckDomain}>
                      <RefreshCw className={`mr-1 h-4 w-4 ${checkingDomain ? 'animate-spin' : ''}`} />
                      {checkingDomain ? 'Memeriksa…' : 'Refresh'}
                    </Button>
                    <Button type="button" variant="destructive" size="sm" disabled={removingDomain} onClick={handleRemoveDomain}>
                      {removingDomain ? 'Menghapus…' : 'Hapus'}
                    </Button>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground">
                  {selectedPlatform.domainVerifiedAt
                    ? `Terverifikasi sejak ${new Date(selectedPlatform.domainVerifiedAt).toLocaleString('id-ID')}. TLS/HTTPS domain ini tetap tanggung jawab Anda lewat akun Cloudflare sendiri.`
                    : 'Perbarui DNS record di penyedia domain Anda agar sesuai dengan yang tercantum di bawah. Ini memverifikasi kepemilikan domain sekaligus mengarahkannya ke platform kami.'}
                </p>

                {domainMessage && <p className="text-sm text-emerald-600">{domainMessage}</p>}
                {domainError && (
                  <p className="text-sm text-destructive">
                    {domainError}{' '}
                    {!domainVerifyInfo && (
                      <button type="button" onClick={handleVerifyDomain} className="underline">
                        Coba lagi
                      </button>
                    )}
                  </p>
                )}

                {verifyingDomain && !domainVerifyInfo && <p className="text-sm text-muted-foreground">Memuat record DNS…</p>}

                {domainVerifyInfo && (
                  <>
                    <div className="overflow-x-auto rounded-md border">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                            <th className="px-3 py-2 font-medium">Tipe</th>
                            <th className="px-3 py-2 font-medium">Nama</th>
                            <th className="px-3 py-2 font-medium">Nilai</th>
                            <th className="px-3 py-2 font-medium" />
                          </tr>
                        </thead>
                        <tbody>
                          <DomainRecordRow type="TXT" name={domainVerifyInfo.recordName} value={domainVerifyInfo.recordValue} fieldKey="txt" copiedField={copiedField} onCopy={handleCopy} />
                          <DomainRecordRow
                            type={domainVerifyInfo.dnsTarget.recordType}
                            name={domainVerifyInfo.dnsTarget.recordName}
                            value={domainVerifyInfo.dnsTarget.recordValue}
                            placeholder="(gagal deteksi otomatis — muat ulang halaman ini untuk coba lagi)"
                            fieldKey="a"
                            copiedField={copiedField}
                            onCopy={handleCopy}
                            last
                          />
                        </tbody>
                      </table>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Perubahan DNS bisa perlu beberapa menit untuk propagasi. Klik &ldquo;Refresh&rdquo; di atas untuk cek ulang setelah menambahkan record.
                    </p>
                    <div className="rounded-md border bg-muted/30 p-3 text-sm">
                      <p className="font-medium">Aktifkan HTTPS lewat Cloudflare Anda sendiri</p>
                      <p className="mt-1 text-muted-foreground">
                        Daftarkan domain ini di akun Cloudflare Anda, aktifkan proxy (awan oranye), lalu set mode SSL/TLS ke &ldquo;Full&rdquo;. Cloudflare akan otomatis mengurus sertifikat HTTPS
                        untuk pengunjung Anda — bukan tanggung jawab kami.
                      </p>
                    </div>
                  </>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {section === 'android' && !isCreating && selectedPlatform && <PlatformBuildsSection />}
    </div>
  );
}

export default PlatformSettingsPage;
