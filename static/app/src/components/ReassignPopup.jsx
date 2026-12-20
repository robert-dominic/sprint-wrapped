import { useState } from 'react';
import BusyButton from './BusyButton.jsx';
import Popup from './Popup.jsx';
import Select from './Select.jsx';
import { getAssignees, reassign } from '../api.js';
import { loadInNext } from '../slides/text.js';

const FAILED = 'Something went wrong. Try again.';

/** The form's starting state from the people answer the player loaded before opening the popup. */
function fromAnswer(answer, ownerId) {
  if (answer.error) return { state: 'load-failed', error: answer.error, people: [], nextSprint: null, accountId: '' };
  const accountId = answer.people.find((p) => p.accountId !== ownerId)?.accountId ?? answer.people[0]?.accountId ?? '';
  return { state: 'form', error: null, people: answer.people, nextSprint: answer.nextSprint, accountId };
}

/**
 * Reassign (P2): people who can take the item with how many unfinished items they already have
 * in the next sprint, an optional note (becomes a Jira comment). Opens with the people already
 * loaded (`prepared`: the answer, or `{ error }` with a retry). Saving → done; errors inline
 * with a retry.
 * @param {{ target: import('../api.js').Target, item: { key: string, summary: string }, ownerName: string,
 *   prepared: { people?: object[], nextSprint?: object | null, error?: string },
 *   ownerId: string | null, colourOf: (id: string) => string,
 *   onReassigned: (entry: { key: string, from: string | null, to: string }) => void, onClose: () => void }} props
 */
export default function ReassignPopup({ target, item, ownerName, ownerId, colourOf, prepared, onReassigned, onClose }) {
  const [start] = useState(() => fromAnswer(prepared, ownerId));
  const [state, setState] = useState(start.state);
  const [people, setPeople] = useState(start.people);
  const [nextSprint, setNextSprint] = useState(start.nextSprint);
  const [accountId, setAccountId] = useState(start.accountId);
  const [note, setNote] = useState('');
  const [error, setError] = useState(start.error);
  const [result, setResult] = useState(null);

  const retry = async () => {
    setState('retrying');
    let next;
    try {
      const answer = await getAssignees(target, item.key);
      next = fromAnswer(answer.ok ? answer : { error: answer.message || FAILED }, ownerId);
    } catch (e) {
      next = fromAnswer({ error: e.message || FAILED }, ownerId);
    }
    setPeople(next.people);
    setNextSprint(next.nextSprint);
    setAccountId(next.accountId);
    setError(next.error);
    setState(next.state);
  };

  const submit = async (event) => {
    event.preventDefault();
    setState('saving');
    setError(null);
    try {
      const answer = await reassign(target, { issueKey: item.key, accountId, note });
      if (!answer.ok) throw new Error(answer.message);
      const name = people.find((p) => p.accountId === accountId)?.name ?? 'them';
      setResult({ ...answer, name });
      setState('done');
      onReassigned({ key: item.key, from: ownerId, to: accountId });
    } catch (e) {
      setError(e.message || FAILED);
      setState('form');
    }
  };

  const options = people.map((p) => ({ value: p.accountId, label: p.name, secondary: loadInNext(p.openInNext, nextSprint), colour: colourOf(p.accountId) }));
  const subtitle = `${item.summary}, now with ${ownerName}`;

  if (state === 'done') {
    return (
      <Popup key="done" title="✓ Reassigned" subtitle={`${item.summary} now belongs to ${result.name}.${result.sample ? ' (Sample: not in Jira.)' : ''}`} onClose={onClose}>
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
    <Popup key="form" title="Reassign" subtitle={subtitle} onClose={onClose}>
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
          {people.length === 0 ? (
            <p className="inline-error">Nobody can be assigned this item.</p>
          ) : (
            <>
              <label id="re-person-label" htmlFor="re-person">
                Give it to
              </label>
              <Select id="re-person" labelledBy="re-person-label" value={accountId} onChange={setAccountId} options={options} />
            </>
          )}
          <label htmlFor="re-note">Note (optional, added as a comment)</label>
          <textarea id="re-note" className="field" rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
          {error && (
            <p className="inline-error" role="alert">
              {error}
            </p>
          )}
          <div className="popup-buttons">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={state === 'saving' || !accountId}>
              {state === 'saving' ? 'Saving…' : error ? 'Try again' : 'Reassign'}
            </button>
          </div>
        </form>
      )}
    </Popup>
  );
}
