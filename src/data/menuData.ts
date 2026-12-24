export type HeroBeverageId =
  | 'salted-caramel-cappuccino'
  | 'iced-strawberry-matcha'
  | 'callebaut-hot-chocolate'
  | 'cold-brew-tonic'
  | 'iced-mango-matcha';

export interface HeroBeverage {
  id: HeroBeverageId;
  name: string;
  category: string;
  price: number;
  serveStyle: string;
  theme: {
    bgTop: string;
    bgBottom: string;
    spotlight: string;
    ink: string;
    mutedInk: string;
    accent: string;
    surfaceTint: string;
  };
}

/**
 * Curated hero showcase entries strictly referencing authentic items and ₹ prices
 * from the Bru Baabaa Drink Menu without invented descriptions.
 */
export const HERO_BEVERAGES: HeroBeverage[] = [
  {
    id: 'salted-caramel-cappuccino',
    name: 'Salted Caramel Cappuccino',
    category: 'Dark Knight',
    price: 300,
    serveStyle: 'Drink Menu · Hot Serve',
    theme: {
      bgTop: '#F6EFE4',
      bgBottom: '#DECAB0',
      spotlight: 'rgba(182, 126, 68, 0.22)',
      ink: '#24160F',
      mutedInk: 'rgba(36, 22, 15, 0.68)',
      accent: '#8B4D24',
      surfaceTint: 'rgba(255, 251, 245, 0.74)',
    },
  },
  {
    id: 'iced-strawberry-matcha',
    name: 'Iced Strawberry Matcha',
    category: 'Matcha',
    price: 380,
    serveStyle: 'Drink Menu · Iced Serve',
    theme: {
      bgTop: '#F4F2E8',
      bgBottom: '#D6DFC8',
      spotlight: 'rgba(116, 152, 92, 0.24)',
      ink: '#1E271A',
      mutedInk: 'rgba(30, 39, 26, 0.68)',
      accent: '#4F7742',
      surfaceTint: 'rgba(252, 252, 247, 0.74)',
    },
  },
  {
    id: 'callebaut-hot-chocolate',
    name: 'Callebaut Hot Chocolate',
    category: 'Sweet Café Matcha',
    price: 360,
    serveStyle: 'Drink Menu · Hot Serve',
    theme: {
      bgTop: '#EFE4D7',
      bgBottom: '#CBB199',
      spotlight: 'rgba(112, 62, 36, 0.24)',
      ink: '#23130D',
      mutedInk: 'rgba(35, 19, 13, 0.70)',
      accent: '#5A2D18',
      surfaceTint: 'rgba(253, 248, 242, 0.74)',
    },
  },
  {
    id: 'cold-brew-tonic',
    name: 'Cold Brew Tonic',
    category: 'Cold Brew & Tonic',
    price: 380,
    serveStyle: 'Drink Menu · Iced Serve',
    theme: {
      bgTop: '#F8EFE2',
      bgBottom: '#E3C39D',
      spotlight: 'rgba(214, 134, 48, 0.24)',
      ink: '#25170E',
      mutedInk: 'rgba(37, 23, 14, 0.68)',
      accent: '#B45D1C',
      surfaceTint: 'rgba(255, 250, 243, 0.74)',
    },
  },
  {
    id: 'iced-mango-matcha',
    name: 'Iced Mango Matcha',
    category: 'Matcha',
    price: 380,
    serveStyle: 'Drink Menu · Iced Serve',
    theme: {
      bgTop: '#F9F0DD',
      bgBottom: '#E4D29E',
      spotlight: 'rgba(218, 160, 42, 0.25)',
      ink: '#241B0F',
      mutedInk: 'rgba(36, 27, 15, 0.68)',
      accent: '#8B6816',
      surfaceTint: 'rgba(255, 252, 245, 0.74)',
    },
  },
];

export interface MenuItem {
  name: string;
  price?: number;
  potPrice?: number;
  note?: string;
}

export interface MenuCategory {
  id: string;
  title: string;
  section: 'drink' | 'food';
  subtitle?: string;
  items: MenuItem[];
}

export const DRINK_CATEGORIES: MenuCategory[] = [
  {
    id: 'dark-knight',
    title: 'Dark Knight',
    section: 'drink',
    items: [
      { name: 'Espresso Shot', price: 230 },
      { name: 'Americano', price: 250 },
      { name: 'Iced Espresso Shot', price: 240 },
      { name: 'Iced Americano', price: 250 },
      { name: 'Cortado', price: 240 },
      { name: 'Cappuccino', price: 270 },
      { name: 'Jaggery Cappuccino', price: 280 },
      { name: 'Salted Caramel Cappuccino', price: 300 },
      { name: 'Flat White', price: 280 },
      { name: 'Latte', price: 280 },
      { name: 'French Vanilla Latte', price: 300 },
      { name: 'Honey Saffron Latte', price: 310 },
      { name: 'Biscoff Latte', price: 340 },
      { name: 'Iced Latte', price: 290 },
    ],
  },
  {
    id: 'manual-brew',
    title: 'Manual Brew',
    section: 'drink',
    items: [
      { name: 'Aeropress', price: 260 },
      { name: 'V60 Pour Over', price: 260 },
      { name: 'Origami', price: 260 },
      { name: 'Ice Pour Over', price: 260 },
    ],
  },
  {
    id: 'matcha',
    title: 'Matcha',
    section: 'drink',
    items: [
      { name: 'Matcha Latte', price: 370 },
      { name: 'Iced Matcha', price: 380 },
      { name: 'Iced Strawberry Matcha', price: 380 },
      { name: 'Iced Mango Matcha', price: 380 },
    ],
  },
  {
    id: 'sweet-cafe-matcha',
    title: 'Sweet Café Matcha',
    section: 'drink',
    items: [
      { name: 'Classic Cold Coffee', price: 290 },
      { name: 'Cafe Mocha', price: 340 },
      { name: 'Sea Salt Mocha', price: 370 },
      { name: 'Iced Café Mocha', price: 350 },
      { name: 'Vietnamese', price: 310 },
      { name: 'Callebaut Hot Chocolate', price: 360 },
    ],
  },
  {
    id: 'frappe',
    title: 'Frappé',
    section: 'drink',
    items: [
      { name: 'French Vanilla', price: 320 },
      { name: 'Caramel Hazelnut', price: 350 },
      { name: 'Nutella Mocha', price: 380 },
      { name: 'Biscoff', price: 380 },
      { name: 'Tangerine Caramel', price: 350 },
      { name: 'Blueberry Cheese Cake', price: 350 },
    ],
  },
  {
    id: 'signature-mocktails',
    title: 'Signature Mocktails',
    section: 'drink',
    items: [
      { name: 'Coffee Daiquiri', price: 380 },
      { name: 'Heart Attack', price: 380 },
      { name: 'Mango Daiquiri', price: 380 },
      { name: 'Picante', price: 380 },
      { name: 'Cold Brew Passion Spritzer', price: 380 },
    ],
  },
  {
    id: 'shakes',
    title: 'Shakes',
    section: 'drink',
    items: [
      { name: 'Oreo Shake', price: 320 },
      { name: 'Banana Hazelnut Shake', price: 340 },
      { name: 'Nutella Shake', price: 380 },
      { name: 'Desi Protein Shake (S)', price: 380 },
      { name: 'Dry Fruit Shake', price: 400 },
      { name: 'Biscoff Delight', price: 380 },
      { name: 'Strawberry Shake', price: 380 },
    ],
  },
  {
    id: 'cold-brew-tonic',
    title: 'Cold Brew & Tonic',
    section: 'drink',
    items: [
      { name: 'Cold Brew', price: 280 },
      { name: 'Cranberry Cold Brew', price: 340 },
      { name: 'Orange Cold Brew', price: 340 },
      { name: 'Cold Brew Tonic', price: 380 },
      { name: 'Espresso Tonic', price: 380 },
    ],
  },
  {
    id: 'mojito',
    title: 'Mojito',
    section: 'drink',
    items: [
      { name: 'Mint Mojito', price: 310 },
      { name: 'Strawberry Mojito', price: 340 },
      { name: 'Watermelon Mojito', price: 340 },
      { name: 'Black Currant Mojito', price: 340 },
    ],
  },
  {
    id: 'iced-teas',
    title: 'Iced Teas',
    section: 'drink',
    items: [
      { name: 'Peach Iced Tea', price: 220 },
      { name: 'Lemon Iced Tea', price: 220 },
      { name: 'Green Apple Iced Tea', price: 240 },
      { name: 'Black Currant Iced Tea', price: 240 },
    ],
  },
  {
    id: 'coolers',
    title: 'Coolers',
    section: 'drink',
    items: [
      { name: 'Kokum', price: 190 },
      { name: 'Green Apple', price: 190 },
      { name: 'Litchi', price: 190 },
      { name: 'Raw Mango', price: 190 },
      { name: 'Kiwi', price: 190 },
      { name: 'Orange', price: 190 },
      { name: 'Strawberry', price: 220 },
      { name: 'Alphonso Mango', price: 220 },
    ],
  },
  {
    id: 'hot-teas',
    title: 'Hot Teas',
    section: 'drink',
    subtitle: 'By Cup / By Pot',
    items: [
      { name: 'Masala Chai', price: 210, note: 'By Cup' },
      { name: 'Hibiscus', price: 190, potPrice: 280 },
      { name: 'Oolong Rose', price: 190, potPrice: 280 },
      { name: 'Lemongrass Ginger', price: 190, potPrice: 280 },
      { name: 'Assam', price: 190, potPrice: 280 },
      { name: 'Darjeeling', price: 190, potPrice: 280 },
      { name: 'English Breakfast', note: 'By Cup / By Pot' },
    ],
  },
  {
    id: 'fresh-juice-kombucha',
    title: 'Fresh Juice & Kombucha',
    section: 'drink',
    items: [
      { name: 'Fresh Fruit Juice', price: 310, note: 'As per availability' },
      { name: 'Kombucha', price: 280 },
    ],
  },
];

export const DRINK_ADD_ONS: MenuItem[] = [
  { name: 'Vanilla Syrup', price: 50 },
  { name: 'Hazelnut Syrup', price: 50 },
  { name: 'Irish Syrup', price: 50 },
  { name: 'Tiramisu Syrup', price: 50 },
  { name: 'Almond Milk', price: 100 },
  { name: 'Oat Milk', price: 100 },
];

export const FOOD_CATEGORIES: MenuCategory[] = [
  {
    id: 'sandwich',
    title: 'Sandwich',
    section: 'food',
    items: [
      { name: 'Bombay Sandwich', price: 220 },
      { name: 'Cheese Sandwich', price: 240 },
      { name: 'Veg Grill Sandwich', price: 290 },
      { name: 'Mushroom Cheese Sandwich', price: 320 },
      { name: 'Paneer Cheese Sandwich', price: 350 },
      { name: 'Egg mayonnaise', price: 220 },
      { name: 'Masala Omelette', price: 250 },
      { name: 'Scrambled egg', price: 350 },
      { name: 'Chicken Cheese Sandwich', price: 330 },
      { name: 'Chicken Afghani', price: 350 },
      { name: 'Chicken Tandoori', price: 350 },
    ],
  },
  {
    id: 'pizza',
    title: 'Pizza',
    section: 'food',
    items: [
      { name: 'Cheese Chilli Toast', price: 320 },
      { name: 'Margherita Pizza', price: 350 },
      { name: 'Garden Fresh Pizza', price: 410 },
      { name: 'Chicken Pizza', price: 480 },
    ],
  },
  {
    id: 'fries-nachos',
    title: 'Fries & Nachos',
    section: 'food',
    items: [
      { name: 'Classic Salted', price: 220 },
      { name: 'Peri Peri', price: 240 },
      { name: 'Cheesey', price: 260 },
      { name: 'Paneer / Chicken Loaded', price: 320 },
      { name: 'Chicken Nugget (10 pcs)', price: 240 },
      { name: 'Chicken popcorn (10 pcs)', price: 240 },
    ],
  },
  {
    id: 'hummus-pita',
    title: 'Hummus & Pita',
    section: 'food',
    items: [
      { name: 'Smokey Garlic', price: 380 },
      { name: 'Paprika', price: 380 },
      { name: 'Parsley', price: 380 },
      { name: 'Zatar Pita', price: 30 },
    ],
  },
  {
    id: 'salads',
    title: 'Salads',
    section: 'food',
    items: [
      { name: 'Paneer Hummus Salad', price: 470 },
      { name: 'Chicken Hummus Salad', price: 470 },
    ],
  },
];

export const FOOD_DIPS = {
  price: 50,
  options: [
    'Mayo (Eggless)',
    'Honey Mustard Dip',
    'Mint Dip',
    'Cheese Dip',
    'Chipotle Dip',
    'Peri Peri Dip',
    'Tandoori Dip',
  ],
};

export const FOOD_ADD_ONS: MenuItem[] = [
  { name: 'Extra Cheese / Cheese Dip', price: 50 },
  { name: 'Extra Pita', price: 30 },
  { name: 'Extra Paneer', price: 100 },
  { name: 'Extra Chicken', price: 100 },
];
