type Point = [number, number, number];

interface Hotspot {
  id: 'powerhead' | 'lower' | 'exploded';
  title: string;
  description: string;
  group: string;
  point: Point;
}

export const hotspots: Hotspot[] = [
  {
    id: 'powerhead', title: 'Cowling',
    description: 'Lift the cover to see the engine block, ignition coils and flywheel.',
    group: 'cowl', point: [4, 26, 209],
  },
  {
    id: 'lower', title: 'Gearcase',
    description: 'The gears transfer power to the propeller. Cooling water enters through the side intakes.',
    group: 'gearcase', point: [-4, 10, 86],
  },
  {
    id: 'exploded', title: 'Propeller',
    description: 'The propeller slides off its horizontal shaft, revealing how the drive fits together.',
    group: 'propeller', point: [49, 0, 63],
  },
];
