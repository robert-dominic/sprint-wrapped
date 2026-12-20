import { useState } from 'react';
import BusyButton from './BusyButton.jsx';
import DatePicker from './DatePicker.jsx';
import Popup from './Popup.jsx';
import Select from './Select.jsx';
import { suggestAction, createActionItem } from '../api.js';

const FAILED = 'Something went wrong. Try again.';

/**
 * Create action item (P1): prefilled from the engine's suggestion, assignee from the sprint's
 * people, optional due date, where it goes. Opens with the suggestion already loaded (`prepared`:
 * the answer, or `{ error }` with a retry). Saving → done; errors show inline with a retry and
 * nothing typed is lost.
 * @param {{ target: import('../api.js').Target, bottleneck: { key: string, summary: string },
 *   prepared: { title?: string, description?: string, nextSprint?: object | null, error?: string },
 *   people: Array<{ id: string, name: string }>, colourOf: (id: string) => string, onCreated: (entry: object) => void,
 *   onClose: () => void }} props
 */
export default function ActionItemPopup({ target, bottleneck, people, colourOf, prepared, onCreated, onClose }) {
  const [state, setState] = useState(prepared.error ? 'load-failed' : 'form');
  const [form, setForm] = useState({ title: prepared.title ?? '', description: prepared.description ?? '', assigneeId: '', dueDate: '' });
  const [nextSprint, setNextSprint] = useState(prepared.nextSprint ?? null);
  const [error, setError] = useState(prepared.error ?? null);
  const [result, setResult] = useState(null);

  const retry = async () => {
    setState('retrying');
    try {
      const answer = await suggestAction(target, bottleneck.key);
      if (!answer.ok) throw new Error(answer.message);
      setForm((f) => ({ ...f, title: answer.title, description: answer.description }));
      setNextSprint(answer.nextSprint);
      setError(null);
      setState('form');
    } catch (e) {
      setError(e.message || FAILED);
      setState('load-failed');
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setState('saving');
    setError(null);
    try {
      const item = { fromKey: bottleneck.key, ...form, assigneeId: form.assigneeId || null, dueDate: form.dueDate || null };
      const answer = await createActionItem(target, item);
      if (!answer.ok) throw new Error(answer.message);
      setResult(answer);
      setState('done');
      onCreated({
        fromKey: bottleneck.key,
        key: answer.key,
        title: form.title,
        assigneeId: item.assigneeId,
        dueDate: item.dueDate,
        sprintName: answer.sprint?.name ?? null,
      });
    } catch (e) {
      setError(e.message || FAILED);
      setState('form');
    }
  };

  const field = (name) => ({ id: `ai-${name}`, className: 'field', value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });
  const set = (name) => (value) => setForm((f) => ({ ...f, [name]: value }));
  const assignees = [{ value: '', label: 'Unassigned' }, ...people.map((p) => ({ value: p.id, label: p.name, colour: colourOf(p.id) }))];
  const subtitle = `From ${bottleneck.key}, ${bottleneck.summary}`;

  if (state === 'done') {
    const where = result.sprint ? `added to ${result.sprint.name}` : 'left in the Backlog (there is no next sprint)';
    return (
      <Popup key="done" title={`✓ ${result.key} created`} subtitle={`Linked to ${bottleneck.key} and ${where}.${result.sample ? ' (Sample: not in Jira.)' : ''}`} onClose={onClose}>
        {result.warnings.map((w) => (
          <p key={w} className="inline-error">
            {w}
          </p>
        ))}
        <div className="popup-buttons">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </Popup>
    );
  }

  return (
    <Popup key="form" title="Create action item" subtitle={subtitle} onClose={onClose}>
      {(state === 'load-failed' || state === 'retrying') && (
        <>
          <p className="inline-error" role="alert">
            {error}
          </p>
          <div className="popup-buttons">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <BusyButton className="btn btn-primary" busy={state === 'retrying'} onClick={retry}>
              Try again
            </BusyButton>
          </div>
        </>
      )}
      {(state === 'form' || state === 'saving') && (
        <form onSubmit={submit}>
          <label htmlFor="ai-title">Title</label>
          <input maxLength={255} required {...field('title')} />
          <label id="ai-assignee-label" htmlFor="ai-assignee">
            Assignee
          </label>
          <Select id="ai-assignee" labelledBy="ai-assignee-label" value={form.assigneeId} onChange={set('assigneeId')} options={assignees} />
          <label id="ai-due-label" htmlFor="ai-due">
            Due date (optional)
          </label>
          <DatePicker id="ai-due" labelledBy="ai-due-label" value={form.dueDate} onChange={set('dueDate')} />
          <p className="soft popup-note">Goes into {nextSprint ? nextSprint.name : 'the Backlog (there is no next sprint)'}.</p>
          {error && (
            <p className="inline-error" role="alert">
              {error}
            </p>
          )}
          <div className="popup-buttons">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={state === 'saving'}>
              {state === 'saving' ? 'Saving…' : error ? 'Try again' : 'Create'}
            </button>
          </div>
        </form>
      )}
    </Popup>
  );
}
