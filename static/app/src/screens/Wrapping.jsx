import { useCallback, useEffect, useRef, useState } from 'react';
import { wrapStep, getStory, rewrap } from '../api.js';
import '../styles/home.css';
import '../styles/wrap.css';

const STEPS = [
  { id: 'read', label: 'Read work items' },
  { id: 'trace', label: 'Trace moves' },
  { id: 'bottlenecks', label: 'Find bottlenecks' },
  { id: 'highlights', label: 'Pick highlights' },
];

const STATE_LABELS = { done: 'Done', running: 'In progress', waiting: 'Waiting', failed: 'Failed' };

/**
 * Wraps a sprint step by step. Opens a cached story directly; with `rebuild`, deletes the cache
 * first. On an error, "Try again" resumes at the step that failed.
 * @param {{ sprint: { id: number, name: string, wrapped: boolean }, rebuild: boolean,
 *   onDone: (data: { story: object, goals: object, actions: object }) => void, onBack: () => void }} props
 */
export default function Wrapping({ sprint, rebuild, onDone, onBack }) {
  const [current, setCurrent] = useState(0);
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
          await wrapStep(sprint.id, STEPS[i].id);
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

  const stateOf = (index) => {
    if (index < current) return 'done';
    if (index > current) return 'waiting';
    return failed ? 'failed' : 'running';
  };

  return (
    <main className="home wrapping">
      <header className="home-header">
        <h2 className="wrapping-title">Wrapping {sprint.name}</h2>
        <button type="button" className="link-button" onClick={onBack}>
          Back to sprints
        </button>
      </header>

      <ol className="wrapping-steps">
        {STEPS.map((step, index) => {
          const state = stateOf(index);
          return (
            <li key={step.id} className={`wrapping-step wrapping-step-${state}`}>
              <span className="wrapping-dot" aria-hidden="true" />
              <span className="wrapping-label">{step.label}</span>
              <span className="wrapping-state">{STATE_LABELS[state]}</span>
            </li>
          );
        })}
      </ol>

      {failed && (
        <div className="home-message">
          <p>Something went wrong while wrapping this sprint.</p>
          <button type="button" className="button" onClick={() => run(current)}>
            Try again
          </button>
        </div>
      )}
    </main>
  );
}
