import '../styles/home.css';
import '../styles/wrap.css';

const TITLES = {
  overview: '1 · Overview',
  delivery: '2 · Delivery',
  scope: '3 · Scope changes',
  time: '4 · Where the time went',
  bottlenecks: '5 · Bottlenecks',
  team: '6 · Team highlights',
  unfinished: '7 · Unfinished work',
  velocity: '8 · Velocity',
  quality: '9 · Quality',
  summary: '10 · Summary',
};

/** Keys whose values are account ids, shown as names. */
const PERSON_KEY = /(Id|^by|^personId)$/;

/** "finishedItems" → "finished items" */
const words = (key) => key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();

/**
 * Temporary view (replaced by the player in spec 04): every slide's data as plain sections, to
 * compare with Jira by hand. Account ids are shown as names; nothing is calculated here.
 * @param {{ story: { sprint: any, slides: any[] }, sample: boolean, onRewrap: () => void, onBack: () => void }} props
 */
export default function StoryCheck({ story, sample, onRewrap, onBack }) {
  const names = Object.fromEntries(story.sprint.people.map((p) => [p.id, p.name]));

  const text = (key, value) => {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'boolean') return value ? 'yes' : 'no';
    if (PERSON_KEY.test(key) && typeof value === 'string') return names[value] ?? value;
    return String(value);
  };

  const show = (key, value) => {
    if (Array.isArray(value)) {
      if (value.length === 0) return 'none';
      if (value.every((v) => v === null || typeof v !== 'object')) return value.map((v) => text(key, v)).join(', ');
      const columns = [...new Set(value.flatMap((row) => Object.keys(row)))];
      return (
        <table className="story-check-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c}>{words(c)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {value.map((row, i) => (
              <tr key={i}>
                {columns.map((c) => (
                  <td key={c}>{typeof row[c] === 'object' && row[c] !== null ? show(c, row[c]) : text(c, row[c])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    if (value !== null && typeof value === 'object') return fields(value);
    return text(key, value);
  };

  const fields = (object) => (
    <ul className="story-check-fields">
      {Object.entries(object)
        .filter(([key]) => key !== 'id')
        .map(([key, value]) => (
          <li key={key}>
            <span className="story-check-key">{words(key)}:</span> {show(key, value)}
          </li>
        ))}
    </ul>
  );

  const { sprint } = story;
  const pointsNote = sprint.points.reliable
    ? `Counted in items; points shown as a detail (${Math.round(sprint.points.coverage * 100)}% of items have points).`
    : 'Counted in items; points not shown (fewer than 80% of items have points).';

  return (
    <main className="home story-check">
      <header className="home-header">
        <h2 className="story-check-title">
          {sprint.name}
          {sample ? ' (sample)' : ''}
        </h2>
        <div className="story-check-actions">
          {!sample && (
            <button type="button" className="button" onClick={onRewrap}>
              Re-wrap
            </button>
          )}
          <button type="button" className="button" onClick={onBack}>
            Back to sprints
          </button>
        </div>
      </header>
      <p className="story-check-meta">
        {sprint.range} · {sprint.length.value} {sprint.length.unit} · {sprint.people.length} people · {pointsNote}
      </p>

      {story.slides.map((slide) => (
        <section key={slide.id} className="story-check-slide">
          <h3>{TITLES[slide.id] ?? slide.id}</h3>
          {fields(slide)}
        </section>
      ))}
    </main>
  );
}
