import { useEffect, useRef } from 'react';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps keyboard focus inside a dialog: focuses its first control on open, wraps Tab and
 * Shift+Tab, closes on Escape, and gives focus back to what had it before on close.
 * @param {() => void} onClose
 * @returns {import('react').RefObject<HTMLElement>} put on the dialog element
 */
export function useFocusTrap(onClose) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    const before = document.activeElement;
    const items = () => [...dialog.querySelectorAll(FOCUSABLE)];
    // preventScroll: focusing inside a sliding panel must not scroll the player's clipped boxes.
    (items()[0] ?? dialog).focus({ preventScroll: true });

    const onKey = (event) => {
      if (event.key === 'Escape') {
        // An open dropdown or calendar inside the dialog closes itself first.
        if (event.target.closest?.('[data-own-escape]')) return;
        event.stopPropagation();
        close.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const list = items();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    dialog.addEventListener('keydown', onKey);
    return () => {
      dialog.removeEventListener('keydown', onKey);
      if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
    };
  }, []);

  return ref;
}
