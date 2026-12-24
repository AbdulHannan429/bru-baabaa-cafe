import type { HeroBeverageId } from '../data/menuData';

export const BRAND_IDENTITY = {
  name: 'bru baabaa',
  subtitle: 'Specialty Café',
  drinkTagline: 'GOOD COFFEE. GOOD VIBES. GREAT CONVERSATIONS.',
  foodTagline: 'GOOD FOOD. GOOD MOOD. GREAT COFFEE.',
  instagram: '@brubaabaa.cafe',
  priceNote: 'All prices are in ₹ and inclusive of taxes.',
  freshnessNote: 'We use fresh ingredients daily.',
} as const;

export interface HeroMediaAsset {
  src: string;
  alt: string;
  desktopPosition: string;
  mobilePosition: string;
}

export const HERO_BEVERAGE_MEDIA: Record<HeroBeverageId, HeroMediaAsset> = {
  'salted-caramel-cappuccino': {
    src: '/src/assets/images/hero_salted_caramel_cappuccino_1798022369915.jpg',
    alt: 'Salted Caramel Cappuccino in matte stoneware cup with rosetta latte art, amber caramel drizzle, and flaky sea salt on dark travertine stone',
    desktopPosition: '70% 54%',
    mobilePosition: '74% 58%',
  },
  'iced-strawberry-matcha': {
    src: '/src/assets/images/hero_iced_strawberry_matcha_1798022369126.jpg',
    alt: 'Iced Strawberry Matcha layered in a tall fluted crystal glass with crushed ruby strawberry, cold milk, and ceremonial matcha',
    desktopPosition: '72% 48%',
    mobilePosition: '72% 42%',
  },
  'callebaut-hot-chocolate': {
    src: '/src/assets/images/hero_callebaut_hot_chocolate_1798022370838.jpg',
    alt: 'Callebaut Belgian Hot Chocolate in dark matte ceramic cup topped with whipped vanilla cream, cocoa dust, and dark chocolate curls',
    desktopPosition: '68% 52%',
    mobilePosition: '66% 52%',
  },
  'cold-brew-tonic': {
    src: '/src/assets/images/hero_cold_brew_tonic_1798022371562.jpg',
    alt: 'Cold Brew Tonic in a cut crystal highball glass with rising carbonation, amber coffee float, dehydrated orange wheel, and rosemary sprig',
    desktopPosition: '72% 46%',
    mobilePosition: '72% 40%',
  },
  'iced-mango-matcha': {
    src: '/src/assets/images/hero_iced_mango_matcha_1798022372641.jpg',
    alt: 'Iced Mango Matcha layered with golden Alphonso mango puree, chilled milk, and emerald ceremonial matcha over crystal ice',
    desktopPosition: '72% 48%',
    mobilePosition: '72% 44%',
  },
};

export const PRINT_MENU_ASSETS = {
  drinkMenuBoard: {
    src: '/assets/aistudio/IMG-20261223-WA0005_08210284.jpg',
    alt: 'Bru Baabaa Specialty Café Drink Menu',
    title: 'Bru Baabaa — Drink Menu',
    label: 'Drink Menu Board',
  },
  foodMenuBoard: {
    src: '/assets/aistudio/IMG-20261223-WA0004_f370a909.jpg',
    alt: 'Bru Baabaa Specialty Café Food Menu',
    title: 'Bru Baabaa — Food Menu',
    label: 'Food Menu Board',
  },
} as const;

export type FoodCourseId =
  | 'sandwich'
  | 'pizza'
  | 'fries-nachos'
  | 'hummus-pita'
  | 'salads'
  | 'dips';

export type DrinkCourseId =
  | 'dark-knight'
  | 'manual-brew'
  | 'matcha'
  | 'sweet-cafe-matcha'
  | 'frappe'
  | 'signature-mocktails'
  | 'shakes'
  | 'cold-brew-tonic'
  | 'mojito'
  | 'iced-teas'
  | 'coolers'
  | 'hot-teas'
  | 'fresh-juice-kombucha';

export type AnyCategoryVisualId = FoodCourseId | DrinkCourseId;

export interface CategoryVisual {
  id: AnyCategoryVisualId;
  section: 'food' | 'drink';
  title: string;
  src?: string;
  alt: string;
  priceRange: string;
  itemCountLabel: string;
  spotlightItem: string;
  accentHex: string;
  plateTheme: {
    from: string;
    to: string;
    ink: string;
    accent: string;
    motif: 'espresso' | 'leaf' | 'citrus' | 'berry' | 'tea' | 'foam';
  };
}

export interface FoodCategoryVisual extends CategoryVisual {
  id: FoodCourseId;
  section: 'food';
  src: string;
}

export const FOOD_CATEGORY_VISUALS: Record<FoodCourseId, FoodCategoryVisual> = {
  sandwich: {
    id: 'sandwich',
    section: 'food',
    title: 'Sandwich',
    src: '/src/assets/images/food_sandwich_panini_1798016519861.jpg',
    alt: 'Grilled sandwich plated with fresh greens and dipping sauce at Bru Baabaa',
    priceRange: '₹220 – ₹350',
    itemCountLabel: '11 Classics',
    spotlightItem: 'Bombay Sandwich · Paneer Cheese · Chicken Tandoori',
    accentHex: '#8B4D24',
    plateTheme: { from: '#F5EDE1', to: '#E3CEB4', ink: '#24160F', accent: '#8B4D24', motif: 'leaf' },
  },
  pizza: {
    id: 'pizza',
    section: 'food',
    title: 'Pizza',
    src: '/src/assets/images/food_artisan_pizza_1798016520129.jpg',
    alt: 'Artisanal stone-baked pizza on wooden board with fresh basil',
    priceRange: '₹320 – ₹480',
    itemCountLabel: '4 Oven Plates',
    spotlightItem: 'Cheese Chilli Toast · Margherita · Garden Fresh · Chicken',
    accentHex: '#B44B1E',
    plateTheme: { from: '#F7EBE0', to: '#E3C3A8', ink: '#24160F', accent: '#B44B1E', motif: 'leaf' },
  },
  'fries-nachos': {
    id: 'fries-nachos',
    section: 'food',
    title: 'Fries & Nachos',
    src: '/src/assets/images/food_loaded_fries_1798016522150.jpg',
    alt: 'Loaded fries and nachos topped with cheese drizzle and jalapeños',
    priceRange: '₹220 – ₹320',
    itemCountLabel: '6 Shareables',
    spotlightItem: 'Peri Peri · Cheesey · Paneer / Chicken Loaded',
    accentHex: '#A6631B',
    plateTheme: { from: '#F8F0E0', to: '#E6CFA6', ink: '#24160F', accent: '#A6631B', motif: 'citrus' },
  },
  'hummus-pita': {
    id: 'hummus-pita',
    section: 'food',
    title: 'Hummus & Pita',
    src: '/src/assets/images/food_hummus_pita_1798016524348.jpg',
    alt: 'Creamy chickpea hummus drizzled with olive oil and warm Zatar pita wedges',
    priceRange: '₹30 – ₹380',
    itemCountLabel: '4 Plates',
    spotlightItem: 'Smokey Garlic · Paprika · Parsley · Zatar Pita',
    accentHex: '#7B602B',
    plateTheme: { from: '#F6F0E4', to: '#DFD2B6', ink: '#24160F', accent: '#7B602B', motif: 'leaf' },
  },
  salads: {
    id: 'salads',
    section: 'food',
    title: 'Salads',
    src: '/src/assets/images/food_hummus_salad_1798016522354.jpg',
    alt: 'Fresh bowl salad with hummus, greens, cherry tomatoes, and grilled paneer',
    priceRange: '₹470',
    itemCountLabel: '2 Bowls',
    spotlightItem: 'Paneer Hummus Salad · Chicken Hummus Salad',
    accentHex: '#4E7242',
    plateTheme: { from: '#EEF2E6', to: '#CFDBC0', ink: '#1D281A', accent: '#4E7242', motif: 'leaf' },
  },
  dips: {
    id: 'dips',
    section: 'food',
    title: 'Choose Your Dip',
    src: '/src/assets/images/food_dips_platter_1798016525015.jpg',
    alt: 'Assortment of café dipping sauces including honey mustard, mint, cheese, and chipotle',
    priceRange: '₹50',
    itemCountLabel: '7 House Dips',
    spotlightItem: 'Mayo (Eggless) · Honey Mustard · Chipotle · Peri Peri',
    accentHex: '#8E4125',
    plateTheme: { from: '#F6ECE2', to: '#E0C6B2', ink: '#24160F', accent: '#8E4125', motif: 'foam' },
  },
};

export const DRINK_CATEGORY_VISUALS: Record<DrinkCourseId, CategoryVisual> = {
  'dark-knight': {
    id: 'dark-knight',
    section: 'drink',
    title: 'Dark Knight',
    src: '/src/assets/images/drink_espresso_latte_1798018669347.jpg',
    alt: 'Speckled stoneware cappuccino with rosetta latte art and roasted beans',
    priceRange: '₹230 – ₹340',
    itemCountLabel: '14 Espresso Classics',
    spotlightItem: 'Cortado · Salted Caramel Cappuccino · Biscoff Latte',
    accentHex: '#6F3A18',
    plateTheme: { from: '#F4EBE0', to: '#DAC3A8', ink: '#24160F', accent: '#6F3A18', motif: 'espresso' },
  },
  'manual-brew': {
    id: 'manual-brew',
    section: 'drink',
    title: 'Manual Brew',
    src: '/src/assets/images/drink_manual_brew_1798018668638.jpg',
    alt: 'Glass V60 pour-over carafe brewing amber specialty coffee',
    priceRange: '₹260',
    itemCountLabel: '4 Pour Methods',
    spotlightItem: 'Aeropress · V60 Pour Over · Origami · Ice Pour Over',
    accentHex: '#8A4B1F',
    plateTheme: { from: '#F6EFE4', to: '#E1CCB2', ink: '#24160F', accent: '#8A4B1F', motif: 'espresso' },
  },
  matcha: {
    id: 'matcha',
    section: 'drink',
    title: 'Matcha',
    src: '/src/assets/images/drink_iced_matcha_1798018668986.jpg',
    alt: 'Layered iced ceremonial matcha latte in fluted glass with matcha bowl',
    priceRange: '₹370 – ₹380',
    itemCountLabel: '4 Ceremonial Serves',
    spotlightItem: 'Matcha Latte · Iced Strawberry Matcha · Iced Mango Matcha',
    accentHex: '#466E3C',
    plateTheme: { from: '#EFF2E7', to: '#CDD9BE', ink: '#1D281A', accent: '#466E3C', motif: 'leaf' },
  },
  'sweet-cafe-matcha': {
    id: 'sweet-cafe-matcha',
    section: 'drink',
    title: 'Sweet Café Matcha',
    src: '/src/assets/images/drink_hot_chocolate_1798018669394.jpg',
    alt: 'Rich Callebaut hot chocolate topped with whipped cream and chocolate curls',
    priceRange: '₹290 – ₹370',
    itemCountLabel: '6 Indulgences',
    spotlightItem: 'Sea Salt Mocha · Vietnamese · Callebaut Hot Chocolate',
    accentHex: '#592B16',
    plateTheme: { from: '#EFE4D7', to: '#CDB29A', ink: '#24160F', accent: '#592B16', motif: 'foam' },
  },
  frappe: {
    id: 'frappe',
    section: 'drink',
    title: 'Frappé',
    src: '/src/assets/images/drink_artisan_shake_1798018668468.jpg',
    alt: 'Tall fluted glass caramel hazelnut frappe with whipped cream and toasted nuts',
    priceRange: '₹320 – ₹380',
    itemCountLabel: '6 Blended Chills',
    spotlightItem: 'Caramel Hazelnut · Nutella Mocha · Biscoff',
    accentHex: '#9A5B21',
    plateTheme: { from: '#F6EDE0', to: '#E3C8A6', ink: '#24160F', accent: '#9A5B21', motif: 'foam' },
  },
  'signature-mocktails': {
    id: 'signature-mocktails',
    section: 'drink',
    title: 'Signature Mocktails',
    alt: 'Bru Baabaa signature mocktail collection',
    priceRange: '₹380',
    itemCountLabel: '5 House Pours',
    spotlightItem: 'Coffee Daiquiri · Picante · Cold Brew Passion Spritzer',
    accentHex: '#A64622',
    plateTheme: { from: '#F4E6DA', to: '#D8B196', ink: '#28140C', accent: '#A64622', motif: 'citrus' },
  },
  shakes: {
    id: 'shakes',
    section: 'drink',
    title: 'Shakes',
    alt: 'Bru Baabaa thick café shakes collection',
    priceRange: '₹320 – ₹400',
    itemCountLabel: '7 Thick Shakes',
    spotlightItem: 'Oreo Shake · Nutella Shake · Biscoff Delight · Dry Fruit',
    accentHex: '#6A4024',
    plateTheme: { from: '#EFE6DA', to: '#D1B89E', ink: '#24160F', accent: '#6A4024', motif: 'foam' },
  },
  'cold-brew-tonic': {
    id: 'cold-brew-tonic',
    section: 'drink',
    title: 'Cold Brew & Tonic',
    src: '/src/assets/images/drink_cold_brew_tonic_1798018667427.jpg',
    alt: 'Crystal iced cold brew tonic with orange wheel and rosemary garnish',
    priceRange: '₹280 – ₹380',
    itemCountLabel: '5 Slow-Steeped',
    spotlightItem: 'Cold Brew · Orange Cold Brew · Espresso Tonic',
    accentHex: '#B15A19',
    plateTheme: { from: '#F7EDE0', to: '#E2C099', ink: '#24160F', accent: '#B15A19', motif: 'citrus' },
  },
  mojito: {
    id: 'mojito',
    section: 'drink',
    title: 'Mojito',
    alt: 'Bru Baabaa chilled mojito collection',
    priceRange: '₹310 – ₹340',
    itemCountLabel: '4 Refreshers',
    spotlightItem: 'Mint · Strawberry · Watermelon · Black Currant',
    accentHex: '#3D6B4A',
    plateTheme: { from: '#EAF1EB', to: '#C5D8C8', ink: '#17271C', accent: '#3D6B4A', motif: 'leaf' },
  },
  'iced-teas': {
    id: 'iced-teas',
    section: 'drink',
    title: 'Iced Teas',
    alt: 'Bru Baabaa chilled iced teas collection',
    priceRange: '₹220 – ₹240',
    itemCountLabel: '4 Brewed Chills',
    spotlightItem: 'Peach · Lemon · Green Apple · Black Currant',
    accentHex: '#9C5921',
    plateTheme: { from: '#F6EDE0', to: '#E2C7A4', ink: '#26170C', accent: '#9C5921', motif: 'tea' },
  },
  coolers: {
    id: 'coolers',
    section: 'drink',
    title: 'Coolers',
    alt: 'Bru Baabaa fruit coolers collection',
    priceRange: '₹190 – ₹220',
    itemCountLabel: '8 Fruit Coolers',
    spotlightItem: 'Kokum · Raw Mango · Litchi · Alphonso Mango',
    accentHex: '#9A6C1B',
    plateTheme: { from: '#F8F0DC', to: '#E6D09E', ink: '#261D0D', accent: '#9A6C1B', motif: 'citrus' },
  },
  'hot-teas': {
    id: 'hot-teas',
    section: 'drink',
    title: 'Hot Teas',
    alt: 'Bru Baabaa loose-leaf hot teas by cup and pot',
    priceRange: '₹190 – ₹280',
    itemCountLabel: '7 Infusions',
    spotlightItem: 'Masala Chai · Oolong Rose · Darjeeling · Assam',
    accentHex: '#7A3E36',
    plateTheme: { from: '#F3E9E4', to: '#D9C0B6', ink: '#271713', accent: '#7A3E36', motif: 'tea' },
  },
  'fresh-juice-kombucha': {
    id: 'fresh-juice-kombucha',
    section: 'drink',
    title: 'Fresh Juice & Kombucha',
    alt: 'Fresh seasonal fruit juice and craft kombucha',
    priceRange: '₹280 – ₹310',
    itemCountLabel: '2 Seasonal Pours',
    spotlightItem: 'Fresh Fruit Juice · Kombucha',
    accentHex: '#A65B1C',
    plateTheme: { from: '#F6ECDF', to: '#E2C3A1', ink: '#27170C', accent: '#A65B1C', motif: 'berry' },
  },
};

export const ALL_CATEGORY_VISUALS: Record<AnyCategoryVisualId, CategoryVisual> = {
  ...FOOD_CATEGORY_VISUALS,
  ...DRINK_CATEGORY_VISUALS,
};
