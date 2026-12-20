import { useRef } from 'react';
import FitTitle from '../components/FitTitle.jsx';
import { useFitSize } from '../hooks/useFitSize.js';
import { rowsToTry } from './fit.js';
import { meta, scopeSentence, scopeTitle, signedCount } from './text.js';
import { lowerFirst } from './common.js';

/**
 * Slide 3: planned at start, added, removed, at the end; the net change; short added/removed
 * lists (as many rows as fit inside the card's padding, "+ N more" bottom right, like "View ›"). The title says whether the plan grew,
 * shrank or only changed. The Added and Removed cards open their full lists ("View ›"); a card with 0 items is
 * plain. Zero shows as a dimmed "0".
 * @param {{ slide: object, ui: object }} props
 */
export default function S03Scope({ slide, ui }) {
  const added = slide.added.length;
  const removed = slide.removed.length;
  const stats = [
    { label: 'Planned at the start', value: { text: String(slide.plannedAtStart), zero: slide.plannedAtStart === 0 } },
    { label: 'Added mid-sprint', value: signedCount(added, '+'), tone: 'green', panel: added > 0 ? 'added' : null },
    { label: 'Removed mid-sprint', value: signedCount(removed, '−'), tone: 'coral', panel: removed > 0 ? 'removed' : null },
    { label: 'In the sprint at the end', value: { text: String(slide.atEnd), zero: slide.atEnd === 0 } },
  ];

  return (
    <div className="flow">
      <FitTitle text={scopeTitle(slide.plannedAtStart, slide.atEnd)} lines={1} className="e" style={{ '--d': 0 }} />
      <p className="e t-small soft" style={{ '--d': 1 }}>
        {scopeSentence(slide.netPct, added, removed)}
      </p>
      <div className="scope-grid">
        {stats.map((s, i) => {
          const body = (
            <>
              <span className="t-xsmall soft nowrap">{s.label}</span>
              <span className={`t-large h ${s.value.zero ? 'zero' : (s.tone ?? '')}`}>{s.value.text}</span>
              {s.panel && <span className="view t-xsmall">View ›</span>}
            </>
          );
          return s.panel ? (
            <button key={s.label} type="button" className="e card stat-card card-button" style={{ '--d': 2 + i }} onClick={() => ui.openPanel(s.panel)} aria-label={`${s.label}: ${s.value.text}. View the list`}>
              {body}
            </button>
          ) : (
            <div key={s.label} className="e card stat-card" style={{ '--d': 2 + i }}>
              {body}
            </div>
          );
        })}
        <ChangeList d={6} title="Added mid-sprint" empty="Nothing was added." tone="green" items={slide.added} ui={ui} panel="added" />
        <ChangeList d={7} title="Removed mid-sprint" empty="Nothing was removed." tone="coral" items={slide.removed} ui={ui} panel="removed" />
      </div>
    </div>
  );
}

/**
 * A short list in a fixed-height card, with the same inner padding as the number cards. Up to 2
 * rows; when they don't fit inside the padding together with "+ N more", fewer rows show and the
 * count grows, so nothing reaches the card's edge.
 */
function ChangeList({ d, title, empty, tone, items, ui, panel }) {
  const card = useRef(null);
  const tries = rowsToTry(items.length);
  const shown = useFitSize(
    tries,
    (n) => {
      const el = card.current;
      el.querySelectorAll('.change-row').forEach((row, i) => {
        row.style.display = i < n ? '' : 'none';
      });
      const more = el.querySelector('.card-more');
      if (more) more.style.display = items.length > n ? '' : 'none';
      return el.scrollHeight <= el.clientHeight + 1;
    },
    items.map((i) => i.key).join('|'),
  );
  return (
    <div ref={card} className="e card change-card" style={{ '--d': d }}>
      <b className={`t-small ${items.length ? tone : 'soft'}`}>{title}</b>
      {items.length === 0 && <p className="t-small soft">{empty}</p>}
      {items.slice(0, tries[0]).map((item, i) => (
        <div key={item.key} className="change-row" style={{ display: i < shown ? undefined : 'none' }}>
          <span className="t-small ellipsis">{item.summary}</span>
          <span className="t-xsmall soft nowrap">{meta([item.by && ui.nameOf(item.by), lowerFirst(item.day)])}</span>
        </div>
      ))}
      {items.length > 0 && (
        <button type="button" className="link t-xsmall card-more" style={{ display: items.length > shown ? undefined : 'none' }} onClick={() => ui.openPanel(panel)}>
          + {items.length - shown} more
        </button>
      )}
    </div>
  );
}
