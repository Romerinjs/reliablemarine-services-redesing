import * as k from '../../vendor/anatomy/iso-kit.mjs';
import * as G from '../../vendor/anatomy/lathe.mjs';
import * as A from '../../vendor/anatomy/audit.mjs';
import { turning } from '../../vendor/anatomy/turn-build.mjs';

// A single-prop four-stroke teaching model. Axes: x runs along the boat,
// y across the transom, and z vertically. Dimensions are illustrative units.
// The cowling lifts, the gearcase drops, and the prop slides along its shaft.
export const width = 620;
export const height = 510;
export const layerName = 'outboard';
export const travel = { cowl: 78, gearcase: 14, propeller: 34 };
const focus = { powerhead: 226, lower: 65, exploded: 153 };

const frameZ = (x = 0, y = 0) => G.frameOf([x, y, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
const frameX = (y = 0, z = 0) => G.frameOf([0, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
const frameSide = G.frameOf([0, 0, 0], [0, -1, 0], [1, 0, 0], [0, 0, 1]);
const transom = { x: -75, y: -47, w: 108, d: 94, r: 6 };

export const projection = k.fitProjection([
  [-85, 0, 0], [85, 0, 0], [0, -85, 0], [0, 85, 0],
  [-37, -24, 316], [37, 24, 316], [-28, 37, 316], [28, -37, 316],
], width, height, { pad: 19, azimuth: 41, elevation: 20 });

export const points = {
  assembled: k.iso([0, 0, 112], projection),
  powerhead: k.iso([0, 0, focus.powerhead], projection),
  lower: k.iso([0, 0, focus.lower], projection),
  exploded: k.iso([0, 0, focus.exploded], projection),
};

function buildModel() {
  const P = projection;
  const R = A.recorder(P);
  const T = turning(P, { recorder: R });
  const engine = T.group('engine', { turn: { pivot: [0, 0] } });
  const cowl = T.group('cowl', { parent: engine, slide: { direction: [0, 0, 1], travel: travel.cowl } });
  const lower = T.group('gearcase', { parent: engine, slide: { direction: [0, 0, -1], travel: travel.gearcase } });
  const prop = T.group('propeller', { parent: lower, slide: { direction: [1, 0, 0], travel: travel.propeller } });
  const layer = T.layer(layerName);
  T.stack([layerName]);

  const slab = (name, x, y, w, d, z, h, options = {}) => T.prism({
    name, group: engine, layer, plan: { x, y, w, d, r: Math.min(2.4, w / 3, d / 3) }, z, h,
    bevel: Math.min(0.7, h / 3), material: 'gunmetal', ...options,
  });
  const disc = (name, F, s0, s1, r, options = {}) => T.round({
    name, group: engine, layer, F, s0, s1, r, material: 'steel', ...options,
  });
  const profile = (name, polygon, s0, s1, options = {}) => T.prism({
    name, group: engine, layer, F: frameSide, polygon, s0, s1, material: 'gunmetal', bevel: 0.6, ...options,
  });
  const fastener = (name, x, y, z, group = engine) =>
    disc(name, frameZ(x, y), z, z + 1.6, 2.25, { group, material: 'chrome' });

  // Stand: pad feet, base, twin uprights, gussets, transom face and hardware.
  // The entire stand turns with the motor so the transom interface stays visible.
  const base = slab('stand.base', transom.x, transom.y, transom.w, transom.d, 0, 8, { material: 'steel' });
  T.plane({ part: base, o: [-59, -37, 8], u: [1, 0, 0], v: [0, 1, 0],
    svg: '<rect x="0" y="0" width="75" height="74" rx="3" fill="none" stroke="#172b3c" stroke-width=".6"/>' });
  for (const y of [-36, 36]) {
    for (const x of [-64, 22]) {
      disc(`stand.foot.${x}.${y}`, frameZ(x, y), -4.5, 0, 6, { material: 'rubber' });
      fastener(`stand.base-bolt.${x}.${y}`, x, y, 8);
    }
  }
  for (const y of [-28, 28]) {
    slab(`stand.upright.${y}`, -61, y - 5, 10, 10, 8, 134, { material: 'steel' });
    profile(`stand.gusset.${y}`, [[-51, 8], [-29, 8], [-51, 45]], -y - 1.5, -y + 1.5, { material: 'steel', bevel: 0.3 });
  }
  slab('stand.transom', -51, -35, 8, 70, 120, 26, { material: 'steel' });
  slab('stand.transom-cap', -59, -34, 15, 68, 146, 2.6, { material: 'chrome' });
  for (const y of [-28, 28]) fastener(`stand.transom-cap-bolt.${y}`, -55, y, 148.6);

  // Mounting and steering bracket. Mounting ears sit against the test transom.
  slab('mount.face', -43, -30, 6, 60, 121, 23, { material: 'gunmetal' });
  for (const side of [-1, 1]) {
    const y = side * 21;
    slab(`mount.arm.${side}`, -37, y - 4, 12, 8, 124, 19, { material: 'gunmetal' });
    for (const z of [125, 140]) {
      disc(`mount.bolt.${side}.${z}`, frameX(side * 28, z), -37, -35.4, 1.75, { material: 'chrome' });
    }
  }
  const tiltFrame = G.frameOf([-28, 0, 136], [0, 1, 0], [-1, 0, 0], [0, 0, 1]);
  disc('mount.tilt-pin', tiltFrame, -17, 17, 3, { material: 'steel' });
  for (const side of [-1, 1]) {
    disc(`mount.washer.${side}`, tiltFrame, side < 0 ? -27 : 25, side < 0 ? -25 : 27, 4, { material: 'chrome' });
  }

  // Midsection casting and exhaust housing, split from the lower gearcase.
  const leg = profile('midsection.casting', [[-18, 110], [14, 110], [26, 158], [-25, 158]], -15, 15, { round: 1.5 });
  profile('mount.swivel', [[-25, 128], [-20.625, 128], [-22.8125, 143], [-25, 143]], -15, 15, { material: 'steel', bevel: 0.3 });
  for (const side of [-1, 1]) {
    const y = side * 15;
    const unit = side > 0 ? 1 : -1;
    const longRibs = [-6, 0, 6].map((x) => `<rect x="${x * unit}" y="4" width="1.2" height="30" rx=".6" fill="#869faf" fill-opacity=".53"/>`).join('');
    T.plane({ part: leg, o: [0, y, 117], u: [unit, 0, 0], v: [0, 0, 1], normal: [0, side, 0],
      svg: `<rect x="-12" y="1" width="24" height="36" rx="4" fill="#192c3a" stroke="#7b93a4" stroke-width=".55"/>${longRibs}` });
    for (const [x, z] of [[-12, 115], [10, 115], [-17, 152], [19, 152]]) {
      const F = G.frameOf([x, y, z], [0, side, 0], [side, 0, 0], [0, 0, -1]);
      disc(`midsection.cover-bolt.${side}.${x}.${z}`, F, 0, 1.1, 1.55, { material: 'steel' });
    }
  }
  slab('midsection.lower-flange', -19, -17, 35, 34, 105, 5, { material: 'steel' });
  slab('midsection.upper-flange', -28, -20, 57, 40, 158, 4, { material: 'steel' });
  const pan = slab('midsection.powerhead-pan', -38, -25, 76, 50, 162, 10, { material: 'gunmetal' });
  T.plane({ part: pan, o: [0, 25, 166.5], u: [1, 0, 0], v: [0, 0, 1], normal: [0, 1, 0],
    svg: '<rect x="-25" y="-1" width="50" height="2" rx="1" fill="#b8cad4" opacity=".55"/>' });

  // Lower unit: water intake, anti-ventilation plate, gearbox, skeg and prop.
  slab('gearcase.upper-pad', -16, -13, 29, 26, 96, 9, { group: lower });
  slab('gearcase.anti-ventilation-plate', -30, -25, 66, 50, 93, 3, { group: lower, material: 'steel' });
  const intake = profile('gearcase.intake', [[-14, 77], [13, 77], [15, 93], [-15, 93]], -10, 10, { group: lower });
  for (const side of [-1, 1]) {
    const slots = [-6, -3, 0, 3, 6].map((x) => `<rect x="${x}" y="-2.8" width="1.3" height="5.6" rx=".65" fill="#0b1720" stroke="#99aeba" stroke-width=".28"/>`).join('');
    T.plane({ part: intake, o: [0, side * 10, 86], u: [1, 0, 0], v: [0, 0, 1], normal: [0, side, 0], svg: slots });
  }
  const shaft = frameX(0, 63);
  disc('gearcase.torpedo', shaft, -25, 23, 14, { group: lower, material: 'gunmetal', details: { seams: [-18, 16] } });
  disc('gearcase.nose', shaft, -36, -25, [2.5, 14], { group: lower, material: 'gunmetal' });
  disc('gearcase.seal', shaft, 23, 26, 10.5, { group: lower, material: 'rubber' });
  disc('gearcase.shaft', shaft, 26, 36, 3.1, { group: lower, material: 'steel', details: { seams: [28, 31, 34] } });
  profile('gearcase.skeg', [[-11, 26], [3, 31], [10, 49], [-17, 49]], -2, 2, { group: lower, material: 'gunmetal' });
  // Model the visible part of the shaft up to the propeller hub.
  const hubFrame = frameX(0, 63);
  disc('propeller.hub', hubFrame, 36, 51, 10, { group: prop, material: 'chrome', details: { seams: [39, 50.2] } });
  disc('propeller.cap', hubFrame, 51, 55, [7, 5.2], { group: prop, material: 'steel' });
  disc('propeller.nut', hubFrame, 55, 57.5, 3.3, { group: prop, material: 'chrome' });
  for (let i = 0; i < 3; i++) {
    const angle = i * 2 * Math.PI / 3 + 0.45;
    const u = [0, Math.cos(angle), Math.sin(angle)];
    const v = [0, -Math.sin(angle), Math.cos(angle)];
    const F = G.frameOf([0, 0, 63], [1, 0, 0], u, v);
    T.prism({ name: `propeller.blade.${i}`, group: prop, layer, F,
      polygon: [[10, -2], [21, -7], [32, -5], [36, 2], [30, 11], [10, 2]],
      s0: 45, s1: 49, material: 'chrome', bevel: 0.6 });
  }

  // Powerhead on the pan: ribbed inline block, cover, starter, rail,
  // plug housings and flywheel. The pieces stay in view when the cowl lifts.
  slab('powerhead.block', -26, -13, 51, 26, 172, 43, { material: 'steel', details: { seams: [176, 210] } });
  slab('powerhead.head', -24, -19, 47, 6, 178, 33, { material: 'gunmetal' });
  slab('powerhead.rail', -21, 13, 40, 4.6, 202, 5, { material: 'steel' });
  for (const x of [-19, -8, 3, 14]) {
    slab(`powerhead.cooling-fin.${x}`, x, 13, 3.2, 6, 181, 18, { material: 'steel' });
    slab(`powerhead.coil.${x}`, x - 1, -22.5, 7, 3.5, 184, 9, { material: 'rubber' });
    fastener(`powerhead.head-bolt.${x}`, x + 2, -16, 211);
  }
  slab('powerhead.timing-cover', -23, -17, 44, 34, 215, 4, { material: 'gunmetal' });
  disc('powerhead.flywheel', frameZ(-5, 0), 219, 223, 12, { material: 'steel', details: {
    ribs: { s0: 219, s1: 223, count: 32, seams: true, tone: 'lo' },
    bolts: [{ s: 223, r: 8.7, count: 6, size: 0.62 }],
  } });
  fastener('powerhead.flywheel-bolt', -5, 0, 223);
  const ecu = slab('powerhead.ecu', 25, -10, 6, 20, 191, 19, { material: 'rubber' });
  T.plane({ part: ecu, o: [31, 0, 201], u: [0, 1, 0], v: [0, 0, 1], normal: [1, 0, 0],
    svg: '<rect x="-7" y="-5" width="14" height="10" rx="1" fill="#21384a" stroke="#899fad" stroke-width=".4"/><path d="M-5 -1h10 M-5 1h6" stroke="#a2b8c4" stroke-width=".55" data-free="true"/>' });
  disc('powerhead.starter', frameZ(25, 18), 172, 192, 4.8, { material: 'gunmetal', details: { seams: [176, 189] } });
  disc('powerhead.starter-top', frameZ(25, 18), 192, 194.6, 4, { material: 'chrome' });
  for (const [x, y] of [[-30, -18], [-30, 18], [30, -18], [30, 18]]) {
    if (x === 30 && y === 18) continue;
    fastener(`powerhead.pan-bolt.${x}.${y}`, x, y, 172);
  }

  // Eight removable cowling wall segments leave a real opening below the lid.
  const outside = [[-40,-21],[-32,-29],[32,-29],[40,-21],[40,21],[32,29],[-32,29],[-40,21]];
  const inside = [[-37,-20],[-30,-26],[30,-26],[37,-20],[37,20],[30,26],[-30,26],[-37,20]];
  const lidHeight = 225;
  const insetEnd = ([x, y], [toX, toY]) => {
    const ratio = 1.8 / Math.hypot(toX - x, toY - y);
    return [x + (toX - x) * ratio, y + (toY - y) * ratio];
  };
  outside.forEach((a, index) => {
    const next = (index + 1) % outside.length;
    const b = outside[next], c = inside[next], d = inside[index];
    const longPanel = index === 1 || index === 5;
    const side = index === 1 ? -1 : 1;
    // The side skins taper into the crown; their seams meet the corner
    // panels at a point instead of running parallel in projection.
    const profile = longPanel ? {
      F: frameSide, s0: side < 0 ? 26 : -29, s1: side < 0 ? 29 : -26,
      polygon: [[-28.2, 172], [28.2, 172], [24.2, lidHeight], [-24.2, lidHeight]],
    } : {
      F: frameZ(), polygon: [insetEnd(a, b), insetEnd(b, a), insetEnd(c, d), insetEnd(d, c)],
      s0: 172, s1: lidHeight, details: { seams: [175, 220] },
    };
    const wall = T.prism({
      name: `cowl.wall.${index}`, group: cowl, layer, material: 'gunmetal', bevel: 0.35, ...profile,
    });
    if (longPanel) {
      T.plane({ part: wall, o: [0, side * 29, 207], u: [side, 0, 0], v: [0, 0, 1], normal: [0, side, 0],
        svg: '<rect x="-23" y="-7" width="45" height="4" rx=".9" fill="#ff9d34"/><path d="M-23 -1h34v1.3h-34z" fill="#f4f8ff"/><rect x="14" y="-20" width="9" height="6" rx=".5" fill="#091523" stroke="#a7bbc9" stroke-width=".5"/><rect x="15.5" y="-18" width="6" height=".45" fill="#a7bbc9"/>' });
    }
  });
  T.prism({ name: 'cowl.deck', group: cowl, layer, F: frameZ(), polygon: outside, s0: lidHeight, s1: 230,
    bevel: 1.2, material: 'gunmetal' });
  slab('cowl.crown', -35, -24, 69, 48, 230, 6, { group: cowl, material: 'gunmetal', bevel: 1.6 });
  const vent = slab('cowl.air-intake', -29, -17, 19, 34, 236, 2, { group: cowl, material: 'rubber' });
  const louvers = [-12, -8, -4, 0, 4, 8, 12].map((y) => `<rect x="-6" y="${y}" width="12" height="1.1" rx=".45" fill="#020a10"/>`).join('');
  T.plane({ part: vent, o: [-19.5, 0, 238], u: [1, 0, 0], v: [0, 1, 0], svg: louvers });
  for (const side of [-1, 1]) {
    slab(`cowl.latch.${side}`, 14, side < 0 ? -31 : 29, 11, 2, 175, 4, { group: cowl, material: 'steel' });
  }

  return { R, T };
}

const { R, T } = buildModel();
export { R, T };

export function assembly(values) {
  return {
    engine: values.engine ?? 0,
    cowl: (values.cowl ?? 0) * travel.cowl,
    gearcase: (values.gearcase ?? 0) * travel.gearcase,
    propeller: (values.propeller ?? 0) * travel.propeller,
  };
}

export const poses = () => [0, 0.25, 0.5, 0.75, 1].flatMap((stage) => [
  { cowl: stage },
  { gearcase: stage, propeller: stage },
  { cowl: stage, gearcase: stage, propeller: stage },
].flatMap((state) => Array.from({ length: 48 }, (_, index) => assembly({ ...state, engine: index * 7.5 }))));

let scene;
export function getOutboardScene() {
  scene ??= T.build({ statics: R.items, poses, fullClouds: true });
  return scene;
}
