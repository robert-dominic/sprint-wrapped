import { useCallback, useEffect, useState } from 'react';
import { getSprints } from '../api.js';
import SprintRow from '../components/SprintRow.jsx';
import '../styles/home.css';

/**
 * Sprint list. States: loading · error · no Scrum board · no finished sprints · list.
 * @param {{ onOpenSprint: (sprint: { id: number, name: string, wrapped: boolean }) => void, onOpenSample: () => void }} props
 */
export default function Home({ onOpenSprint, onOpenSample }) {
  const [status, setStatus] = useState('loading');
  const [data, setData] = useState(null);
  const [moreStatus, setMoreStatus] = useState('idle');

  const load = useCallback(() => {
    setStatus('loading');
    getSprints(0)
      .then((result) => {
        setData(result);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  useEffect(load, [load]);

  const loadMore = () => {
    setMoreStatus('loading');
    getSprints(data.sprints.length)
      .then((result) => {
        setData({ ...result, sprints: [...data.sprints, ...result.sprints] });
        setMoreStatus('idle');
      })
      .catch(() => setMoreStatus('error'));
  };

  const sampleLink = (
    <button type="button" className="link-button" onClick={onOpenSample}>
      Try a sample sprint
    </button>
  );

  return (
    <main className="home">
      <header className="home-header">
        <p className="home-subtitle">Pick a finished sprint to see its story.</p>
        {sampleLink}
      </header>

      {status === 'loading' && <p className="home-message">Loading sprints…</p>}

      {status === 'error' && (
        <div className="home-message">
          <p>Couldn't load this project's sprints.</p>
          <button type="button" className="button" onClick={load}>
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && !data.board && (
        <p className="home-message">Sprint Wrapped works with Scrum boards that use sprints.</p>
      )}

      {status === 'ready' && data.board && (
        <>
          {!data.hasMore && !data.sprints.some((s) => s.state === 'closed') && (
            <div className="home-message">
              <p className="home-empty-title">No finished sprints yet</p>
              <p>Come back when a sprint is completed, or {sampleLink}.</p>
            </div>
          )}

          <ul className="sprint-list">
            {data.sprints.map((sprint) => (
              <li key={sprint.id}>
                <SprintRow sprint={sprint} onOpen={onOpenSprint} />
              </li>
            ))}
          </ul>

          {data.hasMore && (
            <div className="home-more">
              <button type="button" className="button" onClick={loadMore} disabled={moreStatus === 'loading'}>
                {moreStatus === 'loading' ? 'Loading…' : 'Show older sprints'}
              </button>
              {moreStatus === 'error' && <p className="home-error-inline">Couldn't load older sprints. Try again.</p>}
            </div>
          )}
        </>
      )}
    </main>
  );
}
