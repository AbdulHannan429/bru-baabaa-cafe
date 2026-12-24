import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  Coffee,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Upload,
  UtensilsCrossed,
} from 'lucide-react';
import { auth } from '../firebase';
import {
  buildItemPhotoLookupKey,
  type MenuSection,
  type PhotoFit,
} from '../lib/itemPhotoSchema';
import { getOptimizedImageUrl } from '../lib/imageOptimizer';
import {
  checkUserIsAdmin,
  deleteItemPhotoOverride,
  type ItemPhotoOverridesMap,
  saveItemPhotoOverride,
} from '../lib/itemPhotoService';
import type { CategoryRecord, MenuItemRecord } from '../lib/menuSchema';
import {
  migrateLocalMenuToFirestore,
  type MigrationResult,
} from '../lib/menuService';
import {
  resolveBundledItemPhoto,
  resolveEffectiveItemPhoto,
} from '../lib/photoResolver';
import {
  AdminPhotoEditorModal,
  type EditableMenuItemTarget,
} from './AdminPhotoEditorModal';
import {
  AdminDashboardOverview,
  type AdminTabId,
} from './admin/AdminDashboardOverview';
import { AdminMenuManager } from './admin/AdminMenuManager';
import { AdminBulkPhotoUploader } from './admin/AdminBulkPhotoUploader';

interface AdminPanelProps {
  categories: CategoryRecord[];
  items: MenuItemRecord[];
  catalogSource: 'firestore' | 'local';
  overrides: ItemPhotoOverridesMap;
  onCatalogRefresh: () => Promise<void>;
  onOverrideSaved: (
    lookupKey: string,
    entry: ItemPhotoOverridesMap[string]
  ) => void;
  onOverrideDeleted: (lookupKey: string) => void;
  onBackToMenu: () => void;
}

type StatusFilter = 'all' | 'missing' | 'has_photo' | 'saved';

interface CatalogRowItem extends EditableMenuItemTarget {
  itemId: string;
  lookupKey: string;
  effectiveSrc: string | null;
  effectiveAlt: string;
  effectiveFit: PhotoFit;
  hasPhoto: boolean;
  sourceKind: 'saved' | 'bundled' | 'missing';
}

const ADMIN_TABS: Array<{
  id: AdminTabId;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'drinks', label: 'Drinks', icon: Coffee },
  { id: 'food', label: 'Food', icon: UtensilsCrossed },
  { id: 'photos', label: 'Photos', icon: ImageIcon },
  { id: 'bulk_upload', label: 'Bulk Upload', icon: Upload },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  categories,
  items,
  catalogSource,
  overrides,
  onCatalogRefresh,
  onOverrideSaved,
  onOverrideDeleted,
  onBackToMenu,
}) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [adminCheckLoading, setAdminCheckLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Email/Password login & Forgot Password state
  const [authView, setAuthView] = useState<'login' | 'reset'>('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [isSendingVerification, setIsSendingVerification] = useState(false);
  const [isRecheckingAccess, setIsRecheckingAccess] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTabId>('dashboard');

  // Photo Manager tab state (preserved from existing AdminPanel)
  const [activeSection, setActiveSection] = useState<MenuSection>('drinks');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('missing');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editingTarget, setEditingTarget] = useState<EditableMenuItemTarget | null>(null);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  // Migration state
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState<MigrationResult | null>(null);
  const [migrationError, setMigrationError] = useState<string | null>(null);

  // Toast/banner feedback
  const [banner, setBanner] = useState<{
    message: string;
    tone: 'success' | 'error';
  } | null>(null);

  const showBanner = (message: string, tone: 'success' | 'error' = 'success') => {
    setBanner({ message, tone });
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (!nextUser) {
        setIsAdmin(false);
        setAdminCheckLoading(false);
        setAuthReady(true);
        return;
      }

      setAdminCheckLoading(true);
      try {
        const allowed = await checkUserIsAdmin(nextUser);
        setIsAdmin(allowed);
      } catch {
        setIsAdmin(false);
        setAuthError('Could not verify admin access. Please try signing in again.');
      } finally {
        setAdminCheckLoading(false);
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    setCategoryFilter('all');
  }, [activeSection]);

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 4000);
    return () => window.clearTimeout(timer);
  }, [banner]);

  // Derived category and item lists separated cleanly by Drinks & Food
  const drinkCategories = useMemo(
    () => categories.filter((c) => c.section === 'drinks'),
    [categories]
  );
  const foodCategories = useMemo(
    () => categories.filter((c) => c.section === 'food'),
    [categories]
  );
  const drinkItems = useMemo(
    () => items.filter((i) => i.section === 'drinks'),
    [items]
  );
  const foodItems = useMemo(
    () => items.filter((i) => i.section === 'food'),
    [items]
  );
  const allCategoryIds = useMemo(
    () => new Set(categories.map((c) => c.id)),
    [categories]
  );
  const allItemIds = useMemo(
    () => new Set(items.map((i) => i.id)),
    [items]
  );

  // Build unified catalog rows for Photos manager from the live categories & items
  const allCatalogRows: CatalogRowItem[] = useMemo(() => {
    const catById: Record<string, CategoryRecord> = {};
    for (const cat of categories) {
      catById[cat.id] = cat;
    }

    const rows: CatalogRowItem[] = [];
    for (const cat of categories) {
      const catItems = items
        .filter((i) => i.categoryId === cat.id)
        .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));

      for (const item of catItems) {
        const resolved = resolveEffectiveItemPhoto(
          {
            section: cat.section,
            categoryId: cat.id,
            itemName: item.name,
            photoKey: item.photoKey,
          },
          overrides
        );
        const bundled = resolveBundledItemPhoto({
          section: cat.section,
          categoryId: cat.id,
          itemName: item.name,
          photoKey: item.photoKey,
        });
        const lookupKey = buildItemPhotoLookupKey(cat.section, cat.id, item.name);

        rows.push({
          itemId: item.id,
          lookupKey,
          section: cat.section,
          categoryId: cat.id,
          categoryTitle: cat.title,
          categoryDescription: cat.description,
          itemName: item.name,
          price: item.price,
          bundledPhoto: bundled,
          override: resolved?.override ?? null,
          effectiveSrc: resolved?.src ?? null,
          effectiveAlt: resolved?.alt ?? item.name,
          effectiveFit: resolved?.fit ?? (cat.section === 'drinks' ? 'contain' : 'cover'),
          hasPhoto: Boolean(resolved?.src),
          sourceKind: resolved?.sourceKind ?? 'missing',
        });
      }
    }

    return rows;
  }, [categories, items, overrides]);

  const counts = useMemo(() => {
    const total = allCatalogRows.length;
    let withPhoto = 0;
    let saved = 0;
    for (const row of allCatalogRows) {
      if (row.hasPhoto) withPhoto += 1;
      if (row.override) saved += 1;
    }
    return {
      total,
      withPhoto,
      missing: total - withPhoto,
      saved,
    };
  }, [allCatalogRows]);

  const sectionCategories =
    activeSection === 'drinks' ? drinkCategories : foodCategories;

  const groupedFilteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const groups: {
      categoryId: string;
      categoryTitle: string;
      items: CatalogRowItem[];
    }[] = [];

    for (const cat of sectionCategories) {
      if (categoryFilter !== 'all' && cat.id !== categoryFilter) continue;
      const filtered = allCatalogRows.filter((row) => {
        if (row.section !== activeSection || row.categoryId !== cat.id) return false;
        if (statusFilter === 'missing' && row.hasPhoto) return false;
        if (statusFilter === 'has_photo' && !row.hasPhoto) return false;
        if (statusFilter === 'saved' && !row.override) return false;
        if (q) {
          return (
            row.itemName.toLowerCase().includes(q) ||
            row.categoryTitle.toLowerCase().includes(q)
          );
        }
        return true;
      });

      if (filtered.length > 0) {
        groups.push({
          categoryId: cat.id,
          categoryTitle: cat.title,
          items: filtered,
        });
      }
    }

    return groups;
  }, [activeSection, allCatalogRows, categoryFilter, searchQuery, sectionCategories, statusFilter]);

  const visibleCount = useMemo(
    () => groupedFilteredRows.reduce((sum, g) => sum + g.items.length, 0),
    [groupedFilteredRows]
  );

  const mapAuthErrorMessage = (err: unknown): string => {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Incorrect email or password. Please check your credentials and try again.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/missing-password':
        return 'Please enter your password.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a few minutes or reset your password.';
      case 'auth/user-disabled':
        return 'This account has been disabled. Please contact the administrator.';
      case 'auth/operation-not-allowed':
        return 'Email/Password sign-in is not enabled in Firebase Authentication.';
      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection and try again.';
      default:
        return 'Unable to complete sign-in right now. Please try again.';
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    const cleanEmail = emailInput.trim();
    if (!cleanEmail) {
      setAuthError('Please enter your admin email address.');
      return;
    }
    if (!passwordInput) {
      setAuthError('Please enter your password.');
      return;
    }

    setIsSubmittingAuth(true);
    try {
      await signInWithEmailAndPassword(auth, cleanEmail, passwordInput);
      setPasswordInput('');
    } catch (err) {
      setAuthError(mapAuthErrorMessage(err));
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    const cleanEmail = emailInput.trim();
    if (!cleanEmail) {
      setAuthError('Please enter the email address for your admin account.');
      return;
    }

    setIsSubmittingAuth(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      // Neutral message avoids confirming whether an account exists
      setAuthNotice(
        `If an account exists for ${cleanEmail}, a password reset link has been sent. Please check your inbox and spam folder.`
      );
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/user-not-found') {
        setAuthNotice(
          `If an account exists for ${cleanEmail}, a password reset link has been sent. Please check your inbox and spam folder.`
        );
      } else {
        setAuthError(mapAuthErrorMessage(err));
      }
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleSendVerificationEmail = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    setAuthNotice(null);
    setIsSendingVerification(true);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthNotice(
        `Verification email sent to ${auth.currentUser.email}. Open the link in your inbox, then tap “Check again”.`
      );
    } catch (err) {
      setAuthError(mapAuthErrorMessage(err));
    } finally {
      setIsSendingVerification(false);
    }
  };

  const handleRecheckAccess = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    setAuthNotice(null);
    setIsRecheckingAccess(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const refreshed = auth.currentUser;
      setUser(refreshed);
      const allowed = await checkUserIsAdmin(refreshed);
      setIsAdmin(allowed);
      if (!allowed && !refreshed.emailVerified) {
        setAuthError(
          'Your email is not verified yet. Please click the link we emailed you and try again.'
        );
      }
    } catch {
      setAuthError('Could not recheck verification status. Please try again.');
    } finally {
      setIsRecheckingAccess(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    setAuthNotice(null);
    setPasswordInput('');
    setShowPassword(false);
    setAuthView('login');
    await signOut(auth);
  };

  const handleMigrate = async () => {
    setMigrationError(null);
    setMigrationResult(null);
    setIsMigrating(true);
    try {
      const result = await migrateLocalMenuToFirestore();
      setMigrationResult(result);
      await onCatalogRefresh();
      showBanner(
        result.categoriesAdded > 0 || result.itemsAdded > 0
          ? `Migrated ${result.categoriesAdded} categories and ${result.itemsAdded} items to Firestore.`
          : 'All built-in categories and items are already synced in Firestore.'
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Migration failed. Please check your admin sign-in and try again.';
      setMigrationError(msg);
      showBanner(msg, 'error');
    } finally {
      setIsMigrating(false);
    }
  };

  const handleSavePhoto = async (payload: {
    section: MenuSection;
    categoryId: string;
    itemName: string;
    imageUrl: string;
    imageAlt: string;
    imageFit: PhotoFit;
    existingDocId: string | null;
  }) => {
    // Preserve original key fields when updating an existing override (e.g. renamed/moved item)
    const existingOverride = editingTarget?.override;
    const savedEntry = await saveItemPhotoOverride({
      section: existingOverride?.section ?? payload.section,
      categoryId: existingOverride?.categoryId ?? payload.categoryId,
      itemName: existingOverride?.itemName ?? payload.itemName,
      imageUrl: payload.imageUrl,
      imageAlt: payload.imageAlt,
      imageFit: payload.imageFit,
      existingDocId: payload.existingDocId,
    });
    const lookupKey = buildItemPhotoLookupKey(
      savedEntry.section,
      savedEntry.categoryId,
      savedEntry.itemName
    );
    setFailedThumbs((prev) => {
      const next = { ...prev };
      delete next[lookupKey];
      delete next[
        buildItemPhotoLookupKey(payload.section, payload.categoryId, payload.itemName)
      ];
      return next;
    });
    onOverrideSaved(lookupKey, savedEntry);
    showBanner(`Saved photo for ${payload.itemName}.`);
  };

  const handleDeleteOverride = async (docId: string) => {
    if (!editingTarget) return;
    await deleteItemPhotoOverride(docId);
    const existingOverride = editingTarget.override;
    const lookupKey = existingOverride
      ? buildItemPhotoLookupKey(
          existingOverride.section,
          existingOverride.categoryId,
          existingOverride.itemName
        )
      : buildItemPhotoLookupKey(
          editingTarget.section,
          editingTarget.categoryId,
          editingTarget.itemName
        );
    onOverrideDeleted(lookupKey);
    showBanner(`Reset photo for ${editingTarget.itemName}.`);
  };

  const PlaceholderIcon = activeSection === 'food' ? UtensilsCrossed : Coffee;

  return (
    <div className="min-h-screen bg-[var(--bbw-bg)] text-[var(--bbw-ink)] flex flex-col">
      {/* Top editorial bar */}
      <header className="border-b border-[var(--bbw-line)] bg-white px-4 sm:px-6 py-4">
        <div className="mx-auto flex w-full max-w-[1040px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToMenu}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--bbw-line)] bg-white px-4 text-[14px] font-bold text-[var(--bbw-ink)] transition-colors hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              <span>Menu</span>
            </button>
            <div>
              <p className="font-playfair m-0 text-[22px] font-bold leading-none text-[var(--bbw-ink)]">
                bru baabaa
              </p>
              <p className="font-playfair m-0 mt-0.5 italic text-[14px] text-[var(--bbw-caramel)]">
                Menu Admin Dashboard
              </p>
            </div>
          </div>

          {user && (
            <div className="flex items-center gap-2.5">
              <span className="hidden sm:inline text-[13px] text-[var(--bbw-cocoa)]">
                {user.email}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--bbw-line)] bg-white px-3.5 text-[13.5px] font-bold text-[var(--bbw-cocoa)] transition-colors hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>

        {/* Navigation tabs for authenticated admins */}
        {authReady && !adminCheckLoading && user && isAdmin && (
          <nav
            aria-label="Admin dashboard sections"
            className="mx-auto mt-3.5 flex w-full max-w-[1040px] items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={selected ? 'page' : undefined}
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border px-4 text-[13.5px] font-bold transition-colors cursor-pointer ${
                    selected
                      ? 'border-[var(--bbw-ink)] bg-[var(--bbw-ink)] text-white'
                      : 'border-[var(--bbw-line)] bg-[var(--bbw-soft)]/55 text-[var(--bbw-cocoa)] hover:border-[var(--bbw-caramel)] hover:text-[var(--bbw-ink)]'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-[1040px] flex-1 px-4 sm:px-6 py-7 pb-14">
        {!authReady || adminCheckLoading ? (
          <div className="py-20 text-center text-[15px] text-[var(--bbw-cocoa)]">
            Loading admin panel…
          </div>
        ) : !user ? (
          <div className="mx-auto mt-10 max-w-[440px] rounded-3xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/60 px-7 py-9">
            <div className="text-center">
              <p className="font-playfair m-0 italic text-[16px] text-[var(--bbw-caramel)]">
                bru baabaa
              </p>
              <h1 className="font-playfair m-0 mt-1 text-[30px] font-bold leading-[1.15] text-[var(--bbw-ink)]">
                {authView === 'login' ? 'Admin sign in' : 'Reset password'}
              </h1>
              <p className="mx-auto mt-2.5 mb-6 max-w-[34ch] text-[14.5px] leading-[1.55] text-[var(--bbw-cocoa)]">
                {authView === 'login'
                  ? 'Sign in with your authorized admin email and password to manage the live menu.'
                  : 'Enter your admin email address and we will send you a password reset link.'}
              </p>
            </div>

            {authError && (
              <p
                role="alert"
                className="mb-4 rounded-xl border border-[#c67b63]/45 bg-[#fdf2ee] px-3.5 py-2.5 text-[13.5px] leading-[1.45] text-[#7c2d12]"
              >
                {authError}
              </p>
            )}

            {authNotice && (
              <p
                role="status"
                className="mb-4 flex items-start gap-2 rounded-xl border border-[#6e8f65]/40 bg-[#f2f7f0] px-3.5 py-2.5 text-[13.5px] leading-[1.45] text-[#2f5228]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{authNotice}</span>
              </p>
            )}

            {authView === 'login' ? (
              <form onSubmit={handleEmailSignIn} className="flex flex-col gap-4" noValidate>
                <div>
                  <label
                    htmlFor="admin-email-input"
                    className="block text-[13px] font-bold tracking-[0.02em] text-[var(--bbw-ink)] mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="admin-email-input"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    required
                    disabled={isSubmittingAuth}
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[46px] rounded-xl border border-[var(--bbw-line)] bg-white px-3.5 text-[15px] text-[var(--bbw-ink)] placeholder:text-[var(--bbw-cocoa)]/50 focus:border-[var(--bbw-caramel)] focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25 disabled:opacity-60"
                  />
                </div>

                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <label
                      htmlFor="admin-password-input"
                      className="text-[13px] font-bold tracking-[0.02em] text-[var(--bbw-ink)]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      disabled={isSubmittingAuth}
                      onClick={() => {
                        setAuthError(null);
                        setAuthNotice(null);
                        setAuthView('reset');
                      }}
                      className="text-[12.5px] font-bold text-[var(--bbw-caramel)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] rounded cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="admin-password-input"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      disabled={isSubmittingAuth}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full min-h-[46px] rounded-xl border border-[var(--bbw-line)] bg-white pl-3.5 pr-12 text-[15px] text-[var(--bbw-ink)] placeholder:text-[var(--bbw-cocoa)]/50 focus:border-[var(--bbw-caramel)] focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25 disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[var(--bbw-cocoa)] hover:bg-[var(--bbw-soft)] hover:text-[var(--bbw-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4.5 w-4.5" strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        <Eye className="h-4.5 w-4.5" strokeWidth={1.75} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="mt-1 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[var(--bbw-ink)] px-6 text-[15px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-55 cursor-pointer"
                >
                  {isSubmittingAuth ? 'Signing in…' : 'Sign in'}
                </button>
              </form>
            ) : (
              <form onSubmit={handlePasswordReset} className="flex flex-col gap-4" noValidate>
                <div>
                  <label
                    htmlFor="admin-reset-email-input"
                    className="block text-[13px] font-bold tracking-[0.02em] text-[var(--bbw-ink)] mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="admin-reset-email-input"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    required
                    disabled={isSubmittingAuth}
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[46px] rounded-xl border border-[var(--bbw-line)] bg-white px-3.5 text-[15px] text-[var(--bbw-ink)] placeholder:text-[var(--bbw-cocoa)]/50 focus:border-[var(--bbw-caramel)] focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25 disabled:opacity-60"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="mt-1 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[var(--bbw-ink)] px-6 text-[15px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-55 cursor-pointer"
                >
                  {isSubmittingAuth ? 'Sending link…' : 'Send reset link'}
                </button>

                <button
                  type="button"
                  disabled={isSubmittingAuth}
                  onClick={() => {
                    setAuthError(null);
                    setAuthNotice(null);
                    setAuthView('login');
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white px-5 text-[14px] font-bold text-[var(--bbw-cocoa)] hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] cursor-pointer"
                >
                  Back to sign in
                </button>
              </form>
            )}
          </div>
        ) : !isAdmin ? (
          <div className="mx-auto mt-10 max-w-[460px] rounded-3xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/60 px-7 py-9 text-center">
            <h1 className="font-playfair m-0 text-[28px] font-bold leading-[1.15] text-[var(--bbw-ink)]">
              {!user.emailVerified ? 'Verify your email' : 'Admin access required'}
            </h1>
            <p className="mx-auto mt-3 mb-5 text-[14.5px] leading-[1.55] text-[var(--bbw-cocoa)]">
              {!user.emailVerified ? (
                <>
                  Signed in as <span className="font-bold text-[var(--bbw-ink)]">{user.email}</span>.
                  Admin access requires a verified email address before editing the menu.
                </>
              ) : (
                <>
                  Signed in as <span className="font-bold text-[var(--bbw-ink)]">{user.email}</span>.
                  This account does not have permission to edit the menu.
                </>
              )}
            </p>
            {authError && (
              <p
                role="alert"
                className="mb-4 rounded-xl border border-[#c67b63]/45 bg-[#fdf2ee] px-3.5 py-2.5 text-[13.5px] text-[#7c2d12]"
              >
                {authError}
              </p>
            )}
            {authNotice && (
              <p
                role="status"
                className="mb-4 rounded-xl border border-[#6e8f65]/40 bg-[#f2f7f0] px-3.5 py-2.5 text-[13.5px] text-[#2f5228]"
              >
                {authNotice}
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-2.5">
              {!user.emailVerified && (
                <>
                  <button
                    type="button"
                    disabled={isSendingVerification}
                    onClick={handleSendVerificationEmail}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--bbw-ink)] px-5 text-[14px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-55 cursor-pointer"
                  >
                    {isSendingVerification ? 'Sending…' : 'Send verification email'}
                  </button>
                  <button
                    type="button"
                    disabled={isRecheckingAccess}
                    onClick={handleRecheckAccess}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--bbw-caramel)] bg-white px-5 text-[14px] font-bold text-[var(--bbw-ink)] hover:bg-[var(--bbw-soft)] disabled:opacity-55 cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isRecheckingAccess ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{isRecheckingAccess ? 'Checking…' : 'Check again'}</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className={`inline-flex min-h-[44px] items-center justify-center rounded-full px-6 text-[14px] font-bold transition-colors cursor-pointer ${
                  !user.emailVerified
                    ? 'border border-[var(--bbw-line)] bg-white text-[var(--bbw-cocoa)] hover:bg-[var(--bbw-soft)]'
                    : 'bg-[var(--bbw-ink)] text-white hover:opacity-90'
                }`}
              >
                Switch account
              </button>
              <button
                type="button"
                onClick={onBackToMenu}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white px-5 text-[14px] font-bold text-[var(--bbw-ink)] hover:bg-[var(--bbw-soft)] cursor-pointer"
              >
                Back to menu
              </button>
            </div>
          </div>
        ) : (
          <>
            {banner && (
              <div
                role={banner.tone === 'error' ? 'alert' : 'status'}
                className={`mb-5 rounded-xl border px-4 py-2.5 text-[14px] font-bold ${
                  banner.tone === 'error'
                    ? 'border-[#c67b63]/45 bg-[#fdf2ee] text-[#7c2d12]'
                    : 'border-[var(--bbw-caramel)]/40 bg-[var(--bbw-soft)] text-[var(--bbw-ink)]'
                }`}
              >
                {banner.message}
              </div>
            )}

            {activeTab === 'dashboard' && (
              <AdminDashboardOverview
                totalCategories={categories.length}
                totalItems={items.length}
                drinkCategoriesCount={drinkCategories.length}
                foodCategoriesCount={foodCategories.length}
                drinkItemsCount={drinkItems.length}
                foodItemsCount={foodItems.length}
                photosReadyCount={counts.withPhoto}
                photosMissingCount={counts.missing}
                savedOverridesCount={counts.saved}
                catalogSource={catalogSource}
                isMigrating={isMigrating}
                migrationResult={migrationResult}
                migrationError={migrationError}
                onNavigateTab={setActiveTab}
                onMigrate={handleMigrate}
              />
            )}

            {activeTab === 'drinks' && (
              <AdminMenuManager
                section="drinks"
                categories={drinkCategories}
                allSectionCategories={drinkCategories}
                items={drinkItems}
                allItemIds={allItemIds}
                allCategoryIds={allCategoryIds}
                overrides={overrides}
                catalogSource={catalogSource}
                isMigrating={isMigrating}
                onMigrate={handleMigrate}
                onCatalogRefresh={onCatalogRefresh}
                onOpenPhotoEditor={setEditingTarget}
                onNotify={showBanner}
              />
            )}

            {activeTab === 'food' && (
              <AdminMenuManager
                section="food"
                categories={foodCategories}
                allSectionCategories={foodCategories}
                items={foodItems}
                allItemIds={allItemIds}
                allCategoryIds={allCategoryIds}
                overrides={overrides}
                catalogSource={catalogSource}
                isMigrating={isMigrating}
                onMigrate={handleMigrate}
                onCatalogRefresh={onCatalogRefresh}
                onOpenPhotoEditor={setEditingTarget}
                onNotify={showBanner}
              />
            )}

            {activeTab === 'bulk_upload' && (
              <AdminBulkPhotoUploader
                categories={categories}
                items={items}
                overrides={overrides}
                onOverrideSaved={onOverrideSaved}
                onNotify={showBanner}
              />
            )}

            {activeTab === 'photos' && (
              <>
                {/* Intro + Live photo progress summary */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--bbw-line)] pb-5">
                  <div>
                    <h1 className="font-playfair m-0 text-[32px] sm:text-[36px] font-bold leading-[1.1] text-[var(--bbw-ink)]">
                      Menu Item Photos
                    </h1>
                    <p className="mt-1.5 mb-0 text-[15px] text-[var(--bbw-cocoa)]">
                      Each item keeps its own photo in both the menu list and popup card.
                    </p>
                  </div>
                  <div className="grid grid-cols-4 gap-2 sm:gap-3">
                    {[
                      { label: 'Total', value: counts.total },
                      { label: 'Ready', value: counts.withPhoto },
                      { label: 'Missing', value: counts.missing },
                      { label: 'Saved', value: counts.saved },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-2xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/60 px-3.5 py-2.5 text-center"
                      >
                        <p className="m-0 font-playfair text-[20px] sm:text-[22px] font-bold leading-none text-[var(--bbw-ink)] tabular-nums">
                          {stat.value}
                        </p>
                        <p className="m-0 mt-1 text-[11px] uppercase tracking-[0.06em] text-[var(--bbw-cocoa)]">
                          {stat.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Controls mirroring customer menu style */}
                <div className="mt-5 flex flex-col gap-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                      role="tablist"
                      aria-label="Admin photo section"
                      className="inline-flex items-center rounded-full border border-[var(--bbw-line)] bg-[var(--bbw-soft)] p-1"
                    >
                      {(
                        [
                          { id: 'drinks', label: 'Drinks' },
                          { id: 'food', label: 'Food' },
                        ] as const
                      ).map((tab) => {
                        const selected = activeSection === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => setActiveSection(tab.id)}
                            className={`relative min-h-[40px] min-w-[100px] rounded-full px-5 text-[14px] font-bold transition-colors cursor-pointer ${
                              selected
                                ? 'text-white'
                                : 'text-[var(--bbw-cocoa)] hover:text-[var(--bbw-ink)]'
                            }`}
                          >
                            {selected && (
                              <motion.span
                                layoutId="admin-photo-tab-indicator"
                                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                aria-hidden="true"
                                className="absolute inset-0 rounded-full bg-[var(--bbw-ink)]"
                              />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Status filter buttons */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'missing', label: 'Missing photo' },
                          { id: 'all', label: 'All items' },
                          { id: 'has_photo', label: 'Has photo' },
                          { id: 'saved', label: 'Custom saved' },
                        ] as const
                      ).map((opt) => {
                        const active = statusFilter === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setStatusFilter(opt.id)}
                            className={`min-h-[38px] rounded-full border px-3.5 text-[13px] font-bold transition-colors cursor-pointer ${
                              active
                                ? 'border-[var(--bbw-caramel)] bg-[var(--bbw-soft)] text-[var(--bbw-ink)]'
                                : 'border-[var(--bbw-line)] bg-white text-[var(--bbw-cocoa)] hover:border-[#c8ad84]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_240px] gap-2.5">
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--bbw-cocoa)]/70"
                        strokeWidth={1.75}
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={`Search ${activeSection} items…`}
                        aria-label={`Search ${activeSection} items`}
                        className="w-full min-h-[44px] rounded-full border border-[var(--bbw-line)] bg-white pl-10 pr-4 text-[14.5px] text-[var(--bbw-ink)] placeholder:text-[var(--bbw-cocoa)]/60 focus:border-[var(--bbw-caramel)] focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25"
                      />
                    </div>
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      aria-label="Filter by category"
                      className="min-h-[44px] rounded-full border border-[var(--bbw-line)] bg-white px-4 text-[14px] font-bold text-[var(--bbw-ink)] focus:border-[var(--bbw-caramel)] focus:outline-none focus:ring-2 focus:ring-[var(--bbw-caramel)]/25 cursor-pointer"
                    >
                      <option value="all">All {activeSection} categories</option>
                      {sectionCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Grouped item list matching exact menu row visual pattern */}
                <div className="mt-6 flex flex-col gap-7">
                  {visibleCount === 0 ? (
                    <div className="rounded-2xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/50 px-6 py-12 text-center">
                      <p className="font-playfair m-0 text-[20px] font-bold text-[var(--bbw-ink)]">
                        No matching items
                      </p>
                      <p className="mt-1.5 mb-0 text-[14px] text-[var(--bbw-cocoa)]">
                        Try another filter or search term.
                      </p>
                    </div>
                  ) : (
                    groupedFilteredRows.map((group) => (
                      <section key={group.categoryId} aria-label={group.categoryTitle}>
                        <div className="flex items-baseline justify-between border-b border-[var(--bbw-line)] pb-2 mb-2.5">
                          <h2 className="font-playfair m-0 text-[24px] font-bold leading-tight text-[var(--bbw-ink)]">
                            {group.categoryTitle}
                          </h2>
                          <span className="text-[12.5px] text-[var(--bbw-cocoa)] tabular-nums">
                            {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                          </span>
                        </div>

                        <ul className="m-0 p-0 list-none flex flex-col gap-2">
                          {group.items.map((row) => {
                            const thumbOk = Boolean(
                              row.effectiveSrc && !failedThumbs[row.lookupKey]
                            );
                            const isContain = row.effectiveFit === 'contain';
                            return (
                              <li
                                key={row.itemId}
                                className="flex flex-wrap sm:flex-nowrap items-center gap-3 rounded-2xl border border-[var(--bbw-line)]/85 bg-white px-2.5 py-2 transition-colors hover:border-[#c8ad84]"
                              >
                                {thumbOk && row.effectiveSrc ? (
                                  <div
                                    className={`h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[var(--bbw-line)] ${
                                      isContain ? 'bg-white p-0.5' : 'bg-[var(--bbw-soft)]'
                                    }`}
                                  >
                                    <img
                                      src={getOptimizedImageUrl(row.effectiveSrc, 'thumb') ?? row.effectiveSrc}
                                      alt={row.effectiveAlt}
                                      loading="lazy"
                                      decoding="async"
                                      referrerPolicy="no-referrer"
                                      onError={() =>
                                        setFailedThumbs((prev) => ({
                                          ...prev,
                                          [row.lookupKey]: true,
                                        }))
                                      }
                                      className={`block h-full w-full ${
                                        isContain ? 'object-contain' : 'object-cover'
                                      }`}
                                    />
                                  </div>
                                ) : (
                                  <div
                                    aria-hidden="true"
                                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)] text-[var(--bbw-caramel)]/70"
                                  >
                                    <PlaceholderIcon className="h-4.5 w-4.5" strokeWidth={1.6} />
                                  </div>
                                )}

                                <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
                                  <span className="min-w-0 truncate text-[15.5px] text-[var(--bbw-ink)]">
                                    {row.itemName}
                                  </span>
                                  <i className="bbw-leader hidden sm:block" aria-hidden="true" />
                                  <b className="shrink-0 text-[15px] font-bold text-[var(--bbw-ink)] tabular-nums">
                                    {row.price}
                                  </b>
                                </div>

                                <div className="ml-auto flex shrink-0 items-center gap-2.5">
                                  <span className="hidden md:inline text-[12px] font-bold text-[var(--bbw-cocoa)]">
                                    {row.sourceKind === 'saved'
                                      ? 'Saved'
                                      : row.sourceKind === 'bundled'
                                        ? 'Built-in'
                                        : 'Missing'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingTarget({
                                        section: row.section,
                                        categoryId: row.categoryId,
                                        categoryTitle: row.categoryTitle,
                                        categoryDescription: row.categoryDescription,
                                        itemName: row.itemName,
                                        price: row.price,
                                        bundledPhoto: row.bundledPhoto,
                                        override: row.override,
                                      })
                                    }
                                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-[13.5px] font-bold transition-colors cursor-pointer ${
                                      row.hasPhoto
                                        ? 'border border-[var(--bbw-line)] bg-white text-[var(--bbw-ink)] hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)]'
                                        : 'bg-[var(--bbw-ink)] text-white hover:opacity-90'
                                    }`}
                                  >
                                    {row.hasPhoto ? (
                                      <>
                                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                                        <span>Edit</span>
                                      </>
                                    ) : (
                                      <>
                                        <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                                        <span>Add photo</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </section>
                    ))
                  )}
                </div>
              </>
            )}
          </>
        )}
      </main>

      <AdminPhotoEditorModal
        target={editingTarget}
        onClose={() => setEditingTarget(null)}
        onSave={handleSavePhoto}
        onDeleteOverride={handleDeleteOverride}
      />
    </div>
  );
};
