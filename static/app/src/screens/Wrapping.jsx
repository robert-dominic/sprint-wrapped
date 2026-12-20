import { useCallback, useEffect, useRef, useState } from 'react';
import { wrapStep, getStory, rewrap } from '../api.js';
import { plural } from '../plural.js';
import '../styles/home.css';

/** Each step's label while waiting or running, and once done (with the step's count). */
const STEPS = [
  { id: 'read', doing: 'Reading items', done: (n) => `Read ${plural(n, 'item')}` },
  { id: 'trace', doing: 'Tracing moves', done: (n) => `Traced ${plural(n, 'move')}` },
  { id: 'bottlenecks', doing: 'Finding bottlenecks', done: (n) => `Found ${plural(n, 'bottleneck')}` },
  { id: 'highlights', doing: 'Picking highlights', done: () => 'Picked highlights' },
];

/**
 * Wraps a sprint step by step (A5), in Jira's theme. Opens a cached story directly; with
 * `rebuild`, deletes the cache first. On an error (A6), "Try again" resumes at the failed step.
 * @param {{ sprint: { id: number, name: string | null, wrapped: boolean }, rebuild: boolean,
 *   onDone: (data: { story: object, goals: object, actions: object }) => void, onBack: () => void }} props
 */
export default function Wrapping({ sprint, rebuild, onDone, onBack }) {
  const [current, setCurrent] = useState(0);
  const [counts, setCounts] = useState({});
  const [failed, setFailed] = useState(false);
  const started = useRef(false);
  const prepare = useRef(rebuild ? 'rebuild' : sprint.wrapped ? 'cached' : null);

  // Runs from step `from`; index STEPS.length means only the finished story is left to load.
  const run = useCallback(
    async (from) => {
      setFailed(false);
      setCurrent(from);
      try {
        if (prepare.current === 'rebuild') await rewrap(sprint.id);
        if (prepare.current === 'cached') {
          const cached = await getStory(sprint.id);
          if (cached) {
            onDone(cached);
            return;
          }
        }
        prepare.current = null;
        for (let i = from; i < STEPS.length; i++) {
          setCurrent(i);
          const result = await wrapStep(sprint.id, STEPS[i].id);
          setCounts((c) => ({ ...c, [STEPS[i].id]: result.count }));
        }
        setCurrent(STEPS.length);
        const data = await getStory(sprint.id);
        if (!data) throw new Error('The wrapped story was not saved');
        onDone(data);
      } catch {
        setFailed(true);
      }
    },
    [sprint.id, onDone]
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    run(0);
  }, [run]);

  const back = (
    <button type="button" className="link-button" onClick={onBack}>
      Back to sprints
    </button>
  );

  if (failed) {
    return (
      <main className="home state" role="alert">
        <h2 className="state-title state-title-danger">Couldn't read this sprint.</h2>
        <p>Check your connection, then try again.</p>
        <button type="button" className="button button-primary" onClick={() => run(current)}>
          Try again
        </button>
        {back}
      </main>
    );
  }

  return (
    <main className="home state">
      <h2 className="state-title">Wrapping up {sprint.name ?? 'this sprint'}…</h2>
      <ol className="wrapping-steps" aria-live="polite">
        {STEPS.map((step, index) => {
          const state = index < current ? 'done' : index === current ? 'running' : 'waiting';
          return (
            <li key={step.id} className={`wrapping-step wrapping-step-${state}`}>
              <span className="wrapping-icon" aria-hidden="true" />
              <span className="wrapping-label">{state === 'done' ? step.done(counts[step.id] ?? 0) : step.doing}</span>
            </li>
          );
        })}
      </ol>
      {back}
    </main>
  );
}
