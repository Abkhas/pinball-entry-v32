// The settlement receipt: the proof screen. One paper sheet, a very large number,
// every line of the ledger, the reference pledge worked from the constants, and the
// house ledger with our estate sitting second. Nothing here is staged: the game
// fills it from the same cents the table has been counting all along.

import { CHASE, FONT, money } from './config.js';
import { rr, text } from './draw.js';

export function drawReceipt(c, game) {
  const r = game.state.receipt;
  if (!r) return;
  const W = 1280;
  const H = 720;

  c.save();
  c.fillStyle = 'rgba(4,3,2,0.88)';
  c.fillRect(0, 0, W, H);

  // paper
  const px = 96;
  const py = 18;
  const pw = 1088;
  const ph = 684;
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.8)';
  c.shadowBlur = 36;
  c.shadowOffsetY = 12;
  rr(c, px, py, pw, ph, 4);
  c.fillStyle = '#efe2c6';
  c.fill();
  c.restore();

  const paper = c.createLinearGradient(px, py, px + pw, py + ph);
  paper.addColorStop(0, 'rgba(255,250,236,0.55)');
  paper.addColorStop(0.5, 'rgba(255,250,236,0)');
  paper.addColorStop(1, 'rgba(120,92,50,0.18)');
  rr(c, px, py, pw, ph, 4);
  c.fillStyle = paper;
  c.fill();

  // printed rules and a light guilloche
  c.save();
  rr(c, px, py, pw, ph, 4);
  c.clip();
  c.strokeStyle = 'rgba(80,55,20,0.07)';
  c.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    c.beginPath();
    c.ellipse(px + pw / 2, py + ph / 2, 160 + i * 22, 70 + i * 12, 0.3, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();

  c.strokeStyle = 'rgba(60,40,14,0.5)';
  c.lineWidth = 1;
  rr(c, px + 10, py + 10, pw - 20, ph - 20, 2);
  c.stroke();
  c.strokeStyle = 'rgba(60,40,14,0.28)';
  rr(c, px + 15, py + 15, pw - 30, ph - 30, 2);
  c.stroke();

  const left = px + 38;
  const right = px + pw - 38;

  // header
  text(c, 'COLLATERAL', left, py + 40, {
    size: 13,
    fam: FONT.serif,
    weight: '700',
    color: '#2a1b0c',
    track: 5,
  });
  text(c, 'PAWN & LOAN · EST. 1948 · TABLE 01', left, py + 54, {
    size: 7,
    color: 'rgba(42,27,12,0.62)',
    track: 1.6,
  });
  text(c, 'SETTLEMENT RECEIPT', left, py + 80, {
    size: 21,
    fam: FONT.serif,
    weight: '700',
    color: '#1b1107',
    track: 2,
  });
  text(c, 'NO REFUNDS AFTER THE WINDOW', left + 1, py + 92, {
    size: 6.5,
    color: 'rgba(42,27,12,0.5)',
    track: 1.2,
  });

  text(c, 'TICKET  ' + r.ticket, right, py + 36, {
    size: 9,
    fam: FONT.mono,
    color: '#3a2811',
    align: 'right',
  });
  text(c, 'CLOSED  ' + new Date().toLocaleTimeString('en-US', { hour12: false }), right, py + 50, {
    size: 8,
    fam: FONT.mono,
    color: 'rgba(42,27,12,0.6)',
    align: 'right',
  });
  text(c, 'FINAL · SIX SYSTEMS CLOSED', right, py + 64, {
    size: 7.5,
    fam: FONT.mono,
    color: 'rgba(42,27,12,0.6)',
    align: 'right',
  });

  // big number band
  const bandY = py + 100;
  c.fillStyle = '#1b1107';
  c.fillRect(left - 8, bandY, right - left + 16, 84);
  c.strokeStyle = 'rgba(201,162,39,0.6)';
  c.lineWidth = 1;
  c.strokeRect(left - 8, bandY, right - left + 16, 84);
  text(c, 'GAME SCORE · SETTLEMENT VALUE', left + 8, bandY + 18, {
    size: 7.5,
    color: 'rgba(240,215,140,0.8)',
    track: 2,
  });
  text(c, money(r.score), left + 6, bandY + 64, {
    size: 54,
    fam: FONT.mono,
    weight: '700',
    color: '#ffcf6b',
  });
  text(c, 'EVERY LINE BELOW SUMS TO THIS NUMBER', right - 10, bandY + 60, {
    size: 7,
    color: 'rgba(243,230,201,0.5)',
    align: 'right',
    track: 0.5,
  });
  const settled = r.objects.filter((o) => o.status === 'redeemed').length;
  const forfeit = r.objects.filter((o) => o.status === 'forfeited').length;
  const sold = r.objects.filter((o) => o.status === 'sold' || o.status === 'hammered').length;
  text(c, 'PLEDGES  ' + settled + ' SETTLED · ' + sold + ' SOLD · ' + forfeit + ' FORFEIT', right - 10, bandY + 76, {
    size: 7,
    fam: FONT.mono,
    color: 'rgba(243,230,201,0.4)',
    align: 'right',
  });

  // ------------------------------------------------------------- proof column
  const colY = bandY + 104;
  text(c, 'THE PROOF · EVERY LINE', left, colY, {
    size: 8.5,
    color: '#2a1b0c',
    weight: '700',
    track: 2,
  });
  text(c, 'ITEM', left, colY + 13, { size: 6, color: 'rgba(42,27,12,0.45)', track: 1 });
  text(c, 'AMOUNT', left + 452, colY + 13, {
    size: 6,
    color: 'rgba(42,27,12,0.45)',
    align: 'right',
    track: 1,
  });
  c.strokeStyle = 'rgba(60,40,14,0.4)';
  c.beginPath();
  c.moveTo(left, colY + 17);
  c.lineTo(left + 452, colY + 17);
  c.stroke();

  const items = r.items;
  const avail = 318;
  const rowH = Math.min(26, avail / Math.max(1, items.length));
  let y = colY + 31;
  const amountX = left + 452;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (i % 2 === 0) {
      c.fillStyle = 'rgba(60,40,14,0.045)';
      c.fillRect(left - 4, y - 10, 460, rowH - 1);
    }
    text(c, String(i + 1).padStart(2, '0'), left, y, {
      size: 7,
      fam: FONT.mono,
      color: 'rgba(42,27,12,0.45)',
    });
    const label = item.label.length > 46 ? item.label.slice(0, 45) + '…' : item.label;
    text(c, label, left + 18, y, {
      size: 9,
      fam: FONT.mono,
      weight: item.kind === 'beat' || item.kind === 'lot' ? '700' : '400',
      color: item.kind === 'beat' ? '#0f5546' : '#241708',
    });
    text(c, money(item.cents), amountX, y, {
      size: 9.5,
      fam: FONT.mono,
      weight: '700',
      color: '#241708',
      align: 'right',
    });
    y += rowH;
  }

  const sumY = y + 8;
  c.strokeStyle = 'rgba(60,40,14,0.55)';
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(left, sumY);
  c.lineTo(amountX, sumY);
  c.stroke();
  text(c, 'SUM OF PROOF', left, sumY + 17, {
    size: 9,
    fam: FONT.mono,
    weight: '700',
    color: '#241708',
  });
  text(c, money(r.total), amountX, sumY + 17, {
    size: 10,
    fam: FONT.mono,
    weight: '700',
    color: '#241708',
    align: 'right',
  });
  text(c, 'GAME SCORE', left, sumY + 31, {
    size: 9,
    fam: FONT.mono,
    weight: '700',
    color: '#241708',
  });
  text(c, money(r.score), amountX, sumY + 31, {
    size: 10,
    fam: FONT.mono,
    weight: '700',
    color: '#241708',
    align: 'right',
  });
  const balanced = r.total === r.score && r.balanced;
  c.beginPath();
  c.arc(left + 4, sumY + 43, 5, 0, Math.PI * 2);
  c.fillStyle = balanced ? '#0f5546' : '#8a2b22';
  c.fill();
  text(c, balanced ? 'BALANCED TO THE CENT' : 'OUT OF BALANCE', left + 14, sumY + 46, {
    size: 7.5,
    fam: FONT.mono,
    weight: '700',
    color: balanced ? '#0f5546' : '#8a2b22',
    track: 1,
  });

  // ------------------------------------------------------------- right column
  const rx = px + 536;
  const rw = right - rx;
  let ry = colY - 4;

  // pledge math
  c.fillStyle = 'rgba(60,40,14,0.07)';
  rr(c, rx - 10, ry - 6, rw + 10, 152, 3);
  c.fill();
  c.strokeStyle = 'rgba(60,40,14,0.3)';
  c.lineWidth = 1;
  c.stroke();
  text(c, r.ref.real ? 'PLEDGE MATH · YOUR VELVET TENOR' : 'PLEDGE MATH · THE REFERENCE PLEDGE', rx, ry + 10, {
    size: 7.5,
    fam: FONT.mono,
    weight: '700',
    color: '#2a1b0c',
    track: 0.6,
  });
  text(c, 'WORKED FROM THE GAME’S OWN CONSTANTS', rx, ry + 20, {
    size: 6,
    color: 'rgba(42,27,12,0.5)',
    track: 0.8,
  });
  const mlines = [
    ['FACE VALUE', money(r.ref.face)],
    ['ADVANCE · 60% OF FACE', money(r.ref.advance)],
    ['INTEREST · 8% EACH 20 s', r.ref.periods + ' PERIODS'],
    ['COST · ' + (r.ref.advance / 100).toLocaleString('en-US') + ' × 1.08^' + r.ref.periods, money(r.ref.cost)],
    ['NET · ' + (r.ref.face / 100).toLocaleString('en-US') + ' − ' + (r.ref.cost / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), money(r.ref.net)],
  ];
  let my = ry + 38;
  for (const [label, value] of mlines) {
    text(c, label, rx, my, {
      size: 8,
      fam: FONT.mono,
      color: 'rgba(42,27,12,0.62)',
    });
    text(c, value, right - 8, my, {
      size: 9,
      fam: FONT.mono,
      weight: '700',
      color: '#241708',
      align: 'right',
    });
    my += 21;
  }
  c.strokeStyle = 'rgba(60,40,14,0.3)';
  c.beginPath();
  c.moveTo(rx, my - 12);
  c.lineTo(right - 8, my - 12);
  c.stroke();
  text(c, 'A REDEEM AFTER THREE PERIODS IS WORTH 5,860.15', rx, my + 2, {
    size: 6.5,
    fam: FONT.mono,
    color: 'rgba(42,27,12,0.55)',
  });

  // chase table
  const chaseY = my + 32;
  text(c, 'THE HOUSE LEDGER · ALL-TIME', rx, chaseY, {
    size: 8.5,
    fam: FONT.mono,
    weight: '700',
    color: '#2a1b0c',
    track: 1,
  });
  text(c, 'TOP PRIZE ' + money(CHASE.topCents), right - 8, chaseY, {
    size: 7,
    fam: FONT.mono,
    color: 'rgba(42,27,12,0.55)',
    align: 'right',
  });
  c.strokeStyle = 'rgba(60,40,14,0.4)';
  c.beginPath();
  c.moveTo(rx, chaseY + 6);
  c.lineTo(right - 8, chaseY + 6);
  c.stroke();
  let cy = chaseY + 22;
  for (const row of r.rows) {
    if (row.you) {
      c.fillStyle = 'rgba(201,162,39,0.24)';
      c.fillRect(rx - 8, cy - 11, rw + 8, 17);
      c.fillStyle = '#a37c12';
      c.fillRect(rx - 8, cy - 11, 2.5, 17);
    }
    text(c, String(row.rank), rx, cy, {
      size: 8.5,
      fam: FONT.mono,
      weight: '700',
      color: row.you ? '#241708' : 'rgba(42,27,12,0.5)',
    });
    text(c, row.you ? 'YOU · THIS ESTATE' : row.name, rx + 14, cy, {
      size: 8.5,
      weight: row.you ? '700' : '400',
      color: row.you ? '#1b1107' : 'rgba(42,27,12,0.75)',
    });
    text(c, money(row.cents), right - 8, cy, {
      size: 8.5,
      fam: FONT.mono,
      weight: row.you ? '700' : '400',
      color: row.you ? '#241708' : 'rgba(42,27,12,0.75)',
      align: 'right',
    });
    cy += 18;
  }
  const gap = CHASE.topCents - r.score;
  c.fillStyle = 'rgba(60,40,14,0.1)';
  rr(c, rx - 8, cy - 10, rw + 8, 22, 2);
  c.fill();
  text(c, gap > 0 ? 'STILL CHASING  ·  GAP ' + money(gap) : 'THE ESTATE RECORD IS YOURS', rx, cy + 5, {
    size: 8,
    fam: FONT.mono,
    weight: '700',
    color: gap > 0 ? '#7a4d0d' : '#0f5546',
    track: 0.5,
  });

  // PAID stamp
  c.save();
  c.translate(right - 84, py + ph - 92);
  c.rotate(-0.22);
  c.globalAlpha = 0.9;
  c.strokeStyle = '#8a2b22';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, 46, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 1;
  c.beginPath();
  c.arc(0, 0, 39, 0, Math.PI * 2);
  c.stroke();
  text(c, 'PAID', 0, 2, {
    size: 25,
    fam: FONT.serif,
    weight: '700',
    color: '#8a2b22',
    align: 'center',
    track: 2,
  });
  text(c, 'IN FULL', 0, 17, {
    size: 8,
    fam: FONT.mono,
    weight: '700',
    color: '#8a2b22',
    align: 'center',
    track: 2,
  });
  text(c, 'EST. 1948', 0, -16, {
    size: 5.5,
    fam: FONT.mono,
    color: 'rgba(138,43,34,0.8)',
    align: 'center',
    track: 1,
  });
  c.restore();

  // footer
  const fy = py + ph - 34;
  c.strokeStyle = 'rgba(60,40,14,0.45)';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(left, fy);
  c.lineTo(right, fy);
  c.stroke();
  text(c, 'COLLATERAL PAWN & LOAN · SIX SYSTEMS · ONE LEDGER · ALL AMOUNTS IN USD', left, fy + 15, {
    size: 6.5,
    fam: FONT.mono,
    color: 'rgba(42,27,12,0.5)',
  });
  text(c, 'R · RESTART THE ESTATE', right, fy + 15, {
    size: 7.5,
    fam: FONT.mono,
    weight: '700',
    color: '#241708',
    align: 'right',
    track: 0.6,
  });

  c.restore();
}
