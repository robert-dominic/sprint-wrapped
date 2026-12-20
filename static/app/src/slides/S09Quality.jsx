import FitTitle from '../components/FitTitle.jsx';
import { qualityLayout, QUALITY_BAR } from '../ribbon/shapes.js';
import { plural } from '../plural.js';
import { bugShareCaption, priorityTone } from './text.js';

/**
 * Slide 9: bugs reported in the sprint as one bar, fixed (green) and open (coral, torn off), widths
 * by count; time to fix and the share spent on bugs. The bar opens the list of all bugs. Stat
 * cards share one layout: label on one line, value (aligned across cards), caption under it. The
 * open bugs are rows: dot, title on one line, priority tag and person. No bugs: a friendly frame.
 * @param {{ slide: object, story: object, ui: object }} props
 */
export default function S09Quality({ slide, ui }) {
  if (slide.zero) {
    return (
      <div className="flow">
        <FitTitle text="No bugs reported" lines={1} className="e" style={{ '--d': 0 }} />
        <p className="e t-small soft" style={{ '--d': 1 }}>
          Nobody reported a bug during this sprint.
        </p>
      </div>
    );
  }
  const { fixed, open } = qualityLayout(slide);
  const { x0, x1, y, height } = QUALITY_BAR;
  const part = (range) => ({ left: range[0] - x0, width: range[1] - range[0], height });
  const openList = slide.openList ?? [];
  return (
    <>
      <div className="flow">
        <FitTitle text={slide.fixed > 0 ? `${plural(slide.reported, 'bug')} found, ${slide.fixed} fixed` : `${plural(slide.reported, 'bug')} found`} lines={1} className="e" style={{ '--d': 0 }} />
        <p className="e t-small soft" style={{ '--d': 1 }}>
          {slide.open === 0 ? 'All of them are fixed.' : slide.open === 1 ? 'One is still open.' : `${slide.open} are still open.`}
        </p>
      </div>
      <button type="button" className="bar-button" style={{ left: x0, top: y - height / 2, width: x1 - x0, height }} onClick={() => ui.openPanel('bugs')} aria-label="Show every bug reported this sprint">
        {fixed && (
          <span className="bar-text t-medium" style={part(fixed)}>
            {slide.fixed} fixed
          </span>
        )}
        {open && (
          <span className="bar-text t-medium" style={part(open)}>
            {slide.open} open
          </span>
        )}
        <span className="view t-xsmall bar-view">View all ›</span>
      </button>
      <div className="quality-row">
        <div className="e card quality-card" style={{ '--d': 2 }}>
          <p className="t-small soft stat-label">Time to fix</p>
          <p className={`t-large h stat-value ${slide.typicalFixLabel == null ? 'zero' : ''}`}>{slide.typicalFixLabel ?? '—'}</p>
          <p className="t-xsmall soft">{slide.typicalFixLabel == null ? 'No bug was fixed yet' : 'from reported to fixed, usually'}</p>
        </div>
        <div className="e card quality-card" style={{ '--d': 3 }}>
          <p className="t-small soft stat-label">Spent on bugs</p>
          <p className={`t-large h stat-value ${slide.bugFixPct ? '' : 'zero'}`}>{slide.bugFixPct == null ? '—' : `${slide.bugFixPct}%`}</p>
          <p className="t-xsmall soft">{bugShareCaption(slide.previousPct)}</p>
        </div>
        <div className="e card quality-card quality-open" style={{ '--d': 4 }}>
          <p className="t-small soft stat-label">Still open ({openList.length})</p>
          {openList.length === 0 && <p className="t-small">Nothing left open.</p>}
          {openList.length > 0 && (
            <ul className="open-bugs">
              {openList.slice(0, 2).map((bug) => (
                <li key={bug.key} className="open-bug">
                  <span className="bug-dot" aria-hidden="true" />
                  <span className="open-bug-text">
                    <b className="t-small ellipsis">{bug.summary}</b>
                    <span className="open-bug-meta t-xsmall">
                      {bug.priority && <span className={`tag tag-small tag-${priorityTone(bug.priority)}`}>{bug.priority}</span>}
                      <span className="soft ellipsis">{bug.assigneeId ? ui.nameOf(bug.assigneeId) : 'Unassigned'}</span>
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
