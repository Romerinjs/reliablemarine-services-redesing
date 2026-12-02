import { gsap } from 'gsap';
import { CANVAS2D } from '../../vendor/anatomy/canvas-painter.mjs';
import { TURN } from '../../vendor/anatomy/turn-fixed.mjs';
import { hotspots } from '../lib/engine-hotspots';

type View = 'assembled' | 'powerhead' | 'lower' | 'exploded';
interface ScenePayload {
  data: Parameters<typeof TURN.mount>[1];
  markup: string;
  points: Record<View, [number, number]>;
  travel: { cowl: number; gearcase: number; propeller: number };
  width: number;
}
interface Drag {
  id: number;
  x: number;
  y: number;
  angle: number;
  lastX: number;
  time: number;
  speed: number;
  engaged: boolean;
}

const minZoom = 1;
const maxZoom = 2.3;
const loop = 2 * Math.PI;

export async function activate(lab: HTMLElement) {
  const stage = lab.querySelector<HTMLElement>('[data-engine-stage]');
  const art = lab.querySelector<HTMLElement>('[data-engine-art]');
  if (!stage || !art) return;
  const response = await fetch('/engine-model.json');
  if (!response.ok) throw new Error('Outboard model data is unavailable');
  const { data, markup, points, travel, width: modelWidth } = await response.json() as ScenePayload;

  art.insertAdjacentHTML('beforeend', markup);
  const svg = art.querySelector<SVGSVGElement>('svg.iso-live');
  if (!svg) throw new Error('Outboard model drawing is unavailable');
  svg.setAttribute('aria-hidden', 'true');
  const modelHeight = svg.viewBox.baseVal.height;
  const coarse = matchMedia('(pointer: coarse)');

  let painter: ReturnType<typeof CANVAS2D.mount> | undefined;
  let controller: ReturnType<typeof TURN.mount>;
  if (typeof Path2D !== 'undefined' && typeof CanvasRenderingContext2D !== 'undefined') {
    controller = TURN.mount(art, data, { painter: 'canvas', numeric: true });
    try {
      painter = CANVAS2D.mount(art, controller, { keepSvg: true });
    } catch {
      controller.destroy();
      art.querySelector('canvas')?.remove();
      svg.style.removeProperty('visibility');
      controller = TURN.mount(art, data);
    }
  } else {
    controller = TURN.mount(art, data);
  }
  const surface = art.querySelector('canvas') ?? svg;

  const views = {
    assembled: { cowl: 0, gearcase: 0, propeller: 0, zoom: 1, fit: 458, excursion: 1 },
    powerhead: { cowl: travel.cowl, gearcase: 0, propeller: 0, zoom: 1.43, fit: 458, excursion: .4 },
    lower: { cowl: 0, gearcase: travel.gearcase, propeller: travel.propeller, zoom: 1.54, fit: 458, excursion: .4 },
    exploded: { ...travel, zoom: 1, fit: 515, excursion: .4 },
  };
  const pose = { ...views.assembled, center: points.assembled[1] };
  const framing = { ...pose };
  let view: View = 'assembled';
  let angle = 0;
  let goal = 0;
  let phase = 0;
  let speed = 0;
  let holdUntil = 0;
  let width = stage.clientWidth;
  let height = stage.clientHeight;
  let visible = false;
  let hovered = false;
  let keyboardFocus = false;
  let dragging: Drag | undefined;
  let ticking = false;
  let needsDraw = true;
  let movingCamera = false;
  let lastPaint = '';
  let lastTransform = '';

  const marks = hotspots.flatMap((hotspot) => {
    const button = lab.querySelector<HTMLButtonElement>(`[data-engine-view="${hotspot.id}"]`);
    return button ? [{ ...hotspot, button }] : [];
  });
  const back = lab.querySelector<HTMLButtonElement>('[data-engine-reset]');
  const announcement = lab.querySelector('[data-engine-announcement]');
  let labelTimer: gsap.core.Tween | undefined;
  let firstView = true;

  const hideLabels = () => {
    for (const { button } of marks) button.removeAttribute('data-label');
  };
  const flashLabels = (delay = 0) => {
    labelTimer?.kill();
    hideLabels();
    labelTimer = gsap.delayedCall(delay, () => {
      for (const { button } of marks) if (!button.hidden) button.setAttribute('data-label', '');
      labelTimer = gsap.delayedCall(2, hideLabels);
    });
  };

  const paint = () => {
    if (!width || !height) return;
    const { cowl, gearcase, propeller, zoom, fit, center, excursion } = pose;
    const detail = coarse.matches ? 0.44 : 1;
    const key = `${angle},${cowl},${gearcase},${propeller},${detail}`;
    if (needsDraw || key !== lastPaint) {
      controller.set({ engine: angle, cowl, gearcase, propeller }, { detail });
      painter?.paint();
      lastPaint = key;
      needsDraw = false;
    }
    // Orbit and zoom transform the already drawn surface: no SVG viewBox
    // reflow or canvas reallocation on each camera frame.
    const base = Math.min(width / modelWidth, height / modelHeight);
    const radius = .78 + .22 * Math.sin(phase / 2);
    const driftX = Math.sin(phase) * Math.min(width * .051, 32) * radius * excursion;
    const driftY = (1 - Math.cos(phase)) * Math.min(height * .028, 15) * radius * excursion;
    const orbitZoom = 1 + (1 - Math.cos(phase)) * .026 * radius * excursion;
    const projectionScale = height / fit * zoom * orbitZoom;
    const scale = projectionScale / base;
    const offsetY = (modelHeight / 2 - center) * base * scale + driftY;
    const transform = `translate3d(${driftX}px,${offsetY}px,0) scale(${scale})`;
    if (lastTransform !== transform) {
      surface.style.transform = transform;
      lastTransform = transform;
    }
    const facing = gsap.utils.clamp(-1, 1, controller.cams()[0].V[1] * 3.3);
    for (const mark of marks) {
      if (mark.button.hidden) continue;
      const { group, point } = mark;
      const anchor = controller.anchor(group, [point[0], point[1] * facing, point[2]]).screen;
      const x = gsap.utils.clamp(25, width - 25, width / 2 + driftX + (anchor[0] - modelWidth / 2) * projectionScale);
      const y = gsap.utils.clamp(25, height - 25, height / 2 + driftY + (anchor[1] - center) * projectionScale);
      const position = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
      if (mark.button.style.transform !== position) mark.button.style.transform = position;
      mark.button.toggleAttribute('data-left', x > width * .51);
    }
  };

  const tick = (_time: number, delta: number) => {
    const dt = Math.min(delta / 1000, .034);
    const now = performance.now();
    const tour = view === 'assembled' && !hovered && !keyboardFocus && !dragging && now >= holdUntil;
    if (tour) {
      speed += (1 - speed) * (1 - Math.exp(-dt / .55));
      phase = (phase + dt * speed * .43) % (2 * loop);
      goal += dt * speed * 28;
    } else speed = 0;
    const difference = goal - angle;
    angle = Math.abs(difference) < .025 ? goal : angle + difference * (1 - Math.exp(-dt / .095));
    paint();
    const waiting = view === 'assembled' && !hovered && !keyboardFocus && !dragging && now < holdUntil;
    if (!tour && !waiting && !movingCamera && angle === goal) stop();
  };
  function stop() {
    if (ticking) gsap.ticker.remove(tick);
    ticking = false;
  }
  const wake = () => {
    if (ticking || !visible || document.hidden) return;
    ticking = true;
    gsap.ticker.add(tick);
  };
  const freezeTour = () => {
    if (speed > 0) goal = angle;
    speed = 0;
  };
  const hold = (ms = 1700) => {
    freezeTour();
    holdUntil = performance.now() + ms;
    wake();
  };

  const frameTo = (target: Partial<typeof pose>, duration: number, delay = 0) => {
    Object.assign(framing, target);
    movingCamera = true;
    // One retargetable timeline keeps rapid clicks continuous.
    gsap.to(pose, {
      ...framing, duration, delay, overwrite: true, ease: 'power3.inOut',
      onUpdate: wake,
      onComplete: () => { movingCamera = false; wake(); },
    });
    wake();
  };
  const reflect = () => {
    for (const { id, button } of marks) {
      button.hidden = view !== 'assembled' && id !== view;
      button.setAttribute('aria-pressed', String(id === view));
    }
    if (back) back.hidden = view === 'assembled';
  };
  const select = (id: View) => {
    hold(2600);
    if (id === view) {
      flashLabels();
      return;
    }
    view = id;
    const box = stage.getBoundingClientRect();
    const seen = Math.min(innerHeight, box.bottom) - Math.max(0, box.top);
    const bringIntoView = seen < Math.min(box.height * .4, 150);
    if (bringIntoView) stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
    frameTo({ ...views[id], center: points[id][1] }, .95, bringIntoView ? .34 : 0);
    reflect();
    flashLabels(id === 'assembled' ? .6 : .42);
    const mark = marks.find((entry) => entry.id === id);
    if (announcement) announcement.textContent = mark ? `${mark.title}. ${mark.description}` : 'Whole outboard view.';
  };
  const zoomBy = (change: number) => {
    const zoom = gsap.utils.clamp(minZoom, maxZoom, framing.zoom + change);
    if (zoom === framing.zoom) return;
    hold(2200);
    frameTo({ zoom }, .55);
  };
  const turnBy = (change: number) => {
    hold();
    goal += change;
  };
  const returnToModel = () => {
    const hadFocus = document.activeElement === back;
    select('assembled');
    goal = Math.round(angle / 360) * 360;
    if (hadFocus) stage.focus({ preventScroll: true });
  };
  const actions: Record<string, () => void> = {
    left: () => turnBy(-25),
    right: () => turnBy(25),
    in: () => zoomBy(.26),
    out: () => zoomBy(-.26),
    reset: returnToModel,
  };
  marks.forEach(({ id, button }) => button.addEventListener('click', () => select(id)));
  back?.addEventListener('click', returnToModel);
  stage.addEventListener('keydown', (event) => {
    const key = { ArrowLeft: 'left', ArrowRight: 'right', '+': 'in', '=': 'in', '-': 'out', Home: 'reset', Escape: 'reset' }[event.key];
    if (!key) return;
    event.preventDefault();
    actions[key]();
  });
  stage.addEventListener('focusin', (event) => {
    keyboardFocus = event.target instanceof Element && event.target.matches(':focus-visible');
    hold(keyboardFocus ? 0 : 600);
  });
  stage.addEventListener('focusout', (event) => {
    if (event.relatedTarget instanceof Node && stage.contains(event.relatedTarget)) return;
    keyboardFocus = false;
    hold(350);
  });
  stage.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    hovered = true;
    freezeTour();
    wake();
  });
  stage.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'touch') hovered = false;
    if (dragging?.id === event.pointerId && !dragging.engaged) dragging = undefined;
    hold(600);
  });
  stage.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest('button')) {
      hold(900);
      return;
    }
    hold(0);
    goal = angle;
    dragging = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      angle, lastX: event.clientX, time: event.timeStamp, speed: 0, engaged: false,
    };
  });
  stage.addEventListener('pointermove', (event) => {
    const drag = dragging;
    if (!drag || drag.id !== event.pointerId) return;
    const delta = event.clientX - drag.x;
    if (!drag.engaged) {
      if (Math.abs(delta) < 4 || Math.abs(delta) < Math.abs(event.clientY - drag.y)) return;
      drag.engaged = true;
      stage.setPointerCapture(event.pointerId);
      stage.dataset.dragging = '';
    }
    const degreesPerPixel = coarse.matches ? .79 : .61;
    const velocity = (event.clientX - drag.lastX) / Math.max(8, event.timeStamp - drag.time);
    drag.speed = drag.speed * .55 + velocity * degreesPerPixel * .45;
    drag.lastX = event.clientX;
    drag.time = event.timeStamp;
    goal = drag.angle + delta * degreesPerPixel;
    wake();
  });
  const endDrag = (event: PointerEvent) => {
    const drag = dragging;
    if (!drag || drag.id !== event.pointerId) return;
    dragging = undefined;
    delete stage.dataset.dragging;
    if (drag.engaged && event.type === 'pointerup' && event.timeStamp - drag.time < 110) {
      goal += gsap.utils.clamp(-22, 22, drag.speed * 65);
    }
    // A touch capture can mask pointerleave when released outside the stage.
    if (event.pointerType !== 'touch') hovered = stage.matches(':hover');
    hold(event.pointerType === 'touch' ? 1900 : 650);
  };
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('lostpointercapture', endDrag);

  new ResizeObserver(([entry]) => {
    if (!entry) return;
    width = entry.contentRect.width;
    height = entry.contentRect.height;
    needsDraw = true;
    wake();
  }).observe(stage);
  new IntersectionObserver((entries) => {
    visible = entries.at(-1)?.isIntersecting ?? false;
    if (visible) {
      if (firstView) { firstView = false; flashLabels(.15); }
      wake();
    }
    else { freezeTour(); stop(); }
  }).observe(stage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { freezeTour(); stop(); }
    else wake();
  });

  paint();
  stage.querySelector('.lab-poster')?.remove();
  stage.dataset.ready = '';
  stage.tabIndex = 0;
  stage.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight + - Home Escape');
  for (const control of lab.querySelectorAll<HTMLElement>('[data-engine-controls]')) control.hidden = false;
  reflect();
}
