export interface FoodWheelItem {
  name: string;
  price: string;
  /** Unique photo strictly for this specific dish — never reused across dishes. */
  image?: string | null;
  imageAlt?: string;
}

export interface FoodWheelCategory {
  id: string;
  title: string;
  description: string;
  image: string | null;
  imageAlt: string;
  items: FoodWheelItem[];
}

export const FOOD_WHEEL_META = {
  title: 'Food menu',
  tagline: 'Good food. Good mood. Great coffee.',
  hint: 'Swipe or use the arrows to turn the wheel. Tap a dish to bring it forward.',
  footer: 'All prices are in ₹ and inclusive of taxes.',
} as const;

/**
 * Verbatim food menu extracted from the original bru baabaa Food Menu board
 * (IMG-20261223-WA0004_f370a909.jpg) and src/data/menuData.ts.
 *
 * Strictly zero invented items, zero renames, and zero photo reuse across dishes.
 * Dishes without their own dedicated photo keep `image: null` and render a clean text card.
 */
export const FOOD_WHEEL_CATEGORIES: FoodWheelCategory[] = [
  {
    id: 'food-sandwich',
    title: 'Sandwich',
    description: '11 grilled and classic sandwiches, from Bombay and cheese to egg and tandoori chicken.',
    image: '/src/assets/images/food_sandwich_panini_1798016519861.jpg',
    imageAlt: 'Grilled cheese sandwich served on a ceramic plate',
    items: [
      {
        name: 'Bombay Sandwich',
        price: '220',
        image: '/src/assets/images/food_bombay_sandwich_1798022642572.jpg',
        imageAlt: 'Bombay Sandwich with green chutney and vegetables',
      },
      {
        name: 'Cheese Sandwich',
        price: '240',
        image: '/src/assets/images/food_sandwich_panini_1798016519861.jpg',
        imageAlt: 'Grilled Cheese Sandwich',
      },
      { name: 'Veg Grill Sandwich', price: '290', image: null },
      { name: 'Mushroom Cheese Sandwich', price: '320', image: null },
      { name: 'Paneer Cheese Sandwich', price: '350', image: null },
      { name: 'Egg mayonnaise', price: '220', image: null },
      {
        name: 'Masala Omelette',
        price: '250',
        image: '/src/assets/images/food_masala_omelette_1798022646715.jpg',
        imageAlt: 'Masala Omelette served with toast',
      },
      { name: 'Scrambled egg', price: '350', image: null },
      { name: 'Chicken Cheese Sandwich', price: '330', image: null },
      { name: 'Chicken Afghani', price: '350', image: null },
      {
        name: 'Chicken Tandoori',
        price: '350',
        image: '/src/assets/images/food_chicken_tandoori_sandwich_1798022645193.jpg',
        imageAlt: 'Chicken Tandoori grilled sandwich',
      },
    ],
  },
  {
    id: 'food-pizza',
    title: 'Pizza',
    description: 'Cheese chilli toast and handcrafted pizzas.',
    image: '/src/assets/images/food_artisan_pizza_1798016520129.jpg',
    imageAlt: 'Margherita Pizza on a wooden board',
    items: [
      {
        name: 'Cheese Chilli Toast',
        price: '320',
        image: '/src/assets/images/food_cheese_chilli_toast_1798022646291.jpg',
        imageAlt: 'Cheese Chilli Toast topped with melted cheese and green chillies',
      },
      {
        name: 'Margherita Pizza',
        price: '350',
        image: '/src/assets/images/food_artisan_pizza_1798016520129.jpg',
        imageAlt: 'Margherita Pizza with fresh basil and tomatoes',
      },
      { name: 'Garden Fresh Pizza', price: '410', image: null },
      { name: 'Chicken Pizza', price: '480', image: null },
    ],
  },
  {
    id: 'food-fries-nachos',
    title: 'Fries & Nachos',
    description: 'Seasoned fries, loaded bowls, nuggets and chicken popcorn.',
    image: '/src/assets/images/food_loaded_fries_1798016522150.jpg',
    imageAlt: 'Loaded fries and nachos with melted cheese and jalapenos',
    items: [
      { name: 'Classic Salted', price: '220', image: null },
      { name: 'Peri Peri', price: '240', image: null },
      { name: 'Cheesey', price: '260', image: null },
      {
        name: 'Paneer / Chicken Loaded',
        price: '320',
        image: '/src/assets/images/food_loaded_fries_1798016522150.jpg',
        imageAlt: 'Paneer or Chicken Loaded fries and nachos',
      },
      {
        name: 'Chicken Nugget (10 pcs)',
        price: '240',
        image: '/src/assets/images/food_chicken_nuggets_1798022645951.jpg',
        imageAlt: 'Chicken Nugget (10 pcs) served with dip',
      },
      { name: 'Chicken popcorn (10 pcs)', price: '240', image: null },
    ],
  },
  {
    id: 'food-hummus-pita',
    title: 'Hummus & Pita',
    description: 'Creamy hummus flavours served with warm zatar pita.',
    image: '/src/assets/images/food_hummus_pita_1798016524348.jpg',
    imageAlt: 'Hummus bowl with chickpeas and zatar pita wedges',
    items: [
      { name: 'Smokey Garlic', price: '380', image: null },
      { name: 'Paprika', price: '380', image: null },
      { name: 'Parsley', price: '380', image: null },
      { name: 'Zatar Pita', price: '30', image: null },
    ],
  },
  {
    id: 'food-salads',
    title: 'Salads',
    description: 'Fresh hummus salad bowls with paneer or chicken.',
    image: '/src/assets/images/food_hummus_salad_1798016522354.jpg',
    imageAlt: 'Paneer Hummus Salad bowl',
    items: [
      {
        name: 'Paneer Hummus Salad',
        price: '470',
        image: '/src/assets/images/food_hummus_salad_1798016522354.jpg',
        imageAlt: 'Paneer Hummus Salad with olives, cucumbers, tomatoes and hummus',
      },
      {
        name: 'Chicken Hummus Salad',
        price: '470',
        image: '/src/assets/images/food_chicken_hummus_salad_1798022645116.jpg',
        imageAlt: 'Chicken Hummus Salad with grilled chicken and fresh greens',
      },
    ],
  },
  {
    id: 'food-dips',
    title: 'Choose Your Dip',
    description: 'All dips at ₹50 each.',
    image: '/src/assets/images/food_dips_platter_1798016525015.jpg',
    imageAlt: 'Assorted café dips served in ceramic bowls with pita',
    items: [
      { name: 'Mayo (Eggless)', price: '₹50', image: null },
      { name: 'Honey Mustard Dip', price: '₹50', image: null },
      { name: 'Mint Dip', price: '₹50', image: null },
      { name: 'Cheese Dip', price: '₹50', image: null },
      { name: 'Chipotle Dip', price: '₹50', image: null },
      { name: 'Peri Peri Dip', price: '₹50', image: null },
      { name: 'Tandoori Dip', price: '₹50', image: null },
    ],
  },
  {
    id: 'food-add-ons',
    title: 'Add On',
    description: 'Extra cheese, pita, paneer or chicken.',
    image: null,
    imageAlt: '',
    items: [
      { name: 'Extra Cheese / Cheese Dip', price: '₹50', image: null },
      { name: 'Extra Pita', price: '₹30', image: null },
      { name: 'Extra Paneer', price: '₹100', image: null },
      { name: 'Extra Chicken', price: '₹100', image: null },
    ],
  },
];
