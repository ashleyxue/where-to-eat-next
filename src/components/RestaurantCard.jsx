import { useState } from 'react';
import { photosFor } from '../data/photos.js';
import { cuisineIcon, cuisineLabel, occasionLabel, priceRange, travelLabel } from '../lib/options.js';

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
              credit={p.source ? p : null}
            />
          ))}
        </div>
        <button className="icon-btn card-close" onClick={onClose} aria-label="Close">✕</button>

        <div className="card-body">
          <div className="card-tags">
            <span className="card-meta">{travelLabel(r.distance, answers.mode)}</span>
            <span className="card-meta">{r.match}% match</span>
          </div>

          <h2 className="display card-name">{r.name}</h2>
          <p className="card-sub">
            {r.cuisine.map((c) => (
              <span key={c} className="cuisine-icon" title={cuisineLabel(c)} role="img" aria-label={cuisineLabel(c)}>
                {cuisineIcon(c)}
              </span>
            ))}{' '}
            {r.neighborhood} · {priceRange(r)} per person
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
          <ul className="card-why">
            {r.occasions
              .filter((o) => r.why?.[o])
              .sort((a, b) => (b === answers.occasion) - (a === answers.occasion))
              .map((o) => (
                <li key={o} className={o === answers.occasion ? 'good-match' : ''}>
                  <strong>{occasionLabel(o)}</strong> {r.why[o]}
                </li>
              ))}
            {r.occasions.includes('celebration') && (
              <li><strong>Celebrations</strong> A go-to for birthdays and big nights</li>
            )}
          </ul>

          <p className="card-address">{r.address}</p>

          <a className="btn btn-primary" href={directionsUrl(r)} target="_blank" rel="noreferrer">
            <span>Directions</span>
            <span aria-hidden="true">↗</span>
          </a>
          <p className="card-fine">
            {r.sitePhotos?.length
              ? "Photos from the restaurant's website."
              : r.photo
                ? 'First photo is the real restaurant, via Wikimedia Commons. Others are examples of the cuisine.'
                : 'Photos are examples of the cuisine, not this restaurant.'}
          </p>
        </div>
      </article>
    </div>
  );
}
