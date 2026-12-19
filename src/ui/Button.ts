import Phaser from 'phaser';
import { makeTex, pic, txt } from '../game/view';
import { rr, shade, hex } from '../game/art/draw';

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
    const r = h * 0.3;
    // weicher Schlagschatten
    c.fillStyle = 'rgba(0,0,0,0.20)';
    rr(c, 0, 9, w, h - 1, r);
    c.fill();
    c.fillStyle = 'rgba(0,0,0,0.32)';
    rr(c, 1, 6, w - 2, h - 1, r);
    c.fill();
    // dunkler Rand = Dicke des Buttons
    c.fillStyle = hex(shade(color, -0.5));
    rr(c, 0, 0, w, h, r);
    c.fill();
    // Körper mit Verlauf
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, hex(shade(color, 0.34)));
    g.addColorStop(0.55, hex(shade(color, 0.02)));
    g.addColorStop(1, hex(shade(color, -0.24)));
    c.fillStyle = g;
    rr(c, 2, 2, w - 4, h - 5, r - 1);
    c.fill();
    // Glanz oben
    const gl = c.createLinearGradient(0, 3, 0, 3 + h * 0.46);
    gl.addColorStop(0, 'rgba(255,255,255,0.42)');
    gl.addColorStop(1, 'rgba(255,255,255,0.06)');
    c.fillStyle = gl;
    rr(c, 5, 4, w - 10, h * 0.44, r * 0.8);
    c.fill();
    // heller Innenrand unten
    c.strokeStyle = 'rgba(255,255,255,0.18)';
    c.lineWidth = 1.5;
    rr(c, 3, 3, w - 6, h - 7, r - 2);
    c.stroke();
  });

  const cont = scene.add.container(x, y);
  const img = pic(scene, 0, -3, key);
  img.setInteractive({ useHandCursor: true });
  const text = txt(scene, 0, -3, label, opts.fontSize ?? Math.round(h * 0.4), opts.textColor ?? '#ffffff', {
    stroke: '#00000055',
    strokeThickness: 4,
    shadow: { offsetX: 0, offsetY: 2, color: '#00000066', blur: 0, fill: true }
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
