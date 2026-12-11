// Game state: the skill shot, the live table, the shop and the settlement receipt.
// Everything in the ledger is priced in cents and the score is the ledger's sum.

import { CHASE, ECON, HUD, LOTS, OBJECTS, PHYS, money } from './config.js';
import { createTable } from './table.js';
import { createBall, placeBall, updateFlippers, stepBall, launchBall } from './physics.js';
import * as Eco from './economy.js';

export function createGame(canvas, audio) {
  const table = createTable();
  const ball = createBall(table.plunger.x, table.plunger.y);

  let econ = Eco.createEconomy(performance.now());

  const state = {
    phase: 'attract', // attract | skill | play | receipt
    charge: 0,
    charging: false,
    chargeStart: 0,
    bumpCd: [0, 0, 0],
    caseCd: [0, 0, 0, 0, 0, 0],
    lotCd: 0,
    tilt: 0,
    tiltLockUntil: 0,
    shake: 0,
    nudgeCount: 0,
    stuck: 0,
    returnAt: 0,
    lastSettle: null,
    receipt: null,
    flash: [],
    lamp: 0,
    hits: 0,
    tier: null,
    lastEvent: 'THE WINDOW IS OPEN',
  };

  const input = createInputProxy();

  function createInputProxy() {
    return {
      left: false,
      right: false,
      launchHeld: false,
    };
  }

  const api = {
    table,
    ball,
    state,
    get econ() {
      return econ;
    },
    input,
  };

  function flash(title, sub, tone = 'brass') {
    state.flash.push({ title, sub, at: performance.now(), until: performance.now() + 2100, tone });
    if (state.flash.length > 5) state.flash.shift();
  }

  function reset(now) {
    econ = Eco.createEconomy(now);
    placeBall(ball, table.plunger.x, table.plunger.y);
    table.plunger.charge = 0;
    state.phase = 'attract';
    state.charge = 0;
    state.charging = false;
    state.tilt = 0;
    state.tiltLockUntil = 0;
    state.shake = 0;
    state.stuck = 0;
    state.returnAt = 0;
    state.receipt = null;
    state.lastSettle = null;
    state.flash.length = 0;
    state.tier = null;
    state.lastEvent = 'THE WINDOW IS OPEN';
    for (let i = 0; i < state.bumpCd.length; i++) state.bumpCd[i] = 0;
    for (let i = 0; i < state.caseCd.length; i++) state.caseCd[i] = 0;
    state.lotCd = 0;
  }

  function startSkill(now) {
    econ = Eco.createEconomy(now);
    state.phase = 'skill';
    state.charge = 0;
    state.chargeStart = now;
    state.charging = true;
    state.flash.length = 0;
    state.receipt = null;
    placeBall(ball, table.plunger.x, table.plunger.y);
    flash('SKILL SHOT', 'HOLD TO PICK YOUR PLEDGE · 12 / 24 / 48 THOUSAND');
  }

  function resolveSkill(now) {
    const ratio = Math.max(0, Math.min(1, state.charge / ECON.chargeMs));
    let tier = ECON.skillTiers[0];
    for (const t of ECON.skillTiers) if (ratio >= t.at) tier = t;
    let index = OBJECTS.findIndex((o) => o.face === tier.face);
    if (index < 0) index = 1;
    const obj = Eco.tagObject(econ, index, now, true);
    state.tier = tier;
    state.phase = 'play';
    state.charging = false;
    state.charge = 0;
    if (obj) {
      flash('SKILL SHOT · ' + tier.label, 'PLEDGE TAGGED · ' + obj.name);
      state.lastEvent = 'TAGGED ' + obj.name + ' AT ' + money(obj.face * 100);
    }
    audio.launch();
    launchBall(ball, table, ratio);
    ball.trail.length = 0;
  }

  function houseRelaunch(now) {
    launchBall(ball, table, 0.55);
    ball.trail.length = 0;
    audio.launch();
    state.stuck = 0;
    state.lastEvent = 'HOUSE RELAUNCH';
  }

  function nudge(now, house = false) {
    if (!house && now < state.tiltLockUntil) return;
    const dir = state.nudgeCount % 2 === 0 ? -1 : 1;
    state.nudgeCount += 1;
    ball.vx += dir * PHYS.nudge;
    ball.vy -= 150;
    state.shake = 1;
    audio.nudge();
    if (house) {
      flash('HOUSE SHOVE', 'the floor gives the ball a nudge');
      return;
    }
    state.tilt = Math.min(1.25, state.tilt + 0.2);
    if (state.tilt >= 1) {
      state.tiltLockUntil = now + 2600;
      state.tilt = 0.55;
      state.shake = 1;
      audio.tilt();
      flash('TILT', 'FLIPPERS LOCKED · 2.6 s', 'red');
      state.lastEvent = 'TILT';
    } else {
      state.lastEvent = 'NUDGE · TILT ' + Math.round(state.tilt * 100) + '%';
    }
  }

  function doPawn(now) {
    const index = econ.active;
    if (index < 0) {
      flash('NOTHING IN HAND', 'hit a display case to tag a pledge');
      return;
    }
    const res = Eco.redeem(econ, index, now);
    if (!res.ok) {
      flash('CANNOT REDEEM', res.reason, 'red');
      return;
    }
    audio.cash();
    const obj = econ.objects[index];
    flash('REDEEMED · ' + obj.name, 'NET ' + money(res.net) + ' AFTER ' + res.periods + ' PERIODS');
    state.lastEvent = 'SETTLED ' + obj.name + ' · +' + money(res.net);
  }

  function doSell(now) {
    const index = econ.active;
    const res = Eco.sell(econ, index, now);
    if (!res.ok) {
      flash('CANNOT SELL', res.reason, 'red');
      return;
    }
    audio.cash();
    flash('SOLD · ' + econ.objects[index].name, '+' + money(res.cents) + ' · 40% OF FACE, FINAL');
    state.lastEvent = 'SOLD · +' + money(res.cents);
  }

  function doHammer(now) {
    const index = econ.active;
    const res = Eco.hammer(econ, index, now);
    if (!res.ok) {
      flash('CANNOT HAMMER', res.reason, 'red');
      return;
    }
    audio.cash();
    flash('HAMMERED · ' + econ.objects[index].name, '+' + money(res.cents) + ' · BOOK +' + money(res.book));
    state.lastEvent = 'HAMMER · +' + money(res.cents);
  }

  function buildReceipt(now) {
    const items = Eco.proofItems(econ);
    const total = items.reduce((sum, item) => sum + item.cents, 0);
    const score = Eco.scoreCents(econ);
    const ref = Eco.referencePledge(econ);
    const gap = CHASE.topCents - score;
    const rows = [
      { rank: 1, name: CHASE.topName, cents: CHASE.topCents, you: false },
      { rank: 2, name: 'YOU · THIS ESTATE', cents: score, you: true },
      ...CHASE.others.slice(0, 2).map((o, i) => ({
        rank: 3 + i,
        name: o.name,
        cents: Math.round(score * o.share),
        you: false,
      })),
    ];
    rows.sort((a, b) => b.cents - a.cents);
    rows.forEach((r, i) => (r.rank = i + 1));
    return {
      at: now,
      score,
      items,
      total,
      balanced: total === score,
      ref,
      book: econ.bookCents,
      beat: econ.beatCents,
      forfeits: econ.forfeited.length,
      rows,
      gap,
      lotRung: econ.lotRung,
      objects: econ.objects.map((o) => ({ name: o.name, status: o.status, face: o.face, netCents: o.netCents })),
      ticket: 'C-' + String(7000 + Math.floor(now / 1000) * 7 + econ.feeHits * 3).slice(-4),
    };
  }

  function closeShop(now) {
    if (state.phase !== 'play') return;
    const summary = Eco.settle(econ, now);
    const receipt = buildReceipt(now);
    state.receipt = receipt;
    state.phase = 'receipt';
    state.lastSettle = summary;
    state.lastEvent = 'SHOP CLOSED · ' + money(receipt.score);
    audio.close();
  }

  function handleAction(action, now) {
    if (state.phase === 'receipt') {
      if (action === 'restart') reset(now);
      return;
    }
    if (state.phase === 'attract') {
      if (action === 'launch') {
        audio.unlock();
        startSkill(now);
      }
      return;
    }
    if (action === 'hud-click') {
      const p = input.pointer;
      const row = Math.floor((p.y - HUD.rowsY) / HUD.rowH);
      if (p.y >= HUD.rowsY && p.y < HUD.rowsY + HUD.rowH * HUD.rows && row >= 0 && row < 6) {
        const obj = econ.objects[row];
        if (obj.status === 'live') {
          Eco.selectObject(econ, row);
          audio.select();
        } else {
          flash('CASE ' + (row + 1), 'hit its medallion on the table to take the pledge');
        }
      }
      return;
    }
    if (state.phase === 'skill') {
      if (action === 'launch') return; // the hold is already charging; release fires it
    }
    if (state.phase !== 'play') return;

    switch (action) {
      case 'launch':
        if (ball.held) houseRelaunch(now);
        break;
      case 'nudge':
        nudge(now);
        break;
      case 'pawn':
        doPawn(now);
        break;
      case 'sell':
        doSell(now);
        break;
      case 'hammer':
        doHammer(now);
        break;
      case 'close':
        closeShop(now);
        break;
      case 'select0':
      case 'select1':
      case 'select2':
      case 'select3':
      case 'select4':
      case 'select5': {
        const index = Number(action.slice(-1));
        const obj = econ.objects[index];
        if (obj.status === 'live') {
          Eco.selectObject(econ, index);
          audio.select();
          state.lastEvent = 'SELECTED ' + obj.name;
        } else {
          flash('CASE ' + (index + 1) + ' IS EMPTY', 'its medallion still has to be hit');
        }
        break;
      }
      default:
        break;
    }
  }

  const hooks = {
    onBumper(b, i) {
      const now = performance.now();
      if (now - state.bumpCd[i] < 160) return;
      state.bumpCd[i] = now;
      Eco.addFee(econ, 25000, 'APPRAISE');
      state.hits += 1;
      audio.bumper();
      flash('APPRAISAL FEE', '+$250.00 · ' + b.name);
      state.lastEvent = 'APPRAISE +$250.00';
    },
    onSling() {
      audio.sling();
    },
    onCase(c) {
      const now = performance.now();
      if (now - state.caseCd[c.index] < 320) return;
      state.caseCd[c.index] = now;
      const obj = econ.objects[c.index];
      if (obj.status === 'idle') {
        Eco.tagObject(econ, c.index, now, false);
        audio.case();
        flash('PLEDGE TAGGED · ' + obj.name, 'FACE ' + money(obj.face * 100) + ' · 60% ADVANCE');
        state.lastEvent = 'TAGGED ' + obj.name;
      } else {
        Eco.addFee(econ, 20000, 'CASE TAG');
        state.hits += 1;
        audio.case();
        flash('CASE TAG · ' + obj.name, '+$200.00 APPRAISAL');
        state.lastEvent = 'CASE TAG +$200.00';
      }
    },
    onLot() {
      const now = performance.now();
      if (now - state.lotCd < 480) return;
      state.lotCd = now;
      const award = Eco.lotHit(econ);
      if (!award) {
        flash('LOT DRAW', 'all six lots are already on the ledger');
        return;
      }
      if (econ.lotRung === LOTS.length) {
        audio.grand();
        flash('GRAND SETTLEMENT', '+' + money(award.cents) + ' · SEALED LOT SIX');
        state.lastEvent = 'GRAND SETTLEMENT +' + money(award.cents);
      } else {
        audio.lot();
        flash(award.label, '+' + money(award.cents) + ' · RUNG ' + econ.lotRung + ' OF 6');
        state.lastEvent = award.label + ' +' + money(award.cents);
      }
    },
    onRamp(ramp) {
      Eco.addFee(econ, ramp.award * 100, ramp.name);
      state.hits += 1;
      audio.ramp();
      flash(ramp.name, '+' + money(ramp.award * 100) + ' CARRIED OVERHEAD');
      state.lastEvent = ramp.name + ' +' + money(ramp.award * 100);
    },
    onDrain() {
      audio.drain();
      flash('BALL LOST', 'the shop sends another to the lane');
      state.returnAt = performance.now() + 1100;
      ball.held = true;
      ball.inPlay = false;
      ball.ramp = null;
      ball.x = table.plunger.x;
      ball.y = table.plunger.y;
      ball.vx = 0;
      ball.vy = 0;
      ball.trail.length = 0;
    },
  };

  function update(dt, pointer) {
    const now = performance.now();
    input.pointer = pointer;
    input.left = pointer.left;
    input.right = pointer.right;
    input.launchHeld = pointer.launchHeld;

    const actions = pointer.actions || [];
    for (const action of actions) handleAction(action, now);

    state.lamp = now / 1000;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3.4);

    if (state.phase === 'attract') {
      table.plunger.charge = 0;
      return;
    }

    if (state.phase === 'skill') {
      state.charge = Math.min(ECON.chargeMs, state.charge + dt * 1000);
      table.plunger.charge = state.charge / ECON.chargeMs;
      if (!pointer.launchHeld || state.charge >= ECON.chargeMs) {
        resolveSkill(now);
      }
      return;
    }

    if (state.phase === 'receipt') return;

    table.plunger.charge = 0;

    if (ball.held) {
      if (now > state.returnAt) houseRelaunch(now);
      else {
        ball.x = table.plunger.x;
        ball.y = table.plunger.y - 6;
      }
    } else {
      const locked = now < state.tiltLockUntil;
      const left = pointer.left && !locked;
      const right = pointer.right && !locked;
      const sub = PHYS.step;
      const steps = PHYS.substeps;
      for (let i = 0; i < steps; i++) {
        updateFlippers(table, sub, left, right);
        stepBall(ball, table, sub, hooks);
      }
      const speed = Math.hypot(ball.vx, ball.vy);
      if (speed < 22 && !ball.ramp) state.stuck += dt;
      else state.stuck = 0;
      if (state.stuck > 3.2) {
        state.stuck = 0;
        nudge(now, true);
      }
      ball.trail.push({ x: ball.x, y: ball.y, ramp: !!ball.ramp });
      if (ball.trail.length > 10) ball.trail.shift();
    }

    state.tilt = Math.max(0, state.tilt - dt * 0.075);
  }

  function snapshot() {
    const now = performance.now();
    return {
      phase: state.phase,
      scoreCents: Eco.scoreCents(econ),
      score: Eco.scoreCents(econ) / 100,
      ball: {
        x: ball.x,
        y: ball.y,
        speed: Math.hypot(ball.vx, ball.vy),
        inPlay: ball.inPlay,
        held: ball.held,
        ramp: !!ball.ramp,
      },
      active: econ.active,
      lotRung: econ.lotRung,
      charge: state.charge / ECON.chargeMs,
      tilt: state.tilt,
      objects: econ.objects.map((o) => ({
        name: o.name,
        status: o.status,
        face: o.face,
        payoff: o.status === 'live' ? Eco.payoffCents(o, now) : null,
        periods: o.status === 'live' ? Eco.periodsAt(o, now) : null,
        net: o.status === 'live' ? Eco.netCents(o, now) : o.netCents,
        tagAgeMs: o.status === 'live' ? now - o.tagAt : null,
      })),
      receipt: state.receipt
        ? {
            scoreCents: state.receipt.score,
            totalCents: state.receipt.total,
            balanced: state.receipt.balanced,
            items: state.receipt.items.length,
            ref: state.receipt.ref,
            rows: state.receipt.rows,
            gap: state.receipt.gap,
          }
        : null,
      events: state.flash.slice(-2),
      lastEvent: state.lastEvent,
    };
  }

  reset(performance.now());

  return {
    api,
    table,
    ball,
    state,
    update,
    snapshot,
    reset: () => reset(performance.now()),
    get econ() {
      return econ;
    },
  };
}
