import Badge from './Badge.jsx';
import ProgressBar from './ProgressBar.jsx';

/**
 * One sprint on Home. Closed sprints are buttons; the active sprint is greyed and inert.
 * @param {{ sprint: { id: number, name: string, state: string, range: string, done: number,
 *   total: number, wrapped: boolean }, onOpen: (sprint: object) => void }} props
 */
export default function SprintRow({ sprint, onOpen }) {
  const active = sprint.state === 'active';
  const badge = active ? 'in-progress' : sprint.wrapped ? 'wrapped' : 'not-wrapped';

  const body = (
    <>
      <div className="sprint-row-main">
        <span className="sprint-row-name">{sprint.name}</span>
        <span className="sprint-row-range">{sprint.range}</span>
      </div>
      <div className="sprint-row-progress">
        <ProgressBar done={sprint.done} total={sprint.total} />
        <span className="sprint-row-count">
          {sprint.done} of {sprint.total} done
        </span>
      </div>
      <div className="sprint-row-status">
        <Badge kind={badge} />
        {active && <span className="sprint-row-note">Ready when the sprint is completed.</span>}
      </div>
    </>
  );

  if (active) {
    return (
      <div className="sprint-row sprint-row-disabled" aria-disabled="true">
        {body}
      </div>
    );
  }
  return (
    <button type="button" className="sprint-row" onClick={() => onOpen(sprint)}>
      {body}
    </button>
  );
}
