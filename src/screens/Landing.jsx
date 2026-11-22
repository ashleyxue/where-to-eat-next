import Storefront from '../components/Storefront.jsx';
import './Landing.css';

export default function Landing({ onStart }) {
  return (
    <main className="screen landing">
      <Storefront className="landing-art" aria-hidden="true" />
      <div className="landing-copy">
        <h1 className="display landing-title">Where to eat next?</h1>
      </div>
      <button className="btn btn-primary landing-cta" onClick={onStart}>
        Start here
      </button>
    </main>
  );
}
