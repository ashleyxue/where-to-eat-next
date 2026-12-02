import { useEffect, useState } from 'react';
import LocationPicker from '../components/LocationPicker.jsx';
import { BUDGETS, CUISINE_GROUPS, DISTANCES, OCCASIONS, travelMinutes } from '../lib/options.js';
import { getCurrentLocation } from '../lib/location.js';
import './Quiz.css';

const STEPS = ['occasion', 'budget', 'cuisine', 'distance'];
const ADVANCE_MS = 380; // long enough to see the star land

/** The red six-pointed Chicago star stamped on a choice. */
function Star({ className = 'stamp' }) {
  const pts = [];
  for (let i = 0; i < 12; i++) {
    const r = i % 2 === 0 ? 10 : 4.8;
    const a = (Math.PI / 6) * i - Math.PI / 2;
    pts.push(`${(12 + r * Math.cos(a)).toFixed(2)},${(12 + r * Math.sin(a)).toFixed(2)}`);
  }
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <polygon points={pts.join(' ')} />
    </svg>
  );
}

export default function Quiz({ initialAnswers, location, onLocationChange, onSubmit, onBack }) {
  const [step, setStep] = useState(0);
  const [occasion, setOccasion] = useState(initialAnswers?.occasion ?? null);
  const [budget, setBudget] = useState(initialAnswers?.budgets?.[0] ?? null);
  const [cuisines, setCuisines] = useState(initialAnswers?.cuisines ?? []);
  const [radius, setRadius] = useState(initialAnswers?.radius ?? null);
  const [pickingLocation, setPickingLocation] = useState(false);

  useEffect(() => {
    if (!location) getCurrentLocation().then(onLocationChange);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => setTimeout(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), ADVANCE_MS);
  const back = () => (step === 0 ? onBack() : setStep(step - 1));
  const toggleCuisine = (k) => setCuisines((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));

  const finish = (r) => {
    const d = DISTANCES.find((x) => x.key === (r ?? radius));
    onSubmit({ occasion, budgets: [budget], cuisines, radius: r ?? radius, mode: d?.mode ?? 'walk' });
  };

  return (
    <main className="screen quiz">
      <nav className="quiz-top">
        <button className="icon-btn" onClick={back} aria-label="Back">
          ←
        </button>
        <ol className="progress" aria-label={`Question ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <li key={s} className={i < step ? 'done' : i === step ? 'now' : ''} />
          ))}
        </ol>
      </nav>

      <div className="step" key={step}>
        {step === 0 && (
          <>
            <h1 className="display q-title">What's the occasion?</h1>
            <div className="tiles">
              {OCCASIONS.map((o, i) => (
                <button
                  key={o.key}
                  className={`tile tone-${i % 3}`}
                  aria-pressed={occasion === o.key}
                  onClick={() => {
                    setOccasion(o.key);
                    next();
                  }}
                >
                  <span className="tile-emoji" aria-hidden="true">{o.emoji}</span>
                  <span className="tile-label">{o.label}</span>
                  <Star />
                </button>
              ))}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h1 className="display q-title">What are you spending?</h1>
            <div className="tags">
              {BUDGETS.map((b) => (
                <button
                  key={b.key}
                  className={`price-tag size-${b.key}`}
                  aria-pressed={budget === b.key}
                  onClick={() => {
                    setBudget(b.key);
                    next();
                  }}
                >
                  <span className="tag-hole" aria-hidden="true" />
                  <span className="tag-price">{b.label}</span>
                  <span className="tag-name">{b.name}</span>
                  <Star />
                </button>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="display q-title">Craving anything?</h1>
            <p className="q-sub">Pick a few, or let us surprise you.</p>
            <div className="plates">
              {CUISINE_GROUPS.map((c) => (
                <button key={c.key} className="craving" aria-pressed={cuisines.includes(c.key)} onClick={() => toggleCuisine(c.key)}>
                  <span className="craving-plate" aria-hidden="true">
                    {c.emoji}
                    <Star />
                  </span>
                  <span className="craving-label">{c.label}</span>
                </button>
              ))}
              <button
                className="craving surprise"
                onClick={() => {
                  setCuisines([]);
                  setTimeout(() => setStep(3), ADVANCE_MS);
                }}
              >
                <span className="craving-plate" aria-hidden="true">🎲</span>
                <span className="craving-label">Surprise me</span>
              </button>
            </div>
            {cuisines.length > 0 && (
              <button className="btn btn-primary step-next" onClick={() => setStep(3)}>
                Next ({cuisines.length} picked)
              </button>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="display q-title">How are you getting there?</h1>
            <div className="ways">
              {DISTANCES.map((d) => (
                <button
                  key={d.key}
                  className="way"
                  aria-pressed={radius === d.key}
                  disabled={!location}
                  onClick={() => {
                    setRadius(d.key);
                    setTimeout(() => finish(d.key), ADVANCE_MS);
                  }}
                >
                  <span className="way-emoji" aria-hidden="true">{d.emoji}</span>
                  <span className="way-text">
                    <span className="way-label">{d.label}</span>
                    <span className="way-note">up to ~{travelMinutes(d.key, d.mode)} min · {d.key} mi</span>
                  </span>
                  <Star />
                </button>
              ))}
            </div>
            <p className="from">
              {location ? (
                <>
                  Starting from <strong>{location.label}</strong>.{' '}
                  <button className="link-btn" onClick={() => setPickingLocation(true)}>Change</button>
                  {location.note && <span className="from-note">{location.note}</span>}
                </>
              ) : (
                'Finding where you are…'
              )}
            </p>
          </>
        )}
      </div>

      {pickingLocation && (
        <LocationPicker
          current={location}
          onPick={(loc) => {
            onLocationChange(loc);
            setPickingLocation(false);
          }}
          onClose={() => setPickingLocation(false)}
        />
      )}
    </main>
  );
}
