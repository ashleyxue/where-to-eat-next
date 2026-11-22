import { useMemo, useState } from 'react';
import NEIGHBORHOODS from '../data/neighborhoods.json';
import { getCurrentLocation } from '../lib/location.js';
import './LocationPicker.css';

/** Full-screen sheet to choose a starting point: GPS or a Chicago neighborhood. */
export default function LocationPicker({ current, onPick, onClose }) {
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? NEIGHBORHOODS.filter((n) => n.name.toLowerCase().includes(q)) : NEIGHBORHOODS;
  }, [query]);

  const useGps = async () => {
    setLocating(true);
    onPick(await getCurrentLocation());
  };

  return (
    <div className="picker-backdrop" onClick={onClose}>
      <div className="picker" role="dialog" aria-label="Change location" onClick={(e) => e.stopPropagation()}>
        <div className="picker-head">
          <h2 className="display">Start from…</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <input
          className="picker-search"
          type="search"
          placeholder="Search a neighborhood"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />

        <button className="picker-row picker-gps" onClick={useGps} disabled={locating}>
          📍 {locating ? 'Finding you…' : 'Use my current location'}
        </button>

        <ul className="picker-list">
          {matches.map((n) => (
            <li key={n.name}>
              <button
                className="picker-row"
                aria-current={current?.label === n.name}
                onClick={() => onPick({ lat: n.lat, lng: n.lng, label: n.name, source: 'neighborhood', note: null })}
              >
                {n.name}
              </button>
            </li>
          ))}
          {matches.length === 0 && <li className="picker-empty">No Chicago neighborhood by that name yet.</li>}
        </ul>
      </div>
    </div>
  );
}
