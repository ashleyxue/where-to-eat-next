import { useEffect, useState } from 'react';
import Landing from './screens/Landing.jsx';
import Quiz from './screens/Quiz.jsx';
import Results from './screens/Results.jsx';

const SCREENS = ['landing', 'quiz', 'results'];

function screenFromHash() {
  const name = window.location.hash.replace('#/', '');
  return SCREENS.includes(name) ? name : 'landing';
}

export default function App() {
  const [screen, setScreen] = useState(screenFromHash);
  const [answers, setAnswers] = useState(null);
  const [location, setLocation] = useState(null);

  // Keep the screen in the URL hash so the browser back button works.
  useEffect(() => {
    const onHash = () => setScreen(screenFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (name) => {
    window.location.hash = name === 'landing' ? '' : `/${name}`;
    setScreen(name);
  };

  // Results need answers; after a refresh, send people back to the quiz.
  const current = screen === 'results' && (!answers || !location) ? 'quiz' : screen;

  return (
    <div className="app">
      {current === 'landing' && <Landing onStart={() => go('quiz')} />}
      {current === 'quiz' && (
        <Quiz
          initialAnswers={answers}
          location={location}
          onLocationChange={setLocation}
          onSubmit={(a) => {
            setAnswers(a);
            go('results');
          }}
          onBack={() => go('landing')}
        />
      )}
      {current === 'results' && (
        <Results
          answers={answers}
          location={location}
          onLocationChange={setLocation}
          onBack={() => go('quiz')}
        />
      )}
    </div>
  );
}
