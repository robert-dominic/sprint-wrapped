import { useCallback, useId, useRef, useState } from 'react';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';
import Popover from './Popover.jsx';

/**
 * Our dropdown (instead of the browser's <select>): each option shows an avatar, a name and
 * optional small secondary text ("1 item in Sprint 5"). Keyboard: ↑ ↓ (opens it, then moves),
 * Home / End, Enter or Space picks, Esc or Tab closes.
 * @param {{ id: string, value: string, onChange: (value: string) => void,
 *   options: Array<{ value: string, label: string, secondary?: string | null, colour?: string | null }>,
 *   labelledBy?: string }} props colour: the avatar's colour; without one the option has no avatar
 */
export default function Select({ id, value, onChange, options, labelledBy }) {
  const trigger = useRef(null);
  const list = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const selected = Math.max(0, options.findIndex((o) => o.value === value));
  const current = options[selected];

  const show = (at = selected) => {
    setActive(at);
    setOpen(true);
    requestAnimationFrame(() => list.current?.focus({ preventScroll: true }));
  };
  const close = useCallback(() => setOpen(false), []);
  const pick = (i) => {
    onChange(options[i].value);
    setOpen(false);
    trigger.current.focus({ preventScroll: true });
  };
  const move = (i) => {
    const next = Math.max(0, Math.min(options.length - 1, i));
    setActive(next);
    list.current?.querySelector(`[data-index="${next}"]`)?.scrollIntoView({ block: 'nearest' });
  };

  const onTriggerKey = (e) => {
    if (e.key === 'Escape' && open) close();
    else if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      show();
    }
  };
  const onListKey = (e) => {
    const keys = {
      ArrowDown: () => move(active + 1),
      ArrowUp: () => move(active - 1),
      Home: () => move(0),
      End: () => move(options.length - 1),
      Enter: () => pick(active),
      ' ': () => pick(active),
      Escape: () => {
        setOpen(false);
        trigger.current.focus({ preventScroll: true });
      },
      Tab: () => setOpen(false),
    };
    if (!keys[e.key]) return;
    if (e.key !== 'Tab') e.preventDefault();
    keys[e.key]();
  };

  return (
    <>
      <button
        ref={trigger}
        id={id}
        type="button"
        className="field select-field"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelledBy ? `${labelledBy} ${id}` : undefined}
        data-own-escape={open ? '' : undefined}
        onClick={() => (open ? close() : show())}
        onKeyDown={onTriggerKey}
      >
        {current && <Choice option={current} />}
        <Icon name="chevron-down" />
      </button>
      {open && (
        <Popover anchor={trigger} onClose={close} className="select-popover">
          <ul
            ref={list}
            id={listId}
            role="listbox"
            tabIndex={-1}
            className="select-list"
            aria-labelledby={labelledBy}
            aria-activedescendant={`${listId}-${active}`}
            onKeyDown={onListKey}
          >
            {options.map((o, i) => (
              <li
                key={o.value}
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={i === selected}
                className={`select-option ${i === active ? 'active' : ''}`}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(i)}
              >
                <Choice option={o} />
                {i === selected && <Icon name="check" />}
              </li>
            ))}
          </ul>
        </Popover>
      )}
    </>
  );
}

function Choice({ option }) {
  return (
    <span className="choice">
      {option.colour && <Avatar name={option.label} colour={option.colour} size={48} />}
      <span className="choice-text">
        <span className="ellipsis">{option.label}</span>
        {option.secondary && <span className="t-xsmall soft ellipsis">{option.secondary}</span>}
      </span>
    </span>
  );
}
