// Ball and flipper physics. A substepped circle against line segments and posts, with
// two flippers that carry real angular speed into the ball and wire ramps that carry
// the ball over the table before dropping it back into play.

import { FIELD, PHYS } from './config.js';
import { flipperTip } from './table.js';

export function createBall(x, y) {
  return { x, y, vx: 0, vy: 0, r: PHYS.ballR, inPlay: false, held: true, trail: [], ramp: null, spin: 0 };
}

export function placeBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.vx = 0;
  ball.vy = 0;
  ball.inPlay = false;
  ball.held = true;
  ball.trail.length = 0;
  ball.ramp = null;
}

export function updateFlippers(table, dt, leftHeld, rightHeld) {
  for (const f of table.flippers) {
    const held = f.side === 'left' ? leftHeld : rightHeld;
    f.target = held ? f.active : f.rest;
    const diff = f.target - f.angle;
    const step = PHYS.flipperSpeed * dt;
    if (Math.abs(diff) <= step) {
      f.angle = f.target;
      f.omega = diff / Math.max(dt, 1e-4);
    } else {
      f.angle += Math.sign(diff) * step;
      f.omega = Math.sign(diff) * PHYS.flipperSpeed;
    }
    if (Math.abs(f.omega) < 0.6) f.omega = 0;
  }
}

function closestOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return { x: x1 + t * dx, y: y1 + t * dy, t };
}

function bounceCircle(ball, cx, cy, radius, bounce, kick, pointVx = 0, pointVy = 0) {
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  const dist = Math.hypot(dx, dy);
  const min = ball.r + radius;
  if (dist >= min || dist <= 1e-6) return null;
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = cx + nx * (min + 0.02);
  ball.y = cy + ny * (min + 0.02);
  const relx = ball.vx - pointVx;
  const rely = ball.vy - pointVy;
  const vn = relx * nx + rely * ny;
  if (vn < 0) {
    const j = -(1 + bounce) * vn;
    ball.vx = relx + j * nx + pointVx;
    ball.vy = rely + j * ny + pointVy;
  }
  if (kick > 0) {
    const out = ball.vx * nx + ball.vy * ny;
    if (out < kick) {
      ball.vx += (kick - out) * nx;
      ball.vy += (kick - out) * ny;
    }
  }
  return { nx, ny, vn };
}

function bounceSegment(ball, x1, y1, x2, y2, bounce) {
  const c = closestOnSegment(ball.x, ball.y, x1, y1, x2, y2);
  let dx = ball.x - c.x;
  let dy = ball.y - c.y;
  let dist = Math.hypot(dx, dy);
  if (dist >= ball.r) return null;
  let nx;
  let ny;
  if (dist < 1e-5) {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    nx = -(y2 - y1) / len;
    ny = (x2 - x1) / len;
    if ((ball.vx - (x2 - x1)) * nx + (ball.vy - (y2 - y1)) * ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    dist = 0.001;
  } else {
    nx = dx / dist;
    ny = dy / dist;
  }
  ball.x = c.x + nx * (ball.r + 0.02);
  ball.y = c.y + ny * (ball.r + 0.02);
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    const j = -(1 + bounce) * vn;
    ball.vx += j * nx;
    ball.vy += j * ny;
    // a little tangential loss, so rails do not feel frictionless
    ball.vx *= 0.996;
    ball.vy *= 0.996;
  }
  return { nx, ny, vn };
}

function rampPoint(path, distance) {
  let left = distance;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= len) {
      const t = len > 0 ? left / len : 0;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        angle: Math.atan2(b.y - a.y, b.x - a.x),
        index: i,
      };
    }
    left -= len;
  }
  const last = path[path.length - 1];
  const prev = path[path.length - 2];
  return {
    x: last.x,
    y: last.y,
    angle: Math.atan2(last.y - prev.y, last.x - prev.x),
    index: path.length,
  };
}

function rampLength(path) {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  return total;
}

function catchRamp(ball, table) {
  for (const ramp of table.ramps) {
    const e = ramp.entrance;
    if (Math.hypot(ball.x - e.x, ball.y - e.y) < e.r + 4) {
      ball.ramp = { ramp, dist: 0, total: rampLength(ramp.path) };
      ball.held = false;
      return true;
    }
  }
  return false;
}

export function stepBall(ball, table, dt, hooks) {
  if (!ball.inPlay || ball.held) return;

  if (ball.ramp) {
    const r = ball.ramp;
    r.dist += 1120 * dt;
    const p = rampPoint(r.ramp.path, Math.min(r.dist, r.total));
    ball.x = p.x;
    ball.y = p.y;
    ball.vx = Math.cos(p.angle) * 1120;
    ball.vy = Math.sin(p.angle) * 1120;
    ball.spin += dt * 18;
    if (r.dist >= r.total) {
      const done = r.ramp;
      ball.ramp = null;
      ball.x = done.exit.x;
      ball.y = done.exit.y;
      ball.vx = done.exit.vx;
      ball.vy = done.exit.vy;
      hooks.onRamp(done);
    }
    return;
  }

  ball.vy += PHYS.gravity * dt;
  const drag = Math.pow(0.9992, dt * 240);
  ball.vx *= drag;
  ball.vy *= drag;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // flippers first, so a bat can move the ball before a wall answers
  for (const f of table.flippers) {
    const tip = flipperTip(f);
    const c = closestOnSegment(ball.x, ball.y, f.pivot.x, f.pivot.y, tip.x, tip.y);
    const d = Math.hypot(ball.x - c.x, ball.y - c.y);
    if (d < ball.r + PHYS.flipperRadius) {
      const relx = c.x - f.pivot.x;
      const rely = c.y - f.pivot.y;
      const pvx = -f.omega * rely;
      const pvy = f.omega * relx;
      const hit = bounceCircle(ball, c.x, c.y, PHYS.flipperRadius, PHYS.flipperBounce, 0, pvx, pvy);
      if (hit && Math.abs(f.omega) > 2) {
        const lever = 0.45 + 0.55 * c.t;
        const snap = Math.min(1080, Math.abs(f.omega) * 78) * lever;
        const dir = f.omega > 0 ? 1 : -1;
        // push along the flipper's direction of travel, mostly upward
        const sx = -rely * dir;
        const sy = relx * dir;
        const sl = Math.hypot(sx, sy) || 1;
        ball.vx += (sx / sl) * snap * 0.7 + hit.nx * snap * 0.35;
        ball.vy += (sy / sl) * snap * 0.7 + hit.ny * snap * 0.35;
      }
    }
  }

  if (catchRamp(ball, table)) return;

  for (const w of table.walls) bounceSegment(ball, w.x1, w.y1, w.x2, w.y2, w.bounce);

  for (let i = 0; i < table.bumpers.length; i++) {
    const b = table.bumpers[i];
    const hit = bounceCircle(ball, b.x, b.y, b.r, PHYS.bumperBounce, PHYS.flywheelKick);
    if (hit && hooks.onBumper) hooks.onBumper(b, i);
  }

  for (let i = 0; i < table.slings.length; i++) {
    const s = table.slings[i];
    const hit = bounceCircle(ball, s.x, s.y, s.r, 0.66, 640);
    if (hit && hooks.onSling) hooks.onSling(s, i);
  }

  for (const c of table.cases) {
    const hit = bounceCircle(ball, c.x, c.y, c.r, 0.52, 0);
    if (hit && hooks.onCase) hooks.onCase(c);
  }

  const lot = table.lot;
  const lotHit = bounceCircle(ball, lot.x, lot.y, lot.r, 0.6, 330);
  if (lotHit && hooks.onLot) hooks.onLot(lot);

  // keep the ball inside the cabinet's outer frame even at silly speeds
  if (ball.x < ball.r + 2) {
    ball.x = ball.r + 2;
    ball.vx = Math.abs(ball.vx) * 0.5;
  }
  if (ball.x > FIELD.w - ball.r - 2) {
    ball.x = FIELD.w - ball.r - 2;
    ball.vx = -Math.abs(ball.vx) * 0.5;
  }
  if (ball.y < ball.r + 2) {
    ball.y = ball.r + 2;
    ball.vy = Math.abs(ball.vy) * 0.5;
  }

  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > PHYS.maxSpeed) {
    ball.vx = (ball.vx / speed) * PHYS.maxSpeed;
    ball.vy = (ball.vy / speed) * PHYS.maxSpeed;
  }
  ball.spin += (ball.vx * dt) / 40;

  if (ball.y > PHYS.drainY) {
    ball.inPlay = false;
    ball.held = false;
    if (hooks.onDrain) hooks.onDrain();
  }
}

export function launchBall(ball, table, charge) {
  ball.held = false;
  ball.inPlay = true;
  ball.ramp = null;
  ball.x = table.plunger.laneX;
  ball.y = table.plunger.y;
  ball.vx = 0;
  ball.vy = -(1500 + 320 * charge);
}
