import FitTitle from '../components/FitTitle.jsx';
import { velocityLayout, VELOCITY } from '../ribbon/shapes.js';
import { plural } from '../plural.js';
import { lowerFirst } from './common.js';

/**
 * Slide 8: finished items per sprint as columns (this sprint in yellow), the usual line (its label
 * in the gutter left of the columns, on a background, so it never overlaps a column) and the
 * planning tip under the sentence. The ribbon draws the last 4 columns; older ones are drawn here
 * in the same places.
 * @param {{ slide: object }} props
 */
export default function S08Velocity({ slide }) {
  const { bars, usualY } = velocityLayout(slide);
  const current = slide.series[slide.series.length - 1]?.value ?? 0;
  return (
    <>
      <div className="flow">
        <FitTitle text={titleOf(slide, current)} lines={1} className="e" style={{ '--d': 0 }} />
        <p className="e t-small soft" style={{ '--d': 1 }}>
          {plural(current, 'item')} finished. This team usually finishes about {slide.usual}.
        </p>
        {slide.tip && (
          <p className="e t-small" style={{ '--d': 2 }}>
            <b className="yellow">Planning tip:</b> {lowerFirst(slide.tip.text)}
          </p>
        )}
      </div>
      {bars.map((bar, i) => {
        const half = Math.min(150, bar.slot / 2);
        return (
        <div key={i}>
          {!bar.ribbon && <div className="old-column" style={{ left: bar.x - bar.width / 2, top: bar.top, width: bar.width, height: bar.height }} />}
          <p className={`e at t-medium h center ${bar.current ? 'on-yellow' : ''}`} style={{ '--d': 3 + i, left: bar.x - half, top: VELOCITY.base - 64, width: half * 2 }}>
            {slide.series[i].value}
          </p>
          <p className="e at t-xsmall soft center ellipsis" style={{ '--d': 3 + i, left: bar.x - half, top: VELOCITY.base + 12, width: half * 2 }}>
            {slide.series[i].name}
          </p>
        </div>
        );
      })}
      <p className="e at t-xsmall usual-label" style={{ '--d': 9, right: 1920 - VELOCITY.labelRight, top: usualY }}>
        Usual · {slide.usual}
      </p>
    </>
  );
}

function titleOf(slide, current) {
  if (slide.record) return 'Your fastest sprint yet';
  if (current > slide.usual) return 'Faster than usual';
  if (current < slide.usual) return 'A slower sprint than usual';
  return 'Right on your usual pace';
}
