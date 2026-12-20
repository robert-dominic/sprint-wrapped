import Badge from './Badge.jsx';
import ProgressBar from './ProgressBar.jsx';

/**
 * One sprint on Home (A1): name, dates, progress bar, "X of Y done", badge. Closed sprints are
 * buttons; the active sprint is greyed, says when it will be ready and does nothing.
 * @param {{ sprint: { id: number, name: string, state: string, range: string, done: number,
 *   total: number, wrapped: boolean }, onOpen: (sprint: object) => void }} props
 */
export default function SprintRow({ sprint, onOpen }) {
  const active = sprint.state === 'active';

  if (active) {
    return (
      <div className="sprint-row sprint-row-disabled" aria-disabled="true">
        <span className="sprint-row-name">{sprint.name}</span>
        <span className="sprint-row-range">{sprint.range}</span>
        <span className="sprint-row-note">Ready when the sprint is completed.</span>
        <Badge kind="in-progress" />
      </div>
    );
  }
  return (
    <button type="button" className="sprint-row" onClick={() => onOpen(sprint)}>
      <span className="sprint-row-name">{sprint.name}</span>
      <span className="sprint-row-range">{sprint.range}</span>
      <ProgressBar done={sprint.done} total={sprint.total} />
      <span className="sprint-row-count">
        {sprint.done} of {sprint.total} done
      </span>
      <Badge kind={sprint.wrapped ? 'wrapped' : 'not-wrapped'} />
    </button>
  );
}
