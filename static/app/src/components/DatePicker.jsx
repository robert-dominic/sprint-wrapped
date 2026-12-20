import { useCallback, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import Popover from './Popover.jsx';
import { shortDate } from '../slides/common.js';
import { WEEKDAYS, addDays, addMonths, longLabel, monthGrid, monthLabel, parts, today } from '../dates.js';

/**
 * Our due date field (instead of the browser's date input): a field that opens a small calendar.
 * It opens on the chosen date's month, else this month; today is ringed and days before it can't
 * be picked. Keys in the calendar: arrows move a day / a week,
 * Page Up / Page Down a month, Enter picks, Esc closes. A set date can be cleared.
 * @param {{ id: string, value: string, onChange: (value: string) => void, labelledBy?: string }} props
 *   value: "YYYY-MM-DD" or ""
 */
export default function DatePicker({ id, value, onChange, labelledBy }) {
  const trigger = useRef(null);
  const grid = useRef(null);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => today(new Date()));
  const [focus, setFocus] = useState(value || now);
  const { year, month } = parts(focus);

  const close = useCallback(() => setOpen(false), []);
  const focusDay = () => requestAnimationFrame(() => grid.current?.querySelector('[data-focus]')?.focus({ preventScroll: true }));
  const show = () => {
    const day = today(new Date());
    setNow(day);
    setFocus(value || day);
    setOpen(true);
    focusDay();
  };
  const pick = (date) => {
    onChange(date);
    setOpen(false);
    trigger.current.focus({ preventScroll: true });
  };
  const moveTo = (date) => {
    setFocus(date < now ? now : date);
    focusDay();
  };

  const onGridKey = (e) => {
    const keys = {
      ArrowLeft: () => moveTo(addDays(focus, -1)),
      ArrowRight: () => moveTo(addDays(focus, 1)),
      ArrowUp: () => moveTo(addDays(focus, -7)),
      ArrowDown: () => moveTo(addDays(focus, 7)),
      PageUp: () => moveTo(addMonths(focus, -1)),
      PageDown: () => moveTo(addMonths(focus, 1)),
      Enter: () => pick(focus),
      ' ': () => pick(focus),
    };
    if (!keys[e.key]) return;
    e.preventDefault();
    keys[e.key]();
  };
  const onPopoverKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      trigger.current.focus({ preventScroll: true });
    }
  };

  const thisMonth = parts(now);
  const atFirstMonth = year === thisMonth.year && month === thisMonth.month;

  return (
    <>
      <div className="date-field">
        <button
          ref={trigger}
          id={id}
          type="button"
          className="field select-field"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-labelledby={labelledBy ? `${labelledBy} ${id}` : undefined}
          data-own-escape={open ? '' : undefined}
          onClick={() => (open ? close() : show())}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              show();
            } else if (e.key === 'Escape' && open) close();
          }}
        >
          <span className={value ? '' : 'soft'}>{value ? shortDate(value) : 'No due date'}</span>
          <Icon name="calendar" />
        </button>
        {value && (
          <button type="button" className="field-clear" onClick={() => onChange('')} aria-label="Clear the due date">
            <Icon name="close" />
          </button>
        )}
      </div>
      {open && (
        <Popover anchor={trigger} width={560} onClose={close} className="calendar">
          <div role="dialog" aria-label="Choose a due date" onKeyDown={onPopoverKey}>
            <div className="calendar-head">
              <button type="button" className="calendar-step" onClick={() => moveTo(addMonths(focus, -1))} disabled={atFirstMonth} aria-label="Previous month">
                <Icon name="chevron-left" />
              </button>
              <b aria-live="polite">{monthLabel(year, month)}</b>
              <button type="button" className="calendar-step" onClick={() => moveTo(addMonths(focus, 1))} aria-label="Next month">
                <Icon name="chevron-right" />
              </button>
            </div>
            <table ref={grid} className="calendar-grid" role="grid" onKeyDown={onGridKey}>
              <thead>
                <tr>
                  {WEEKDAYS.map((d) => (
                    <th key={d} scope="col" className="soft">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {monthGrid(year, month).map((week, w) => (
                  <tr key={w}>
                    {week.map((date, i) => (
                      <td key={i}>
                        {date && (
                          <button
                            type="button"
                            className={`day ${date === value ? 'day-on' : ''} ${date === now ? 'day-today' : ''}`}
                            tabIndex={date === focus ? 0 : -1}
                            data-focus={date === focus ? '' : undefined}
                            disabled={date < now}
                            aria-label={date === now ? `Today, ${longLabel(date)}` : longLabel(date)}
                            aria-current={date === now ? 'date' : undefined}
                            aria-pressed={date === value}
                            onClick={() => pick(date)}
                          >
                            {parts(date).day}
                          </button>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Popover>
      )}
    </>
  );
}
