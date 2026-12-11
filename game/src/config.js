// COLLATERAL — Pawnshop. Every number that shapes the table, the shop's economy or the
// receipt lives here, so the arithmetic on screen is the arithmetic the game runs.

export const VIEW = {
  w: 1280,
  h: 720,
  table: { x: 12, y: 12, w: 840, h: 696 },
  hud: { x: 864, y: 0, w: 416, h: 720 },
};

export const FIELD = { w: 840, h: 696 };

export const PHYS = {
  gravity: 1380,
  ballR: 9,
  maxSpeed: 1760,
  step: 1 / 240,
  substeps: 6,
  wallBounce: 0.48,
  bumperBounce: 0.72,
  flywheelKick: 520,
  flipperBounce: 0.34,
  flipperRadius: 8,
  flipperLength: 116,
  flipperRest: 22 * (Math.PI / 180),
  flipperRaise: 54 * (Math.PI / 180),
  flipperSpeed: 15.5,
  nudge: 260,
  drainY: 712,
};

export const ECON = {
  advanceRate: 0.6, // PAWN: 60% of face, redeemable
  sellRate: 0.4, // SELL: 40% of face, final
  hammerRate: 0.45, // HAMMER: 45% of face (+5 over the sell price), auction final
  interestRate: 0.08,
  periodMs: 20000,
  windowMs: 49000,
  windowSteps: 4,
  windowStepMs: 12250,
  windowDiscounts: [0.15, 0.1, 0.05, 0],
  brokerStartCents: 1500000, // $15,000 book
  hammerBookRate: 0.4,
  beatRate: 0.1,
  skillTiers: [
    { id: 'low', face: 12000, at: 0, label: '12,000' },
    { id: 'mid', face: 24000, at: 0.42, label: '24,000' },
    { id: 'high', face: 48000, at: 0.72, label: '48,000' },
  ],
  chargeMs: 1700,
};

// The six pieces in the window. face is in dollars; the receipt works in cents.
export const OBJECTS = [
  { name: 'SIGNET RING', face: 12000, tint: '#d8b45a', glyph: 'ring' },
  { name: 'VELVET TENOR', face: 24000, tint: '#c98d4e', glyph: 'horn' },
  { name: 'BRASS ORRERY', face: 36000, tint: '#b9a15c', glyph: 'orrery' },
  { name: 'OPAL RELIQUARY', face: 48000, tint: '#9fc6bd', glyph: 'case' },
  { name: 'SILK CANVAS', face: 60000, tint: '#c77a63', glyph: 'frame' },
  { name: 'SUNKEN CROWN', face: 120000, tint: '#e0c169', glyph: 'crown' },
];

export const LOTS = [
  { cents: 480000, label: 'LOT 1 · ASSAY BOX' },
  { cents: 720000, label: 'LOT 2 · SEALED SATCHEL' },
  { cents: 960000, label: 'LOT 3 · CRATED CLOCKWORK' },
  { cents: 1200000, label: 'LOT 4 · VAULT PARCEL' },
  { cents: 1500000, label: 'LOT 5 · BLACK-SEAL CASE' },
  { cents: 6000000, label: 'GRAND SETTLEMENT' },
];

// The right-hand board. Rows are shared by the renderer and by the pointer hit test.
export const HUD = {
  x: 864,
  w: 416,
  pad: 18,
  rowsY: 140,
  rowH: 34,
  rows: 6,
};

export const CHASE = {
  topCents: 64000000, // the house legend, $640,000
  topName: 'M. VOSS · ESTATE',
  others: [
    { name: 'THE WIDOW HALL', share: 0.72 },
    { name: 'KESTREL & CO.', share: 0.48 },
    { name: 'NIGHT AUCTION', share: 0.26 },
    { name: 'ESTATE SALE 41', share: 0.11 },
  ],
};

export const COLORS = {
  wood: '#2b1a10',
  woodDark: '#1a0f08',
  felt: '#3a1713',
  feltDark: '#260e0b',
  brass: '#c9a227',
  brassHi: '#f0d78c',
  brassDim: '#7d641c',
  cream: '#f3e6c9',
  creamDim: '#c9b795',
  ink: '#191007',
  amber: '#ffb347',
  ember: '#e2622e',
  teal: '#5fd0b4',
  tealDim: '#2a6d5f',
  red: '#d9483f',
  paper: '#f4e8cf',
  paperShade: '#dccdaa',
  green: '#103f30',
  greenHi: '#1c6049',
};

export const FONT = {
  serif: 'Georgia, "Times New Roman", serif',
  sans: '"Segoe UI", Helvetica, Arial, sans-serif',
  mono: 'Consolas, "Courier New", monospace',
};

export const money = (cents) =>
  (cents < 0 ? '-' : '') +
  '$' +
  (Math.abs(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const moneyShort = (cents) => {
  const d = Math.round(cents / 100);
  return '$' + d.toLocaleString('en-US');
};
