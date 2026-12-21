import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Stage from '../components/Stage.jsx';
import SlideFrame from '../components/SlideFrame.jsx';
import Ribbon from '../components/Ribbon.jsx';
import SidePanel from '../components/SidePanel.jsx';
import ActionItemPopup from '../components/ActionItemPopup.jsx';
import ReassignPopup from '../components/ReassignPopup.jsx';
import PersonCard from '../components/PersonCard.jsx';
import Celebration from '../components/Celebration.jsx';
import Tooltip, { tipProps, cancelTip } from '../components/Tooltip.jsx';
import { PANEL_TITLES, panelRows } from '../components/PanelLists.jsx';
import S01Overview from '../slides/S01Overview.jsx';
import S02Delivery from '../slides/S02Delivery.jsx';
import S03Scope from '../slides/S03Scope.jsx';
import S04Time, { TIME_PAUSE_MS } from '../slides/S04Time.jsx';
import S05Bottlenecks from '../slides/S05Bottlenecks.jsx';
import S06Team from '../slides/S06Team.jsx';
import S07Unfinished from '../slides/S07Unfinished.jsx';
import S08Velocity from '../slides/S08Velocity.jsx';
import S09Quality from '../slides/S09Quality.jsx';
import S10Summary from '../slides/S10Summary.jsx';
import { namesOf, currentOwner } from '../slides/common.js';
import { ribbonFor } from '../ribbon/shapes.js';
import { personColours } from '../ribbon/palette.js';
import { useStory } from '../hooks/useStory.js';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import { useWindowHeight } from '../hooks/useWindowHeight.js';
import { suggestAction, getAssignees } from '../api.js';
// The story's fonts load with the player only, so Home stays light.
import '@fontsource/unbounded/600.css';
import '@fontsource/unbounded/700.css';
import '@fontsource/figtree/400.css';
import '@fontsource/figtree/600.css';
import '@fontsource/figtree/700.css';
import '../styles/player.css';

const SLIDES = {
  overview: S01Overview,
  delivery: S02Delivery,
  scope: S03Scope,
  time: S04Time,
  bottlenecks: S05Bottlenecks,
  team: S06Team,
  unfinished: S07Unfinished,
  velocity: S08Velocity,
  quality: S09Quality,
  summary: S10Summary,
};

/** Stories that already celebrated during this visit (once per visit). */
const celebrated = new Set();

const TIP_MS = 8000;
const PREPARE_FAILED = 'Something went wrong. Try again.';

/**
 * The story player: the shown slides on the scaled stage with the ribbon, the frame, keyboard
 * (← →, Esc closes a popup or panel first, then leaves Present), Present (browser full screen
 * when the iframe allows it, otherwise a tip), popups and side panels.
 * Opens on `initialSlide` (from the URL after a refresh) and reports every slide change
 * (`onSlide`), so the URL always names the slide on screen.
 * @param {{ initial: { story: object, goals: object, actions: object }, target: import('../api.js').Target,
 *   initialSlide?: number, onSlide?: (index: number) => void, onBack: () => void, onRewrap: (() => void) | null }} props
 */
export default function Player({ initial, target, initialSlide = 0, onSlide, onBack, onRewrap }) {
  const reduced = useReducedMotion();
  const { data, reloadFailed, answerGoal, created, reassigned } = useStory(initial, target);
  const { story, goals, actions } = data;
  const slides = story.slides;

  const [index, setIndex] = useState(() => Math.max(0, Math.min(slides.length - 1, initialSlide)));
  const [round, setRound] = useState(0);
  const [popup, setPopup] = useState(null);
  const [panel, setPanel] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [tip, setTip] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [preparing, setPreparing] = useState(null);
  const [hoverTip, setHoverTip] = useState(null);
  const root = useRef(null);
  const height = useWindowHeight();

  const slide = slides[index];
  const nameOf = useMemo(() => namesOf(story), [story]);
  const colourOf = useMemo(() => personColours(story.sprint.people), [story]);
  // The knot unties once every bottleneck card on the slide has an action item (knotState).
  const createdKeys = actions.created.map((c) => c.fromKey).join(',');
  const strands = useMemo(() => ribbonFor(slide, { colourOf, createdKeys: createdKeys.split(',') }), [slide, colourOf, createdKeys]);

  const go = useCallback((to) => {
    cancelTip();
    setHoverTip(null);
    setIndex(Math.max(0, Math.min(slides.length - 1, to)));
  }, [slides.length]);
  const overlayOpen = Boolean(popup || panel);

  const reportSlide = useRef(onSlide);
  reportSlide.current = onSlide;
  useEffect(() => {
    reportSlide.current?.(index);
  }, [index]);

  // The page must not scroll behind the player.
  useEffect(() => {
    document.documentElement.classList.add('playing');
    return () => document.documentElement.classList.remove('playing');
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === root.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(() => {
    if (!tip) return undefined;
    const timer = setTimeout(() => setTip(false), TIP_MS);
    return () => clearTimeout(timer);
  }, [tip]);

  useEffect(() => {
    if (slide.id !== 'delivery' || !slide.celebrate || reduced) return;
    const id = String(target.sample ? 'sample' : story.sprint.id);
    if (celebrated.has(id)) return;
    celebrated.add(id);
    setCelebrating(true);
  }, [slide, reduced, story.sprint.id, target.sample]);

  // Popups and panels handle their own keys (Escape closes them first).
  useEffect(() => {
    const onKey = (event) => {
      if (overlayOpen || /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
      if (event.key === 'ArrowRight') go(index + 1);
      else if (event.key === 'ArrowLeft') go(index - 1);
      else if (event.key === 'Escape' && document.fullscreenElement) document.exitFullscreen();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlayOpen, go, index]);

  const present = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
      return;
    }
    if (!document.fullscreenEnabled || !root.current.requestFullscreen) {
      setTip(true);
      return;
    }
    root.current.requestFullscreen().catch(() => setTip(true));
  };

  /**
   * Create action item and Reassign: the button shows a spinner while the popup's data loads; the
   * popup opens only once it's ready (or with the error and a retry).
   */
  const prepare = async (id, load, open) => {
    if (preparing) return;
    setPreparing(id);
    let prepared;
    try {
      const answer = await load();
      prepared = answer.ok ? answer : { error: answer.message || PREPARE_FAILED };
    } catch (e) {
      prepared = { error: e.message || PREPARE_FAILED };
    }
    setPreparing(null);
    open(prepared);
  };

  /** A popup always comes to the front: one opened from a side panel closes the panel first. */
  const openPopup = (next) => {
    cancelTip();
    setHoverTip(null);
    setPanel(null);
    setPopup(next);
  };

  const close = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    onBack();
  };

  const ui = {
    reduced,
    goals,
    answerGoal,
    colourOf,
    nameOf,
    created: actions.created,
    reassigned: actions.reassigned,
    createdFor: (key) => actions.created.find((c) => c.fromKey === key) ?? null,
    pointsReliable: story.sprint.points.reliable,
    openPanel: setPanel,
    tip: (text, options) => tipProps(setHoverTip, text, options),
    preparing: (id) => preparing === id,
    createAction: (bottleneck) =>
      prepare(`action:${bottleneck.key}`, () => suggestAction(target, bottleneck.key), (prepared) => openPopup({ type: 'action', bottleneck, prepared })),
    reassign: (item) => prepare(`reassign:${item.key}`, () => getAssignees(target, item.key), (prepared) => openPopup({ type: 'reassign', item, prepared })),
    openPerson: (person) => openPopup({ type: 'person', person }),
    replay: () => {
      setIndex(0);
      setRound((r) => r + 1);
    },
    back: close,
    rewrap: onRewrap,
  };

  const Slide = SLIDES[slide.id];
  const panelContent = panel && panelRows({ kind: panel, story, ui });
  const teamSlide = slides.find((s) => s.id === 'team');

  return (
    <div ref={root} className="player" style={fullscreen ? undefined : { height }}>
      <Stage
        back={(view) => <Ribbon strands={strands} hold={slide.id === 'time' ? TIME_PAUSE_MS : 0} reduced={reduced} view={view} />}
        dimBands={Boolean(popup)}
        edge={(k) =>
          panel && (
            <SidePanel title={`${PANEL_TITLES[panel]} (${panelContent.count})`} k={k} onClose={() => setPanel(null)}>
              {panelContent.count === 0 ? <p className="soft t-small">Nothing here yet.</p> : panelContent.rows}
            </SidePanel>
          )
        }
      >
        <div className={`slide slide-${slide.id}`} key={`${index}-${round}`}>
          <Slide slide={slide} story={story} ui={ui} />
        </div>
        <SlideFrame
          index={index}
          total={slides.length}
          sprintName={story.sprint.name}
          presentLabel={fullscreen ? 'Exit full screen' : 'Present'}
          presentTip={tip}
          notice={reloadFailed ? "Couldn't refresh the saved actions. They will show next time you open the story." : null}
          onPrevious={() => go(index - 1)}
          onNext={() => go(index + 1)}
          onPresent={present}
          onClose={close}
        />
        {celebrating && <Celebration key="celebration" />}
        {popup?.type === 'action' && (
          <ActionItemPopup target={target} bottleneck={popup.bottleneck} prepared={popup.prepared} people={story.sprint.people} colourOf={colourOf} onCreated={created} onClose={() => setPopup(null)} />
        )}
        {popup?.type === 'reassign' && (
          <ReassignPopup
            target={target}
            item={popup.item}
            prepared={popup.prepared}
            ownerId={currentOwner(popup.item, actions.reassigned)}
            ownerName={nameOf(currentOwner(popup.item, actions.reassigned))}
            colourOf={colourOf}
            onReassigned={reassigned}
            onClose={() => setPopup(null)}
          />
        )}
        {popup?.type === 'person' && (
          <PersonCard
            person={popup.person}
            awardLabels={new Map((teamSlide?.awards ?? []).map((a) => [a.id, a.label]))}
            colour={colourOf(popup.person.id)}
            tip={ui.tip}
            onClose={() => {
              setHoverTip(null);
              setPopup(null);
            }}
          />
        )}
        <Tooltip tip={hoverTip} />
      </Stage>
    </div>
  );
}
