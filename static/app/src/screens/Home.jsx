import { useCallback, useEffect, useState } from 'react';
import { getSprints } from '../api.js';
import SprintRow from '../components/SprintRow.jsx';
import Skeleton from '../components/Skeleton.jsx';
import '../styles/home.css';

/** Our skeleton shows only if Home's data takes longer than this (counted from the iframe's start). */
const SKELETON_AFTER_MS = 300;

/**
 * Home's page: a quiet "Sprint Wrapped" heading (layout: blank leaves out Jira's page title) above
 * the content. `late` keeps the whole page hidden until SKELETON_AFTER_MS, so a fast load goes
 * straight from Jira's loading state to the list, with no second skeleton in between.
 * @param {{ late?: boolean, children: import('react').ReactNode }} props
 */
function Page({ late = false, children }) {
  const style = late ? { '--late': `${Math.max(0, SKELETON_AFTER_MS - performance.now())}ms` } : undefined;
  return (
    <main className={late ? 'home appear-late' : 'home'} style={style}>
      <h1 className="home-title">Sprint Wrapped</h1>
      {children}
    </main>
  );
}

/**
 * Sprint list, in Jira's theme. States: skeleton (A2) · error · no sprint board (A4) ·
 * no finished sprints (A3) · list (A1) with "Show older sprints".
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

  const sampleButton = (
    <button type="button" className="button button-primary" onClick={onOpenSample}>
      Try a sample sprint
    </button>
  );

  if (status === 'loading') {
    return (
      <Page late>
        <Skeleton />
      </Page>
    );
  }

  if (status === 'error') {
    return (
      <Page>
        <div className="state" role="alert">
          <h2 className="state-title state-title-danger">Couldn't load this project's sprints.</h2>
          <p>Check your connection, then try again.</p>
          <button type="button" className="button button-primary" onClick={load}>
            Try again
          </button>
        </div>
      </Page>
    );
  }

  if (!data.board) {
    return (
      <Page>
        <div className="state">
          <h2 className="state-title">This project doesn't use sprints</h2>
          <p>Sprint Wrapped works with sprints. Open it in a project that has them.</p>
          {sampleButton}
        </div>
      </Page>
    );
  }

  if (!data.hasMore && !data.sprints.some((s) => s.state === 'closed')) {
    return (
      <Page>
        <div className="state">
          <h2 className="state-title">No finished sprints yet</h2>
          <p>Complete your first sprint and its story will show up here.</p>
          {sampleButton}
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <header className="home-header">
        <p className="home-subtitle">Pick a finished sprint to see its story.</p>
        <button type="button" className="link-button" onClick={onOpenSample}>
          Try a sample sprint
        </button>
      </header>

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
    </Page>
  );
}
