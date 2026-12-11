// The shop's seven systems, all priced in cents:
//   1. three live prices on every piece (PAWN 60% redeemable, SELL 40% final, HAMMER +5%)
//   2. 8% interest each 20 s on a tagged pledge
//   3. the Broker's book, grown by forfeits (and 40% of every hammer lot)
//   4. six sealed lots, the last the GRAND SETTLEMENT
//   5. a 49 s redemption window in four discount steps
//   6. a three-tier starting-collateral skill shot
//   7. nudge and tilt (the table owns those; the ledger records what they cost)
// The score is the sum of the proof ledger, to the cent.

import { ECON, LOTS, OBJECTS, money } from './config.js';

const centsOf = (face) => Math.round(face * 100);

export function createEconomy(startedAt) {
  return {
    objects: OBJECTS.map((o, index) => ({
      index,
      name: o.name,
      face: o.face,
      tint: o.tint,
      glyph: o.glyph,
      status: 'idle',
      tagAt: 0,
      netCents: 0,
      resolvedAt: 0,
    })),
    ledger: [],
    feesCents: 0,
    feeHits: 0,
    lotRung: 0,
    bookCents: ECON.brokerStartCents,
    active: -1,
    startingIndex: -1,
    skillFace: 0,
    startedAt,
    settled: false,
    beatCents: 0,
    forfeited: [],
  };
}

export const faceCents = (obj) => centsOf(obj.face);
export const advanceCents = (obj) => Math.round(centsOf(obj.face) * ECON.advanceRate);
export const sellCents = (obj) => Math.round(centsOf(obj.face) * ECON.sellRate);
export const hammerCents = (obj) => Math.round(centsOf(obj.face) * ECON.hammerRate);

export function periodsAt(obj, now) {
  if (obj.status !== 'live' || !obj.tagAt) return 0;
  return Math.max(0, Math.floor((now - obj.tagAt) / ECON.periodMs));
}

/** The full cost to redeem now: the advance compounded once for each whole 20 s period. */
export function accruedCents(obj, now) {
  const periods = periodsAt(obj, now);
  return Math.round(advanceCents(obj) * Math.pow(1 + ECON.interestRate, periods));
}

/** Where the 49 s window stands: step 1..4 while open, step 4 once it has closed. */
export function windowAt(obj, now) {
  if (obj.status !== 'live' || !obj.tagAt) {
    return { open: false, step: 3, discount: 0, remainingMs: 0, elapsedMs: 0, stepRemainingMs: 0 };
  }
  const elapsed = Math.max(0, now - obj.tagAt);
  const open = elapsed < ECON.windowMs;
  const step = open ? Math.min(3, Math.floor(elapsed / ECON.windowStepMs)) : 3;
  return {
    open,
    step,
    discount: ECON.windowDiscounts[step],
    remainingMs: Math.max(0, ECON.windowMs - elapsed),
    elapsedMs: elapsed,
    stepRemainingMs: open ? ECON.windowStepMs - (elapsed % ECON.windowStepMs) : 0,
  };
}

export function payoffCents(obj, now) {
  const gross = accruedCents(obj, now);
  const w = windowAt(obj, now);
  return Math.round(gross * (1 - w.discount));
}

export function netCents(obj, now) {
  return faceCents(obj) - payoffCents(obj, now);
}

export function tagObject(econ, index, now, starting = false) {
  const obj = econ.objects[index];
  if (!obj) return null;
  if (obj.status === 'idle') {
    obj.status = 'live';
    obj.tagAt = now;
    if (starting || econ.active < 0) econ.active = index;
    if (starting) {
      econ.startingIndex = index;
      econ.skillFace = obj.face;
    }
    return obj;
  }
  if (obj.status === 'live') econ.active = index;
  return obj.status === 'live' ? obj : null;
}

export function selectObject(econ, index) {
  const obj = econ.objects[index];
  if (obj && obj.status === 'live') {
    econ.active = index;
    return true;
  }
  return false;
}

export function nextLive(econ, from = -1) {
  for (let step = 1; step <= econ.objects.length; step++) {
    const i = (from + step + econ.objects.length) % econ.objects.length;
    if (econ.objects[i].status === 'live') return i;
  }
  return -1;
}

export function redeem(econ, index, now) {
  const obj = econ.objects[index];
  if (!obj || obj.status !== 'live') return { ok: false, reason: 'NO LIVE PLEDGE' };
  const pay = payoffCents(obj, now);
  const net = faceCents(obj) - pay;
  if (net <= 0) return { ok: false, reason: 'UNDERWATER — SELL OR HAMMER' };
  obj.status = 'redeemed';
  obj.netCents = net;
  obj.resolvedAt = now;
  econ.ledger.push({
    kind: 'settlement',
    label: 'SETTLEMENT · ' + obj.name,
    cents: net,
    note: 'face ' + money(faceCents(obj)) + ' − payoff ' + money(pay),
    index,
    periods: periodsAt(obj, now),
    payoff: pay,
    face: faceCents(obj),
    advance: advanceCents(obj),
  });
  econ.active = nextLive(econ, index);
  return { ok: true, net, pay, periods: periodsAt(obj, now) };
}

export function sell(econ, index, now) {
  const obj = econ.objects[index];
  if (!obj || obj.status !== 'live') return { ok: false, reason: 'NO LIVE PLEDGE' };
  const cents = sellCents(obj);
  obj.status = 'sold';
  obj.netCents = cents;
  obj.resolvedAt = now;
  econ.ledger.push({ kind: 'sale', label: 'SELL · ' + obj.name, cents, note: '40% of face, final', index });
  econ.active = nextLive(econ, index);
  return { ok: true, cents };
}

export function hammer(econ, index, now) {
  const obj = econ.objects[index];
  if (!obj || obj.status !== 'live') return { ok: false, reason: 'NO LIVE PLEDGE' };
  const cents = hammerCents(obj);
  const book = Math.round(faceCents(obj) * ECON.hammerBookRate);
  obj.status = 'hammered';
  obj.netCents = cents;
  obj.resolvedAt = now;
  econ.bookCents += book;
  econ.ledger.push({ kind: 'sale', label: 'HAMMER · ' + obj.name, cents, note: '45% of face, auction final', index });
  econ.active = nextLive(econ, index);
  return { ok: true, cents, book };
}

export function addFee(econ, cents, label) {
  econ.feesCents += cents;
  econ.feeHits += 1;
  econ.lastFee = { label, cents };
  return econ.feesCents;
}

export function lotHit(econ) {
  if (econ.lotRung >= LOTS.length) return null;
  const award = LOTS[econ.lotRung];
  econ.lotRung += 1;
  econ.ledger.push({
    kind: 'lot',
    label: award.label,
    cents: award.cents,
    rung: econ.lotRung,
    note: econ.lotRung === LOTS.length ? 'GRAND SETTLEMENT sealed' : 'sealed lot opened',
  });
  return award;
}

export function scoreCents(econ) {
  let total = econ.feesCents;
  for (const entry of econ.ledger) total += entry.cents;
  return total;
}

/** Order the proof exactly as the receipt prints it: settlements, lots, fees, then the beat. */
export function proofItems(econ) {
  const items = [];
  for (const entry of econ.ledger) {
    if (entry.kind === 'settlement' || entry.kind === 'sale') {
      items.push({ label: entry.label, cents: entry.cents, note: entry.note, kind: entry.kind });
    }
  }
  for (const entry of econ.ledger) {
    if (entry.kind === 'lot') items.push({ label: entry.label, cents: entry.cents, note: entry.note, kind: 'lot' });
  }
  if (econ.feesCents > 0) {
    items.push({
      label: 'APPRAISAL FEES · ' + econ.feeHits + ' counter hits',
      cents: econ.feesCents,
      note: 'bumpers, ramps and case tags',
      kind: 'fees',
    });
  }
  for (const entry of econ.ledger) {
    if (entry.kind === 'beat') items.push({ label: entry.label, cents: entry.cents, note: entry.note, kind: 'beat' });
  }
  return items;
}

/** Close the shop: live pledges forfeit into the Broker's book, then the house settles up. */
export function settle(econ, now) {
  if (econ.settled) return null;
  econ.settled = true;
  for (const obj of econ.objects) {
    if (obj.status === 'live') {
      obj.status = 'forfeited';
      obj.resolvedAt = now;
      econ.bookCents += faceCents(obj);
      econ.forfeited.push(obj);
    }
  }
  const before = scoreCents(econ);
  let beat = 0;
  if (before > econ.bookCents) {
    beat = Math.round(econ.bookCents * ECON.beatRate);
    if (beat > 0) {
      econ.beatCents = beat;
      econ.ledger.push({
        kind: 'beat',
        label: 'BROKER BEAT · 10% OF BOOK',
        cents: beat,
        note: 'score passed the book ' + money(econ.bookCents),
      });
    }
  }
  return { score: scoreCents(econ), book: econ.bookCents, beat, before };
}

/** The 24,000 reference worked from the constants, for the receipt's pledge-math block. */
export function referencePledge(econ) {
  const start = econ.objects.find((o) => o.status === 'redeemed' && o.face === 24000);
  if (start) {
    const entry = econ.ledger.find((e) => e.kind === 'settlement' && e.index === start.index);
    if (entry) {
      return {
        name: start.name,
        face: entry.face,
        advance: entry.advance,
        periods: entry.periods,
        cost: entry.payoff,
        net: entry.cents,
        real: true,
      };
    }
  }
  const face = 24000;
  const advance = Math.round(face * 100 * ECON.advanceRate);
  const cost = Math.round(advance * Math.pow(1 + ECON.interestRate, 3));
  return {
    name: 'VELVET TENOR',
    face: face * 100,
    advance,
    periods: 3,
    cost,
    net: face * 100 - cost,
    real: false,
  };
}
