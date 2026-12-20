/**
 * Loading placeholder for Home (A2): grey bars in the sprint row layout. Colours from Jira's
 * skeleton token, so it follows the theme.
 * @param {{ rows?: number }} props
 */
export default function Skeleton({ rows = 5 }) {
  return (
    <div className="skeleton" aria-busy="true" aria-label="Loading sprints">
      <span className="skeleton-bar skeleton-title" />
      <ul className="sprint-list">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="sprint-row skeleton-row">
            <span className="skeleton-bar" />
            <span className="skeleton-bar" />
            <span className="skeleton-bar" />
            <span className="skeleton-bar" />
            <span className="skeleton-bar" />
          </li>
        ))}
      </ul>
    </div>
  );
}
