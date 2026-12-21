import Avatar from '../components/Avatar.jsx';
import FitTitle from '../components/FitTitle.jsx';
import { awardPillLayout, teamLayout, teamOrder } from '../ribbon/shapes.js';
import { AWARD_TIPS, METRIC_TIPS, metricLabel, teamSubtitle } from './text.js';

/**
 * Slide 6: one card per person (their standout number), fed by their strand; award pills below
 * (up to 5 people; none for a team of one, whose person card still lists the awards), each one
 * directly under its own person's card, in that person's colour, stacked when they have two (no
 * award: no pill). Above 5 people the cards are compact and carry the award themselves. A card
 * opens the person card. Cards sit where the strands end (shared layout). Hovering a card shows
 * its number's tip; each pill has its own.
 * @param {{ slide: object, story: object, ui: object }} props
 */
export default function S06Team({ slide, story, ui }) {
  const people = teamOrder(slide.people);
  const cards = teamLayout(people.length);
  const awardLabel = new Map(slide.awards.map((a) => [a.id, a.label]));
  const strengths = new Set(people.filter((p) => p.standout).map((p) => p.standout.metric)).size;
  const compact = cards[0]?.compact;
  const pills = !compact && people.length > 1 ? awardPillLayout(people, cards) : [];

  return (
    <>
      <div className="flow">
        <FitTitle text={`Who moved ${story.sprint.name} forward`} lines={1} className="e" style={{ '--d': 0 }} />
        <p className="e t-small soft" style={{ '--d': 1 }}>
          {teamSubtitle(people.length, strengths)}
        </p>
      </div>
      {cards.map((card, i) => {
        const p = people[i];
        const colour = ui.colourOf(p.id);
        const awards = p.awards.map((id) => awardLabel.get(id)).filter(Boolean);
        return (
          <button
            key={p.id}
            type="button"
            className={`e at card person-card card-button ${compact ? 'compact' : ''}`}
            style={{ '--d': 2 + Math.min(i, 6), left: card.x, top: card.y, width: card.width, height: card.height }}
            onClick={() => ui.openPerson(p)}
            aria-label={`${p.name}: open their card`}
            {...(p.standout ? ui.tip(METRIC_TIPS[p.standout.metric]) : {})}
          >
            <span className="person-head">
              <Avatar name={p.name} colour={colour} size={56} />
              <b className="t-medium ellipsis">{p.name}</b>
            </span>
            {p.standout ? (
              <span className="standout">
                <span className={`h ${compact ? 't-medium' : 't-large'}`} style={{ color: colour }}>
                  {p.standout.value}
                </span>
                <span className="t-xsmall soft">{metricLabel(p.standout.metric, p.standout.value)}</span>
              </span>
            ) : (
              <span className="t-xsmall soft">Worked on this sprint</span>
            )}
            {compact && awards.length > 0 && <span className="t-xsmall ellipsis award-inline">{awards.join(', ')}</span>}
          </button>
        );
      })}
      {people.length > cards.length && (
        <p className="e at t-small soft" style={{ '--d': 9, left: 120, top: 900 }}>
          and {people.length - cards.length} more
        </p>
      )}
      {pills.map((pill) => (
        <p
          key={`${pill.personId}-${pill.award ?? 'more'}`}
          className="e at award-pill t-xsmall"
          style={{ '--d': 8, left: pill.x, top: pill.y, width: pill.width, height: pill.height, background: ui.colourOf(pill.personId) }}
          {...ui.tip(pill.award ? AWARD_TIPS[pill.award] : `Also ${pill.more.map((id) => awardLabel.get(id)).join(', ')}.`, { focusable: true })}
        >
          {pill.award ? (
            <>
              <b>{awardLabel.get(pill.award)}</b> · {ui.nameOf(pill.personId)}
            </>
          ) : (
            <b>+ {pill.more.length} more</b>
          )}
        </p>
      ))}
    </>
  );
}
