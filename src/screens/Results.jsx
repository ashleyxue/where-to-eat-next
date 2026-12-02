import { useEffect, useMemo, useState } from 'react';
import { Circle, MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import RESTAURANTS from '../data/restaurants.json';
import BottomSheet from '../components/BottomSheet.jsx';
import RadiusSlider from '../components/RadiusSlider.jsx';
import RestaurantCard from '../components/RestaurantCard.jsx';
import LocationPicker from '../components/LocationPicker.jsx';
import { spoonIcon, youIcon } from '../components/SpoonMarker.js';
import { WEIGHTS, rankRestaurants } from '../lib/rank.js';
import { photosFor } from '../data/photos.js';
import {
  OCCASIONS, RADIUS_MAX, budgetRange, cuisineGroupLabel, cuisineIcon, cuisineLabel, occasionLabel, priceRange, travelLabel,
} from '../lib/options.js';

function Thumb({ photo }) {
  const [broken, setBroken] = useState(false);
  return broken ? (
    <span className="thumb thumb-fallback" aria-hidden="true">{photo.emoji}</span>
  ) : (
    <img className="thumb" src={photo.url} alt="" loading="lazy" onError={() => setBroken(true)} />
  );
}

/** One line on why this place suits the chosen occasion (or what it's better for). */
function WhyLine({ r, occasion }) {
  const o = OCCASIONS.find((x) => x.key === occasion);
  if (r.why?.[occasion]) {
    return (
      <span className="result-why">
        <span aria-hidden="true">{o?.emoji} </span>
        <strong>{o?.label}:</strong> {r.why[occasion]}
      </span>
    );
  }
  const better = r.occasions.filter((x) => OCCASIONS.some((y) => y.key === x)).map(occasionLabel);
  return (
    <span className="result-why result-why-off">
      Not a classic {o?.label.toLowerCase()} pick{better.length ? `; better for ${better.join(', ').toLowerCase()}` : ''}.
    </span>
  );
}
import './Results.css';

const MILES_TO_M = 1609.34;

/** Keeps the radius circle in view above the bottom sheet. */
function FitToRadius({ origin, radius, sheetShare }) {
  const map = useMap();
  useEffect(() => {
    const bounds = L.latLng(origin.lat, origin.lng).toBounds(radius * MILES_TO_M * 2);
    const sheetPx = map.getSize().y * sheetShare;
    map.flyToBounds(bounds, { paddingTopLeft: [16, 70], paddingBottomRight: [16, sheetPx], duration: 0.6 });
  }, [map, origin.lat, origin.lng, radius, sheetShare]);
  return null;
}

/** Pans so the selected spoon sits in the visible part of the map. */
function PanToSelected({ selected, sheetShare }) {
  const map = useMap();
  useEffect(() => {
    if (!selected) return;
    const sheetPx = map.getSize().y * sheetShare;
    const point = map.project([selected.lat, selected.lng]).add([0, sheetPx / 2]);
    map.panTo(map.unproject(point), { animate: true });
  }, [map, selected, sheetShare]);
  return null;
}

export default function Results({ answers, location, onLocationChange, onBack }) {
  const [radius, setRadius] = useState(answers.radius);
  const [selectedId, setSelectedId] = useState(null);
  const [cardOpen, setCardOpen] = useState(false);
  const [pickingLocation, setPickingLocation] = useState(false);
  const [sheetShare, setSheetShare] = useState(0.55);

  const { results, inRange, fewResults } = useMemo(
    () => rankRestaurants(RESTAURANTS, answers, location, radius),
    [answers, location, radius]
  );

  const PAGE = 6;
  const [shown, setShown] = useState(PAGE);
  useEffect(() => setShown(PAGE), [answers, location, radius]);
  const visible = results.slice(0, shown);

  const selected = results.find((r) => r.id === selectedId) ?? null;

  const open = (id) => {
    setSelectedId(id);
    setCardOpen(true);
  };

  const summary = [
    occasionLabel(answers.occasion),
    answers.budgets.map(budgetRange).join(' / ') + ' pp',
    answers.cuisines.length ? answers.cuisines.map(cuisineGroupLabel).join(', ') : 'any cuisine',
  ].join(' · ');

  return (
    <main className="results">
      <MapContainer
        className="map"
        center={[location.lat, location.lng]}
        zoom={13}
        zoomControl={false}
        attributionControl={true}
      >
        {/* OpenStreetMap's free tiles: no API key. Softened with CSS (.map-tiles) to fit the palette. */}
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          className="map-tiles"
          maxZoom={19}
        />
        <Circle
          center={[location.lat, location.lng]}
          radius={radius * MILES_TO_M}
          pathOptions={{ color: '#2F8FC4', weight: 1.5, dashArray: '4 6', fillColor: '#5DB7E5', fillOpacity: 0.1 }}
        />
        <Marker
          position={[location.lat, location.lng]}
          icon={youIcon}
          draggable
          zIndexOffset={1000}
          eventHandlers={{
            dragend: (e) => {
              const { lat, lng } = e.target.getLatLng();
              onLocationChange({ lat, lng, label: 'Dropped pin', source: 'pin', note: null });
            },
          }}
        />
        {visible.map((r) => (
          <Marker
            key={r.id}
            position={[r.lat, r.lng]}
            icon={spoonIcon({ selected: r.id === selectedId })}
            zIndexOffset={r.id === selectedId ? 900 : 0}
            title={r.name}
            eventHandlers={{ click: () => open(r.id) }}
          />
        ))}
        <FitToRadius origin={location} radius={radius} sheetShare={sheetShare} />
        <PanToSelected selected={selected} sheetShare={sheetShare} />
      </MapContainer>

      <div className="map-top">
        <button className="icon-btn" onClick={onBack} aria-label="Back to questions">←</button>
        <button className="location-pill" onClick={() => setPickingLocation(true)}>
          📍 {location.label} <span aria-hidden="true">▾</span>
        </button>
      </div>

      <BottomSheet
        onHeightChange={setSheetShare}
        header={
          <div className="sheet-header">
            <h1 className="display">Your spots</h1>
            <p className="sheet-summary">{summary}</p>
          </div>
        }
      >
        <div className="sheet-controls">
          <RadiusSlider value={radius} onChange={setRadius} />
          {location.note && <p className="sheet-note">{location.note}</p>}
        </div>

        {fewResults && (
          <div className="few">
            <p>
              {inRange === 0 ? 'No' : `Only ${inRange}`}
              {answers.cuisines?.length ? ` ${answers.cuisines.map(cuisineGroupLabel).join(" or ")}` : ''}{' '}
              {inRange === 1 ? 'spot' : 'spots'} within {radius} mi.
              {radius < RADIUS_MAX && ' Try widening your radius.'}
            </p>
            {radius < RADIUS_MAX && (
              <button className="chip" onClick={() => setRadius(Math.min(RADIUS_MAX, radius + 3))}>
                + 3 miles
              </button>
            )}
          </div>
        )}

        {visible.length > 0 && (
          <details className="how-ranked">
            <summary>Best match first. How we rank</summary>
            <ul>
              {WEIGHTS.map((w) => (
                <li key={w.key}>
                  <span>{w.label}</span>
                  <span className="how-bar" style={{ '--w': `${w.points}%` }} />
                  <strong>{w.points}</strong>
                </li>
              ))}
            </ul>
            <p>Each place gets up to 100 points. Ties go to whichever is closer.</p>
          </details>
        )}

        <ul className="result-list">
          {visible.map((r) => (
            <li key={r.id}>
              <button
                className={`result ${r.id === selectedId ? 'result-selected' : ''}`}
                onClick={() => open(r.id)}
              >
                <span className="result-thumbs">
                  {photosFor(r, 3).map((ph, k) => (
                    <Thumb key={k} photo={ph} />
                  ))}
                </span>
                <span className="result-top">
                  <span className="result-name">{r.name}</span>
                  <span className="result-match" title="Match score out of 100">{r.match}% match</span>
                </span>
                <span className="result-sub">
                  <span className="cuisine-icons">
                    {r.cuisine.map((c) => (
                      <span key={c} className="cuisine-icon" title={cuisineLabel(c)} role="img" aria-label={cuisineLabel(c)}>
                        {cuisineIcon(c)}
                      </span>
                    ))}
                  </span>
                  {r.neighborhood} · {priceRange(r)} pp
                </span>
                <WhyLine r={r} occasion={answers.occasion} />
                <span className="result-travel">{travelLabel(r.distance, answers.mode)}</span>
              </button>
            </li>
          ))}
        </ul>
        {results.length > shown && (
          <button className="btn btn-ghost show-more" onClick={() => setShown((n) => n + PAGE)}>
            Show {Math.min(PAGE, results.length - shown)} more
          </button>
        )}
        <p className="sheet-fine">
          Hand-picked list. No ads, no sponsored spots.
        </p>
      </BottomSheet>

      {cardOpen && selected && (
        <RestaurantCard restaurant={selected} answers={answers} onClose={() => setCardOpen(false)} />
      )}

      {pickingLocation && (
        <LocationPicker
          current={location}
          onPick={(loc) => {
            onLocationChange(loc);
            setSelectedId(null);
            setPickingLocation(false);
          }}
          onClose={() => setPickingLocation(false)}
        />
      )}
    </main>
  );
}
