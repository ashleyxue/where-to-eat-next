// All location logic lives here so Capacitor's native Geolocation plugin
// can replace navigator.geolocation later without touching the screens.

export const THE_LOOP = { lat: 41.8837, lng: -87.6278, label: 'The Loop' };

// Rough box around the city of Chicago plus close-in suburbs.
const CHICAGO_BOUNDS = { minLat: 41.62, maxLat: 42.07, minLng: -87.95, maxLng: -87.5 };

export function isInChicago({ lat, lng }) {
  return (
    lat >= CHICAGO_BOUNDS.minLat &&
    lat <= CHICAGO_BOUNDS.maxLat &&
    lng >= CHICAGO_BOUNDS.minLng &&
    lng <= CHICAGO_BOUNDS.maxLng
  );
}

/**
 * Resolves to { lat, lng, label, source, note }.
 * Never rejects: falls back to the Loop with a friendly note.
 */
export function getCurrentLocation() {
  return new Promise((resolve) => {
    const fallback = (note) => resolve({ ...THE_LOOP, source: 'fallback', note });

    if (!('geolocation' in navigator)) {
      fallback("Your browser can't share location, so we're starting from the Loop.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (isInChicago(here)) {
          resolve({ ...here, label: 'Your location', source: 'gps', note: null });
        } else {
          fallback("Looks like you're outside Chicago, so we're starting from the Loop.");
        }
      },
      () => fallback("Location is off, so we're starting from the Loop."),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60 * 1000 }
    );
  });
}
