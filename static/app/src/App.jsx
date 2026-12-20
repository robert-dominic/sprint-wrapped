import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import Home from './screens/Home.jsx';
import Wrapping from './screens/Wrapping.jsx';
import { getSampleStory, getStory } from './api.js';
import { parsePath, toPath } from './route.js';
import './styles/home.css';

// The player (slides, ribbon, story fonts) loads only when a story opens, so Home loads fast.
// Its download starts as soon as a sprint or the sample is opened, while Wrapping runs.
const loadPlayer = () => import('./screens/Player.jsx');
const Player = lazy(loadPlayer);

/**
 * Screen routing: Home → Wrapping (opens a cached story directly) → Player. The sample goes
 * straight to the Player; its actions are simulated.
 *
 * Where the user is lives in the project page's own URL (`history`, from `view.createHistory`;
 * paths in route.js): opening a story or Home pushes an entry, a slide change replaces it. On
 * load, and on Back / Forward, the path is opened again: a sprint's story comes straight from
 * storage (getStory) on the same slide; a sprint that isn't wrapped (yet) goes to Wrapping.
 * Without a history (outside Jira) the app still works, it just doesn't remember.
 * @param {{ history: { location: { pathname: string }, push: (path: string) => void,
 *   replace: (path: string) => void, listen: (fn: (location: { pathname: string }, action: string) => void) => () => void } | null }} props
 */
export default function App({ history }) {
  const [screen, setScreen] = useState({ name: 'home' });
  const opened = useRef(0);
  // The path the URL shows now (ours to track: history.location may update late).
  const shown = useRef(history?.location?.pathname || '/');

  const write = useCallback(
    (route, how) => {
      const path = toPath(route);
      if (!history || shown.current === path) return;
      shown.current = path;
      history[how](path);
    },
    [history]
  );

  /** Opens what a path names; never writes the URL (it already says this). */
  const openRoute = useCallback((route) => {
    const visit = ++opened.current;
    const current = () => visit === opened.current;
    if (route.name === 'home') {
      setScreen({ name: 'home' });
      return;
    }
    loadPlayer();
    if (route.name === 'sample') {
      setScreen({ name: 'opening', route });
      getSampleStory()
        .then((data) => current() && setScreen({ name: 'story', sprint: null, data, slide: route.slide }))
        .catch(() => current() && setScreen({ name: 'failed', route }));
      return;
    }
    setScreen({ name: 'opening', route });
    getStory(route.sprintId)
      .then((data) => {
        if (!current()) return;
        if (data) setScreen({ name: 'story', sprint: { id: route.sprintId, name: data.story.sprint.name, wrapped: true }, data, slide: route.slide });
        else setScreen({ name: 'wrapping', sprint: { id: route.sprintId, name: null, wrapped: false }, rebuild: false });
      })
      .catch(() => current() && setScreen({ name: 'failed', route }));
  }, []);

  useEffect(() => {
    if (!history) return undefined;
    openRoute(parsePath(history.location?.pathname));
    // listen() may answer the unlisten function itself or a promise of it.
    const unlisten = history.listen((location, action) => {
      if (action !== 'POP') return;
      shown.current = location.pathname || '/';
      openRoute(parsePath(location.pathname));
    });
    return () => Promise.resolve(unlisten).then((stop) => typeof stop === 'function' && stop());
  }, [history, openRoute]);

  const home = useCallback(() => {
    opened.current += 1;
    setScreen({ name: 'home' });
    write({ name: 'home' }, 'push');
  }, [write]);
  const showStory = useCallback((sprint) => (data) => setScreen({ name: 'story', sprint, data, slide: 0 }), []);
  const openSample = () => {
    write({ name: 'sample', slide: 0 }, 'push');
    openRoute({ name: 'sample', slide: 0 });
  };
  const openSprint = (sprint) => {
    loadPlayer();
    opened.current += 1;
    write({ name: 'sprint', sprintId: sprint.id }, 'push');
    setScreen({ name: 'wrapping', sprint, rebuild: false });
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
    const sprint = screen.sprint;
    const onSlide = (slide) => write(sprint ? { name: 'sprint', sprintId: sprint.id, slide } : { name: 'sample', slide }, 'replace');
    return (
      <Suspense fallback={<OpeningStory />}>
        <Player
          key={sprint ? `sprint-${sprint.id}` : 'sample'}
          initial={screen.data}
          target={sprint ? { sprintId: sprint.id } : { sample: true }}
          initialSlide={screen.slide}
          onSlide={onSlide}
          onBack={home}
          onRewrap={
            sprint
              ? () => {
                  write({ name: 'sprint', sprintId: sprint.id }, 'replace');
                  setScreen({ name: 'wrapping', sprint: { ...sprint, wrapped: false }, rebuild: true });
                }
              : null
          }
        />
      </Suspense>
    );
  }

  if (screen.name === 'failed') {
    const sample = screen.route.name === 'sample';
    return (
      <main className="home state" role="alert">
        <h2 className="state-title state-title-danger">{sample ? "Couldn't open the sample sprint." : "Couldn't open this sprint's story."}</h2>
        <p>Check your connection, then try again.</p>
        <button type="button" className="button button-primary" onClick={() => openRoute(screen.route)}>
          Try again
        </button>
        <button type="button" className="link-button" onClick={home}>
          Back to sprints
        </button>
      </main>
    );
  }

  if (screen.name === 'opening') return <OpeningStory />;

  return <Home onOpenSprint={openSprint} onOpenSample={openSample} />;
}

/** While the player's code and fonts load (and while a story is fetched). */
function OpeningStory() {
  return (
    <main className="home state">
      <p>Opening the story…</p>
    </main>
  );
}
