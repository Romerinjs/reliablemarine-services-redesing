import * as A from '../vendor/anatomy/audit.mjs';
import * as TA from '../vendor/anatomy/turn-audit.mjs';
import { R, T, assembly, getOutboardScene, projection } from '../src/lib/outboard-scene.mjs';

getOutboardScene();
A.settle(R, projection);
const args = process.argv.slice(2);
const subset = args.find((flag) => flag.startsWith('--only='))?.slice(7).split(',');

TA.orbitOrExit(T, R, projection, {
  argv: ['--audit'],
  quick: args.includes('--quick'),
  only: subset,
  random: 160,
  step: 0.025,
  log: console.log,
  sweep: { at: (engine) => assembly({ engine }), from: 0, to: 360, frame: 0.5 },
  clips: [0, 90, 180, 270].flatMap((engine) => [
    { name: `Powerhead at ${engine}°`, at: (cowl) => assembly({ engine, cowl }), from: 0, to: 1, frame: 1 / 51 },
    { name: `Lower unit at ${engine}°`, at: (stage) => assembly({ engine, gearcase: stage, propeller: stage }), from: 0, to: 1, frame: 1 / 51 },
    { name: `Exploded at ${engine}°`, at: (stage) => assembly({ engine, cowl: stage, gearcase: stage, propeller: stage }), from: 0, to: 1, frame: 1 / 51 },
  ]),
});
