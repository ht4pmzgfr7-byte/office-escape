import Phaser from 'phaser';
import { FONT_BOLD, makeTex, pic, txt } from '../game/view';
import { INK, rr, shade, hex } from '../game/art/draw';

export interface ButtonOptions {
  width?: number;
  height?: number;
  color?: number;
  textColor?: string;
  fontSize?: number;
}

/** Moderner Button mit Verlauf, Glanz, Schatten und Druck-Animation. */
export function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  opts: ButtonOptions = {}
): Phaser.GameObjects.Container {
  const w = opts.width ?? 300;
  const h = opts.height ?? 58;
  const color = opts.color ?? 0x2f6fed;
  const key = `btn_${w}_${h}_${color.toString(16)}`;

  makeTex(scene, key, w, h + 8, c => {
    const r = h * 0.28;
    // fester Schlagschatten
    c.fillStyle = 'rgba(30,5,0,0.42)';
    rr(c, 1, 8, w - 2, h - 2, r);
    c.fill();
    // Tiefe (dunklere Unterkante) mit Ink-Rand
    c.fillStyle = INK;
    rr(c, 0, 0, w, h, r + 1);
    c.fill();
    c.fillStyle = hex(shade(color, -0.45));
    rr(c, 2.5, 2.5, w - 5, h - 3, r - 1);
    c.fill();
    // Körper mit Verlauf
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, hex(shade(color, 0.3)));
    g.addColorStop(0.55, hex(shade(color, 0.0)));
    g.addColorStop(1, hex(shade(color, -0.16)));
    c.fillStyle = g;
    rr(c, 2.5, 2.5, w - 5, h - 9, r - 1);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    rr(c, 2.5, 2.5, w - 5, h - 9, r - 1);
    c.stroke();
    // Glanzstreifen
    c.fillStyle = 'rgba(255,255,255,0.40)';
    rr(c, 8, 6, w - 16, h * 0.26, r * 0.6);
    c.fill();
    // Nieten links und rechts
    for (const nx of [10, w - 10]) {
      c.fillStyle = INK;
      c.beginPath();
      c.arc(nx, (h - 6) / 2, 3.1, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.6)';
      c.beginPath();
      c.arc(nx - 0.8, (h - 6) / 2 - 0.9, 1.1, 0, Math.PI * 2);
      c.fill();
    }
  });

  const cont = scene.add.container(x, y);
  const img = pic(scene, 0, -3, key);
  img.setInteractive({ useHandCursor: true });
  const text = txt(scene, 0, -5, label, opts.fontSize ?? Math.round(h * 0.42), opts.textColor ?? '#ffffff', {
    fontFamily: FONT_BOLD,
    stroke: INK,
    strokeThickness: 5,
    shadow: { offsetX: 0, offsetY: 2, color: '#2a0f0c', blur: 0, fill: true }
  });
  text.setOrigin(0.5);
  cont.add([img, text]);
  cont.setSize(w, h);

  let pressed = false;
  img.on('pointerdown', () => {
    pressed = true;
    scene.tweens.add({ targets: cont, scale: 0.94, duration: 70 });
  });
  img.on('pointerout', () => {
    pressed = false;
    scene.tweens.add({ targets: cont, scale: 1, duration: 90 });
  });
  img.on('pointerup', () => {
    scene.tweens.add({ targets: cont, scale: 1, duration: 90 });
    if (pressed) {
      pressed = false;
      onClick();
    }
  });

  return cont;
}
