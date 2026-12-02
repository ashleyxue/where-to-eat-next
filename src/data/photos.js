// Real photos come from the restaurant's own website (data-src/photos.py).
// Fallback: example photos from Unsplash (free to use), matched by cuisine.
// They show the *kind* of food, not the actual restaurant. Swap in real
// photos later by giving a restaurant its own `photos: [url, ...]` list.

const u = (id) => `https://images.unsplash.com/photo-${id}?w=900&q=70&auto=format&fit=crop`;

const BY_CUISINE = {
  mexican: [['1551504734-5ee1c4a1479b', 'Tacos'], ['1565299585323-38d6b0865b47', 'Tacos with salsa']],
  italian: [['1621996346565-e3dbc646d9a9', 'Pasta'], ['1473093295043-cdd812d0e601', 'Pasta with tomato'], ['1551183053-bf91a1d81141', 'Fresh pasta']],
  pizza: [['1565299624946-b28f40a0ae38', 'Pizza'], ['1513104890138-7c749659a591', 'Pizza slice']],
  korean: [['1498654896293-37aacf113fd9', 'Korean banchan spread'], ['1590301157890-4810ed352733', 'Bibimbap']],
  japanese: [['1569718212165-3a8278d5f624', 'Ramen'], ['1579871494447-9811cf80d66c', 'Sushi'], ['1553621042-f6e147245754', 'Nigiri']],
  chinese: [['1563245372-f21724e3856d', 'Dumplings'], ['1585032226651-759b368d7246', 'Noodles'], ['1534422298391-e4f8c172dddb', 'Dumplings and greens']],
  thai: [['1559314809-0d155014e29e', 'Pad thai'], ['1562565652-a0d8f0c59eb4', 'Thai spread']],
  vietnamese: [['1582878826629-29b7ad1cdc43', 'Pho'], ['1557872943-16a5ac26437e', 'Noodle soup']],
  'south-asian': [['1585937421612-70a008356fbe', 'Curry'], ['1565557623262-b51c2513a641', 'Indian dishes']],
  french: [['1546833999-b9f581a1996d', 'Steak frites'], ['1555507036-ab1f4038808a', 'Croissants']],
  filipino: [['1504674900247-0877df9cc836', 'Shared plates'], ['1585032226651-759b368d7246', 'Noodles']],
  mediterranean: [['1555939594-58d7cb561ad1', 'Grilled kebabs'], ['1540189549336-e6e99c3679fe', 'Salad']],
  'middle-eastern': [['1626700051175-6818013e1d4f', 'Wraps'], ['1555939594-58d7cb561ad1', 'Grilled kebabs']],
  'eastern-european': [['1534422298391-e4f8c172dddb', 'Dumplings'], ['1509440159596-0249088772ff', 'Fresh bread']],
  southern: [['1544025162-d76694265947', 'Ribs'], ['1529193591184-b1d58069ecdd', 'Barbecue']],
  latin: [['1599487488170-d11ec9c172f0', 'Grilled meats'], ['1504674900247-0877df9cc836', 'Shared plates']],
  african: [['1599487488170-d11ec9c172f0', 'Grilled skewers'], ['1504674900247-0877df9cc836', 'Shared plates']],
  seafood: [['1615141982883-c7ad0e69fd62', 'Fresh fish'], ['1559339352-11d035aa65de', 'Waterside dining']],
  american: [['1568901346375-23c9450c58cd', 'Burger'], ['1550547660-d9450f859349', 'Smash burger'], ['1546833999-b9f581a1996d', 'Steak']],
  'bakery-cafe': [['1555507036-ab1f4038808a', 'Croissants'], ['1495474472287-4d71bcdd2085', 'Coffee'], ['1565958011703-44f9829ba187', 'Cake']],
  vegetarian: [['1512621776951-a57141f2eefd', 'Veggie bowl'], ['1546069901-ba9599a7e63c', 'Grain bowl'], ['1540189549336-e6e99c3679fe', 'Salad']],
};

const ROOMS = {
  casual: ['1517248135467-4c7edcad34c4', 'Dining room'],
  fancy: ['1414235077428-338989a2e8c0', 'Fine dining room'],
};

const EMOJI = {
  mexican: '🌮', italian: '🍝', pizza: '🍕', korean: '🍲', japanese: '🍣', chinese: '🥟',
  thai: '🍜', vietnamese: '🍜', 'south-asian': '🍛', 'middle-eastern': '🧆', mediterranean: '🫒', french: '🥖', filipino: '🍚', 'eastern-european': '🥟',
  southern: '🍗', latin: '🫓', african: '🍲', seafood: '🦪', american: '🍔', 'bakery-cafe': '🥐', vegetarian: '🥗',
};

/**
 * Up to 4 photos for a restaurant. Real photos come first: ones from the
 * restaurant's own website, then a Wikimedia Commons photo; cuisine examples fill the rest.
 */
export function photosFor(r, max = 4) {
  const emoji = EMOJI[r.cuisine[0]] ?? '🍽️';
  const site = (r.sitePhotos ?? []).map((url) => ({ url, alt: r.name, emoji, real: true, fromSite: true }));
  const wiki = r.photo ? [{ ...r.photo, alt: r.name, emoji, real: true }] : [];
  const real = [...site, ...wiki];
  if (real.length >= 2) return real.slice(0, max);

  const seen = new Set();
  const picks = [];
  for (const c of r.cuisine) {
    for (const [id, alt] of BY_CUISINE[c] ?? []) {
      if (!seen.has(id)) {
        seen.add(id);
        picks.push({ url: u(id), alt, emoji: EMOJI[c] ?? emoji });
      }
    }
  }
  const room = r.price >= 3 ? ROOMS.fancy : ROOMS.casual;
  const examples = [...picks.slice(0, 2), { url: u(room[0]), alt: room[1], emoji }];
  return [...real, ...examples].slice(0, Math.min(max, 3));
}
