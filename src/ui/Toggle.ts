import Phaser from 'phaser';
import { INK, makeTex, pic } from '../game/view';

const TW = 84;
const TH = 46;

/** Schalter im iOS-Stil (Spur + Knopf), animiert */
export function makeToggle(
  scene: Phaser.Scene,
  x: number,
  y: number,
  initial: boolean,
  onChange: (v: boolean) => void
): Phaser.GameObjects.Container {
  const draw = (key: string, on: boolean) =>
    makeTex(scene, key, TW + 8, TH + 10, c => {
      const path = (x: number, y: number, w: number, h: number) => {
        c.beginPath();
        c.roundRect?.(x, y, w, h, h / 2);
        if (!c.roundRect) c.rect(x, y, w, h);
      };
      c.fillStyle = 'rgba(30,5,0,0.4)';
      path(4, 8, TW, TH);
      c.fill();
      c.fillStyle = INK;
      path(2, 2, TW + 4, TH + 4);
      c.fill();
      const g = c.createLinearGradient(0, 4, 0, 4 + TH);
      if (on) {
        g.addColorStop(0, '#6df08f');
        g.addColorStop(1, '#17a34a');
      } else {
        g.addColorStop(0, '#8a5a50');
        g.addColorStop(1, '#5a342e');
      }
      c.fillStyle = g;
      path(4, 4, TW, TH);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.25)';
      path(9, 7, TW - 10, TH * 0.4);
      c.fill();
    });
  draw('tg_on', true);
  draw('tg_off', false);
  makeTex(scene, 'tg_knob', 44, 48, c => {
    c.fillStyle = 'rgba(30,5,0,0.4)';
    c.beginPath();
    c.arc(22, 27, 19, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = INK;
    c.beginPath();
    c.arc(22, 22, 20, 0, Math.PI * 2);
    c.fill();
    const g = c.createLinearGradient(0, 3, 0, 41);
    g.addColorStop(0, '#fff6c8');
    g.addColorStop(1, '#ffc200');
    c.fillStyle = g;
    c.beginPath();
    c.arc(22, 22, 17.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.6)';
    c.beginPath();
    c.ellipse(16, 14, 6, 3.4, -0.6, 0, Math.PI * 2);
    c.fill();
  });

  let on = initial;
  const cont = scene.add.container(x, y);
  const track = pic(scene, 0, 0, on ? 'tg_on' : 'tg_off');
  track.setInteractive({ useHandCursor: true });
  const knob = pic(scene, on ? TW / 2 - TH / 2 : -(TW / 2 - TH / 2), -1, 'tg_knob');
  cont.add([track, knob]);
  cont.setSize(TW, TH);

  track.on('pointerup', () => {
    on = !on;
    track.setTexture(on ? 'tg_on' : 'tg_off');
    scene.tweens.add({ targets: knob, x: on ? TW / 2 - TH / 2 : -(TW / 2 - TH / 2), duration: 140, ease: 'Back.easeOut' });
    onChange(on);
  });
  return cont;
}
