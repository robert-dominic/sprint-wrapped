/**
 * A button that shows a small spinner in place of its label while `busy` (the label keeps the
 * button's width, so nothing around it moves).
 * @param {{ busy: boolean, className: string, label?: string, onClick: () => void, children: import('react').ReactNode }} props
 */
export default function BusyButton({ busy, className, label, onClick, children }) {
  return (
    <button type="button" className={`${className} busy-button`} onClick={onClick} disabled={busy} aria-busy={busy} aria-label={label}>
      <span className={busy ? 'busy-label' : undefined}>{children}</span>
      {busy && <span className="spinner" aria-hidden="true" />}
    </button>
  );
}
