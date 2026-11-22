import L from 'leaflet';

const COLORS = { pin: '#D62839', selected: '#1E2B45' };

// A real spoon, drawn upright: oval bowl on top, thin neck, and a handle that
// widens into a rounded end. The end of the handle marks the restaurant.
const SPOON_PATH =
  // bowl (oval), then down the right side of the neck and handle, round the end, back up
  'M14 1 C20.6 1 25 6.6 25 13.5 C25 19.6 21.3 24.2 16.2 25.6 ' +
  'C15.6 31 16.6 40 17.6 50 C18 54 16.4 57 14 57 C11.6 57 10 54 10.4 50 ' +
  'C11.4 40 12.4 31 11.8 25.6 C6.7 24.2 3 19.6 3 13.5 C3 6.6 7.4 1 14 1 Z';

/** A tiny spoon pin, with the result's rank number in the bowl. */
export function spoonIcon({ rank, selected }) {
  const fill = selected ? COLORS.selected : COLORS.pin;
  const scale = selected ? 1.3 : 1;
  const w = 28 * scale;
  const h = 60 * scale;
  return L.divIcon({
    className: 'spoon-pin',
    iconSize: [w, h],
    iconAnchor: [w / 2, h - 1],
    html: `
      <svg width="${w}" height="${h}" viewBox="0 0 28 60" aria-hidden="true">
        <ellipse cx="14" cy="58" rx="5" ry="1.6" fill="rgba(30,43,69,0.25)"/>
        <path d="${SPOON_PATH}" fill="${fill}" stroke="#FFFDF7" stroke-width="1.6" stroke-linejoin="round"/>
        <ellipse cx="14" cy="14" rx="7.6" ry="9" fill="rgba(30,43,69,0.14)"/>
        <ellipse cx="10.2" cy="8.6" rx="2.2" ry="3.6" fill="rgba(255,253,247,0.45)" transform="rotate(-20 10.2 8.6)"/>
        <text x="14" y="18" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="11" font-weight="700" fill="#FFFDF7">${rank}</text>
      </svg>`,
  });
}

/** The "you are here" pin: a vanilla bowl with a tomato ring. */
export const youIcon = L.divIcon({
  className: 'you-pin',
  iconSize: [44, 44],
  iconAnchor: [22, 22],
  html: `<div class="you-dot"><span>you</span></div>`,
});
