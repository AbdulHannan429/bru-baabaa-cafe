export interface WheelDrinkItem {
  name: string;
  price: string;
}

export interface WheelCategory {
  id: string;
  title: string;
  description: string;
  image: string | null;
  imageAlt: string;
  items: WheelDrinkItem[];
}

export const WHEEL_META = {
  brand: 'bru baabaa',
  specialty: 'Specialty Café',
  title: 'Drink menu',
  tagline: 'Good coffee. Good vibes. Great conversations.',
  hint: 'Swipe or use the arrows to turn the wheel. Tap a drink to bring it forward.',
  footer: 'Prices in ₹. Fresh fruit juice is as per availability.',
} as const;

export const WHEEL_CATEGORIES: WheelCategory[] = [
  {
    id: 'dark-knight',
    title: 'Dark Knight',
    description: 'Espresso coffees, from a sharp shot to creamy lattes. Hot or iced.',
    image: '/assets/wheel/dark-knight.jpg',
    imageAlt: 'Cappuccino in a cup on a saucer',
    items: [
      { name: 'Espresso Shot', price: '230' },
      { name: 'Americano', price: '250' },
      { name: 'Iced Espresso Shot', price: '240' },
      { name: 'Iced Americano', price: '250' },
      { name: 'Cortado', price: '240' },
      { name: 'Cappuccino', price: '270' },
      { name: 'Jaggery Cappuccino', price: '280' },
      { name: 'Salted Caramel Cappuccino', price: '300' },
      { name: 'Flat White', price: '280' },
      { name: 'Latte', price: '280' },
      { name: 'French Vanilla Latte', price: '300' },
      { name: 'Honey Saffron Latte', price: '310' },
      { name: 'Biscoff Latte', price: '340' },
      { name: 'Iced Latte', price: '290' },
    ],
  },
  {
    id: 'manual-brew',
    title: 'Manual Brew',
    description: 'Coffee brewed one cup at a time, by hand, for a clean taste.',
    image: '/assets/wheel/manual-brew.jpg',
    imageAlt: 'Pour-over coffee being brewed',
    items: [
      { name: 'Aeropress', price: '260' },
      { name: 'V60 Pour Over', price: '260' },
      { name: 'Origami', price: '260' },
      { name: 'Ice Pour Over', price: '260' },
    ],
  },
  {
    id: 'matcha',
    title: 'Matcha',
    description: 'Green matcha lattes, hot or iced, with strawberry or mango options.',
    image: '/assets/wheel/matcha.jpg',
    imageAlt: 'Iced matcha in a glass',
    items: [
      { name: 'Matcha Latte', price: '370' },
      { name: 'Iced Matcha', price: '380' },
      { name: 'Iced Strawberry Matcha', price: '380' },
      { name: 'Iced Mango Matcha', price: '380' },
    ],
  },
  {
    id: 'sweet-cafe',
    title: 'Sweet Café Matcha',
    description: 'Mochas, cold coffee and hot chocolate for a sweeter cup.',
    image: '/assets/wheel/sweet-cafe.jpg',
    imageAlt: 'Hot chocolate topped with chocolate drizzle',
    items: [
      { name: 'Classic Cold Coffee', price: '290' },
      { name: 'Cafe Mocha', price: '340' },
      { name: 'Sea Salt Mocha', price: '370' },
      { name: 'Iced Café Mocha', price: '350' },
      { name: 'Vietnamese', price: '310' },
      { name: 'Callebaut Hot Chocolate', price: '360' },
    ],
  },
  {
    id: 'frappe',
    title: 'Frappé',
    description: 'Blended coffees topped with cream, from vanilla to blueberry cheesecake.',
    image: '/assets/wheel/frappe.jpg',
    imageAlt: 'Frappé topped with cream and caramel',
    items: [
      { name: 'French Vanilla', price: '320' },
      { name: 'Caramel Hazelnut', price: '350' },
      { name: 'Nutella Mocha', price: '380' },
      { name: 'Biscoff', price: '380' },
      { name: 'Tangerine Caramel', price: '350' },
      { name: 'Blueberry Cheese Cake', price: '350' },
    ],
  },
  {
    id: 'shakes',
    title: 'Shakes',
    description: 'Thick shakes in flavours like Oreo, Nutella, Biscoff and strawberry.',
    image: '/assets/wheel/shakes.jpg',
    imageAlt: 'Oreo shake topped with cream',
    items: [
      { name: 'Oreo Shake', price: '320' },
      { name: 'Banana Hazelnut Shake', price: '340' },
      { name: 'Nutella Shake', price: '380' },
      { name: 'Desi Protein Shake (S)', price: '380' },
      { name: 'Dry Fruit Shake', price: '400' },
      { name: 'Biscoff Delight', price: '380' },
      { name: 'Strawberry Shake', price: '380' },
    ],
  },
  {
    id: 'cold-brew',
    title: 'Cold Brew & Tonic',
    description: 'Cold brew with cranberry, orange or tonic, served over ice.',
    image: '/assets/wheel/cold-brew.jpg',
    imageAlt: 'Cold brew over ice with an orange slice',
    items: [
      { name: 'Cold Brew', price: '280' },
      { name: 'Cranberry Cold Brew', price: '340' },
      { name: 'Orange Cold Brew', price: '340' },
      { name: 'Cold Brew Tonic', price: '380' },
      { name: 'Espresso Tonic', price: '380' },
    ],
  },
  {
    id: 'mocktails',
    title: 'Signature Mocktails',
    description: 'Our house mocktails, served chilled over ice.',
    image: '/assets/wheel/mocktails.jpg',
    imageAlt: 'Mocktail with orange and rosemary',
    items: [
      { name: 'Coffee Daiquiri', price: '380' },
      { name: 'Heart Attack', price: '380' },
      { name: 'Mango Daiquiri', price: '380' },
      { name: 'Picante', price: '380' },
      { name: 'Cold Brew Passion Spritzer', price: '380' },
    ],
  },
  {
    id: 'mojito',
    title: 'Mojito',
    description: 'Mint and lime mojitos, in classic and fruity flavours.',
    image: '/assets/wheel/mojito.jpg',
    imageAlt: 'Mint mojito with lime',
    items: [
      { name: 'Mint Mojito', price: '310' },
      { name: 'Strawberry Mojito', price: '340' },
      { name: 'Watermelon Mojito', price: '340' },
      { name: 'Black Currant Mojito', price: '340' },
    ],
  },
  {
    id: 'iced-teas',
    title: 'Iced Teas',
    description: 'Iced teas in peach, lemon, green apple and black currant.',
    image: '/assets/wheel/iced-teas.jpg',
    imageAlt: 'Iced tea in a tall glass',
    items: [
      { name: 'Peach Iced Tea', price: '220' },
      { name: 'Lemon Iced Tea', price: '220' },
      { name: 'Green Apple Iced Tea', price: '240' },
      { name: 'Black Currant Iced Tea', price: '240' },
    ],
  },
  {
    id: 'coolers',
    title: 'Coolers',
    description: 'Fruity coolers over ice, from kokum and litchi to alphonso mango.',
    image: '/assets/wheel/coolers.jpg',
    imageAlt: 'Green cooler with lime slices',
    items: [
      { name: 'Kokum', price: '190' },
      { name: 'Green Apple', price: '190' },
      { name: 'Litchi', price: '190' },
      { name: 'Raw Mango', price: '190' },
      { name: 'Kiwi', price: '190' },
      { name: 'Orange', price: '190' },
      { name: 'Strawberry', price: '220' },
      { name: 'Alphonso Mango', price: '220' },
    ],
  },
  {
    id: 'hot-teas',
    title: 'Hot Teas',
    description: 'Teas served by the cup or the pot, from masala chai to English breakfast.',
    image: '/assets/wheel/hot-teas.jpg',
    imageAlt: 'Glass teapot of brewed tea',
    items: [
      { name: 'Masala Chai', price: '210 cup' },
      { name: 'Hibiscus', price: '190 cup · 280 pot' },
      { name: 'Oolong Rose', price: '190 cup · 280 pot' },
      { name: 'Lemongrass Ginger', price: '190 cup · 280 pot' },
      { name: 'Assam', price: '190 cup · 280 pot' },
      { name: 'Darjeeling', price: '190 cup · 280 pot' },
      { name: 'English Breakfast', price: 'tbc' },
    ],
  },
  {
    id: 'juice',
    title: 'Juice & Kombucha',
    description: 'Fresh fruit juice, made as per availability, and chilled kombucha.',
    image: '/assets/wheel/juice.jpg',
    imageAlt: 'Glasses of orange juice and kombucha bottles',
    items: [
      { name: 'Fresh Fruit Juice', price: '310' },
      { name: 'Kombucha', price: '280' },
    ],
  },
  {
    id: 'add-ons',
    title: 'Add-ons',
    description: 'Add a syrup for ₹50, or choose almond or oat milk for ₹100.',
    image: null,
    imageAlt: '',
    items: [
      { name: 'Vanilla Syrup', price: '₹50' },
      { name: 'Hazelnut Syrup', price: '₹50' },
      { name: 'Irish Syrup', price: '₹50' },
      { name: 'Tiramisu Syrup', price: '₹50' },
      { name: 'Almond Milk', price: '₹100' },
      { name: 'Oat Milk', price: '₹100' },
    ],
  },
];

export function formatDrinkDisplayPrice(price: string): string {
  const trimmed = price.trim();
  if (!trimmed) return '';
  if (trimmed.toLowerCase() === 'tbc' || trimmed.startsWith('₹')) {
    return trimmed;
  }
  return `₹${trimmed}`;
}
