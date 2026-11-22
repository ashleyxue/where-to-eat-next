import { distanceMi } from './geo.js';
import { tagsForGroups } from './options.js';

const RESULT_COUNT = 6; // first page: small on purpose, to avoid decision paralysis
const FEW_RESULTS = 5;

/**
 * Score one restaurant against the quiz answers. Higher is better.
 * Also returns which answers it matched, so the UI can say why it was picked.
 */
function score(r, answers, cuisineTags, distance, radius) {
  let points = 0;
  const matched = { occasion: false, budget: false, cuisine: false };

  if (r.occasions.includes(answers.occasion)) {
    points += 3;
    matched.occasion = true;
  }

  const budgetGap = Math.min(...answers.budgets.map((b) => Math.abs(b - r.price)));
  if (budgetGap === 0) {
    points += 2;
    matched.budget = true;
  } else if (budgetGap === 1) {
    points += 1;
  }

  if (cuisineTags.length > 0 && r.cuisine.some((c) => cuisineTags.includes(c))) {
    points += 3;
    matched.cuisine = true;
  }

  // Closer is a little better, but never outweighs a real match.
  points += 1.5 * (1 - distance / radius);

  return { points, matched };
}

/**
 * Returns { results, inRange, fewResults }.
 * results: up to 10 restaurants (with distance, score and matched added),
 */
export function rankRestaurants(restaurants, answers, origin, radius) {
  const cuisineTags = tagsForGroups(answers.cuisines);
  const inRange = restaurants
    .map((r) => {
      const distance = distanceMi(origin, r);
      return { ...r, distance };
    })
    .filter((r) => r.distance <= radius)
    // Budget is a must-have too: your price level, or one step cheaper. Never pricier.
    .filter((r) => answers.budgets.some((b) => r.price === b || r.price === b - 1))
    // A picked cuisine is a must-have, not just a bonus.
    .filter((r) => cuisineTags.length === 0 || r.cuisine.some((c) => cuisineTags.includes(c)))
    .map((r) => ({ ...r, ...score(r, answers, cuisineTags, r.distance, radius) }))
    .sort((a, b) => b.points - a.points || a.distance - b.distance);

  const picks = inRange.slice(0, RESULT_COUNT);

  // Everything else in range follows, best first, for "Show more".
  const pickedIds = new Set(picks.map((r) => r.id));
  const rest = inRange.filter((r) => !pickedIds.has(r.id));
  return { results: [...picks, ...rest], inRange: inRange.length, fewResults: inRange.length < FEW_RESULTS };
}
