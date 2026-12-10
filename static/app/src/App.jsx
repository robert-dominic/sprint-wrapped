import { useCallback, useState } from 'react';
import Home from './screens/Home.jsx';
import Wrapping from './screens/Wrapping.jsx';
import StoryCheck from './screens/StoryCheck.jsx';
import { getSampleStory } from './api.js';

/**
 * Screen routing: Home → Wrapping (opens a cached story directly) → StoryCheck.
 * The sample goes straight to StoryCheck.
 */
export default function App() {
  const [screen, setScreen] = useState({ name: 'home' });

  const home = useCallback(() => setScreen({ name: 'home' }), []);
  const showStory = useCallback((sprint) => (story) => setScreen({ name: 'story', sprint, story }), []);

  if (screen.name === 'wrapping') {
    return (
      <Wrapping
        key={`${screen.sprint.id}-${screen.rebuild}`}
        sprint={screen.sprint}
        rebuild={screen.rebuild}
        onDone={showStory(screen.sprint)}
        onBack={home}
      />
    );
  }

  if (screen.name === 'story') {
    return (
      <StoryCheck
        story={screen.story}
        sample={!screen.sprint}
        onRewrap={() => setScreen({ name: 'wrapping', sprint: { ...screen.sprint, wrapped: false }, rebuild: true })}
        onBack={home}
      />
    );
  }

  if (screen.name === 'sample') {
    return (
      <main className="home">
        {screen.failed ? (
          <div className="home-message">
            <p>Couldn't open the sample sprint.</p>
            <button type="button" className="button" onClick={home}>
              Back to sprints
            </button>
          </div>
        ) : (
          <p className="home-message">Opening the sample sprint…</p>
        )}
      </main>
    );
  }

  return (
    <Home
      onOpenSprint={(sprint) => setScreen({ name: 'wrapping', sprint, rebuild: false })}
      onOpenSample={() => {
        setScreen({ name: 'sample' });
        getSampleStory()
          .then((story) => setScreen({ name: 'story', sprint: null, story }))
          .catch(() => setScreen({ name: 'sample', failed: true }));
      }}
    />
  );
}
