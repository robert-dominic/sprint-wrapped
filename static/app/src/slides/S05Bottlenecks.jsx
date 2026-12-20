import Avatar from '../components/Avatar.jsx';
import BusyButton from '../components/BusyButton.jsx';
import FitTitle from '../components/FitTitle.jsx';
import Icon from '../components/Icon.jsx';
import { BOTTLENECK_SPACE } from '../ribbon/shapes.js';
import { usualLine } from './text.js';

const FLOW_TOP = 132;
const CARDS_GAP = 32;

/**
 * Slide 5: the worst 2 items against the usual time for their column, each with
 * "+ Create action item" (or "✓ KEY created"); "+ N more" sits under the second card, on the right.
 * The knot keeps the free space top right: the title block ends before it and the cards start
 * below it (BOTTLENECK_SPACE, tested); it stays tied until every card shown has an action item,
 * then unties (knotState). One card spans the whole row.
 * @param {{ slide: object, ui: object }} props
 */
export default function S05Bottlenecks({ slide, ui }) {
  return (
    <div className="flow">
      <div className="head-left" style={{ maxWidth: BOTTLENECK_SPACE.titleRight - 120, minHeight: BOTTLENECK_SPACE.cardsTop - FLOW_TOP - CARDS_GAP }}>
        <FitTitle text={slide.title} className="e" style={{ '--d': 0 }} />
        <p className="e t-small soft" style={{ '--d': 1 }}>
          {slide.sentence}
        </p>
      </div>
      <div className="card-row">
        {slide.top.map((b, i) => (
          <BottleneckCard key={b.key} b={b} d={2 + i} ui={ui} />
        ))}
      </div>
      {slide.more > 0 && (
        <button type="button" className="e link t-small self-end" style={{ '--d': 4 }} onClick={() => ui.openPanel('bottlenecks')}>
          + {slide.more} more
        </button>
      )}
    </div>
  );
}

function BottleneckCard({ b, d, ui }) {
  const created = ui.createdFor(b.key);
  const usualShare = b.timeMs > 0 ? Math.min(1, b.usualMs / b.timeMs) : 0;
  return (
    <div className="e card bottleneck-card" style={{ '--d': d }}>
      <div className="card-head">
        <span className="ellipsis t-medium">
          <span className="t-small soft">{b.key}</span> {b.summary}
        </span>
        <Avatar name={ui.nameOf(b.assigneeId)} colour={ui.colourOf(b.assigneeId)} size={56} />
      </div>
      <p className="t-medium h coral">
        {b.label} {b.where}
      </p>
      <div className="stuck-bar coral-bg" />
      <div className="stuck-bar usual-bar" style={{ width: `${Math.max(4, usualShare * 100)}%` }} />
      <p className="t-xsmall soft">
        {usualLine(b)}
      </p>
      {created ? (
        <p className="status-chip t-small">
          <Icon name="check" /> {created.key} created
        </p>
      ) : (
        <BusyButton className="btn btn-primary" busy={ui.preparing(`action:${b.key}`)} onClick={() => ui.createAction(b)}>
          + Create action item
        </BusyButton>
      )}
    </div>
  );
}
