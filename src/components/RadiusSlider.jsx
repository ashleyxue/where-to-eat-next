import { RADIUS_MAX, RADIUS_MIN } from '../lib/options.js';

export default function RadiusSlider({ value, onChange }) {
  const pct = ((value - RADIUS_MIN) / (RADIUS_MAX - RADIUS_MIN)) * 100;
  return (
    <label className="radius">
      <span className="radius-label">
        Radius <strong>{value} mi</strong>
      </span>
      <input
        type="range"
        min={RADIUS_MIN}
        max={RADIUS_MAX}
        step={0.5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--pct': `${pct}%` }}
        aria-label="Search radius in miles"
      />
    </label>
  );
}
