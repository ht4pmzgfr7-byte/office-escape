type Ctx = CanvasRenderingContext2D;

/** Farbe der Comic-Umrisse (warmes Fast-Schwarz wie im Titelbild) */
export const INK = '#2a0f0c';

export function hex(c: number): string {
  return '#' + c.toString(16).padStart(6, '0');
}

/** amt > 0 hellt auf, amt < 0 dunkelt ab (-1..1) */
export function shade(c: number, amt: number): number {
  let r = (c >> 16) & 255;
  let g = (c >> 8) & 255;
  let b = c & 255;
  if (amt >= 0) {
    r += (255 - r) * amt;
    g += (255 - g) * amt;
    b += (255 - b) * amt;
  } else {
    r *= 1 + amt;
    g *= 1 + amt;
    b *= 1 + amt;
  }
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
}

export function rgba(c: number, a: number): string {
  return `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
}

export function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** Plastisch schattierte Kugel/Ellipse (Licht oben links) */
export function sphere(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: number, ink = true) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(-rx * 0.35, -rx * 0.4, rx * 0.08, 0, 0, rx * 1.05);
  g.addColorStop(0, hex(shade(color, 0.5)));
  g.addColorStop(0.42, hex(color));
  g.addColorStop(1, hex(shade(color, -0.45)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Comic-Umriss (nicht bei winzigen Punkten wie Augen-Glanzlichtern)
  if (rx >= 3.2 && ink) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.min(1.7, Math.max(0.9, rx * 0.11));
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Abgerundeter Balken mit seitlichem Lichtverlauf */
export function capsule(ctx: Ctx, x: number, y: number, w: number, h: number, color: number, r?: number, ink = true) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, hex(shade(color, 0.28)));
  g.addColorStop(0.4, hex(color));
  g.addColorStop(1, hex(shade(color, -0.38)));
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, r ?? w / 2);
  ctx.fill();
  if (ink) strokeInk(ctx, Math.min(1.6, Math.max(0.9, w * 0.12)));
}

/** Block mit vertikalem Verlauf (oben hell, unten dunkel) */
export function block(ctx: Ctx, x: number, y: number, w: number, h: number, color: number, r = 3, ink = true) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, hex(shade(color, 0.22)));
  g.addColorStop(1, hex(shade(color, -0.25)));
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, r);
  ctx.fill();
  if (ink) strokeInk(ctx, Math.min(1.7, Math.max(0.9, Math.min(w, h) * 0.1)));
}

/** Zeichnet den zuletzt angelegten Pfad als dunklen Comic-Umriss */
export function strokeInk(ctx: Ctx, lw = 1.5) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export function softShadow(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, alpha = 0.35) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function vGrad(ctx: Ctx, y0: number, y1: number, c0: number, c1: number): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, hex(c0));
  g.addColorStop(1, hex(c1));
  return g;
}
