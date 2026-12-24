import { DRINK_CATEGORIES, FOOD_CATEGORIES, FOOD_DIPS } from '../data/menuData';
import type { AnyCategoryVisualId } from './brandAssets';

export type ItemImageStatus = 'verified-unique' | 'needs-review' | 'pending-shoot';

export interface MenuItemImageEntry {
  key: string;
  section: 'food' | 'drink';
  categoryId: AnyCategoryVisualId;
  itemName: string;
  /** Dedicated unique studio photo path. Strictly null when awaiting its own shoot — never duplicated across items. */
  src: string | null;
  alt: string;
  status: ItemImageStatus;
  reviewNote?: string;
}

export function buildMenuItemKey(
  section: 'food' | 'drink',
  categoryId: string,
  itemName: string
): string {
  return `${section}:${categoryId}:${itemName}`;
}

/**
 * Strictly 1-to-1 dedicated image assignments.
 * Every image file on disk appears AT MOST ONCE in this table.
 */
const UNIQUE_PHOTO_ASSIGNMENTS: Record<
  string,
  { src: string; alt: string; status: 'verified-unique' | 'needs-review'; reviewNote?: string }
> = {
  // --- FOOD: SANDWICH (4 unique studio photographs) ---
  'food:sandwich:Bombay Sandwich': {
    src: '/src/assets/images/food_bombay_sandwich_1798022642572.jpg',
    alt: 'Toasted Bombay Sandwich with green mint-coriander chutney, cucumber, tomato, potato, beetroot, and sev on stoneware plate',
    status: 'verified-unique',
  },
  'food:sandwich:Veg Grill Sandwich': {
    src: '/src/assets/images/food_sandwich_panini_1798016519861.jpg',
    alt: 'Grilled vegetable sandwich plated with fresh greens and dipping sauce at Bru Baabaa',
    status: 'verified-unique',
  },
  'food:sandwich:Masala Omelette': {
    src: '/src/assets/images/food_masala_omelette_1798022646715.jpg',
    alt: 'Fluffy folded Indian Masala Omelette studded with onion, tomato, coriander, and green chilli alongside buttered toast',
    status: 'verified-unique',
  },
  'food:sandwich:Chicken Tandoori': {
    src: '/src/assets/images/food_chicken_tandoori_sandwich_1798022645193.jpg',
    alt: 'Toasted Chicken Tandoori Sandwich filled with charred spiced chicken, red onion, mint-coriander dressing, and melted cheese',
    status: 'verified-unique',
  },

  // --- FOOD: PIZZA (2 unique studio photographs) ---
  'food:pizza:Cheese Chilli Toast': {
    src: '/src/assets/images/food_cheese_chilli_toast_1798022646291.jpg',
    alt: 'Crispy thick-cut Cheese Chilli Toast topped with blistered melted cheese and finely chopped green chillies',
    status: 'verified-unique',
  },
  'food:pizza:Margherita Pizza': {
    src: '/src/assets/images/food_artisan_pizza_1798016520129.jpg',
    alt: 'Artisanal stone-baked Margherita Pizza topped with melted mozzarella and fresh basil on wooden board',
    status: 'verified-unique',
  },

  // --- FOOD: FRIES & NACHOS (2 unique studio photographs) ---
  'food:fries-nachos:Paneer / Chicken Loaded': {
    src: '/src/assets/images/food_loaded_fries_1798016522150.jpg',
    alt: 'Loaded fries and nachos topped with cheese drizzle and jalapenos',
    status: 'verified-unique',
  },
  'food:fries-nachos:Chicken Nugget (10 pcs)': {
    src: '/src/assets/images/food_chicken_nuggets_1798022645951.jpg',
    alt: 'Ten golden crispy breaded Chicken Nuggets arranged on parchment-lined stoneware with creamy dip',
    status: 'verified-unique',
  },

  // --- FOOD: HUMMUS & PITA (1 unique studio photograph) ---
  'food:hummus-pita:Smokey Garlic': {
    src: '/src/assets/images/food_hummus_pita_1798016524348.jpg',
    alt: 'Smokey Garlic chickpea hummus drizzled with olive oil alongside warm Zatar pita wedges',
    status: 'verified-unique',
  },

  // --- FOOD: SALADS (2/2 unique studio photographs — 100% covered) ---
  'food:salads:Paneer Hummus Salad': {
    src: '/src/assets/images/food_hummus_salad_1798016522354.jpg',
    alt: 'Fresh bowl salad with creamy hummus, crisp greens, cherry tomatoes, and grilled paneer',
    status: 'verified-unique',
  },
  'food:salads:Chicken Hummus Salad': {
    src: '/src/assets/images/food_chicken_hummus_salad_1798022645116.jpg',
    alt: 'Chicken Hummus Salad bowl with char-grilled herb chicken breast, chickpea hummus, greens, cherry tomatoes, and cucumber',
    status: 'verified-unique',
  },

  // --- FOOD: DIPS (1 unique studio photograph flagged for review — shows full assortment) ---
  'food:dips:Honey Mustard Dip': {
    src: '/src/assets/images/food_dips_platter_1798016525015.jpg',
    alt: 'Assortment of café dipping sauces including honey mustard, mint, cheese, and chipotle',
    status: 'needs-review',
    reviewNote: 'Platter shows multiple house dips; replace with dedicated single Honey Mustard ramekin shot when ready.',
  },

  // --- DRINKS: DARK KNIGHT (2 unique studio photographs) ---
  'drink:dark-knight:Salted Caramel Cappuccino': {
    src: '/src/assets/images/hero_salted_caramel_cappuccino_1798022369915.jpg',
    alt: 'Salted Caramel Cappuccino in matte stoneware cup with rosetta latte art, amber caramel drizzle, and flaky sea salt',
    status: 'verified-unique',
  },
  'drink:dark-knight:Cappuccino': {
    src: '/src/assets/images/drink_espresso_latte_1798018669347.jpg',
    alt: 'Speckled stoneware cappuccino with rosetta latte art and roasted beans',
    status: 'verified-unique',
  },

  // --- DRINKS: MANUAL BREW (1 unique studio photograph) ---
  'drink:manual-brew:V60 Pour Over': {
    src: '/src/assets/images/drink_manual_brew_1798018668638.jpg',
    alt: 'Glass V60 pour-over carafe brewing amber specialty coffee',
    status: 'verified-unique',
  },

  // --- DRINKS: MATCHA (3 unique studio photographs) ---
  'drink:matcha:Iced Matcha': {
    src: '/src/assets/images/drink_iced_matcha_1798018668986.jpg',
    alt: 'Layered iced ceremonial matcha latte in fluted glass with matcha bowl',
    status: 'verified-unique',
  },
  'drink:matcha:Iced Strawberry Matcha': {
    src: '/src/assets/images/hero_iced_strawberry_matcha_1798022369126.jpg',
    alt: 'Iced Strawberry Matcha layered in tall fluted crystal glass with crushed ruby strawberry, milk, and ceremonial matcha',
    status: 'verified-unique',
  },
  'drink:matcha:Iced Mango Matcha': {
    src: '/src/assets/images/hero_iced_mango_matcha_1798022372641.jpg',
    alt: 'Iced Mango Matcha layered with golden Alphonso mango puree, chilled milk, and ceremonial matcha over crystal ice',
    status: 'verified-unique',
  },

  // --- DRINKS: SWEET CAFÉ MATCHA (2 unique studio photographs) ---
  'drink:sweet-cafe-matcha:Callebaut Hot Chocolate': {
    src: '/src/assets/images/hero_callebaut_hot_chocolate_1798022370838.jpg',
    alt: 'Callebaut Belgian Hot Chocolate in dark matte ceramic cup topped with whipped cream and dark chocolate curls',
    status: 'verified-unique',
  },
  'drink:sweet-cafe-matcha:Cafe Mocha': {
    src: '/src/assets/images/drink_hot_chocolate_1798018669394.jpg',
    alt: 'Rich chocolate espresso beverage topped with whipped cream and dark chocolate curls',
    status: 'needs-review',
    reviewNote: 'Visual resembles hot chocolate with curls; replace with dedicated Cafe Mocha shot showing espresso crema when ready.',
  },

  // --- DRINKS: FRAPPÉ (1 unique studio photograph) ---
  'drink:frappe:Caramel Hazelnut': {
    src: '/src/assets/images/drink_artisan_shake_1798018668468.jpg',
    alt: 'Tall fluted glass Caramel Hazelnut frappe with whipped cream and toasted nuts',
    status: 'verified-unique',
  },

  // --- DRINKS: COLD BREW & TONIC (2 unique studio photographs) ---
  'drink:cold-brew-tonic:Cold Brew Tonic': {
    src: '/src/assets/images/hero_cold_brew_tonic_1798022371562.jpg',
    alt: 'Cold Brew Tonic in cut crystal highball glass with carbonation, amber coffee float, dehydrated orange wheel, and rosemary',
    status: 'verified-unique',
  },
  'drink:cold-brew-tonic:Orange Cold Brew': {
    src: '/src/assets/images/drink_cold_brew_tonic_1798018667427.jpg',
    alt: 'Crystal iced Orange Cold Brew with fresh orange wheel and rosemary garnish',
    status: 'verified-unique',
  },
};

function buildCompleteItemImageMap(): Record<string, MenuItemImageEntry> {
  const map: Record<string, MenuItemImageEntry> = {};

  for (const cat of FOOD_CATEGORIES) {
    for (const item of cat.items) {
      const key = buildMenuItemKey('food', cat.id, item.name);
      const assigned = UNIQUE_PHOTO_ASSIGNMENTS[key];
      map[key] = assigned
        ? {
            key,
            section: 'food',
            categoryId: cat.id as AnyCategoryVisualId,
            itemName: item.name,
            src: assigned.src,
            alt: assigned.alt,
            status: assigned.status,
            reviewNote: assigned.reviewNote,
          }
        : {
            key,
            section: 'food',
            categoryId: cat.id as AnyCategoryVisualId,
            itemName: item.name,
            src: null,
            alt: `${item.name} — ${cat.title} at Bru Baabaa`,
            status: 'pending-shoot',
            reviewNote: 'Awaiting dedicated studio photograph (no duplicate photo assigned).',
          };
    }
  }

  for (const dipName of FOOD_DIPS.options) {
    const key = buildMenuItemKey('food', 'dips', dipName);
    const assigned = UNIQUE_PHOTO_ASSIGNMENTS[key];
    map[key] = assigned
      ? {
          key,
          section: 'food',
          categoryId: 'dips',
          itemName: dipName,
          src: assigned.src,
          alt: assigned.alt,
          status: assigned.status,
          reviewNote: assigned.reviewNote,
        }
      : {
          key,
          section: 'food',
          categoryId: 'dips',
          itemName: dipName,
          src: null,
          alt: `${dipName} — Choose Your Dip at Bru Baabaa`,
          status: 'pending-shoot',
          reviewNote: 'Awaiting dedicated single-ramekin dip photograph.',
        };
  }

  for (const cat of DRINK_CATEGORIES) {
    for (const item of cat.items) {
      const key = buildMenuItemKey('drink', cat.id, item.name);
      const assigned = UNIQUE_PHOTO_ASSIGNMENTS[key];
      map[key] = assigned
        ? {
            key,
            section: 'drink',
            categoryId: cat.id as AnyCategoryVisualId,
            itemName: item.name,
            src: assigned.src,
            alt: assigned.alt,
            status: assigned.status,
            reviewNote: assigned.reviewNote,
          }
        : {
            key,
            section: 'drink',
            categoryId: cat.id as AnyCategoryVisualId,
            itemName: item.name,
            src: null,
            alt: `${item.name} — ${cat.title} at Bru Baabaa`,
            status: 'pending-shoot',
            reviewNote: 'Awaiting dedicated studio photograph (no duplicate photo assigned).',
          };
    }
  }

  return map;
}

export const MENU_ITEM_IMAGE_MAP: Record<string, MenuItemImageEntry> =
  buildCompleteItemImageMap();

export function getMenuItemImage(
  section: 'food' | 'drink',
  categoryId: AnyCategoryVisualId,
  itemName: string
): MenuItemImageEntry {
  const key = buildMenuItemKey(section, categoryId, itemName);
  return (
    MENU_ITEM_IMAGE_MAP[key] ?? {
      key,
      section,
      categoryId,
      itemName,
      src: null,
      alt: `${itemName} at Bru Baabaa`,
      status: 'pending-shoot',
    }
  );
}

export interface ImageAuditReport {
  totalItems: number;
  verifiedUnique: number;
  needsReview: MenuItemImageEntry[];
  pendingShootCount: number;
  duplicateSrcs: Record<string, string[]>;
}

/**
 * Programmatic verification enforcing zero silent duplicate photo reuse across items.
 */
export function auditMenuImageAssignments(): ImageAuditReport {
  const entries = Object.values(MENU_ITEM_IMAGE_MAP);
  const srcUsage = new Map<string, string[]>();
  const needsReview: MenuItemImageEntry[] = [];
  let verifiedUnique = 0;
  let pendingShootCount = 0;

  for (const entry of entries) {
    if (entry.status === 'verified-unique') verifiedUnique++;
    else if (entry.status === 'needs-review') needsReview.push(entry);
    else pendingShootCount++;

    if (entry.src) {
      const list = srcUsage.get(entry.src) ?? [];
      list.push(entry.key);
      srcUsage.set(entry.src, list);
    }
  }

  const duplicateSrcs: Record<string, string[]> = {};
  for (const [src, keys] of srcUsage.entries()) {
    if (keys.length > 1) {
      duplicateSrcs[src] = keys;
    }
  }

  return {
    totalItems: entries.length,
    verifiedUnique,
    needsReview,
    pendingShootCount,
    duplicateSrcs,
  };
}
