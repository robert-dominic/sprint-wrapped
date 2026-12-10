import { useCallback, useState } from 'react';
import Home from './screens/Home.jsx';
import Wrapping from './screens/Wrapping.jsx';
import StoryCheck from './screens/StoryCheck.jsx';
import { getSampleStory, getStory } from './api.js';

/**
 * Screen routing: Home → Wrapping (opens a cached story directly) → StoryCheck.
 * The sample goes straight to StoryCheck; its actions are simulated and kept on screen only.
 */
export default function App() {
  const [screen, setScreen] = useState({ name: 'home' });

  const home = useCallback(() => setScreen({ name: 'home' }), []);
  const showStory = useCallback((sprint) => (data) => setScreen({ name: 'story', sprint, data }), []);

  // After an action: show the change at once, then (real sprints) reload the saved state.
  const update = (change) => {
    setScreen((s) => ({ ...s, data: change(s.data), reloadFailed: false }));
    if (!screen.sprint) return;
    const id = screen.sprint.id;
    const isThisStory = (s) => s.name === 'story' && s.sprint?.id === id;
    getStory(id)
      .then((data) => data && setScreen((s) => (isThisStory(s) ? { ...s, data } : s)))
      .catch(() => setScreen((s) => (isThisStory(s) ? { ...s, reloadFailed: true } : s)));
  };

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
        data={screen.data}
        reloadFailed={Boolean(screen.reloadFailed)}
        target={screen.sprint ? { sprintId: screen.sprint.id } : { sample: true }}
        onUpdate={update}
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
          .then((data) => setScreen({ name: 'story', sprint: null, data }))
          .catch(() => setScreen({ name: 'sample', failed: true }));
      }}
    />
  );
}
