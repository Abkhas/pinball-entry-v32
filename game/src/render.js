// The cabinet: warm wood, deep felt, brass everywhere, and a dense right-hand board
// that prices everything while the ball is live. Static table art is baked once; the
// lamps, bats, ball and numbers are drawn every frame.

import {
  CHASE,
  COLORS,
  ECON,
  FIELD,
  FONT,
  HUD,
  LOTS,
  OBJECTS,
  PHYS,
  VIEW,
  money,
  moneyShort,
} from './config.js';
import { makeRng } from './random.js';
import { flipperTip } from './table.js';
import {
  advanceCents,
  faceCents,
  hammerCents,
  netCents,
  payoffCents,
  periodsAt,
  scoreCents,
  sellCents,
  windowAt,
} from './economy.js';
import { fitSize, hexA, leader, measure, rr, text, TAU } from './draw.js';
import { drawReceipt } from './receipt.js';

export function createRenderer(canvas, table) {
  const ctx = canvas.getContext('2d', { alpha: false });
  canvas.width = VIEW.w;
  canvas.height = VIEW.h;

  const bg = document.createElement('canvas');
  bg.width = FIELD.w;
  bg.height = FIELD.h;
  const bctx = bg.getContext('2d');

  let c = ctx;
  let baked = false;
  let scorePulse = 0;
  let lastScore = 0;

  const t0 = performance.now();

  function draw(game) {
    c = ctx;
    const now = performance.now();
    const score = scoreCents(game.econ);
    if (score > lastScore) {
      scorePulse = now;
      lastScore = score;
    }

    drawRoom(now);
    // cabinet shadow and table
    c.save();
    const shake = game.state.shake;
    const sx = shake > 0 ? Math.sin(now / 21) * shake * 5 : 0;
    const sy = shake > 0 ? Math.cos(now / 17) * shake * 5 : 0;
    c.translate(VIEW.table.x + sx, VIEW.table.y + sy);
    if (!baked) {
      bakeField();
      baked = true;
      c = ctx;
    }
    c.drawImage(bg, 0, 0);
    drawField(game, now);
    c.restore();

    drawHud(game, now, score);
    if (game.state.phase === 'attract') drawAttract(now);
    if (game.state.phase === 'receipt' && game.state.receipt) drawReceipt(c, game);
  }

  function drawRoom(now) {
    const g = c.createLinearGradient(0, 0, 0, VIEW.h);
    g.addColorStop(0, '#0c0906');
    g.addColorStop(0.45, '#070504');
    g.addColorStop(1, '#050303');
    c.fillStyle = g;
    c.fillRect(0, 0, VIEW.w, VIEW.h);
    // a warm lamp over the table
    const lamp = c.createRadialGradient(430, 300, 60, 430, 320, 760);
    lamp.addColorStop(0, 'rgba(255,176,88,0.10)');
    lamp.addColorStop(0.45, 'rgba(255,150,60,0.035)');
    lamp.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = lamp;
    c.fillRect(0, 0, 900, VIEW.h);
    // shadow under the cabinet
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.75)';
    c.shadowBlur = 34;
    c.shadowOffsetY = 16;
    c.fillStyle = '#0a0705';
    rr(c, VIEW.table.x, VIEW.table.y, FIELD.w, FIELD.h, 10);
    c.fill();
    c.restore();
  }

  // ---------------------------------------------------------------- baked table

  function bakeField() {
    c = bctx;
    const rng = makeRng(0xc011a7);
    c.clearRect(0, 0, FIELD.w, FIELD.h);

    const wood = c.createLinearGradient(0, 0, FIELD.w, FIELD.h);
    wood.addColorStop(0, '#4c2b16');
    wood.addColorStop(0.28, '#2a170c');
    wood.addColorStop(0.55, '#3d2211');
    wood.addColorStop(0.8, '#241309');
    wood.addColorStop(1, '#180c06');
    c.fillStyle = wood;
    c.fillRect(0, 0, FIELD.w, FIELD.h);

    // grain only on the cabinet frame
    c.save();
    c.beginPath();
    c.rect(0, 0, FIELD.w, FIELD.h);
    c.rect(18, 18, FIELD.w - 36, FIELD.h - 36);
    c.clip('evenodd');
    for (let i = 0; i < 240; i++) {
      const yy = rng() * FIELD.h;
      const xx = rng() * FIELD.w;
      c.strokeStyle = rng() > 0.5 ? 'rgba(255,214,150,0.05)' : 'rgba(0,0,0,0.22)';
      c.lineWidth = 0.6 + rng() * 1.4;
      c.beginPath();
      c.moveTo(xx, yy);
      c.bezierCurveTo(xx + 30, yy + rng() * 3, xx + 70, yy + rng() * 5, xx + 120 + rng() * 80, yy + rng() * 4);
      c.stroke();
    }
    c.restore();

    // felt
    c.save();
    rr(c, 18, 18, FIELD.w - 36, FIELD.h - 36, 8);
    c.clip();
    const felt = c.createRadialGradient(416, 300, 40, 416, 360, 540);
    felt.addColorStop(0, '#4d1f19');
    felt.addColorStop(0.45, '#3a1510');
    felt.addColorStop(1, '#210b08');
    c.fillStyle = felt;
    c.fillRect(18, 18, FIELD.w - 36, FIELD.h - 36);

    const pool = c.createRadialGradient(300, 180, 20, 300, 200, 320);
    pool.addColorStop(0, 'rgba(255,184,96,0.14)');
    pool.addColorStop(1, 'rgba(255,184,96,0)');
    c.fillStyle = pool;
    c.fillRect(18, 18, 600, 420);
    const pool2 = c.createRadialGradient(640, 560, 20, 640, 560, 300);
    pool2.addColorStop(0, 'rgba(255,150,70,0.09)');
    pool2.addColorStop(1, 'rgba(255,150,70,0)');
    c.fillStyle = pool2;
    c.fillRect(360, 300, 480, 390);

    for (let i = 0; i < 700; i++) {
      c.fillStyle = rng() > 0.5 ? 'rgba(243,230,201,0.022)' : 'rgba(0,0,0,0.05)';
      c.fillRect(rng() * 804 + 18, rng() * 672 + 18, 1.2, 1.2);
    }

    c.strokeStyle = 'rgba(243,230,201,0.038)';
    c.lineWidth = 1;
    for (let x = 48; x < 810; x += 36) {
      c.beginPath();
      c.moveTo(x, 22);
      c.lineTo(x, 690);
      c.stroke();
    }

    // stitched inner border
    c.setLineDash([2, 7]);
    c.strokeStyle = 'rgba(201,162,39,0.28)';
    c.lineWidth = 1.2;
    rr(c, 36, 36, FIELD.w - 72, FIELD.h - 72, 6);
    c.stroke();
    c.setLineDash([]);

    // ghost brand across the felt
    c.save();
    c.translate(416, 496);
    c.rotate(-0.075);
    c.font = `600 104px ${FONT.serif}`;
    c.textAlign = 'center';
    c.fillStyle = 'rgba(243,230,201,0.045)';
    c.fillText('COLLATERAL', 0, 0);
    c.restore();
    c.restore();

    // brass rail around the felt
    c.strokeStyle = '#6f4f1b';
    c.lineWidth = 4;
    rr(c, 18, 18, FIELD.w - 36, FIELD.h - 36, 8);
    c.stroke();
    c.strokeStyle = 'rgba(240,215,140,0.5)';
    c.lineWidth = 1;
    rr(c, 21, 21, FIELD.w - 42, FIELD.h - 42, 6);
    c.stroke();

    // cabinet corner screws
    for (const [x, y] of [
      [9, 9],
      [831, 9],
      [9, 687],
      [831, 687],
      [415, 8],
      [415, 688],
    ]) {
      c.beginPath();
      c.arc(x, y, 3.4, 0, TAU);
      c.fillStyle = '#0c0704';
      c.fill();
      c.strokeStyle = '#8a6a25';
      c.lineWidth = 1;
      c.stroke();
      c.beginPath();
      c.moveTo(x - 2, y);
      c.lineTo(x + 2, y);
      c.stroke();
    }

    // top plaque
    text(c, 'COLLATERAL', 416, 33, {
      size: 10,
      fam: FONT.serif,
      weight: '600',
      color: 'rgba(240,215,140,0.45)',
      align: 'center',
      track: 6,
    });

    // the display-case fan
    c.save();
    c.translate(416, 640);
    c.strokeStyle = 'rgba(20,10,6,0.55)';
    c.lineWidth = 34;
    c.beginPath();
    c.arc(0, 0, 330, (190 * Math.PI) / 180, (350 * Math.PI) / 180);
    c.stroke();
    c.strokeStyle = 'rgba(201,162,39,0.5)';
    c.lineWidth = 1.4;
    for (const r of [312, 348]) {
      c.beginPath();
      c.arc(0, 0, r, (190 * Math.PI) / 180, (350 * Math.PI) / 180);
      c.stroke();
    }
    // tick rail
    for (let a = 192; a <= 348; a += 3) {
      const rad = (a * Math.PI) / 180;
      c.strokeStyle = 'rgba(240,215,140,0.16)';
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(Math.cos(rad) * 340, Math.sin(rad) * 340);
      c.lineTo(Math.cos(rad) * 347, Math.sin(rad) * 347);
      c.stroke();
    }
    c.restore();

    // case plates
    for (const cs of table.cases) {
      const a = Math.atan2(cs.y - 640, cs.x - 416);
      c.save();
      c.translate(cs.x, cs.y);
      c.rotate(a + Math.PI / 2);
      c.shadowColor = 'rgba(0,0,0,0.6)';
      c.shadowBlur = 8;
      c.shadowOffsetY = 3;
      rr(c, -32, -23, 64, 46, 9);
      c.fillStyle = '#180c07';
      c.fill();
      c.shadowColor = 'transparent';
      c.strokeStyle = '#6b4a1d';
      c.lineWidth = 1.2;
      c.stroke();
      // little screws
      c.fillStyle = '#8a6a25';
      for (const [px, py] of [
        [-25, -16],
        [25, -16],
        [-25, 16],
        [25, 16],
      ]) {
        c.beginPath();
        c.arc(px, py, 1.4, 0, TAU);
        c.fill();
      }
      c.restore();
    }

    // bumpers' bases
    for (const b of table.bumpers) {
      c.beginPath();
      c.arc(b.x, b.y, b.r + 13, 0, TAU);
      c.fillStyle = '#1b0d08';
      c.fill();
      c.strokeStyle = '#7a5b1d';
      c.lineWidth = 1.6;
      c.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        c.beginPath();
        c.arc(b.x + Math.cos(a) * (b.r + 8), b.y + Math.sin(a) * (b.r + 8), 1.5, 0, TAU);
        c.fillStyle = '#c9a227';
        c.fill();
      }
      text(c, 'APPRAISE · +$250', b.x, b.y + b.r + 24, {
        size: 7.5,
        color: 'rgba(240,215,140,0.55)',
        align: 'center',
        track: 1,
      });
    }

    // lot pedestal
    c.beginPath();
    c.arc(table.lot.x, table.lot.y, 44, 0, TAU);
    c.fillStyle = 'rgba(16,8,5,0.8)';
    c.fill();
    c.strokeStyle = 'rgba(201,162,39,0.45)';
    c.lineWidth = 1.3;
    c.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU - Math.PI / 2;
      c.beginPath();
      c.arc(416 + Math.cos(a) * 34, 438 + Math.sin(a) * 34, 3.4, 0, TAU);
      c.fillStyle = '#2a160b';
      c.fill();
      c.strokeStyle = '#6b4a1d';
      c.stroke();
    }
    text(c, 'LOT DRAW', 416, 500, {
      size: 9.5,
      color: 'rgba(240,215,140,0.75)',
      align: 'center',
      track: 2,
    });
    text(c, 'SIX SEALED LOTS · GRAND SETTLEMENT', 416, 512, {
      size: 7,
      color: 'rgba(243,230,201,0.4)',
      align: 'center',
      track: 1,
    });

    // ramps
    for (const ramp of table.ramps) {
      c.beginPath();
      c.moveTo(ramp.path[0].x, ramp.path[0].y);
      for (let i = 1; i < ramp.path.length; i++) c.lineTo(ramp.path[i].x, ramp.path[i].y);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.strokeStyle = 'rgba(0,0,0,0.55)';
      c.lineWidth = 14;
      c.stroke();
      c.strokeStyle = '#6d501b';
      c.lineWidth = 8;
      c.stroke();
      c.strokeStyle = 'rgba(240,215,140,0.55)';
      c.lineWidth = 2.4;
      c.stroke();
      for (const p of ramp.path.slice(1, -1)) {
        c.beginPath();
        c.arc(p.x, p.y, 3.2, 0, TAU);
        c.fillStyle = '#c9a227';
        c.fill();
        c.strokeStyle = '#140a06';
        c.lineWidth = 1;
        c.stroke();
      }
      // entrance portal
      c.beginPath();
      c.arc(ramp.entrance.x, ramp.entrance.y, 17, 0, TAU);
      c.fillStyle = '#0d0705';
      c.fill();
      c.strokeStyle = '#c9a227';
      c.lineWidth = 2.2;
      c.stroke();
      c.beginPath();
      c.arc(ramp.entrance.x, ramp.entrance.y, 11, 0, TAU);
      c.strokeStyle = 'rgba(240,215,140,0.4)';
      c.lineWidth = 1;
      c.stroke();
    }

    text(c, 'LEDGER RAMP', 100, 470, { size: 8, color: 'rgba(240,215,140,0.62)', track: 1 });
    text(c, '+$750', 100, 484, { size: 11, fam: FONT.mono, weight: '700', color: '#ffb347' });
    text(c, 'VAULT RAMP', 732, 470, { size: 8, color: 'rgba(240,215,140,0.62)', align: 'right', track: 1 });
    text(c, '+$1,500', 732, 484, { size: 11, fam: FONT.mono, weight: '700', color: '#ffb347', align: 'right' });

    // skill-gauge ticks on the outer wood
    const gx = 826;
    const gy = 200;
    const gh = 440;
    c.fillStyle = '#140a06';
    rr(c, gx, gy, 8, gh, 4);
    c.fill();
    c.strokeStyle = '#6b4a1d';
    c.lineWidth = 1;
    c.stroke();
    for (const t of [0.42, 0.72]) {
      const y = gy + gh * (1 - t);
      c.strokeStyle = 'rgba(240,215,140,0.45)';
      c.beginPath();
      c.moveTo(gx - 2, y);
      c.lineTo(gx + 10, y);
      c.stroke();
    }
    for (const [t, label] of [
      [0.22, '12K'],
      [0.57, '24K'],
      [0.87, '48K'],
    ]) {
      const y = gy + gh * (1 - t);
      text(c, label, 818, y + 2, {
        size: 6.5,
        fam: FONT.mono,
        color: 'rgba(240,215,140,0.55)',
        align: 'right',
      });
    }

    // pawnbroker's three balls
    c.save();
    c.translate(92, 96);
    c.strokeStyle = 'rgba(201,162,39,0.5)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, -26, 22, 0.2, Math.PI - 0.2);
    c.stroke();
    for (const [px, py, rad] of [
      [-15, -10, 8],
      [0, -4, 9],
      [15, -10, 8],
    ]) {
      const gg = c.createRadialGradient(px - 3, py - 3, 1, px, py, rad);
      gg.addColorStop(0, '#f7e2a1');
      gg.addColorStop(0.5, '#c9a227');
      gg.addColorStop(1, '#5c4512');
      c.beginPath();
      c.arc(px, py, rad, 0, TAU);
      c.fillStyle = gg;
      c.fill();
      c.strokeStyle = 'rgba(20,10,6,0.8)';
      c.lineWidth = 1;
      c.stroke();
    }
    c.restore();

    // scales
    c.save();
    c.translate(752, 92);
    c.strokeStyle = 'rgba(201,162,39,0.4)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(0, 22);
    c.lineTo(0, -10);
    c.moveTo(-26, -4);
    c.lineTo(26, -4);
    c.stroke();
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(0, 0, 0, 0, TAU);
      c.moveTo(s * 26, -4);
      c.lineTo(s * 34, 12);
      c.moveTo(s * 26, -4);
      c.lineTo(s * 18, 12);
      c.stroke();
      c.beginPath();
      c.arc(s * 26, 15, 9, 0, Math.PI);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(-10, 22);
    c.lineTo(10, 22);
    c.stroke();
    c.restore();

    // rails the ball actually rides: funnels and inlanes
    const rail = (x1, y1, x2, y2) => {
      c.save();
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(0,0,0,0.5)';
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
      c.strokeStyle = '#6d501b';
      c.lineWidth = 5;
      c.stroke();
      c.strokeStyle = 'rgba(240,215,140,0.55)';
      c.lineWidth = 1.4;
      c.stroke();
      const len = Math.hypot(x2 - x1, y2 - y1);
      const n = Math.max(2, Math.round(len / 48));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        c.beginPath();
        c.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 3.2, 0, TAU);
        c.fillStyle = '#c9a227';
        c.fill();
        c.strokeStyle = '#140a06';
        c.lineWidth = 1;
        c.stroke();
      }
      c.restore();
    };
    for (const w of table.walls) {
      if (w.kind === 'funnel' || w.kind === 'inlane') rail(w.x1, w.y1, w.x2, w.y2);
    }

    // the three prices, on a brass plate in the middle of the floor
    c.save();
    c.translate(416, 314);
    c.shadowColor = 'rgba(0,0,0,0.55)';
    c.shadowBlur = 10;
    c.shadowOffsetY = 3;
    rr(c, -136, -26, 272, 52, 5);
    c.fillStyle = 'rgba(20,11,6,0.92)';
    c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = '#6b4a1d';
    c.lineWidth = 1.4;
    c.stroke();
    c.strokeStyle = 'rgba(240,215,140,0.35)';
    c.lineWidth = 1;
    rr(c, -132, -22, 264, 44, 4);
    c.stroke();
    const cols = [
      { x: -88, top: 'PAWN', big: '60%', sub: 'REDEEMABLE' },
      { x: 0, top: 'SELL', big: '40%', sub: 'FINAL' },
      { x: 88, top: 'HAMMER', big: '45%', sub: 'FINAL' },
    ];
    for (const col of cols) {
      text(c, col.top, col.x, -12, {
        size: 6.5,
        color: 'rgba(240,215,140,0.65)',
        align: 'center',
        track: 1.5,
      });
      text(c, col.big, col.x, 5, {
        size: 14,
        fam: FONT.mono,
        weight: '700',
        color: '#ffcf6b',
        align: 'center',
      });
      text(c, col.sub, col.x, 15, {
        size: 5.5,
        color: 'rgba(243,230,201,0.42)',
        align: 'center',
        track: 0.8,
      });
    }
    c.strokeStyle = 'rgba(201,162,39,0.22)';
    c.lineWidth = 1;
    for (const x of [-48, 48]) {
      c.beginPath();
      c.moveTo(x, -17);
      c.lineTo(x, 17);
      c.stroke();
    }
    text(c, '8% EVERY 20 s · 49 s WINDOW · SIX SEALED LOTS', 416, 346, {
      size: 6,
      color: 'rgba(243,230,201,0.32)',
      align: 'center',
      track: 1,
    });

    // interest marks flanking the lot
    text(c, '8% / 20 s', 354, 470, {
      size: 7,
      fam: FONT.mono,
      color: 'rgba(240,215,140,0.5)',
      align: 'right',
    });
    text(c, '49 s WINDOW', 478, 470, {
      size: 7,
      fam: FONT.mono,
      color: 'rgba(240,215,140,0.5)',
    });

    // a pawn ticket pinned to the upper-left felt
    c.save();
    c.translate(124, 256);
    c.rotate(-0.14);
    rr(c, -72, -32, 144, 64, 3);
    c.fillStyle = 'rgba(240,225,195,0.09)';
    c.fill();
    c.strokeStyle = 'rgba(240,215,140,0.3)';
    c.lineWidth = 1;
    c.stroke();
    c.setLineDash([2, 4]);
    c.beginPath();
    c.moveTo(-60, -26);
    c.lineTo(-60, 26);
    c.stroke();
    c.setLineDash([]);
    text(c, 'PAWN TICKET', -54, -18, {
      size: 7,
      color: 'rgba(243,230,201,0.5)',
      track: 1.4,
    });
    text(c, 'NO. 0417 · ESTATE SALE', -54, -8, {
      size: 5.5,
      fam: FONT.mono,
      color: 'rgba(243,230,201,0.32)',
    });
    text(c, 'ADVANCE 60%', -54, 10, {
      size: 8,
      fam: FONT.mono,
      weight: '700',
      color: 'rgba(255,207,107,0.55)',
    });
    text(c, 'ONE PLEDGE PER TURN', -54, 22, {
      size: 5.5,
      fam: FONT.mono,
      color: 'rgba(243,230,201,0.3)',
    });
    c.restore();

    // apron legends
    text(c, 'N  NUDGE · TILT LOCKS THE FLIPPERS', 416, 666, {
      size: 7,
      color: 'rgba(243,230,201,0.42)',
      align: 'center',
      track: 1,
    });
    text(c, 'DRAIN', 416, 684, {
      size: 10,
      fam: FONT.serif,
      weight: '700',
      color: 'rgba(217,72,63,0.75)',
      align: 'center',
      track: 4,
    });

    c = ctx;
  }

  // ---------------------------------------------------------------- live table

  function drawField(game, now) {
    const { state, econ, ball } = game;
    const t = now / 1000;

    // lot lamps
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU - Math.PI / 2;
      const x = 416 + Math.cos(a) * 34;
      const y = 438 + Math.sin(a) * 34;
      const lit = i < econ.lotRung;
      const next = i === econ.lotRung;
      const blip = next ? 0.55 + 0.45 * Math.sin(t * 6) : 0;
      c.beginPath();
      c.arc(x, y, 3.4, 0, TAU);
      c.fillStyle = lit ? '#ffcf6b' : next ? `rgba(255,207,107,${0.25 + blip * 0.55})` : '#2a160b';
      c.fill();
      if (lit || next) {
        c.shadowColor = '#ffb347';
        c.shadowBlur = lit ? 10 : 6 * blip;
        c.fill();
        c.shadowColor = 'transparent';
        c.shadowBlur = 0;
      }
    }

    // lot dial
    c.save();
    c.translate(416, 438);
    c.rotate(t * 0.35);
    c.setLineDash([4, 8]);
    c.strokeStyle = 'rgba(240,215,140,0.5)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(0, 0, 28, 0, TAU);
    c.stroke();
    c.setLineDash([]);
    c.restore();
    const lg = c.createRadialGradient(409, 430, 2, 416, 438, 24);
    lg.addColorStop(0, '#f7e2a1');
    lg.addColorStop(0.55, '#b98f2a');
    lg.addColorStop(1, '#4a3410');
    c.beginPath();
    c.arc(416, 438, 23, 0, TAU);
    c.fillStyle = lg;
    c.fill();
    c.strokeStyle = '#140a06';
    c.lineWidth = 2;
    c.stroke();
    text(c, 'LOT', 416, 440, { size: 8, weight: '700', color: '#1b0f07', align: 'center', track: 1 });
    text(c, econ.lotRung + '/6', 416, 449, { size: 6.5, fam: FONT.mono, color: '#1b0f07', align: 'center' });

    const nextLot = econ.lotRung < LOTS.length ? LOTS[econ.lotRung] : null;
    text(
      c,
      nextLot ? 'NEXT · ' + nextLot.label.replace(/^LOT \d+ · /, '') + ' · +' + moneyShort(nextLot.cents) : 'ALL SIX LOTS OPEN',
      416,
      528,
      { size: 7.5, color: 'rgba(255,179,71,0.8)', align: 'center', track: 1 },
    );

    // case medallions
    for (const cs of table.cases) {
      const obj = econ.objects[cs.index];
      const live = obj.status === 'live';
      const dead = obj.status === 'redeemed' || obj.status === 'sold' || obj.status === 'hammered';
      const forfeit = obj.status === 'forfeited';
      const pulse = 0.5 + 0.5 * Math.sin(t * 3 + cs.index * 1.7);

      if (live) {
        const halo = c.createRadialGradient(cs.x, cs.y, 8, cs.x, cs.y, 34 + pulse * 7);
        halo.addColorStop(0, 'rgba(255,191,92,0.3)');
        halo.addColorStop(1, 'rgba(255,191,92,0)');
        c.fillStyle = halo;
        c.beginPath();
        c.arc(cs.x, cs.y, 42, 0, TAU);
        c.fill();
      }

      c.beginPath();
      c.arc(cs.x, cs.y, 16, 0, TAU);
      if (live) {
        const g = c.createRadialGradient(cs.x - 5, cs.y - 6, 1, cs.x, cs.y, 18);
        g.addColorStop(0, '#fff3cf');
        g.addColorStop(0.35, obj.tint);
        g.addColorStop(1, '#3a2110');
        c.fillStyle = g;
      } else if (dead) {
        c.fillStyle = '#23130c';
      } else if (forfeit) {
        c.fillStyle = '#30100d';
      } else {
        c.fillStyle = '#381f12';
      }
      c.fill();
      c.strokeStyle = live ? 'rgba(255,233,174,' + (0.7 + pulse * 0.3) + ')' : 'rgba(201,162,39,0.35)';
      c.lineWidth = live ? 2.4 : 1.3;
      c.stroke();

      if (live) {
        c.save();
        c.translate(cs.x, cs.y);
        c.rotate(t * 1.1);
        c.setLineDash([3, 7]);
        c.strokeStyle = 'rgba(255,233,174,' + (0.35 + pulse * 0.4) + ')';
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(0, 0, 21, 0, TAU);
        c.stroke();
        c.restore();
      }

      text(c, String(cs.index + 1), cs.x, cs.y + 3.5, {
        size: 9,
        weight: '700',
        fam: FONT.mono,
        color: live ? '#1b0f07' : 'rgba(240,215,140,0.5)',
        align: 'center',
      });

      const face = '$' + obj.face.toLocaleString('en-US');
      text(c, face, cs.x, cs.y + 42, {
        size: 8,
        fam: FONT.mono,
        weight: '700',
        color: live ? '#ffe9b0' : 'rgba(243,230,201,0.45)',
        align: 'center',
      });
      const tag =
        obj.status === 'live'
          ? 'LIVE · PAWN OPEN'
          : obj.status === 'redeemed'
            ? 'REDEEMED +' + moneyShort(obj.netCents)
            : obj.status === 'sold'
              ? 'SOLD +' + moneyShort(obj.netCents)
              : obj.status === 'hammered'
                ? 'HAMMERED +' + moneyShort(obj.netCents)
                : obj.status === 'forfeited'
                  ? 'FORFEIT'
                  : (cs.index + 1) + ' · TAG ME';
      text(c, tag, cs.x, cs.y + 52, {
        size: 6.5,
        color: live ? 'rgba(255,207,107,0.85)' : 'rgba(243,230,201,0.4)',
        align: 'center',
      });
    }

    // bumpers
    for (let i = 0; i < table.bumpers.length; i++) {
      const b = table.bumpers[i];
      const flash = Math.max(0, 1 - (now - state.bumpCd[i]) / 230);
      if (flash > 0) {
        c.beginPath();
        c.arc(b.x, b.y, b.r + 8 + (1 - flash) * 26, 0, TAU);
        c.strokeStyle = `rgba(255,190,90,${flash * 0.8})`;
        c.lineWidth = 3;
        c.stroke();
      }
      const g = c.createRadialGradient(b.x - 8, b.y - 9, 3, b.x, b.y, b.r + 4);
      g.addColorStop(0, '#ffd88a');
      g.addColorStop(0.35, '#c98a37');
      g.addColorStop(0.75, '#7a3a1c');
      g.addColorStop(1, '#2a120a');
      c.beginPath();
      c.arc(b.x, b.y, b.r, 0, TAU);
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = flash > 0 ? '#fff2c6' : '#e8c874';
      c.lineWidth = flash > 0 ? 3 : 1.6;
      c.stroke();
      // inner crown
      c.beginPath();
      c.arc(b.x, b.y, b.r - 9, 0, TAU);
      c.strokeStyle = 'rgba(40,18,8,0.55)';
      c.lineWidth = 1.4;
      c.stroke();
      text(c, '$250', b.x, b.y + 4, {
        size: 11,
        weight: '700',
        fam: FONT.mono,
        color: '#2a1208',
        align: 'center',
      });
    }

    // sling posts
    for (const s of table.slings) {
      const g = c.createRadialGradient(s.x - 3, s.y - 3, 1, s.x, s.y, s.r);
      g.addColorStop(0, '#f0d78c');
      g.addColorStop(0.6, '#9a7423');
      g.addColorStop(1, '#2a160b');
      c.beginPath();
      c.arc(s.x, s.y, s.r, 0, TAU);
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = '#140a06';
      c.lineWidth = 1.4;
      c.stroke();
    }

    // ramp energy
    for (const ramp of table.ramps) {
      const on = ball.ramp && ball.ramp.ramp === ramp;
      c.save();
      c.beginPath();
      c.moveTo(ramp.path[0].x, ramp.path[0].y);
      for (let i = 1; i < ramp.path.length; i++) c.lineTo(ramp.path[i].x, ramp.path[i].y);
      c.lineWidth = on ? 5 : 2;
      c.strokeStyle = on ? '#ffe1a0' : 'rgba(255,179,71,0.28)';
      c.shadowColor = '#ffb347';
      c.shadowBlur = on ? 16 : 0;
      c.stroke();
      c.restore();
      // travelling arrow
      const phase = (t * 0.55 + ramp.entrance.x * 0.001) % 1;
      const idx = Math.max(1, Math.floor(phase * (ramp.path.length - 1)));
      const a = ramp.path[idx - 1];
      const b = ramp.path[idx];
      const pp = phase * (ramp.path.length - 1) - (idx - 1);
      const ax = a.x + (b.x - a.x) * pp;
      const ay = a.y + (b.y - a.y) * pp;
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      c.save();
      c.translate(ax, ay);
      c.rotate(ang);
      c.fillStyle = 'rgba(255,225,160,0.55)';
      c.beginPath();
      c.moveTo(5, 0);
      c.lineTo(-4, -4);
      c.lineTo(-4, 4);
      c.closePath();
      c.fill();
      c.restore();
    }

    // flippers
    for (const f of table.flippers) {
      const tip = flipperTip(f);
      c.save();
      c.translate(f.pivot.x, f.pivot.y);
      c.rotate(f.angle);
      c.shadowColor = 'rgba(0,0,0,0.65)';
      c.shadowBlur = 10;
      c.shadowOffsetY = 5;
      rr(c, -8, -9, PHYS.flipperLength + 12, 18, 9);
      const g = c.createLinearGradient(0, -9, 0, 9);
      g.addColorStop(0, '#f3d9a0');
      g.addColorStop(0.28, '#c9964c');
      g.addColorStop(0.7, '#7a4c22');
      g.addColorStop(1, '#2a160b');
      c.fillStyle = g;
      c.fill();
      c.shadowColor = 'transparent';
      c.strokeStyle = '#e8c874';
      c.lineWidth = 1.4;
      c.stroke();
      // rubber edge
      c.beginPath();
      c.moveTo(2, -7);
      c.lineTo(PHYS.flipperLength - 1, -7);
      c.strokeStyle = '#a8322a';
      c.lineWidth = 2.4;
      c.stroke();
      c.restore();
      // pivot cap
      c.beginPath();
      c.arc(f.pivot.x, f.pivot.y, 7, 0, TAU);
      c.fillStyle = '#1a0e08';
      c.fill();
      c.strokeStyle = '#c9a227';
      c.lineWidth = 1.2;
      c.stroke();
      c.beginPath();
      c.arc(f.pivot.x, f.pivot.y, 2.4, 0, TAU);
      c.fillStyle = '#f0d78c';
      c.fill();
      void tip;
    }

    // plunger charge on the cabinet strip
    const chargeRatio = state.phase === 'skill' ? state.charge / ECON.chargeMs : 0;
    if (chargeRatio > 0) {
      const gx = 826;
      const gy = 200;
      const gh = 440;
      const h = gh * chargeRatio;
      const g = c.createLinearGradient(0, gy + gh, 0, gy);
      g.addColorStop(0, '#5fd0b4');
      g.addColorStop(0.55, '#ffb347');
      g.addColorStop(1, '#ff6a3d');
      c.fillStyle = g;
      rr(c, gx, gy + gh - h, 8, h, 4);
      c.fill();
      c.beginPath();
      c.moveTo(gx - 3, gy + gh - h);
      c.lineTo(gx + 11, gy + gh - h);
      c.strokeStyle = '#fff2c6';
      c.lineWidth = 1.4;
      c.stroke();
    }

    // ball
    if (game.state.phase !== 'attract') {
      for (let i = 0; i < ball.trail.length; i++) {
        const p = ball.trail[i];
        const f = i / ball.trail.length;
        c.beginPath();
        c.arc(p.x, p.y, ball.r * (0.35 + f * 0.6), 0, TAU);
        c.fillStyle = `rgba(255,214,150,${0.05 + f * 0.13})`;
        c.fill();
      }
      c.beginPath();
      c.ellipse(ball.x + 3, ball.y + 7, ball.r * 1.05, ball.r * 0.62, 0, 0, TAU);
      c.fillStyle = 'rgba(0,0,0,0.45)';
      c.fill();
      const bg2 = c.createRadialGradient(ball.x - 4, ball.y - 5, 1, ball.x, ball.y, ball.r + 2);
      bg2.addColorStop(0, '#ffffff');
      bg2.addColorStop(0.28, '#e8eef2');
      bg2.addColorStop(0.62, '#8a9298');
      bg2.addColorStop(1, '#2b2f33');
      c.beginPath();
      c.arc(ball.x, ball.y, ball.r, 0, TAU);
      c.fillStyle = bg2;
      c.fill();
      c.strokeStyle = 'rgba(20,12,6,0.7)';
      c.lineWidth = 1;
      c.stroke();
      c.beginPath();
      c.arc(ball.x - 3.2, ball.y - 3.6, 2.2, 0, TAU);
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.fill();
    }

    // skill card
    if (state.phase === 'skill') {
      const ratio = state.charge / ECON.chargeMs;
      let tier = ECON.skillTiers[0];
      for (const tr of ECON.skillTiers) if (ratio >= tr.at) tier = tr;
      c.save();
      c.shadowColor = 'rgba(0,0,0,0.7)';
      c.shadowBlur = 18;
      rr(c, 574, 262, 176, 84, 8);
      c.fillStyle = 'rgba(12,8,5,0.9)';
      c.fill();
      c.shadowColor = 'transparent';
      c.strokeStyle = 'rgba(201,162,39,0.75)';
      c.lineWidth = 1.4;
      c.stroke();
      text(c, 'SKILL SHOT · PLEDGE TIER', 662, 278, {
        size: 7,
        color: 'rgba(240,215,140,0.7)',
        align: 'center',
        track: 1.5,
      });
      text(c, tier.label, 662, 308, {
        size: 22,
        fam: FONT.mono,
        weight: '700',
        color: '#ffcf6b',
        align: 'center',
      });
      text(c, 'RELEASE TO LAUNCH', 662, 322, {
        size: 7,
        color: 'rgba(243,230,201,0.55)',
        align: 'center',
        track: 1,
      });
      c.fillStyle = 'rgba(255,255,255,0.1)';
      rr(c, 594, 330, 136, 5, 2.5);
      c.fill();
      c.fillStyle = ratio > 0.72 ? '#ff7a45' : ratio > 0.42 ? '#ffb347' : '#5fd0b4';
      rr(c, 594, 330, Math.max(2, 136 * ratio), 5, 2.5);
      c.fill();
      c.restore();
    }

    // callout
    const f = state.flash[state.flash.length - 1];
    if (f && now < f.until) {
      const age = now - f.at;
      const left = f.until - now;
      const a = Math.max(0, Math.min(1, age / 120, left / 320));
      const tw = Math.max(220, measure(c, f.title, 16, FONT.serif, '700') + 46);
      const w = Math.min(600, tw);
      c.save();
      c.globalAlpha = a;
      rr(c, 416 - w / 2, 62, w, 46, 6);
      c.fillStyle = f.tone === 'red' ? 'rgba(40,8,7,0.92)' : 'rgba(14,9,6,0.9)';
      c.fill();
      c.strokeStyle = f.tone === 'red' ? 'rgba(217,72,63,0.9)' : 'rgba(201,162,39,0.85)';
      c.lineWidth = 1.4;
      c.stroke();
      text(c, f.title, 416, 82, {
        size: 15,
        fam: FONT.serif,
        weight: '700',
        color: f.tone === 'red' ? '#ff9d8f' : '#ffe9b0',
        align: 'center',
        track: 1,
      });
      text(c, f.sub || '', 416, 97, {
        size: 8,
        color: 'rgba(243,230,201,0.7)',
        align: 'center',
        track: 0.5,
      });
      c.restore();
    }
  }

  // ---------------------------------------------------------------- HUD

  function drawHud(game, now, score) {
    const { econ, state } = game;
    const X = HUD.x;
    const left = X + HUD.pad;
    const right = X + HUD.w - HUD.pad;
    const cw = right - left;

    // leather
    const leather = c.createLinearGradient(X, 0, X + HUD.w, VIEW.h);
    leather.addColorStop(0, '#122a21');
    leather.addColorStop(0.5, '#0e2119');
    leather.addColorStop(1, '#0a1913');
    c.fillStyle = leather;
    c.fillRect(X, 0, HUD.w, VIEW.h);
    c.strokeStyle = 'rgba(201,162,39,0.55)';
    c.lineWidth = 2;
    c.strokeRect(X + 7, 7, HUD.w - 14, VIEW.h - 14);
    c.strokeStyle = 'rgba(201,162,39,0.16)';
    c.lineWidth = 1;
    c.strokeRect(X + 12, 12, HUD.w - 24, VIEW.h - 24);

    // header
    text(c, 'COLLATERAL', left, 36, {
      size: 25,
      fam: FONT.serif,
      weight: '600',
      color: COLORS.cream,
      track: 1.5,
    });
    text(c, 'PAWN · LOAN · ESTATE', left + 1, 51, {
      size: 7.5,
      color: 'rgba(201,162,39,0.8)',
      track: 3,
    });
    text(c, 'TABLE 01 · EST. 1948', right, 33, {
      size: 7,
      color: 'rgba(243,230,201,0.4)',
      align: 'right',
      track: 1,
    });
    text(c, 'SETTLEMENT VALUE', left, 72, {
      size: 7.5,
      color: 'rgba(243,230,201,0.55)',
      track: 2.5,
    });
    const pulse = Math.max(0, 1 - (now - scorePulse) / 450);
    text(c, money(score), left, 101, {
      size: 25,
      fam: FONT.mono,
      weight: '700',
      color: pulse > 0 ? '#fff3cf' : '#ffcf6b',
    });
    const liveCount = econ.objects.filter((o) => o.status === 'live').length;
    const elapsed = Math.max(0, now - econ.startedAt);
    const mm = Math.floor(elapsed / 60000);
    const ss = Math.floor((elapsed % 60000) / 1000);
    text(c, 'LIVE PLEDGES  ' + liveCount, right, 78, {
      size: 8,
      fam: FONT.mono,
      color: liveCount > 0 ? '#ffb347' : 'rgba(243,230,201,0.4)',
      align: 'right',
    });
    text(c, 'TIME  ' + String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0'), right, 92, {
      size: 8,
      fam: FONT.mono,
      color: 'rgba(243,230,201,0.55)',
      align: 'right',
    });
    text(c, state.phase === 'play' ? 'TABLE LIVE' : state.phase === 'skill' ? 'SET THE PLEDGE' : 'WINDOW CLOSED', right, 106, {
      size: 7,
      color: state.phase === 'play' ? '#5fd0b4' : 'rgba(243,230,201,0.45)',
      align: 'right',
      track: 1,
    });

    c.strokeStyle = 'rgba(201,162,39,0.3)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(left, 112);
    c.lineTo(right, 112);
    c.stroke();

    // window rows
    text(c, 'THE WINDOW', left, 128, {
      size: 8.5,
      color: 'rgba(240,215,140,0.85)',
      track: 2.5,
    });
    text(c, '1–6 SELECT · CLICK A ROW', right, 128, {
      size: 7,
      color: 'rgba(243,230,201,0.4)',
      align: 'right',
      track: 0.5,
    });

    for (let i = 0; i < 6; i++) {
      const obj = econ.objects[i];
      const y = HUD.rowsY + i * HUD.rowH;
      const active = econ.active === i && obj.status === 'live';
      const live = obj.status === 'live';
      if (active) {
        c.fillStyle = 'rgba(255,179,71,0.14)';
        c.fillRect(left - 6, y + 1, cw + 12, HUD.rowH - 3);
        c.fillStyle = '#ffb347';
        c.fillRect(left - 6, y + 1, 3, HUD.rowH - 3);
      } else if (live) {
        c.fillStyle = 'rgba(243,230,201,0.045)';
        c.fillRect(left - 6, y + 1, cw + 12, HUD.rowH - 3);
      }

      // number chip
      c.beginPath();
      c.arc(left + 7, y + 16, 7.5, 0, TAU);
      c.fillStyle = active ? '#ffb347' : 'rgba(201,162,39,0.16)';
      c.fill();
      c.strokeStyle = 'rgba(201,162,39,0.45)';
      c.lineWidth = 0.8;
      c.stroke();
      text(c, String(i + 1), left + 7, y + 19, {
        size: 7.5,
        fam: FONT.mono,
        weight: '700',
        color: active ? '#1a0f07' : 'rgba(240,215,140,0.75)',
        align: 'center',
      });

      text(c, obj.name, left + 21, y + 14, {
        size: 10,
        weight: '700',
        color: live ? COLORS.cream : 'rgba(243,230,201,0.42)',
        track: 0.4,
      });
      text(c, '$' + obj.face.toLocaleString('en-US'), right, y + 14, {
        size: 9,
        fam: FONT.mono,
        color: live ? 'rgba(243,230,201,0.8)' : 'rgba(243,230,201,0.32)',
        align: 'right',
      });

      let line2 = '';
      let line2Color = 'rgba(243,230,201,0.4)';
      let netLine = '';
      let netColor = 'rgba(243,230,201,0.4)';
      if (live) {
        const pay = payoffCents(obj, now);
        const net = faceCents(obj) - pay;
        const per = periodsAt(obj, now);
        line2 = 'PAWN ' + money(pay) + ' · ' + per + '×8%';
        line2Color = 'rgba(255,179,71,0.9)';
        netLine = (net >= 0 ? '+' : '') + money(net) + ' NET';
        netColor = net > 0 ? '#5fd0b4' : '#ff8a7a';
      } else if (obj.status === 'redeemed') {
        line2 = 'REDEEMED · ' + (obj.resolvedAt ? 'PAID' : '');
        line2Color = 'rgba(95,208,180,0.9)';
        netLine = '+' + money(obj.netCents);
        netColor = '#5fd0b4';
      } else if (obj.status === 'sold') {
        line2 = 'SOLD · FINAL';
        line2Color = 'rgba(243,230,201,0.55)';
        netLine = '+' + money(obj.netCents);
        netColor = '#e8d7ad';
      } else if (obj.status === 'hammered') {
        line2 = 'HAMMERED · FINAL';
        line2Color = 'rgba(243,230,201,0.55)';
        netLine = '+' + money(obj.netCents);
        netColor = '#e8d7ad';
      } else if (obj.status === 'forfeited') {
        line2 = 'FORFEIT TO THE BOOK';
        line2Color = '#ff8a7a';
        netLine = '—';
      } else {
        line2 = 'UNTAGGED · HIT ITS CASE';
      }
      text(c, line2, left + 21, y + 27, {
        size: 7.5,
        fam: FONT.mono,
        color: line2Color,
      });
      text(c, netLine, right, y + 27, {
        size: 7.5,
        fam: FONT.mono,
        color: netColor,
        align: 'right',
      });
    }

    // active pledge detail
    const blockY = 350;
    c.fillStyle = 'rgba(255,179,71,0.055)';
    c.fillRect(left - 6, blockY, cw + 12, 86);
    c.strokeStyle = 'rgba(255,179,71,0.22)';
    c.lineWidth = 1;
    c.strokeRect(left - 6, blockY, cw + 12, 86);
    text(c, 'PLEDGE IN HAND', left, blockY + 12, {
      size: 7.5,
      color: 'rgba(240,215,140,0.7)',
      track: 2,
    });

    const idx = econ.active;
    const activeObj = idx >= 0 ? econ.objects[idx] : null;
    if (activeObj && activeObj.status === 'live') {
      const w = windowAt(activeObj, now);
      const pay = payoffCents(activeObj, now);
      const net = faceCents(activeObj) - pay;
      const per = periodsAt(activeObj, now);
      text(c, activeObj.name, left, blockY + 28, {
        size: 12,
        weight: '700',
        fam: FONT.serif,
        color: COLORS.cream,
      });
      text(c, 'FACE ' + money(faceCents(activeObj)), right, blockY + 28, {
        size: 8,
        fam: FONT.mono,
        color: 'rgba(243,230,201,0.6)',
        align: 'right',
      });
      text(c, 'PAWN NOW', left, blockY + 42, {
        size: 6.5,
        color: 'rgba(243,230,201,0.45)',
        track: 1.5,
      });
      text(c, money(pay), left, blockY + 60, {
        size: 18,
        fam: FONT.mono,
        weight: '700',
        color: '#ffcf6b',
      });
      text(c, (net > 0 ? '+' : '') + money(net), right, blockY + 60, {
        size: 11,
        fam: FONT.mono,
        weight: '700',
        color: net > 0 ? '#5fd0b4' : '#ff8a7a',
        align: 'right',
      });
      text(c, 'NET BACK', right, blockY + 42, {
        size: 6.5,
        color: 'rgba(243,230,201,0.45)',
        align: 'right',
        track: 1.5,
      });
      const secs = w.open ? (w.remainingMs / 1000).toFixed(1) + 's LEFT IN WINDOW' : 'WINDOW CLOSED · FULL COST';
      text(c, per + ' × 8% ACCRUED · ' + secs, left, blockY + 76, {
        size: 7,
        fam: FONT.mono,
        color: w.open ? 'rgba(255,179,71,0.85)' : 'rgba(255,138,122,0.8)',
      });
    } else {
      text(c, 'NO PLEDGE IN HAND', left, blockY + 30, {
        size: 12,
        fam: FONT.serif,
        weight: '700',
        color: 'rgba(243,230,201,0.5)',
      });
      text(c, 'The skill shot tags your first pledge. Hit a case to tag another.', left, blockY + 46, {
        size: 7.5,
        color: 'rgba(243,230,201,0.4)',
      });
      text(c, 'A pawns · S sells · H hammers', left, blockY + 62, {
        size: 7.5,
        color: 'rgba(243,230,201,0.4)',
      });
      text(c, 'G closes the shop', left, blockY + 76, {
        size: 7.5,
        color: 'rgba(243,230,201,0.4)',
      });
    }

    // redemption window ladder
    text(c, 'REDEMPTION WINDOW · 49s, FOUR STEPS', left, 446, {
      size: 7.5,
      color: 'rgba(240,215,140,0.7)',
      track: 1,
    });
    const currentWindow = activeObj && activeObj.status === 'live' ? windowAt(activeObj, now) : null;
    text(
      c,
      currentWindow && currentWindow.open ? 'CLOSES IN ' + (currentWindow.remainingMs / 1000).toFixed(1) + 's' : 'FULL COST',
      right,
      446,
      {
        size: 7,
        fam: FONT.mono,
        color: currentWindow && currentWindow.open ? '#ffb347' : 'rgba(255,138,122,0.75)',
        align: 'right',
      },
    );
    const cellW = 92;
    for (let i = 0; i < 4; i++) {
      const x = left + i * (cellW + 4);
      const on = currentWindow && currentWindow.open && currentWindow.step === i;
      const past = currentWindow && (!currentWindow.open || currentWindow.step > i);
      c.fillStyle = on ? 'rgba(255,179,71,0.85)' : past ? 'rgba(243,230,201,0.08)' : 'rgba(0,0,0,0.3)';
      rr(c, x, 452, cellW, 26, 3);
      c.fill();
      c.strokeStyle = on ? '#ffe9b0' : 'rgba(201,162,39,0.22)';
      c.lineWidth = 1;
      c.stroke();
      const disc = [15, 10, 5, 0][i];
      text(c, (i === 3 ? '' : '−') + disc + '%', x + 8, 465, {
        size: 8,
        fam: FONT.mono,
        weight: '700',
        color: on ? '#1a0f07' : 'rgba(243,230,201,0.7)',
      });
      text(c, ['0–12s', '12–25s', '25–37s', '37–49s'][i], x + 8, 474, {
        size: 6,
        fam: FONT.mono,
        color: on ? 'rgba(26,15,7,0.75)' : 'rgba(243,230,201,0.35)',
      });
      if (on) {
        c.fillStyle = 'rgba(26,15,7,0.25)';
        rr(c, x + 44, 458, 40, 4, 2);
        c.fill();
        const prog = 1 - currentWindow.stepRemainingMs / ECON.windowStepMs;
        c.fillStyle = '#1a0f07';
        rr(c, x + 44, 458, Math.max(1, 40 * prog), 4, 2);
        c.fill();
      }
    }

    // broker
    text(c, "THE BROKER'S BOOK", left, 496, {
      size: 7.5,
      color: 'rgba(240,215,140,0.75)',
      track: 1.5,
    });
    text(c, money(econ.bookCents), right, 497, {
      size: 10,
      fam: FONT.mono,
      weight: '700',
      color: '#e8d7ad',
      align: 'right',
    });
    const beat = econ.bookCents * ECON.beatRate;
    const beaten = score > econ.bookCents;
    text(c, 'FORFEITS ' + econ.forfeited.length + ' · HAMMER FEEDS 40% OF FACE', left, 509, {
      size: 7,
      fam: FONT.mono,
      color: 'rgba(243,230,201,0.45)',
    });
    text(c, beaten ? 'THE BOOK IS BEATEN · +' + moneyShort(beat) : 'BEAT THE BOOK · +10% AT ' + moneyShort(econ.bookCents), left, 521, {
      size: 7,
      fam: FONT.mono,
      color: beaten ? '#5fd0b4' : 'rgba(255,179,71,0.65)',
    });

    // lots
    text(c, 'SEALED LOTS · SIX RUNGS', left, 540, {
      size: 7.5,
      color: 'rgba(240,215,140,0.75)',
      track: 1.5,
    });
    text(c, econ.lotRung >= 6 ? 'GRAND TAKEN' : 'LOT ' + (econ.lotRung + 1) + ' IS NEXT', right, 540, {
      size: 7,
      fam: FONT.mono,
      color: 'rgba(243,230,201,0.5)',
      align: 'right',
    });
    for (let i = 0; i < 6; i++) {
      const x = left + i * 32;
      const lit = i < econ.lotRung;
      const next = i === econ.lotRung;
      c.fillStyle = lit ? '#ffcf6b' : next ? 'rgba(255,207,107,' + (0.3 + 0.35 * (0.5 + 0.5 * Math.sin(now / 240))) + ')' : 'rgba(243,230,201,0.1)';
      rr(c, x, 548, 25, 9, 2);
      c.fill();
      if (i === 5) {
        c.strokeStyle = 'rgba(255,179,71,0.6)';
        c.lineWidth = 1;
        c.strokeRect(x, 546.5, 27, 12);
      }
    }
    const nextAward = econ.lotRung < LOTS.length ? LOTS[econ.lotRung] : null;
    text(c, nextAward ? 'NEXT · ' + nextAward.label + ' · +' + moneyShort(nextAward.cents) : 'GRAND SETTLEMENT TAKEN', left, 576, {
      size: 7.5,
      fam: FONT.mono,
      color: nextAward ? 'rgba(255,179,71,0.85)' : '#5fd0b4',
    });
    text(c, 'GRAND $60,000', right, 576, {
      size: 7,
      fam: FONT.mono,
      color: 'rgba(243,230,201,0.45)',
      align: 'right',
    });

    // chase
    text(c, 'THE HOUSE LEDGER · ALL-TIME', left, 596, {
      size: 7.5,
      color: 'rgba(240,215,140,0.75)',
      track: 1.2,
    });
    text(c, 'TOP PRIZE $640,000', right, 596, {
      size: 7,
      fam: FONT.mono,
      color: 'rgba(243,230,201,0.4)',
      align: 'right',
    });
    const rows = [
      { rank: 1, name: CHASE.topName, cents: CHASE.topCents, you: false },
      { rank: 2, name: 'YOU · THIS ESTATE', cents: score, you: true },
    ];
    if (score > CHASE.topCents) {
      rows.sort((a, b) => b.cents - a.cents);
      rows.forEach((r, i) => (r.rank = i + 1));
    }
    let ry = 610;
    for (const row of rows) {
      if (row.you) {
        c.fillStyle = 'rgba(255,179,71,0.13)';
        c.fillRect(left - 4, ry - 10, cw + 8, 15);
        c.fillStyle = '#ffb347';
        c.fillRect(left - 4, ry - 10, 2, 15);
      }
      text(c, String(row.rank), left + 2, ry, {
        size: 7.5,
        fam: FONT.mono,
        color: row.you ? '#ffcf6b' : 'rgba(243,230,201,0.45)',
      });
      text(c, row.name, left + 16, ry, {
        size: 8,
        weight: row.you ? '700' : '400',
        color: row.you ? COLORS.cream : 'rgba(243,230,201,0.55)',
      });
      text(c, money(row.cents), right, ry, {
        size: 7.5,
        fam: FONT.mono,
        color: row.you ? '#ffcf6b' : 'rgba(243,230,201,0.55)',
        align: 'right',
      });
      ry += 16;
    }
    const gap = CHASE.topCents - score;
    text(
      c,
      gap > 0 ? 'GAP TO #1  ' + money(gap) : 'THE ESTATE RECORD IS YOURS',
      left,
      ry,
      { size: 7.5, fam: FONT.mono, color: gap > 0 ? '#ffb347' : '#5fd0b4' },
    );

    // controls
    c.strokeStyle = 'rgba(201,162,39,0.22)';
    c.beginPath();
    c.moveTo(left, 654);
    c.lineTo(right, 654);
    c.stroke();
    const ctrl = [
      'SPACE  PLUNGER · HOLD FOR SKILL SHOT',
      'Z  /  SLASH   FLIPPERS',
      'N  NUDGE · TILT LOCKS THE BATS',
      '1–6 SELECT · A PAWN · S SELL · H HAMMER · G CLOSE',
    ];
    ctrl.forEach((line, i) => {
      text(c, line, left, 668 + i * 13, {
        size: 7.5,
        fam: FONT.mono,
        color: i === 0 ? 'rgba(255,179,71,0.7)' : 'rgba(243,230,201,0.45)',
      });
    });
  }

  // ---------------------------------------------------------------- attract

  function drawAttract(now) {
    c.save();
    c.fillStyle = 'rgba(5,4,3,0.72)';
    c.fillRect(0, 0, VIEW.w, VIEW.h);
    const w = 620;
    const h = 402;
    const x = (VIEW.w - w) / 2;
    const y = (VIEW.h - h) / 2;
    c.shadowColor = 'rgba(0,0,0,0.8)';
    c.shadowBlur = 30;
    rr(c, x, y, w, h, 10);
    c.fillStyle = 'rgba(15,10,6,0.96)';
    c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(201,162,39,0.8)';
    c.lineWidth = 2;
    c.stroke();
    c.strokeStyle = 'rgba(201,162,39,0.25)';
    c.lineWidth = 1;
    rr(c, x + 10, y + 10, w - 20, h - 20, 6);
    c.stroke();

    text(c, 'COLLATERAL', VIEW.w / 2, y + 78, {
      size: 56,
      fam: FONT.serif,
      weight: '600',
      color: '#f3e6c9',
      align: 'center',
      track: 8,
    });
    text(c, 'A  P A W N S H O P  P I N B A L L  L E D G E R', VIEW.w / 2, y + 102, {
      size: 9,
      color: 'rgba(201,162,39,0.9)',
      align: 'center',
      track: 2,
    });
    c.strokeStyle = 'rgba(201,162,39,0.4)';
    c.beginPath();
    c.moveTo(x + 150, y + 118);
    c.lineTo(x + w - 150, y + 118);
    c.stroke();

    const lines = [
      'Pledge pieces at 60% and redeem them before the window closes.',
      'Sell at 40%, hammer at 45%, or let the Broker take the difference.',
      'Three live prices · 8% interest every 20 s · six sealed lots.',
    ];
    lines.forEach((line, i) => {
      text(c, line, VIEW.w / 2, y + 148 + i * 19, {
        size: 10.5,
        color: 'rgba(243,230,201,0.72)',
        align: 'center',
      });
    });

    text(c, 'SPACE / ENTER', VIEW.w / 2 - 96, y + 232, {
      size: 8,
      color: 'rgba(240,215,140,0.6)',
      align: 'right',
      track: 1,
    });
    text(c, 'hold to set your pledge tier, release to launch', VIEW.w / 2 - 86, y + 232, {
      size: 9,
      color: 'rgba(243,230,201,0.75)',
    });
    text(c, 'Z / SLASH', VIEW.w / 2 - 96, y + 252, {
      size: 8,
      color: 'rgba(240,215,140,0.6)',
      align: 'right',
      track: 1,
    });
    text(c, 'flippers · N nudges · 1–6 selects · A, S, H price it', VIEW.w / 2 - 86, y + 252, {
      size: 9,
      color: 'rgba(243,230,201,0.75)',
    });

    const blink = 0.55 + 0.45 * Math.sin(now / 320);
    c.globalAlpha = blink;
    c.strokeStyle = '#ffb347';
    c.lineWidth = 1.6;
    rr(c, VIEW.w / 2 - 170, y + 284, 340, 40, 5);
    c.stroke();
    text(c, 'PRESS SPACE TO OPEN THE WINDOW', VIEW.w / 2, y + 310, {
      size: 11,
      fam: FONT.mono,
      weight: '700',
      color: '#ffcf6b',
      align: 'center',
      track: 1,
    });
    c.globalAlpha = 1;

    text(c, 'BUILD · deepseek-v4.1-flash-1M', VIEW.w / 2, y + 360, {
      size: 7,
      color: 'rgba(243,230,201,0.35)',
      align: 'center',
      track: 1,
    });
    c.restore();
  }

  return { draw, get baked() { return baked; } };
}
