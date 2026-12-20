import { useState } from 'react';
import { useCountUp } from '../hooks/useCountUp.js';
import { deliveryLayout, DELIVERY_BAR } from '../ribbon/shapes.js';
import { plural } from '../plural.js';
import { deliveryLine, goalQuestion } from './text.js';

const ANSWERS = [
  ['hit', 'Hit'],
  ['missed', 'Missed'],
];

/**
 * Slide 2: % of items finished (counts up), items finished, verdict, points as a detail when
 * reliable, the finished/unfinished bar, and Hit / Missed per goal (clicking the chosen answer
 * again clears it).
 * @param {{ slide: object, ui: object }} props
 */
export default function S02Delivery({ slide, ui }) {
  const pct = useCountUp(slide.pct, { reduced: ui.reduced });
  const [error, setError] = useState(null);
  const { finished } = deliveryLayout(slide);
  const points = slide.points;
  const goals = slide.goals.length > 0;

  const answer = async (index, value) => {
    const next = ui.goals[index] === value ? null : value;
    setError(await ui.answerGoal(index, next));
  };

  return (
    <>
      <div className="flow" style={{ right: goals ? 860 : 120 }}>
        <p className="e t-hero" style={{ '--d': 0 }} aria-label={`${slide.pct}%`}>
          {pct}%
        </p>
        <p className="e t-medium" style={{ '--d': 1 }}>
          {slide.finishedItems} of {plural(slide.totalItems, 'item')} finished
        </p>
        <p className="e t-small soft clamp-2" style={{ '--d': 2 }}>
          {deliveryLine(slide.verdict, points)}
        </p>
      </div>
      {goals && (
        <div className="e at card goal-card" style={{ '--d': 3, left: 1100, top: 150, width: 700 }}>
          <p className="t-xsmall soft">{goalQuestion(slide.goals.length)}</p>
          {slide.goals.slice(0, 4).map((goal, i) => (
            <div key={i} className="goal-row">
              <b className="t-small clamp-2">{goal}</b>
              <span className="goal-answers" role="group" aria-label={`Goal: ${goal}`}>
                {ANSWERS.map(([value, label]) => (
                  <button key={value} type="button" className={`hit hit-${value}`} aria-pressed={ui.goals[i] === value} onClick={() => answer(i, value)}>
                    {label}
                  </button>
                ))}
              </span>
            </div>
          ))}
          {error && (
            <p className="inline-error t-xsmall" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
      <p className="e at t-small" style={{ '--d': 4, left: finished[0], top: DELIVERY_BAR.y + 76 }}>
        <b>{slide.finishedItems} finished</b>
      </p>
      <p className="e at t-small soft" style={{ '--d': 4, right: 1920 - DELIVERY_BAR.x1, top: DELIVERY_BAR.y + 76 }}>
        {slide.unfinishedItems} unfinished
      </p>
    </>
  );
}
