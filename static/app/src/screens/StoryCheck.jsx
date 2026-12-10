import { setGoal } from '../api.js';
import { plural } from '../plural.js';
import GoalControls from '../components/check/GoalControls.jsx';
import CreateActionForm from '../components/check/CreateActionForm.jsx';
import ReassignForm from '../components/check/ReassignForm.jsx';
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
 * Temporary view (replaced by the player): every slide's data as plain sections, to compare with
 * Jira by hand, plus simple controls for the actions (goals, action items, reassign). Account ids
 * are shown as names; nothing is calculated here.
 * @param {{ data: { story: { sprint: any, slides: any[] }, goals: Object<string, 'hit' | 'missed'>,
 *     actions: { created: any[], reassigned: any[] } },
 *   reloadFailed: boolean, target: import('../api.js').Target, onUpdate: (change: (data: object) => object) => void,
 *   onRewrap: () => void, onBack: () => void }} props
 *   onUpdate applies a change to the shown data after an action succeeds; reloadFailed says the
 *   saved state couldn't be reloaded afterwards
 */
export default function StoryCheck({ data, reloadFailed, target, onUpdate, onRewrap, onBack }) {
  const { story, goals, actions } = data;
  const sample = Boolean(target.sample);
  const names = Object.fromEntries(story.sprint.people.map((p) => [p.id, p.name]));
  const now = () => new Date().toISOString();

  const answerGoal = async (index, value) => {
    try {
      const answer = await setGoal(target, index, value);
      if (!answer.ok) return answer.message;
      onUpdate((d) => {
        const next = { ...d.goals };
        delete next[index];
        return { ...d, goals: { ...next, ...answer.goals } };
      });
      return null;
    } catch {
      return 'Something went wrong. Try again.';
    }
  };

  const created = (entry) =>
    onUpdate((d) => ({ ...d, actions: { ...d.actions, created: [...d.actions.created, { ...entry, at: now() }] } }));

  const reassigned = ({ key, to }) =>
    onUpdate((d) => {
      const earlier = d.actions.reassigned.find((r) => r.key === key);
      const item = story.slides.find((s) => s.id === 'unfinished')?.items.find((i) => i.key === key);
      const rest = d.actions.reassigned.filter((r) => r.key !== key);
      return { ...d, actions: { ...d.actions, reassigned: [...rest, { key, from: earlier?.from ?? item?.assigneeId ?? null, to, at: now() }] } };
    });

  const nameOf = (id) => (id ? (names[id] ?? id) : 'Unassigned');

  const controls = (slide) => {
    if (slide.id === 'delivery') return <GoalControls goals={slide.goals} answers={goals} onSet={answerGoal} />;
    if (slide.id === 'bottlenecks') {
      return (
        <div className="check-actions">
          <p className="check-actions-title">Actions</p>
          {slide.all.map((b) => (
            <div key={b.key} className="check-block">
              <p className="check-row-text">
                <strong>{b.key}</strong> {b.summary} · {b.label} in {b.column}
                {actions.created
                  .filter((c) => c.fromKey === b.key)
                  .map((c) => (
                    <span key={c.key} className="check-ok">
                      {' '}
                      ✓ {c.key} created
                    </span>
                  ))}
              </p>
              <CreateActionForm target={target} fromKey={b.key} people={story.sprint.people} onCreated={created} />
            </div>
          ))}
        </div>
      );
    }
    if (slide.id === 'unfinished') {
      return (
        <div className="check-actions">
          <p className="check-actions-title">Actions</p>
          {slide.items.map((item) => {
            const change = actions.reassigned.find((r) => r.key === item.key);
            return (
              <div key={item.key} className="check-block">
                <p className="check-row-text">
                  <strong>{item.key}</strong> {item.summary} · {nameOf(change ? change.to : item.assigneeId)}
                  {change && <span className="check-ok"> (reassigned from {nameOf(change.from)})</span>}
                </p>
                <ReassignForm target={target} issueKey={item.key} onReassigned={reassigned} />
              </div>
            );
          })}
        </div>
      );
    }
    return null;
  };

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
      {reloadFailed && (
        <p className="check-error">The action was saved, but the story couldn't be reloaded. Reopen it to see the saved state.</p>
      )}
      <p className="story-check-meta">
        {sprint.range} · {plural(sprint.length.value, sprint.length.unit.replace(/s$/, ''))} · {plural(sprint.people.length, 'person')} · {pointsNote}
      </p>

      {story.slides.map((slide) => (
        <section key={slide.id} className="story-check-slide">
          <h3>{TITLES[slide.id] ?? slide.id}</h3>
          {fields(slide)}
          {controls(slide)}
        </section>
      ))}

      <section className="story-check-slide">
        <h3>Actions this sprint</h3>
        {actions.created.length === 0 && actions.reassigned.length === 0 && <p>None yet.</p>}
        {actions.created.length > 0 && show('created', actions.created)}
        {actions.reassigned.length > 0 && show('reassigned', actions.reassigned)}
      </section>
    </main>
  );
}
