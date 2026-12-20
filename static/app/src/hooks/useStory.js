import { useCallback, useRef, useState } from 'react';
import { getStory, setGoal } from '../api.js';

const FAILED = 'Something went wrong. Try again.';

/**
 * A story with the team's goal answers and remembered actions, plus the updates after actions.
 * Goal answers change at once (optimistic) and go back if saving fails. After an action on a real
 * sprint, the saved state is reloaded; reloadFailed says that reload didn't work.
 * @param {{ story: object, goals: Object<string, 'hit' | 'missed'>, actions: { created: object[], reassigned: object[] } }} initial
 * @param {import('../api.js').Target} target
 */
export function useStory(initial, target) {
  const [data, setData] = useState(initial);
  const [reloadFailed, setReloadFailed] = useState(false);
  const goalRequest = useRef(0);
  const current = useRef(data);
  current.current = data;

  const reload = useCallback(() => {
    if (target.sample) return;
    getStory(target.sprintId)
      .then((fresh) => {
        if (fresh) setData(fresh);
        setReloadFailed(false);
      })
      .catch(() => setReloadFailed(true));
  }, [target]);

  /** @returns {Promise<string | null>} an error message, or null when saved */
  const answerGoal = useCallback(
    async (index, value) => {
      const request = ++goalRequest.current;
      const before = current.current.goals;
      setData((d) => {
        const goals = { ...d.goals };
        if (value) goals[index] = value;
        else delete goals[index];
        return { ...d, goals };
      });
      try {
        const answer = await setGoal(target, index, value);
        if (!answer.ok) throw new Error(answer.message);
        if (request === goalRequest.current) {
          setData((d) => {
            const goals = { ...d.goals };
            delete goals[index];
            return { ...d, goals: { ...goals, ...answer.goals } };
          });
        }
        return null;
      } catch (error) {
        if (request === goalRequest.current) setData((d) => ({ ...d, goals: before }));
        return error.message || FAILED;
      }
    },
    [target]
  );

  const created = useCallback(
    (entry) => {
      setData((d) => ({ ...d, actions: { ...d.actions, created: [...d.actions.created, { ...entry, at: new Date().toISOString() }] } }));
      reload();
    },
    [reload]
  );

  const reassigned = useCallback(
    ({ key, from, to }) => {
      setData((d) => {
        const earlier = d.actions.reassigned.find((r) => r.key === key);
        const rest = d.actions.reassigned.filter((r) => r.key !== key);
        const entry = { key, from: earlier ? earlier.from : from, to, at: new Date().toISOString() };
        return { ...d, actions: { ...d.actions, reassigned: [...rest, entry] } };
      });
      reload();
    },
    [reload]
  );

  return { data, reloadFailed, answerGoal, created, reassigned };
}
