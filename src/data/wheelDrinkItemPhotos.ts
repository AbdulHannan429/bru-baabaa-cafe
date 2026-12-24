/**
 * Strictly verified 1-to-1 drink item photographs (exact hot/iced serve,
 * flavour, and toppings match).
 *
 * Rules:
 * - Key format: `${categoryId}::${itemName}`
 * - Never reuse a category wheel image (`public/assets/wheel/*`) here.
 * - Never assign the same photo URL to two different drinks.
 * - Any drink not listed here renders a clean editorial text card in the popup.
 */
export interface DrinkItemPhotoEntry {
  src: string;
  alt: string;
  fit?: 'cover' | 'contain';
}

export const DRINK_ITEM_PHOTOS: Record<string, DrinkItemPhotoEntry> = {
  'dark-knight::Espresso Shot': {
    src: '/assets/aistudio/1798079929081_3fb928d5.png',
    alt: 'Hot espresso shot with golden crema in a bru baabaa white cup on a saucer',
    fit: 'contain',
  },
  'dark-knight::Americano': {
    src: '/assets/aistudio/1798079931125_32c20660.png',
    alt: 'Hot black Americano with light steam in a bru baabaa white cup on a saucer',
    fit: 'contain',
  },
  'dark-knight::Iced Espresso Shot': {
    src: '/assets/aistudio/1798081922352_98bdd6c2.png',
    alt: 'Iced espresso shot with golden crema foam and ice cubes in a short bru baabaa glass',
    fit: 'contain',
  },
  'dark-knight::Iced Americano': {
    src: '/assets/aistudio/1798081923923_6d6cdd9d.png',
    alt: 'Iced Americano black coffee over clear ice cubes in a tall bru baabaa glass',
    fit: 'contain',
  },
  'dark-knight::Cortado': {
    src: '/assets/aistudio/1798080706430_49552b5a.png',
    alt: 'Hot cortado with heart latte art and gentle steam in a bru baabaa white cup on a saucer',
    fit: 'contain',
  },
  'dark-knight::Cappuccino': {
    src: '/assets/aistudio/1798085138085_3d8ec089.png',
    alt: 'Hot cappuccino with classic tulip latte art and light steam in a bru baabaa white cup on a saucer',
    fit: 'contain',
  },
  'dark-knight::Jaggery Cappuccino': {
    src: '/assets/aistudio/1798081921879_04018bde.png',
    alt: 'Hot jaggery cappuccino with golden drizzle and jaggery crumble in a bru baabaa white cup on a saucer',
    fit: 'contain',
  },
  'dark-knight::Salted Caramel Cappuccino': {
    src: '/assets/aistudio/1798085136035_b91ebf35.png',
    alt: 'Hot salted caramel cappuccino topped with golden caramel cross-hatch drizzle and sea salt flakes in a bru baabaa white cup on a saucer',
    fit: 'contain',
  },
  'dark-knight::Flat White': {
    src: '/assets/aistudio/1798080704347_a388f0ae.png',
    alt: 'Hot flat white with rosetta latte art in a bru baabaa white cup on a saucer',
    fit: 'contain',
  },
  'dark-knight::Latte': {
    src: '/assets/aistudio/1798081670478_d240ad25.png',
    alt: 'Hot latte with multi-tier tulip latte art in a bru baabaa white cup on a saucer',
    fit: 'contain',
  },
  'dark-knight::French Vanilla Latte': {
    src: '/assets/aistudio/1798080708319_e1f66d2b.png',
    alt: 'Hot French vanilla latte with speckled vanilla microfoam and vanilla pod on the saucer in a bru baabaa cup',
    fit: 'contain',
  },
  'dark-knight::Honey Saffron Latte': {
    src: '/assets/aistudio/1798080710241_52291e34.png',
    alt: 'Hot honey saffron latte topped with golden honey swirl and red saffron strands in a bru baabaa cup',
    fit: 'contain',
  },
  'dark-knight::Biscoff Latte': {
    src: '/assets/aistudio/1798082003475_7f88022c.png',
    alt: 'Hot Biscoff latte topped with caramel drizzle, biscuit crumbs, and Lotus Biscoff biscuits in a bru baabaa cup',
    fit: 'contain',
  },
  'dark-knight::Iced Latte': {
    src: '/assets/aistudio/1798081927166_2f1090b4.png',
    alt: 'Iced latte with milk and swirling espresso layers over ice in a tall bru baabaa glass',
    fit: 'contain',
  },
  'manual-brew::Aeropress': {
    src: '/src/assets/images/aeropress_manual_brew_1798054466197.jpg',
    alt: 'AeroPress coffee maker beside a glass carafe of hot amber coffee, tasting cup, wooden stirrer, and coffee beans on a white studio background',
    fit: 'contain',
  },
  'manual-brew::V60 Pour Over': {
    src: '/src/assets/images/drink_manual_brew_1798018668638.jpg',
    alt: 'V60 glass pour-over coffee brewing into a glass server',
  },
  'manual-brew::Origami': {
    src: '/src/assets/images/origami_pour_over_1798054467185.jpg',
    alt: 'Cream pleated ceramic Origami dripper on a walnut collar over a glass server with a matte gooseneck kettle pouring hot water',
    fit: 'contain',
  },
  'manual-brew::Ice Pour Over': {
    src: '/src/assets/images/ice_pour_over_1798054468398.jpg',
    alt: 'Spiral glass cone dripper on a brushed brass stand pouring fresh amber coffee directly over clear ice cubes in a glass',
    fit: 'contain',
  },
  'matcha::Matcha Latte': {
    src: '/src/assets/images/matcha_latte_hot_1798054468712.jpg',
    alt: 'Hot ceremonial matcha latte with heart latte art and faint steam in a speckled ivory ceramic cup and saucer with a brass spoon',
    fit: 'contain',
  },
  'matcha::Iced Matcha': {
    src: '/src/assets/images/drink_iced_matcha_1798018668986.jpg',
    alt: 'Iced matcha latte in a tall ribbed glass beside matcha powder',
  },
  'matcha::Iced Strawberry Matcha': {
    src: '/src/assets/images/hero_iced_strawberry_matcha_1798022369126.jpg',
    alt: 'Layered iced strawberry matcha in a tall glass with fresh strawberry',
  },
  'matcha::Iced Mango Matcha': {
    src: '/src/assets/images/hero_iced_mango_matcha_1798022372641.jpg',
    alt: 'Layered iced mango matcha in a tall glass with metal straw',
  },
  'sweet-cafe::Callebaut Hot Chocolate': {
    src: '/src/assets/images/hero_callebaut_hot_chocolate_1798022370838.jpg',
    alt: 'Callebaut hot chocolate topped with cream and chocolate shavings',
  },
  'frappe::Caramel Hazelnut': {
    src: '/src/assets/images/drink_artisan_shake_1798018668468.jpg',
    alt: 'Caramel hazelnut frappé topped with whipped cream, caramel drizzle and crushed hazelnuts',
  },
  'cold-brew::Cold Brew Tonic': {
    src: '/src/assets/images/hero_cold_brew_tonic_1798022371562.jpg',
    alt: 'Cold brew tonic over ice garnished with dried orange slice and rosemary',
  },
};

export function getDrinkItemPhoto(
  categoryId: string,
  itemName: string
): DrinkItemPhotoEntry | null {
  return DRINK_ITEM_PHOTOS[`${categoryId}::${itemName}`] ?? null;
}
