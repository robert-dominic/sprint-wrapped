import { useEffect, useRef, useState } from 'react';
import FitTitle from '../components/FitTitle.jsx';
import Icon from '../components/Icon.jsx';
import { useFitSize } from '../hooks/useFitSize.js';
import { actionsLine, summaryCopy } from './text.js';
import { shortDate } from './common.js';

/** Card text steps down the type scale (Medium → Small → Extra small) until it fits its card. */
const CARD_SIZES = [40, 32, 25];
/** The text room in a card at its normal height (260 − padding − label); past it, the size steps down. */
const CARD_TEXT_MAX = 168;
/** "Copied" shows on the button this long, then it reads "Copy summary" again. */
const COPIED_MS = 2000;

/**
 * Slide 10: Win, Problem and Next step on colour-filled cards; the action items created
 * (→ side panel); Copy summary (the button says "Copied" for 2 s), Back to sprints and Replay; for a real sprint a quiet
 * "Wrap again" link. The cards' text never clips: all three step down one size together until
 * every one fits; if even the smallest doesn't, the cards grow and the rows below move down.
 * @param {{ slide: object, story: object, ui: object }} props
 */
export default function S10Summary({ slide, story, ui }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(null);
  const lines = [
    ['Win', slide.win.text, 'green-bg'],
    slide.problem && ['Problem', slide.problem.text, 'coral-bg'],
    ['Next step', slide.nextStep.text, 'yellow-bg'],
  ].filter(Boolean);
  const created = ui.created;
  const texts = useRef([]);
  const size = useFitSize(
    CARD_SIZES,
    (s) => {
      const els = texts.current.filter(Boolean);
      for (const el of els) el.style.fontSize = `${s}px`;
      return els.every((el) => el.scrollHeight <= CARD_TEXT_MAX);
    },
    lines.map(([, line]) => line).join('|'),
  );

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    const delivery = story.slides.find((s) => s.id === 'delivery') ?? null;
    const text = summaryCopy({ sprint: story.sprint, delivery, lines, created, nameOf: ui.nameOf, dateOf: shortDate });
    const ok = await copyText(text);
    setCopied(ok);
    setCopyError(ok ? null : 'Couldn’t copy. Select the text instead.');
  };

  return (
    <>
      <div className="flow" style={{ right: 860 }}>
        <FitTitle text={`${story.sprint.name} in ${lines.length === 3 ? 'three' : 'two'} lines`} className="e" style={{ '--d': 0 }} />
      </div>
      <div className="summary-body">
        <div className="summary-cards">
          {lines.map(([label, line, tone], i) => (
            <div key={label} className={`e card summary-card ${tone}`} style={{ '--d': 1 + i }}>
              <b className="t-xsmall">{label}</b>
              <p
                ref={(el) => {
                  texts.current[i] = el;
                }}
                className="summary-text"
                style={{ fontSize: size }}
              >
                {line}
              </p>
            </div>
          ))}
        </div>
        <div className="summary-bottom">
          <p className="e t-small soft summary-actions" style={{ '--d': 4 }}>
            {actionsLine(created)}
            {created.length > 0 && (
              <>
                {' · '}
                <button type="button" className="link" onClick={() => ui.openPanel('actions')}>
                  See list
                </button>
              </>
            )}
          </p>
          <div className="e summary-buttons" style={{ '--d': 5 }}>
            {copyError && (
              <span className="t-xsmall soft" role="status">
                {copyError}
              </span>
            )}
            <button type="button" className="btn btn-small btn-secondary" onClick={copy} aria-live="polite">
              <span className="swap">
                <span className={copied ? 'gone' : ''}>Copy summary</span>
                <span className={copied ? '' : 'gone'}>
                  <Icon name="check" /> Copied
                </span>
              </span>
            </button>
            <button type="button" className="btn btn-small btn-secondary" onClick={ui.back}>
              Back to sprints
            </button>
            <button type="button" className="btn btn-small btn-primary" onClick={ui.replay}>
              Replay
            </button>
          </div>
        </div>
        {ui.rewrap && (
          <button type="button" className="e quiet-link t-xsmall self-end" style={{ '--d': 6 }} onClick={ui.rewrap}>
            Wrap again with the latest Jira data
          </button>
        )}
      </div>
    </>
  );
}

/** Clipboard API (the iframe allows clipboard-write), else a hidden textarea copy. */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}
