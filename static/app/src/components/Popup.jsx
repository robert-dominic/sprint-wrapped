import Icon from './Icon.jsx';
import { useFocusTrap } from '../hooks/useFocusTrap.js';

/**
 * A popup over the dimmed slide (inside the stage, so it scales with it). Traps focus; Escape,
 * ✕ or the dim area close it. `head` replaces the title block (the title still labels the dialog).
 * @param {{ title: string, subtitle?: string, head?: import('react').ReactNode, wide?: boolean,
 *   className?: string, onClose: () => void, children: import('react').ReactNode }} props
 */
export default function Popup({ title, subtitle, head, wide = false, className = '', onClose, children }) {
  const ref = useFocusTrap(onClose);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={`popup ${wide ? 'popup-wide' : ''} ${className}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <div className="popup-head">
          {head ?? (
            <div className="popup-titles">
              <h2 className="t-medium">{title}</h2>
              {subtitle && <p className="t-small soft">{subtitle}</p>}
            </div>
          )}
          <button type="button" className="close-button" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
