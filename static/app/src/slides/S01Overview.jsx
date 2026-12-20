import Avatar from '../components/Avatar.jsx';
import FitTitle from '../components/FitTitle.jsx';
import { plural } from '../plural.js';
import { listNames } from './common.js';

/**
 * Slide 1: sprint name, length, people, items, dates, goals and who worked on it. The left column
 * flows top to bottom; the goal card sits on the right (its label larger than the goals, which
 * read as a list). The name takes one line at up to 120, else two at 88; the column flows, so a
 * second line pushes the rest down.
 * @param {{ slide: object, ui: object }} props
 */
export default function S01Overview({ slide, ui }) {
  const unit = slide.length.unit.replace(/s$/, '');
  const names = slide.people.map((p) => p.name);
  const goals = slide.goals.length > 0;
  return (
    <>
      <div className="flow" style={{ right: goals ? 740 : 120 }}>
        <FitTitle text={slide.name} max={120} min={88} wrapMax={88} className="e" style={{ '--d': 0 }} />
        <p className="e t-medium" style={{ '--d': 1 }}>
          {plural(slide.length.value, unit)} · {plural(slide.people.length, 'person')} · {plural(slide.itemCount, 'item')}
        </p>
        <p className="e t-small soft" style={{ '--d': 2 }}>
          {slide.range}
        </p>
        {names.length > 0 && (
          <div className="e people-row t-small" style={{ '--d': 4 }}>
            <span className="avatar-stack">
              {slide.people.slice(0, 8).map((p) => (
                <Avatar key={p.id} name={p.name} colour={ui.colourOf(p.id)} size={64} />
              ))}
            </span>
            <span className="soft">{listNames(names)} worked on this sprint</span>
          </div>
        )}
      </div>
      {goals && (
        <div className="e at card goal-card" style={{ '--d': 3, left: 1240, top: 150, width: 560 }}>
          <h2 className="t-medium">{slide.goals.length === 1 ? 'Sprint goal' : 'Sprint goals'}</h2>
          <ul className="goal-list t-small">
            {slide.goals.slice(0, 4).map((goal, i) => (
              <li key={i} className="clamp-3">
                {goal}
              </li>
            ))}
          </ul>
          {slide.goals.length > 4 && <p className="t-xsmall soft">and {slide.goals.length - 4} more</p>}
        </div>
      )}
    </>
  );
}
