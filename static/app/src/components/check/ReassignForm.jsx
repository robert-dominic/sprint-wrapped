import { useState } from 'react';
import { getAssignees, reassign } from '../../api.js';
import { plural } from '../../plural.js';

const FAILED = 'Something went wrong. Try again.';

/**
 * Temporary "Reassign" form for one unfinished item (spec 05 replaces it): assignable people with
 * their unfinished items in the next sprint, and an optional note (added as a comment).
 * @param {{ target: import('../../api.js').Target, issueKey: string,
 *   onReassigned: (entry: { key: string, to: string }) => void }} props
 */
export default function ReassignForm({ target, issueKey, onReassigned }) {
  const [state, setState] = useState('closed');
  const [people, setPeople] = useState([]);
  const [nextSprint, setNextSprint] = useState(null);
  const [accountId, setAccountId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const open = async () => {
    setState('loading');
    setError(null);
    try {
      const answer = await getAssignees(target, issueKey);
      if (!answer.ok) throw new Error(answer.message);
      setPeople(answer.people);
      setNextSprint(answer.nextSprint);
      setAccountId(answer.people[0]?.accountId ?? '');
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
      const answer = await reassign(target, { issueKey, accountId, note });
      if (!answer.ok) throw new Error(answer.message);
      const name = people.find((p) => p.accountId === accountId)?.name ?? accountId;
      setResult({ ...answer, name });
      setState('closed');
      setNote('');
      onReassigned({ key: issueKey, to: accountId });
    } catch (e) {
      setError(e.message || FAILED);
      setState('open');
    }
  };

  const load = (p) => (nextSprint ? ` (${plural(p.openInNext, 'item')} in ${nextSprint.name})` : '');

  return (
    <div className="check-form">
      {state === 'closed' && (
        <button type="button" className="button" onClick={open}>
          Reassign {issueKey}
        </button>
      )}
      {state === 'loading' && <p>Loading people…</p>}
      {(state === 'open' || state === 'saving') && (
        <form onSubmit={submit}>
          {people.length === 0 ? (
            <p className="check-error">Nobody can be assigned this item.</p>
          ) : (
            <label>
              Give {issueKey} to
              <select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                {people.map((p) => (
                  <option key={p.accountId} value={p.accountId}>
                    {p.name}
                    {load(p)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Note (optional, added as a comment)
            <textarea rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <button type="submit" className="button" disabled={state === 'saving' || !accountId}>
            {state === 'saving' ? 'Reassigning…' : 'Reassign'}
          </button>{' '}
          <button type="button" className="link-button" onClick={() => setState('closed')}>
            Cancel
          </button>
        </form>
      )}
      {result && (
        <p className="check-ok">
          ✓ {result.key} now with {result.name}
          {result.sample ? ' (sample, not in Jira)' : ''}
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
