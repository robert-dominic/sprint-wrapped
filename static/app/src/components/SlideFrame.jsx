import Icon from './Icon.jsx';

/**
 * The frame around every slide: progress (one segment per shown slide), sprint name, Present and
 * Close at the top; Previous, "N / total" and Next at the bottom. Slide content never sits in the
 * navigation row.
 * @param {{ index: number, total: number, sprintName: string, presentLabel: string, presentTip: boolean,
 *   notice: string | null, onPrevious: () => void, onNext: () => void, onPresent: () => void, onClose: () => void }} props
 */
export default function SlideFrame({ index, total, sprintName, presentLabel, presentTip, notice, onPrevious, onNext, onPresent, onClose }) {
  return (
    <>
      <div className="frame-top">
        <ol className="frame-progress" aria-label={`Slide ${index + 1} of ${total}`}>
          {Array.from({ length: total }, (_, i) => (
            <li key={i} className={i <= index ? 'on' : ''} />
          ))}
        </ol>
        <span className="frame-name">{sprintName}</span>
        <button type="button" className="frame-button" onClick={onPresent}>
          {presentLabel}
        </button>
        <button type="button" className="frame-button frame-close" onClick={onClose} aria-label="Close the story">
          <Icon name="close" />
        </button>
        {presentTip && (
          <p className="frame-tip" role="status">
            Full screen isn't allowed here. Use Jira's expand button (top right), then your browser's full screen (F11).
          </p>
        )}
        {!presentTip && notice && (
          <p className="frame-tip" role="status">
            {notice}
          </p>
        )}
      </div>
      <button type="button" className="frame-arrow frame-previous" onClick={onPrevious} disabled={index === 0} aria-label="Previous slide">
        <Icon name="arrow-left" />
      </button>
      <p className="frame-count" aria-live="polite">
        {index + 1} / {total}
      </p>
      <button type="button" className="frame-arrow frame-next" onClick={onNext} disabled={index === total - 1} aria-label="Next slide">
        <Icon name="arrow-right" />
      </button>
    </>
  );
}
