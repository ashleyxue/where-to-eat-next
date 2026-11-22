import { useState } from 'react';
import { photosFor } from '../data/photos.js';
import { formatMiles } from '../lib/geo.js';
import { cuisineLabel, occasionLabel, priceLabel } from '../lib/options.js';

const isApple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);

function directionsUrl(r) {
  const dest = encodeURIComponent(`${r.name}, ${r.address}, Chicago, IL`);
  return isApple
    ? `https://maps.apple.com/?daddr=${dest}`
    : `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
}

function Photo({ src, alt, fallback, credit }) {
  const [broken, setBroken] = useState(false);
  if (broken) {
    return (
      <div className="card-photo card-photo-fallback" role="img" aria-label={alt}>
        <span>{fallback}</span>
      </div>
    );
  }
  const img = <img className="card-photo" src={src} alt={alt} loading="lazy" onError={() => setBroken(true)} />;
  if (!credit) return img;
  return (
    <figure className="card-figure">
      {img}
      <figcaption>
        <a href={credit.source} target="_blank" rel="noreferrer">
          {credit.credit}, {credit.license}
        </a>
      </figcaption>
    </figure>
  );
}

export default function RestaurantCard({ restaurant: r, answers, onClose }) {
  const photos = photosFor(r);

  return (
    <div className="card-backdrop" onClick={onClose}>
      <article className="card" role="dialog" aria-label={r.name} onClick={(e) => e.stopPropagation()}>
        <div className="card-photos">
          {photos.map((p, i) => (
            <Photo
              key={i}
              src={p.url}
              alt={p.real ? p.alt : `${p.alt} (example photo)`}
              fallback={p.emoji}
              credit={p.real ? p : null}
            />
          ))}
        </div>
        <button className="icon-btn card-close" onClick={onClose} aria-label="Close">✕</button>

        <div className="card-body">
          <div className="card-tags">
            <span className="card-meta">{formatMiles(r.distance)} away</span>
          </div>

          <h2 className="display card-name">{r.name}</h2>
          <p className="card-sub">
            {r.neighborhood} · {r.cuisine.map(cuisineLabel).join(', ')} · {priceLabel(r.price)}
          </p>

          <p className="card-vibe">“{r.vibe}”</p>
          <p className="card-desc">{r.description}</p>

          <h3 className="card-h">Order this</h3>
          <div className="chip-group">
            {r.topDishes.map((d) => (
              <span key={d} className="dish">{d}</span>
            ))}
          </div>

          <h3 className="card-h">Good for</h3>
          <p className="card-good">
            {r.occasions.map((o) => (
              <span key={o} className={o === answers.occasion ? 'good-match' : ''}>
                {occasionLabel(o)}
              </span>
            ))}
          </p>

          <p className="card-address">{r.address}</p>

          <a className="btn btn-primary" href={directionsUrl(r)} target="_blank" rel="noreferrer">
            <span>Directions</span>
            <span aria-hidden="true">↗</span>
          </a>
          <p className="card-fine">
            {r.photo
              ? 'First photo is the real restaurant, via Wikimedia Commons. Others are examples of the cuisine.'
              : 'Photos are examples of the cuisine, not this restaurant.'}
          </p>
        </div>
      </article>
    </div>
  );
}
