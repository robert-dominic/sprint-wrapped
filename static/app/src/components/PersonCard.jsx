import Popup from './Popup.jsx';
import Avatar from './Avatar.jsx';
import { METRIC_TITLES } from '../slides/common.js';
import { AWARD_TIPS, METRIC_TIPS } from '../slides/text.js';

const SHOWN = ['finished', 'reviews', 'bugsFixed', 'comments', 'organizing'];

/**
 * Person card (P3), landscape: avatar, name (one line), awards, then their 5 numbers for this
 * sprint in one row. Jira has no job roles, so there is no role line. Never scrolls inside.
 * @param {{ person: { id: string, name: string, metrics: Object<string, number>, awards: string[] },
 *   awardLabels: Map<string, string>, colour: string, tip: (text: string, options?: object) => object,
 *   onClose: () => void }} props awards and numbers explain themselves on hover (`tip`)
 */
export default function PersonCard({ person, awardLabels, colour, tip, onClose }) {
  const head = (
    <div className="person-top">
      <Avatar name={person.name} colour={colour} size={112} />
      <div className="person-id">
        <h2 className="t-medium ellipsis">{person.name}</h2>
        <div className="person-awards">
          {person.awards.length === 0 && <span className="t-xsmall soft">No award this sprint</span>}
          {person.awards.map((id) => (
            <span key={id} className="tag t-xsmall" style={{ background: colour, color: 'var(--bg)' }} {...tip(AWARD_TIPS[id])}>
              {awardLabels.get(id) ?? id}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
  return (
    <Popup title={person.name} head={head} className="popup-landscape" onClose={onClose}>
      <div className="metric-row">
        {SHOWN.map((m) => {
          const value = person.metrics[m] ?? 0;
          return (
            <div key={m} className="metric-tile">
              <span className="t-xsmall soft clamp-2" {...tip(METRIC_TIPS[m])}>
                {METRIC_TITLES[m]}
              </span>
              <span className={`t-large h ${value === 0 ? 'zero' : ''}`}>{value}</span>
            </div>
          );
        })}
      </div>
    </Popup>
  );
}
