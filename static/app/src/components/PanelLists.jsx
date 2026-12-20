import { currentOwner, shortDate } from '../slides/common.js';
import BusyButton from './BusyButton.jsx';
import Icon from './Icon.jsx';
import { meta, addedMeta, removedMeta, actionMeta, actionSprintTag, unfinishedPanelMeta } from '../slides/text.js';

/** Panel kind → its title (count added by the player). */
export const PANEL_TITLES = {
  added: 'Added mid-sprint',
  removed: 'Removed mid-sprint',
  bottlenecks: 'All bottlenecks',
  unfinished: 'All unfinished work',
  bugs: 'Bugs this sprint',
  actions: 'Action items',
};

/**
 * The rows of one side panel list: key (extra small), title (small, bold, 2 lines at most), one
 * meta line (extra small), and a tag or button at the top right.
 * @param {{ kind: keyof typeof PANEL_TITLES, story: object, ui: object }} props
 * @returns {{ count: number, rows: import('react').ReactNode }}
 */
export function panelRows({ kind, story, ui }) {
  const slide = (id) => story.slides.find((s) => s.id === id);
  if (kind === 'added' || kind === 'removed') {
    const items = slide('scope')?.[kind] ?? [];
    return {
      count: items.length,
      rows: items.map((item) => (
        <Row key={item.key} keyText={item.key} title={item.summary} meta={kind === 'added' ? addedMeta(item, ui.nameOf) : removedMeta(item, ui.nameOf)} />
      )),
    };
  }
  if (kind === 'bottlenecks') {
    const items = slide('bottlenecks')?.all ?? [];
    return {
      count: items.length,
      rows: items.map((b) => {
        const created = ui.createdFor(b.key);
        return (
          <Row
            key={b.key}
            keyText={b.key}
            title={b.summary}
            meta={meta([`${b.label} ${b.where}`, `usually ${b.usualLabel}`])}
            side={
              created ? (
                <span className="tag">
                  <Icon name="check" /> {created.key}
                </span>
              ) : (
                <BusyButton className="btn btn-small btn-primary" busy={ui.preparing(`action:${b.key}`)} onClick={() => ui.createAction(b)} label={`Create action item for ${b.key}`}>
                  + Action
                </BusyButton>
              )
            }
          />
        );
      }),
    };
  }
  if (kind === 'unfinished') {
    const items = slide('unfinished')?.items ?? [];
    return {
      count: items.length,
      rows: items.map((item) => {
        const owner = currentOwner(item, ui.reassigned);
        return (
          <Row
            key={item.key}
            keyText={item.key}
            title={item.summary}
            meta={unfinishedPanelMeta(item, ui.nameOf(owner), { reassigned: owner !== item.assigneeId, pointsReliable: ui.pointsReliable })}
            side={
              <BusyButton className="btn btn-small btn-primary" busy={ui.preparing(`reassign:${item.key}`)} onClick={() => ui.reassign(item)} label={`Reassign ${item.key}`}>
                Reassign
              </BusyButton>
            }
          />
        );
      }),
    };
  }
  if (kind === 'bugs') {
    const items = slide('quality')?.all ?? [];
    return {
      count: items.length,
      rows: items.map((bug) => (
        <Row
          key={bug.key}
          keyText={bug.key}
          title={bug.summary}
          meta={meta([bug.priority, bug.assigneeId ? ui.nameOf(bug.assigneeId) : 'Unassigned'])}
          side={<span className={`tag ${bug.status === 'fixed' ? 'tag-green' : 'tag-coral'}`}>{bug.status === 'fixed' ? 'Fixed' : 'Open'}</span>}
        />
      )),
    };
  }
  const items = ui.created;
  return {
    count: items.length,
    rows: items.map((a) => {
      const sprint = actionSprintTag(a);
      return (
        <Row
          key={a.key}
          keyText={a.key}
          title={a.title}
          meta={actionMeta(a, ui.nameOf, shortDate(a.dueDate))}
          side={
            sprint && (
              <span className="tag tag-yellow">
                <Icon name="arrow-right" /> {sprint}
              </span>
            )
          }
        />
      );
    }),
  };
}

function Row({ keyText, title, meta: metaLine, side }) {
  return (
    <div className="panel-row">
      <div className="panel-row-text">
        <span className="t-xsmall soft">{keyText}</span>
        <b className="t-small clamp-2">{title}</b>
        <span className="t-xsmall soft ellipsis">{metaLine}</span>
      </div>
      {side && <div className="panel-row-side">{side}</div>}
    </div>
  );
}
