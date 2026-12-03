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
  { key: 'south-asian', label: 'South Asian' },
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

// What the quiz offers: based on Google Maps' cuisine list, with Asian food grouped
// by region, and "Other" for everything else. Ordered by how many restaurants each covers; Other stays last.
export const CUISINE_GROUPS = [
  { key: 'american', label: 'American', emoji: '🍔', includes: ['american', 'southern', 'seafood'] },
  { key: 'east-asian', label: 'East & SE Asian', emoji: '🥢', includes: ['chinese', 'japanese', 'korean', 'thai', 'vietnamese', 'filipino'] },
  { key: 'italian', label: 'Italian', emoji: '🍝', includes: ['italian', 'pizza'] },
  { key: 'mexican', label: 'Mexican & Latin', emoji: '🌮', includes: ['mexican', 'latin'] },
  { key: 'middle-eastern', label: 'Middle Eastern', emoji: '🧆', includes: ['middle-eastern'] },
  { key: 'mediterranean', label: 'Mediterranean', emoji: '🫒', includes: ['mediterranean'] },
  { key: 'south-asian', label: 'South Asian', emoji: '🍛', includes: ['south-asian'] },
  { key: 'french', label: 'French', emoji: '🥐', includes: ['french'] },
  {
    key: 'other',
    label: 'Other',
    emoji: '🌍',
    includes: ['african', 'eastern-european', 'bakery-cafe', 'vegetarian'],
  },
];

/** All data tags covered by the chosen quiz groups. */
export const tagsForGroups = (groupKeys) =>
  CUISINE_GROUPS.filter((g) => groupKeys.includes(g.key)).flatMap((g) => g.includes);

// How you're getting there. mph is a door-to-door average for Chicago streets;
// minutes add a 1.3x detour factor over straight-line distance.
export const DISTANCES = [
  { key: 1, mode: 'walk', label: 'Walk', emoji: '🚶', mph: 3 },
  { key: 3, mode: 'bike', label: 'Bike', emoji: '🚲', mph: 9 },
  { key: 4, mode: 'drive', label: 'Drive', emoji: '🚗', mph: 16 },
];
const DETOUR = 1.3;

/** Estimated minutes to cover a straight-line distance by this mode, rounded to 5. */
export function travelMinutes(miles, mode) {
  const m = DISTANCES.find((d) => d.mode === mode) ?? DISTANCES[0];
  const raw = ((miles * DETOUR) / m.mph) * 60 + (mode === 'drive' ? 5 : 0); // parking
  return Math.max(5, Math.round(raw / 5) * 5);
}
export const travelLabel = (miles, mode) => {
  const verb = { walk: 'walk', bike: 'bike ride', drive: 'drive' }[mode] ?? 'walk';
  return `${travelMinutes(miles, mode)} min ${verb}`;
};

export const RADIUS_MIN = 1;
export const RADIUS_MAX = 15;

export const occasionLabel = (key) => OCCASIONS.find((o) => o.key === key)?.label ?? key;
export const cuisineGroupLabel = (key) => CUISINE_GROUPS.find((g) => g.key === key)?.label ?? key;
export const cuisineLabel = (key) => CUISINES.find((c) => c.key === key)?.label ?? key;
export const priceLabel = (n) => '$'.repeat(n);

// Per person, before drinks. A restaurant's own priceRange (tasting menus etc.) wins.
const PRICE_RANGES = { 1: '$10–30', 2: '$30–50', 3: '$50–70', 4: '$70–100' };
export const priceRange = (r) => r.priceRange ?? PRICE_RANGES[r.price];
export const budgetRange = (n) => PRICE_RANGES[n].replace('$70–100', '$70+');

// A little picture for each cuisine, used instead of writing it out.
const CUISINE_ICONS = {
  mexican: '🌮', italian: '🍝', pizza: '🍕', korean: '🍲', japanese: '🍣', chinese: '🥟',
  thai: '🌶️', vietnamese: '🍜', filipino: '🍢', 'south-asian': '🍛', 'middle-eastern': '🧆',
  mediterranean: '🫒', french: '🥖', 'eastern-european': '🥨', southern: '🍖', latin: '🫓',
  african: '🥘', seafood: '🦪', american: '🍔', 'bakery-cafe': '☕', vegetarian: '🥗',
};
export const cuisineIcon = (key) => CUISINE_ICONS[key] ?? '🍽️';
