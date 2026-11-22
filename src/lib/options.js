// Quiz choices. `key` values must match the tags used in data/restaurants.json.

export const OCCASIONS = [
  { key: 'date', label: 'Date night', emoji: '🕯️' },
  { key: 'friends', label: 'With friends', emoji: '🥂' },
  { key: 'family', label: 'Family meal', emoji: '🧺' },
  { key: 'solo', label: 'Just me', emoji: '🎧' },
  { key: 'quick', label: 'Quick bite', emoji: '⚡' },
  { key: 'late', label: 'Late night', emoji: '🌙' },
];

export const BUDGETS = [
  { key: 1, label: '$', name: 'Cheap eats' },
  { key: 2, label: '$$', name: 'Casual' },
  { key: 3, label: '$$$', name: 'Nice night out' },
  { key: 4, label: '$$$$', name: 'Splurge' },
];

// Detailed cuisine tags used in the restaurant data (shown on cards and list rows).
export const CUISINES = [
  { key: 'mexican', label: 'Mexican' },
  { key: 'italian', label: 'Italian' },
  { key: 'pizza', label: 'Pizza' },
  { key: 'korean', label: 'Korean' },
  { key: 'japanese', label: 'Japanese' },
  { key: 'chinese', label: 'Chinese' },
  { key: 'thai', label: 'Thai' },
  { key: 'vietnamese', label: 'Vietnamese' },
  { key: 'filipino', label: 'Filipino' },
  { key: 'south-asian', label: 'Indian & Pakistani' },
  { key: 'middle-eastern', label: 'Middle Eastern' },
  { key: 'mediterranean', label: 'Greek & Med' },
  { key: 'french', label: 'French' },
  { key: 'eastern-european', label: 'Polish, German & more' },
  { key: 'southern', label: 'Southern & BBQ' },
  { key: 'latin', label: 'Latin American' },
  { key: 'african', label: 'African' },
  { key: 'seafood', label: 'Seafood' },
  { key: 'american', label: 'American' },
  { key: 'bakery-cafe', label: 'Bakery & Café' },
  { key: 'vegetarian', label: 'Veggie-friendly' },
];

// What the quiz offers: a short list of groups, each covering several data tags.
export const CUISINE_GROUPS = [
  { key: 'italian', label: 'Italian', emoji: '🍝', includes: ['italian', 'pizza'] },
  { key: 'american', label: 'American', emoji: '🍔', includes: ['american', 'southern', 'seafood'] },
  { key: 'mexican', label: 'Mexican & Latin', emoji: '🌮', includes: ['mexican', 'latin'] },
  { key: 'asian', label: 'Asian', emoji: '🥟', includes: ['chinese', 'japanese', 'korean', 'thai', 'vietnamese', 'filipino', 'south-asian'] },
  { key: 'african', label: 'African', emoji: '🍲', includes: ['african'] },
  { key: 'mediterranean', label: 'Mediterranean', emoji: '🧆', includes: ['middle-eastern', 'mediterranean'] },
  { key: 'french', label: 'French', emoji: '🥐', includes: ['french'] },
  { key: 'polish-german', label: 'Polish & German', emoji: '🥨', includes: ['eastern-european'] },
];

/** All data tags covered by the chosen quiz groups. */
export const tagsForGroups = (groupKeys) =>
  CUISINE_GROUPS.filter((g) => groupKeys.includes(g.key)).flatMap((g) => g.includes);

export const DISTANCES = [
  { key: 1, label: 'Walk', emoji: '🚶', note: 'about a mile' },
  { key: 3, label: 'Bike', emoji: '🚲', note: 'about 3 miles' },
  { key: 8, label: 'Drive', emoji: '🚗', note: 'about 8 miles' },
];

export const RADIUS_MIN = 1;
export const RADIUS_MAX = 15;

export const occasionLabel = (key) => OCCASIONS.find((o) => o.key === key)?.label ?? key;
export const cuisineGroupLabel = (key) => CUISINE_GROUPS.find((g) => g.key === key)?.label ?? key;
export const cuisineLabel = (key) => CUISINES.find((c) => c.key === key)?.label ?? key;
export const priceLabel = (n) => '$'.repeat(n);
