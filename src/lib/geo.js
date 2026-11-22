const EARTH_RADIUS_MI = 3958.8;
const toRad = (deg) => (deg * Math.PI) / 180;

/** Straight-line distance in miles between two {lat, lng} points. */
export function distanceMi(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_MI * Math.asin(Math.sqrt(h));
}

export function formatMiles(mi) {
  if (mi < 0.1) return 'right here';
  return `${mi < 10 ? mi.toFixed(1) : Math.round(mi)} mi`;
}
