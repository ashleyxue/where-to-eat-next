import { distanceMi } from './geo.js';
import { tagsForGroups, travelMinutes } from './options.js';

const FEW_RESULTS = 5;

/**
 * How much each answer counts toward a restaurant's match score (out of 100).
 * Budget and cuisine are also hard filters, so here they separate "exactly
 * right" from "close enough"; occasion and travel time do most of the ranking.
 */
export const WEIGHTS = [
  { key: 'occasion', label: 'Fits the occasion', points: 40 },
  { key: 'travel', label: 'Shorter trip', points: 25 },
  { key: 'budget', label: 'Right on budget', points: 20 },
  { key: 'cuisine', label: "It's their specialty", points: 15 },
];
const W = Object.fromEntries(WEIGHTS.map((w) => [w.key, w.points]));

function score(r, answers, cuisineTags, minutes, maxMinutes) {
  const parts = {};

  // Occasion: full points when it's what the place is best at (listed first), most points if it's a good fit.
  const idx = r.occasions.indexOf(answers.occasion);
  parts.occasion = idx === 0 ? W.occasion : idx > 0 ? W.occasion * 0.8 : 0;

  // Travel time: full points for a short hop, sliding to a quarter at the edge of the radius.
  const t = Math.min(1, minutes / Math.max(maxMinutes, 1));
  parts.travel = W.travel * (1 - 0.75 * t);

  // Budget: exactly your level, or one step cheaper (still a fine pick).
  parts.budget = answers.budgets.includes(r.price) ? W.budget : W.budget * 0.6;

  // Cuisine: full points when it's the restaurant's main cuisine, half for a side one.
  // Everyone gets full points if you didn't pick one.
  parts.cuisine =
    cuisineTags.length === 0 || cuisineTags.includes(r.cuisine[0])
      ? W.cuisine
      : r.cuisine.some((c) => cuisineTags.includes(c)) ? W.cuisine / 2 : 0;

  const points = Object.values(parts).reduce((a, b) => a + b, 0);
  const matched = { occasion: idx >= 0, budget: parts.budget === W.budget, cuisine: parts.cuisine > 0 };
  return { points, match: Math.round(points), parts, matched };
}

/**
 * Returns { results, inRange, fewResults }: every restaurant in range that
 * passes the budget and cuisine filters, best match first.
 */
export function rankRestaurants(restaurants, answers, origin, radius) {
  const mode = answers.mode ?? 'walk';
  const cuisineTags = tagsForGroups(answers.cuisines);
  const maxMinutes = travelMinutes(radius, mode);
  const inRange = restaurants
    .map((r) => {
      const distance = distanceMi(origin, r);
      return { ...r, distance, minutes: travelMinutes(distance, mode) };
    })
    .filter((r) => r.distance <= radius)
    // Budget is a must-have too: your price level, or one step cheaper. Never pricier.
    .filter((r) => answers.budgets.some((b) => r.price === b || r.price === b - 1))
    // A picked cuisine is a must-have, not just a bonus.
    .filter((r) => cuisineTags.length === 0 || r.cuisine.some((c) => cuisineTags.includes(c)))
    .map((r) => ({ ...r, ...score(r, answers, cuisineTags, r.minutes, maxMinutes) }))
    .sort((a, b) => b.points - a.points || a.distance - b.distance);

  return { results: inRange, inRange: inRange.length, fewResults: inRange.length < FEW_RESULTS };
}
