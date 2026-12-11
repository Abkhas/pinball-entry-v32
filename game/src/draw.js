// Small canvas helpers shared by the table/HUD renderer and the receipt.

import { FONT } from './config.js';

export const TAU = Math.PI * 2;

export function rr(c, x, y, w, h, r = 6) {
  const k = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + k, y);
  c.lineTo(x + w - k, y);
  c.quadraticCurveTo(x + w, y, x + w, y + k);
  c.lineTo(x + w, y + h - k);
  c.quadraticCurveTo(x + w, y + h, x + w - k, y + h);
  c.lineTo(x + k, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - k);
  c.lineTo(x, y + k);
  c.quadraticCurveTo(x, y, x + k, y);
  c.closePath();
}

export function text(c, s, x, y, o = {}) {
  const {
    size = 12,
    fam = FONT.sans,
    weight = '400',
    color = '#f3e6c9',
    align = 'left',
    base = 'alphabetic',
    alpha = 1,
    track = 0,
    style = '',
  } = o;
  c.save();
  c.globalAlpha *= alpha;
  c.fillStyle = color;
  c.font = `${style} ${weight} ${size}px ${fam}`.trim();
  c.textAlign = align;
  c.textBaseline = base;
  if (track) {
    try {
      c.letterSpacing = `${track}px`;
    } catch {
      /* older canvas */
    }
  }
  c.fillText(s, x, y);
  c.restore();
}

export function measure(c, s, size, fam = FONT.sans, weight = '400') {
  c.save();
  c.font = `${weight} ${size}px ${fam}`;
  const w = c.measureText(s).width;
  c.restore();
  return w;
}

export function fitSize(c, s, maxW, size, fam = FONT.sans, weight = '400', min = 7) {
  let trial = size;
  while (trial > min && measure(c, s, trial, fam, weight) > maxW) trial -= 0.5;
  return trial;
}

export function leader(c, x1, x2, y, color = 'rgba(25,16,7,.35)', step = 4) {
  c.save();
  c.strokeStyle = color;
  c.lineWidth = 0.8;
  c.setLineDash([1, step]);
  c.beginPath();
  c.moveTo(x1, y);
  c.lineTo(x2, y);
  c.stroke();
  c.restore();
}

export function hexA(hex, alpha) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
