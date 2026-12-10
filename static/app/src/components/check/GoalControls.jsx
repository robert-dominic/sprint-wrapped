import { useState } from 'react';

const ANSWERS = [
  ['hit', 'Hit'],
  ['missed', 'Missed'],
];

/**
 * Temporary Hit / Missed buttons per sprint goal (spec 05 replaces them).
 * @param {{ goals: string[], answers: Object<string, 'hit' | 'missed'>,
 *   onSet: (index: number, value: 'hit' | 'missed' | null) => Promise<string | null> }} props
 *   onSet resolves to an error message, or null on success
 */
export default function GoalControls({ goals, answers, onSet }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  const set = async (index, value) => {
    setBusy(index);
    setError(await onSet(index, value));
    setBusy(null);
  };

  if (goals.length === 0) return null;
  return (
    <div className="check-actions">
      <p className="check-actions-title">Goals</p>
      {goals.map((goal, index) => (
        <div key={index} className="check-row">
          <span className="check-row-text">
            {goal} — <strong>{answers[index] ? (answers[index] === 'hit' ? 'Hit' : 'Missed') : 'not answered'}</strong>
          </span>
          {ANSWERS.map(([value, label]) => (
            <button key={value} type="button" className="button" disabled={busy !== null || answers[index] === value} onClick={() => set(index, value)}>
              {label}
            </button>
          ))}
          <button type="button" className="link-button" disabled={busy !== null || !answers[index]} onClick={() => set(index, null)}>
            Clear
          </button>
        </div>
      ))}
      {error && <p className="check-error">{error}</p>}
    </div>
  );
}
