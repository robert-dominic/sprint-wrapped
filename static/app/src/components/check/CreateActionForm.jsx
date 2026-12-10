import { useState } from 'react';
import { suggestAction, createActionItem } from '../../api.js';

const FAILED = 'Something went wrong. Try again.';

/**
 * Temporary "Create action item" form for one bottleneck (spec 05 replaces it): prefilled from
 * the engine's suggestion; assignee from the people in the sprint; optional due date.
 * @param {{ target: import('../../api.js').Target, fromKey: string,
 *   people: Array<{ id: string, name: string }>,
 *   onCreated: (entry: { fromKey: string, key: string, title: string, assigneeId: string | null }) => void }} props
 */
export default function CreateActionForm({ target, fromKey, people, onCreated }) {
  const [state, setState] = useState('closed');
  const [form, setForm] = useState(null);
  const [nextSprint, setNextSprint] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const open = async () => {
    setState('loading');
    setError(null);
    try {
      const answer = await suggestAction(target, fromKey);
      if (!answer.ok) throw new Error(answer.message);
      setForm({ title: answer.title, description: answer.description, assigneeId: '', dueDate: '' });
      setNextSprint(answer.nextSprint);
      setState('open');
    } catch (e) {
      setError(e.message || FAILED);
      setState('closed');
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setState('saving');
    setError(null);
    try {
      const answer = await createActionItem(target, { fromKey, ...form, assigneeId: form.assigneeId || null, dueDate: form.dueDate || null });
      if (!answer.ok) throw new Error(answer.message);
      setResult(answer);
      setState('closed');
      onCreated({ fromKey, key: answer.key, title: form.title, assigneeId: form.assigneeId || null });
    } catch (e) {
      setError(e.message || FAILED);
      setState('open');
    }
  };

  const field = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });

  return (
    <div className="check-form">
      {state === 'closed' && (
        <button type="button" className="button" onClick={open}>
          Create action item
        </button>
      )}
      {state === 'loading' && <p>Preparing…</p>}
      {(state === 'open' || state === 'saving') && (
        <form onSubmit={submit}>
          <label>
            Title
            <input maxLength={255} required {...field('title')} />
          </label>
          <label>
            Description
            <textarea rows={6} {...field('description')} />
          </label>
          <label>
            Assignee
            <select {...field('assigneeId')}>
              <option value="">Unassigned</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Due date (optional)
            <input type="date" {...field('dueDate')} />
          </label>
          <p className="check-hint">Goes into {nextSprint ? nextSprint.name : 'the backlog (no next sprint)'}.</p>
          <button type="submit" className="button" disabled={state === 'saving'}>
            {state === 'saving' ? 'Creating…' : 'Create'}
          </button>{' '}
          <button type="button" className="link-button" onClick={() => setState('closed')}>
            Cancel
          </button>
        </form>
      )}
      {result && (
        <p className="check-ok">
          ✓ {result.key} created{result.sample ? ' (sample, not in Jira)' : ''} · {result.sprint ? `in ${result.sprint.name}` : 'in the backlog'}
          {result.warnings.map((w) => (
            <span key={w} className="check-error">
              {' '}
              {w}
            </span>
          ))}
        </p>
      )}
      {error && <p className="check-error">{error}</p>}
    </div>
  );
}
