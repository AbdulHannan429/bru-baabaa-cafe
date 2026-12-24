import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Coffee,
  Database,
  Image as ImageIcon,
  Layers,
  Upload,
  UtensilsCrossed,
} from 'lucide-react';
import type { MigrationResult } from '../../lib/menuService';

export type AdminTabId =
  | 'dashboard'
  | 'drinks'
  | 'food'
  | 'category_images'
  | 'photos'
  | 'bulk_upload';

interface AdminDashboardOverviewProps {
  totalCategories: number;
  totalItems: number;
  drinkCategoriesCount: number;
  foodCategoriesCount: number;
  drinkItemsCount: number;
  foodItemsCount: number;
  photosReadyCount: number;
  photosMissingCount: number;
  savedOverridesCount: number;
  catalogSource: 'firestore' | 'local';
  isMigrating: boolean;
  migrationResult: MigrationResult | null;
  migrationError: string | null;
  onNavigateTab: (tab: AdminTabId) => void;
  onMigrate: () => void;
}

export const AdminDashboardOverview: React.FC<AdminDashboardOverviewProps> = ({
  totalCategories,
  totalItems,
  drinkCategoriesCount,
  foodCategoriesCount,
  drinkItemsCount,
  foodItemsCount,
  photosReadyCount,
  photosMissingCount,
  savedOverridesCount,
  catalogSource,
  isMigrating,
  migrationResult,
  migrationError,
  onNavigateTab,
  onMigrate,
}) => {
  const kpiCards = [
    {
      label: 'Total categories',
      value: totalCategories,
      note: `${drinkCategoriesCount} drinks · ${foodCategoriesCount} food`,
    },
    {
      label: 'Total menu items',
      value: totalItems,
      note: `${drinkItemsCount} drinks · ${foodItemsCount} food`,
    },
    {
      label: 'Drink items',
      value: drinkItemsCount,
      note: `Across ${drinkCategoriesCount} categories`,
    },
    {
      label: 'Food items',
      value: foodItemsCount,
      note: `Across ${foodCategoriesCount} categories`,
    },
  ];

  const actionCards: Array<{
    tab: AdminTabId;
    title: string;
    description: string;
    meta: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    {
      tab: 'drinks',
      title: 'Manage Drinks',
      description: 'Add, edit, reorder, or delete drink categories, items, prices, and descriptions.',
      meta: `${drinkCategoriesCount} categories · ${drinkItemsCount} items`,
      icon: Coffee,
    },
    {
      tab: 'food',
      title: 'Manage Food',
      description: 'Add, edit, reorder, or delete food categories, dishes, dips, and add-ons.',
      meta: `${foodCategoriesCount} categories · ${foodItemsCount} items`,
      icon: UtensilsCrossed,
    },
    {
      tab: 'category_images',
      title: 'Category Images',
      description: 'Upload or replace the image shown on the 3D category wheel and active stage.',
      meta: `${totalCategories} categories`,
      icon: Layers,
    },
    {
      tab: 'photos',
      title: 'Manage Photos',
      description: 'Upload or replace individual item photos via Cloudinary with live menu preview.',
      meta: `${photosReadyCount} ready · ${photosMissingCount} missing`,
      icon: ImageIcon,
    },
    {
      tab: 'bulk_upload',
      title: 'Bulk Upload',
      description: 'Upload multiple images together and assign each photo carefully to its exact item.',
      meta: `${savedOverridesCount} Cloudinary saved`,
      icon: Upload,
    },
  ];

  const isFirestoreLive = catalogSource === 'firestore';

  return (
    <div className="flex flex-col gap-6">
      {/* Intro heading */}
      <div className="border-b border-[var(--bbw-line)] pb-5">
        <h1 className="font-playfair m-0 text-[32px] sm:text-[36px] font-bold leading-[1.1] text-[var(--bbw-ink)]">
          Menu Dashboard
        </h1>
        <p className="mt-1.5 mb-0 text-[15px] text-[var(--bbw-cocoa)]">
          Manage categories, menu items, prices, descriptions, and photos from one place. Changes update the live menu immediately.
        </p>
      </div>

      {/* Primary KPI summary grid */}
      <section aria-label="Menu overview statistics" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[var(--bbw-line)] bg-white p-4 sm:p-5"
          >
            <p className="m-0 text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--bbw-cocoa)]">
              {card.label}
            </p>
            <p className="font-playfair m-0 mt-1.5 text-[32px] sm:text-[36px] font-bold leading-none text-[var(--bbw-ink)] tabular-nums">
              {card.value}
            </p>
            <p className="m-0 mt-2 text-[12.5px] text-[var(--bbw-cocoa)]">
              {card.note}
            </p>
          </div>
        ))}
      </section>

      {/* Quick management cards */}
      <section aria-label="Quick actions" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {actionCards.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.tab}
              type="button"
              onClick={() => onNavigateTab(action.tab)}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--bbw-line)] bg-white p-5 text-left transition-colors hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bbw-caramel)] cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)] text-[var(--bbw-caramel)]">
                    <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <ArrowRight
                    className="h-4.5 w-4.5 text-[var(--bbw-cocoa)]/70 transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--bbw-ink)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>
                <h2 className="font-playfair m-0 mt-4 text-[22px] font-bold leading-tight text-[var(--bbw-ink)]">
                  {action.title}
                </h2>
                <p className="mt-1.5 mb-0 text-[14px] leading-[1.5] text-[var(--bbw-cocoa)]">
                  {action.description}
                </p>
              </div>
              <p className="m-0 mt-4 pt-3 border-t border-[var(--bbw-line)]/70 text-[12.5px] font-bold text-[var(--bbw-caramel)] tabular-nums">
                {action.meta}
              </p>
            </button>
          );
        })}
      </section>

      {/* Firestore Menu Database & One-Click Idempotent Migration */}
      <section
        aria-label="Database sync"
        className="rounded-2xl border border-[var(--bbw-line)] bg-[var(--bbw-soft)]/65 p-5 sm:p-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--bbw-line)] bg-white text-[var(--bbw-ink)]">
              {isFirestoreLive ? (
                <Layers className="h-5 w-5 text-[var(--bbw-caramel)]" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Database className="h-5 w-5 text-[var(--bbw-caramel)]" strokeWidth={1.75} aria-hidden="true" />
              )}
            </span>
            <div>
              <h2 className="font-playfair m-0 text-[21px] font-bold leading-tight text-[var(--bbw-ink)]">
                {isFirestoreLive
                  ? 'Live menu database connected'
                  : 'Sync built-in menu to Firestore'}
              </h2>
              <p className="mt-1 mb-0 max-w-[56ch] text-[14px] leading-[1.5] text-[var(--bbw-cocoa)]">
                {isFirestoreLive
                  ? 'Your customer menu is reading live categories and items from Firestore. You can re-run sync anytime to fill in any missing built-in records without creating duplicates.'
                  : 'The customer menu is currently showing the built-in menu backup. Migrate all 21 categories and 120 items to Firestore once so you can add, edit, reorder, and delete them live.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isMigrating}
            onClick={onMigrate}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full bg-[var(--bbw-ink)] px-5 text-[14px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-55 cursor-pointer"
          >
            {isMigrating
              ? 'Syncing menu…'
              : isFirestoreLive
                ? 'Verify / sync missing'
                : 'Migrate menu to Firestore'}
          </button>
        </div>

        {migrationResult && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#6e8f65]/40 bg-[#f2f7f0] px-4 py-3 text-[13.5px] text-[#2f5228]"
          >
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="m-0 font-bold">
                Migration complete — no duplicates created.
              </p>
              <p className="m-0 mt-0.5 tabular-nums">
                Categories added: {migrationResult.categoriesAdded} (skipped {migrationResult.categoriesSkipped} existing) · Items added: {migrationResult.itemsAdded} (skipped {migrationResult.itemsSkipped} existing).
              </p>
            </div>
          </div>
        )}

        {migrationError && (
          <p
            role="alert"
            className="mt-4 mb-0 rounded-xl border border-[#c67b63]/45 bg-[#fdf2ee] px-4 py-3 text-[13.5px] text-[#7c2d12]"
          >
            {migrationError}
          </p>
        )}
      </section>
    </div>
  );
};
