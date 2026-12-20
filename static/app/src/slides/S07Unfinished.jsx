import BusyButton from '../components/BusyButton.jsx';
import ColumnTrack from '../components/ColumnTrack.jsx';
import FitTitle from '../components/FitTitle.jsx';
import Icon from '../components/Icon.jsx';
import { plural } from '../plural.js';
import { wentLabel, currentOwner } from './common.js';
import { unfinishedMeta, unfinishedSubtitle } from './text.js';

/**
 * Slide 7: what wasn't finished, where it stopped (the board's columns) and where it went; the
 * first 2 rows, each with Reassign; "+ N more" (under the rows, on the right, by the Reassign
 * buttons) opens the full list. "Also a bottleneck" is a small tag at the end of the meta line,
 * so every row's right side is the same: where it went, then Reassign.
 * @param {{ slide: object, ui: object }} props
 */
export default function S07Unfinished({ slide, ui }) {
  return (
    <div className="flow">
      <FitTitle text={`${plural(slide.count, 'item')} didn't cross the line`} lines={1} className="e" style={{ '--d': 0 }} />
      <p className="e t-small soft" style={{ '--d': 1 }}>
        {unfinishedSubtitle(slide)}
        {slide.insight && (
          <>
            {' · '}
            <b className="yellow">{slide.insight.text}</b>
          </>
        )}
      </p>
      <div className="row-list">
        {slide.items.slice(0, 2).map((item, i) => (
          <UnfinishedRow key={item.key} item={item} columns={slide.columns} d={2 + i} ui={ui} />
        ))}
      </div>
      {slide.count > 2 && (
        <button type="button" className="e link t-small self-end" style={{ '--d': 4 }} onClick={() => ui.openPanel('unfinished')}>
          + {slide.count - 2} more
        </button>
      )}
    </div>
  );
}

function UnfinishedRow({ item, columns, d, ui }) {
  const owner = currentOwner(item, ui.reassigned);
  return (
    <div className="e card unfinished-row" style={{ '--d': d }}>
      <div className="unfinished-name">
        <span className="unfinished-meta t-xsmall">
          <span className="soft ellipsis">{unfinishedMeta(item, ui.nameOf(owner), { reassigned: owner !== item.assigneeId, pointsReliable: ui.pointsReliable })}</span>
          {item.alsoBottleneck && <span className="tag tag-small tag-coral">Also a bottleneck</span>}
        </span>
        <b className="t-medium ellipsis">{item.summary}</b>
      </div>
      <ColumnTrack columns={columns} stoppedIndex={item.stoppedIndex} stoppedIn={item.stoppedIn} />
      <span className="tag went-tag">
        <Icon name="arrow-right" />
        <span className="ellipsis">{wentLabel(item.went)}</span>
      </span>
      <BusyButton className="btn btn-small btn-primary" busy={ui.preparing(`reassign:${item.key}`)} onClick={() => ui.reassign(item)}>
        Reassign
      </BusyButton>
    </div>
  );
}
