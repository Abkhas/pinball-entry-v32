// The table: a top-down pawnshop floor. A ball, two flippers, pop bumpers, six
// display-case standups, a sealed-lot button and two wire ramps that carry the ball
// overhead before returning it. Geometry is in field coordinates (840 x 696).

import { OBJECTS, PHYS } from './config.js';

const seg = (x1, y1, x2, y2, bounce = PHYS.wallBounce, kind = 'wall') => ({ x1, y1, x2, y2, bounce, kind });

export function createTable() {
  const walls = [
    // outer cabinet
    seg(18, 18, 822, 18, 0.42),
    seg(18, 18, 18, 690, 0.42),
    seg(822, 18, 822, 690, 0.42),
    // plunger lane
    seg(776, 130, 776, 690, 0.42, 'lane'),
    seg(776, 690, 822, 690, 0.2, 'lane-floor'),
    // curved guide that turns a launched ball out of the lane and left along the ceiling
    seg(822, 150, 790, 100, 0.24, 'guide'),
    seg(790, 100, 750, 64, 0.24, 'guide'),
    seg(750, 64, 700, 46, 0.24, 'guide'),
    seg(700, 46, 636, 40, 0.24, 'guide'),
    seg(636, 40, 560, 42, 0.3, 'guide'),
    // bottom funnels that feed the flippers
    seg(18, 606, 252, 650, 0.4, 'funnel'),
    seg(776, 606, 588, 650, 0.4, 'funnel'),
    // shallow rails above the flippers, so a slow ball rolls to the bats
    seg(118, 560, 268, 606, 0.35, 'inlane'),
    seg(716, 560, 578, 606, 0.35, 'inlane'),
  ];

  const bumpers = [
    { x: 330, y: 205, r: 31, fee: 250, name: 'APPRAISE' },
    { x: 416, y: 168, r: 33, fee: 250, name: 'APPRAISE' },
    { x: 502, y: 205, r: 31, fee: 250, name: 'APPRAISE' },
  ];

  // A fan of six display-case standups, each tagged with the piece behind it.
  const center = { x: 416, y: 640 };
  const angles = [200, 228, 256, 284, 312, 340];
  const cases = OBJECTS.map((obj, i) => {
    const a = (angles[i] * Math.PI) / 180;
    return {
      x: center.x + Math.cos(a) * 330,
      y: center.y + Math.sin(a) * 330,
      r: 16,
      index: i,
      face: obj.face,
      tint: obj.tint,
      name: obj.name,
    };
  });

  const lot = { x: 416, y: 438, r: 23, name: 'LOT DRAW' };

  const slings = [
    { x: 252, y: 548, r: 13 },
    { x: 588, y: 548, r: 13 },
  ];

  const ramps = [
    {
      id: 'ledger',
      name: 'LEDGER RAMP',
      award: 750,
      entrance: { x: 62, y: 430, r: 24 },
      path: [
        { x: 62, y: 430 },
        { x: 58, y: 336 },
        { x: 70, y: 250 },
        { x: 100, y: 176 },
        { x: 154, y: 122 },
        { x: 226, y: 96 },
        { x: 292, y: 98 },
      ],
      exit: { x: 300, y: 120, vx: 190, vy: 40 },
      tint: '#e8c874',
    },
    {
      id: 'vault',
      name: 'VAULT RAMP',
      award: 1500,
      entrance: { x: 756, y: 430, r: 24 },
      path: [
        { x: 756, y: 430 },
        { x: 762, y: 336 },
        { x: 750, y: 250 },
        { x: 720, y: 176 },
        { x: 666, y: 122 },
        { x: 594, y: 96 },
        { x: 528, y: 98 },
      ],
      exit: { x: 520, y: 120, vx: -190, vy: 40 },
      tint: '#df8d5f',
    },
  ];

  const flippers = [
    {
      side: 'left',
      pivot: { x: 300, y: 590 },
      rest: PHYS.flipperRest,
      active: PHYS.flipperRest - PHYS.flipperRaise,
      angle: PHYS.flipperRest,
      dir: -1,
      target: PHYS.flipperRest,
      omega: 0,
    },
    {
      side: 'right',
      pivot: { x: 558, y: 590 },
      rest: Math.PI - PHYS.flipperRest,
      active: Math.PI - PHYS.flipperRest + PHYS.flipperRaise,
      angle: Math.PI - PHYS.flipperRest,
      dir: 1,
      target: Math.PI - PHYS.flipperRest,
      omega: 0,
    },
  ];

  const plunger = {
    x: 799,
    y: 681,
    laneX: 799,
    top: 130,
    charge: 0,
    charging: false,
    tier: null,
    launched: false,
  };

  return {
    walls,
    bumpers,
    cases,
    lot,
    slings,
    ramps,
    flippers,
    plunger,
    drain: { x: 416, y: 700, w: 120 },
    topArc: { cx: 416, cy: 340, rx: 356, ry: 268 },
  };
}

export function flipperTip(f) {
  return {
    x: f.pivot.x + Math.cos(f.angle) * PHYS.flipperLength,
    y: f.pivot.y + Math.sin(f.angle) * PHYS.flipperLength,
  };
}
