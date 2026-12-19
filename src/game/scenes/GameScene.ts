import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { getLevel, LevelDefinition } from '../../config/levels';
import { MOVE_EXTRA_SPEED } from '../../config/obstacles';
import { CHARACTERS, CharacterDefinition } from '../../config/characters';
import { SaveSystem } from '../systems/SaveSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { SwipeInput } from '../systems/SwipeInput';
import { LevelRunner } from '../systems/LevelRunner';
import { OfficeBackground } from '../systems/Background';
import { Fx } from '../systems/Fx';
import { Lighting } from '../systems/Lighting';
import { fadeIn, go } from '../../ui/transition';
import { ObstacleManager, ActiveObstacle } from '../obstacles/ObstacleManager';
import { Collectibles, Item } from '../obstacles/Collectibles';
import { Player } from '../entities/Player';
import { Boss } from '../entities/Boss';
import { randomNpcLine } from '../../config/npcLines';
import { makeButton } from '../../ui/Button';
import { glassPanel } from '../../ui/UiArt';
import { GROUND_Y, H, W, makeTex, marginL, marginR, pic, setupCamera, txt, FONT_BOLD } from '../view';
import { INK, rr } from '../art/draw';
import { headIcon } from '../characters/createRig';

interface GameSceneData {
  levelId: number;
}

/** Wird von main.ts gesendet, wenn das Spiel unterbrochen wird (z. B. Hochformat) */
export const INTERRUPT_EVENT = 'office-escape-interrupt';

const PLAYER_X = 235;
const BOOST_MS = 4500;
const BASE_DANGER = 0.12;

/** Lichtfarbe je Level-Thema (Sonne durch die Fenster, Lampen, ...) */
const LIGHT_TINT: Record<string, number> = {
  office_basic: 0xffe6b0,
  office_furniture: 0xfff0c0,
  breakroom: 0xffc98a,
  meeting_room: 0xd9ccff,
  openspace: 0xcff1ff,
  chaos: 0xffa67a
};

export class GameScene extends Phaser.Scene {
  private levelId = 1;
  private def!: LevelDefinition;
  private charDef!: CharacterDefinition;

  private audio!: AudioSystem;
  private swipe!: SwipeInput;
  private runner!: LevelRunner;
  private obstacles!: ObstacleManager;
  private items!: Collectibles;
  private bg!: OfficeBackground;
  private fx!: Fx;
  private player!: Player;
  private boss!: Boss;

  private elapsedMs = 0;
  private worldSpeed = 0;
  private distance = 0;
  private score = 0;
  private coins = 0;
  private streak = 0;
  private mult = 1;
  private hits = 0;
  private danger = BASE_DANGER;
  private sinceHitMs = 99999;
  private boostMs = 0;
  private growlTimer = 4000;
  private clock = 0;

  private isPaused = false;
  private isGameOver = false;
  private isVictory = false;

  // HUD
  private scoreText!: Phaser.GameObjects.Text;
  private coinText!: Phaser.GameObjects.Text;
  private multText!: Phaser.GameObjects.Text;
  private barFill!: Phaser.GameObjects.Rectangle;
  private barIcon!: Phaser.GameObjects.Image;
  private boostBar!: Phaser.GameObjects.Rectangle;
  private boostBarBg!: Phaser.GameObjects.Rectangle;
  private vigRed!: Phaser.GameObjects.Image;
  private aura!: Phaser.GameObjects.Image;
  private lastScoreShown = -1;
  private pauseOverlay?: Phaser.GameObjects.Container;
  private bubble?: Phaser.GameObjects.Container;
  private bubbleFollow?: Phaser.GameObjects.Container;
  private bubbleTimer = 0;

  private door?: Phaser.GameObjects.Container;
  private doorImg?: Phaser.GameObjects.Image;
  private lastSteps = 0;
  private lighting?: Lighting;

  constructor() {
    super(SCENES.GAME);
  }

  init(data: GameSceneData) {
    this.levelId = data?.levelId ?? 1;
    this.isPaused = false;
    this.isGameOver = false;
    this.isVictory = false;
    this.elapsedMs = 0;
    this.distance = 0;
    this.score = 0;
    this.coins = 0;
    this.streak = 0;
    this.mult = 1;
    this.hits = 0;
    this.danger = BASE_DANGER;
    this.sinceHitMs = 99999;
    this.boostMs = 0;
    this.growlTimer = 4000;
    this.clock = 0;
    this.door = undefined;
    this.doorImg = undefined;
    this.bubble = undefined;
    this.pauseOverlay = undefined;
    this.lastScoreShown = -1;
    this.lastSteps = 0;
  }

  create() {
    setupCamera(this);
    fadeIn(this, 220);
    this.def = getLevel(this.levelId);
    this.charDef = CHARACTERS[SaveSystem.getSelectedCharacter()];

    this.audio = new AudioSystem(this);
    this.bg = new OfficeBackground(this, this.def.background);
    this.obstacles = new ObstacleManager(this, GROUND_Y);
    this.items = new Collectibles(this, GROUND_Y);
    this.fx = new Fx(this);
    this.runner = new LevelRunner(this.def, this.obstacles, this.items, W + 80, GROUND_Y, {
      playerX: PLAYER_X,
      jumpMult: this.charDef.stats.jumpMultiplier,
      speedMult: this.charDef.stats.speedMultiplier
    });
    this.worldSpeed = this.runner.baseSpeed * 0.5;

    this.player = new Player(this, PLAYER_X, GROUND_Y, this.charDef);
    this.boss = new Boss(this, GROUND_Y);

    this.aura = pic(this, PLAYER_X, GROUND_Y - 40, 'p_glow');
    this.aura.setTint(0xffd23f);
    this.aura.setDepth(29);
    this.aura.setScale(2.4);
    this.aura.setVisible(false);

    this.lighting = new Lighting(this, LIGHT_TINT[this.def.background] ?? 0xffe6b0, 50);
    this.setupVignettes();
    this.setupCallbacks();
    this.setupInput();
    this.buildHud();
    this.showBanner();

    this.audio.startMusic(this.levelId);

    // App-Wechsel / Drehen ins Hochformat: automatisch pausieren, damit man
    // nach der Rückkehr nicht mitten im Sprung weiterläuft.
    const interrupt = () => {
      if (!this.blocked()) this.togglePause();
    };
    this.game.events.on(Phaser.Core.Events.HIDDEN, interrupt);
    this.game.events.on(INTERRUPT_EVENT, interrupt);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.HIDDEN, interrupt);
      this.game.events.off(INTERRUPT_EVENT, interrupt);
      this.swipe?.destroy();
      AudioSystem.stopMusic();
      this.bg?.destroy();
      this.lighting?.destroy();
      this.lighting = undefined;
    });
  }

  // ------------------------------------------------------------ Aufbau

  private setupVignettes() {
    makeTex(this, 'vig_dark', W, H, c => {
      const g = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.62);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.55)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    });
    makeTex(this, 'vig_red', W, H, c => {
      const g = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.6);
      g.addColorStop(0, 'rgba(255,0,0,0)');
      g.addColorStop(1, 'rgba(255,20,20,0.85)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    });
    const dark = pic(this, W / 2, H / 2, 'vig_dark');
    dark.setDepth(60);
    this.vigRed = pic(this, W / 2, H / 2, 'vig_red');
    this.vigRed.setDepth(61);
    this.vigRed.setAlpha(0);
  }

  private setupCallbacks() {
    this.player.onJump = () => {
      this.audio.play('jump');
      this.fx.dust(this.player.x - 6, GROUND_Y - 2, 4);
    };
    this.player.onLand = impact => {
      if (impact > 500) {
        this.audio.play('land');
        this.fx.dust(this.player.x - 4, GROUND_Y - 2, 6);
      }
    };
    this.player.onSlide = () => {
      this.audio.play('slide');
      this.fx.dust(this.player.x + 8, GROUND_Y - 2, 5, true);
    };
    this.boss.onStomp = () => this.audio.play('step');
  }

  private setupInput() {
    this.swipe = new SwipeInput(this);
    this.swipe.onPress = () => {
      if (this.blocked()) return;
      this.player.jump();
    };
    this.swipe.onSwipeDown = () => {
      if (this.blocked()) return;
      this.player.cancelRecentJump();
      this.player.slide();
    };
    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-SPACE', () => !this.blocked() && this.player.jump());
      kb.on('keydown-UP', () => !this.blocked() && this.player.jump());
      kb.on('keydown-DOWN', () => !this.blocked() && this.player.slide());
      kb.on('keydown-ESC', () => this.togglePause());
    }
  }

  private blocked(): boolean {
    return this.isPaused || this.isGameOver || this.isVictory;
  }

  private buildHud() {
    // Oben links: Münzen
    const mL = marginL();
    makeTex(this, 'hud_pill', 124, 40, c => {
      c.fillStyle = INK;
      rr(c, 0, 0, 124, 40, 20);
      c.fill();
      const g = c.createLinearGradient(0, 0, 0, 40);
      g.addColorStop(0, '#7a2218');
      g.addColorStop(1, '#4a140e');
      c.fillStyle = g;
      rr(c, 2.5, 2.5, 119, 35, 17.5);
      c.fill();
      c.strokeStyle = 'rgba(255,200,80,0.55)';
      c.lineWidth = 1.5;
      rr(c, 4.5, 4.5, 115, 31, 15.5);
      c.stroke();
    });
    pic(this, mL, 16, 'hud_pill', 0, 0).setDepth(100);
    pic(this, mL + 22, 36, 'it_coin').setDepth(101);
    this.coinText = txt(this, mL + 44, 36, '0', 22, '#ffe27a', { fontFamily: FONT_BOLD, stroke: '#2a0f0c', strokeThickness: 4 }).setOrigin(0, 0.5).setDepth(101);

    // Oben Mitte: Score + Multiplikator
    this.scoreText = txt(this, W / 2, 20, '0', 34, '#ffffff', {
      fontFamily: FONT_BOLD,
      stroke: '#2a0f0c',
      strokeThickness: 6
    })
      .setOrigin(0.5, 0)
      .setDepth(101);
    this.multText = txt(this, W / 2, 62, '', 18, '#ffd23f', { stroke: '#2a0f0c', strokeThickness: 4 })
      .setOrigin(0.5, 0)
      .setDepth(101);

    // Fortschritt zum Ausgang (unten mittig)
    const barW = 360;
    const by = H - 18;
    makeTex(this, 'hud_bar', barW + 16, 18, c => {
      c.fillStyle = INK;
      rr(c, 0, 0, barW + 16, 18, 9);
      c.fill();
      c.fillStyle = '#5a1a12';
      rr(c, 2.5, 2.5, barW + 11, 13, 6.5);
      c.fill();
      c.strokeStyle = 'rgba(255,200,80,0.4)';
      c.lineWidth = 1;
      rr(c, 3.5, 3.5, barW + 9, 11, 5.5);
      c.stroke();
    });
    pic(this, W / 2, by, 'hud_bar').setDepth(100);
    this.barFill = this.add.rectangle(W / 2 - barW / 2, by, 4, 7, 0xffd23f, 1).setOrigin(0, 0.5).setDepth(101);
    const exit = pic(this, W / 2 + barW / 2 + 16, by - 4, 'p_door');
    exit.setScale(0.15);
    exit.setDepth(101);
    const ic = headIcon(this, this.charDef.rig, 24);
    this.barIcon = pic(this, W / 2 - barW / 2, by - 6, ic.key);
    this.barIcon.setScale(ic.scale);
    this.barIcon.setDepth(102);

    // Boost-Balken
    this.boostBarBg = this.add.rectangle(W / 2, 92, 160, 9, 0x4a140e, 1).setStrokeStyle(2, 0x2a0f0c).setDepth(100).setVisible(false);
    this.boostBar = this.add.rectangle(W / 2 - 80, 92, 160, 8, 0xffb300, 1).setOrigin(0, 0.5).setDepth(101).setVisible(false);

    // Pause-Button
    makeTex(this, 'ui_pause', 44, 44, c => {
      c.fillStyle = 'rgba(30,5,0,0.45)';
      rr(c, 1, 4, 42, 40, 12);
      c.fill();
      c.fillStyle = INK;
      rr(c, 0, 0, 44, 42, 13);
      c.fill();
      const g = c.createLinearGradient(0, 2, 0, 40);
      g.addColorStop(0, '#ffe14a');
      g.addColorStop(1, '#ffb000');
      c.fillStyle = g;
      rr(c, 2.5, 2.5, 39, 37, 10.5);
      c.fill();
      c.fillStyle = INK;
      rr(c, 14, 11, 6, 20, 2);
      c.fill();
      rr(c, 24, 11, 6, 20, 2);
      c.fill();
    });
    const pb = pic(this, W - marginR() - 22, 40, 'ui_pause');
    pb.setDepth(102);
    // größere Touchfläche (Koordinaten in Textur-Pixeln)
    pb.setInteractive(new Phaser.Geom.Rectangle(-30, -30, 148, 148), Phaser.Geom.Rectangle.Contains);
    pb.on('pointerup', () => this.togglePause());

    // Tipp im ersten Level
    if (this.levelId === 1) {
      const hint = txt(this, W / 2, H - 70, 'TIPPEN = SPRINGEN   ·   NACH UNTEN WISCHEN = RUTSCHEN', 16, '#ffffff', {
        stroke: '#2a0f0c',
        strokeThickness: 4
      })
        .setOrigin(0.5)
        .setDepth(101);
      this.tweens.add({ targets: hint, alpha: 0, delay: 5500, duration: 800, onComplete: () => hint.destroy() });
    }
  }

  private showBanner() {
    const t1 = txt(this, W / 2, H * 0.32, `LEVEL ${this.def.id}`, 56, '#ffd23f', {
      fontFamily: FONT_BOLD,
      stroke: '#2a0f0c',
      strokeThickness: 9
    })
      .setOrigin(0.5)
      .setDepth(110);
    const t2 = txt(this, W / 2, H * 0.32 + 52, this.def.subtitle, 24, '#ffffff', { stroke: '#2a0f0c', strokeThickness: 5 })
      .setOrigin(0.5)
      .setDepth(110);
    [t1, t2].forEach((t, i) => {
      t.setAlpha(0);
      t.setScale(1.4);
      this.tweens.add({ targets: t, alpha: 1, scale: 1, duration: 300, delay: i * 90, ease: 'Back.easeOut' });
      this.tweens.add({ targets: t, alpha: 0, y: t.y - 30, delay: 1700, duration: 450, onComplete: () => t.destroy() });
    });
  }

  // ------------------------------------------------------------ Pause

  private togglePause() {
    if (this.isGameOver || this.isVictory) return;
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      AudioSystem.stopMusic();
      this.showPauseOverlay();
    } else {
      this.pauseOverlay?.destroy();
      this.pauseOverlay = undefined;
      this.audio.startMusic(this.levelId);
    }
  }

  private showPauseOverlay() {
    const cont = this.add.container(0, 0).setDepth(200);
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x050716, 0.62);
    dim.setInteractive(); // fängt Touches ab
    const panel = glassPanel(this, W / 2, H / 2, 400, 360, 0x2a0f0c, 0.62);
    const title = txt(this, W / 2, H / 2 - 134, 'PAUSE', 48, '#ffd23f', { fontFamily: FONT_BOLD, stroke: '#2a0f0c', strokeThickness: 8 }).setOrigin(0.5);
    cont.add([dim, panel, title]);
    cont.add(makeButton(this, W / 2, H / 2 - 54, 'WEITERSPIELEN', () => this.togglePause(), { width: 320, color: 0x2fa84f }));
    cont.add(
      makeButton(this, W / 2, H / 2 + 24, 'NEUSTART', () => {
        AudioSystem.stopMusic();
        go(this, SCENES.GAME, { levelId: this.levelId });
      }, { width: 320 })
    );
    cont.add(
      makeButton(this, W / 2, H / 2 + 102, 'HAUPTMENÜ', () => {
        AudioSystem.stopMusic();
        go(this, SCENES.MENU);
      }, { width: 320, color: 0x555b73 })
    );
    this.pauseOverlay = cont;
  }

  // ------------------------------------------------------------ Update

  update(_time: number, deltaRaw: number) {
    if (this.isPaused) return;
    const dt = Math.min(deltaRaw, 50);
    this.clock += dt;
    this.fx.update(dt);

    if (this.isGameOver || this.isVictory) {
      this.player.update(dt);
      this.boss.update(dt, this.isGameOver ? 1 : -0.1, this.player.x, this.isGameOver);
      this.obstacles.update(dt);
      return;
    }

    this.elapsedMs += dt;
    this.sinceHitMs += dt;

    // Boost
    if (this.boostMs > 0) {
      this.boostMs -= dt;
      if (this.boostMs <= 0) this.endBoost();
    }
    const boosting = this.boostMs > 0;

    // Tempo
    const target = this.runner.baseSpeed * this.charDef.stats.speedMultiplier * (boosting ? 1.55 : 1);
    this.worldSpeed += (target - this.worldSpeed) * (1 - Math.exp(-dt / 350));
    const speed = this.worldSpeed;
    const dx = (speed * dt) / 1000;
    this.distance += dx;

    this.runner.update(dt, speed);
    this.bg.update(dt, speed);
    this.lighting?.update(dt, speed);

    this.player.cadence = Phaser.Math.Clamp(speed / 330, 0.8, 1.7);
    this.player.update(dt);
    this.obstacles.update(dt);

    // Bewegung
    for (const o of this.obstacles.getActive()) {
      o.container.x -= dx;
      if (o.visual.moves) o.container.x -= dx * MOVE_EXTRA_SPEED;
    }
    this.obstacles.cullOffscreen(-140);
    if (this.door) this.door.x -= dx;

    // Münzen
    const pc = this.player.getCenter();
    this.items.update(dt, dx, pc, boosting, item => this.onCollect(item));

    // Staub bei jedem Schritt
    const steps = this.player.rig.steps;
    if (steps !== this.lastSteps) {
      this.lastSteps = steps;
      if (this.player.state === 'run') this.fx.dust(this.player.x - 10, GROUND_Y - 1, 1);
    }

    this.handleObstacles();
    this.updateDanger(dt);
    this.boss.update(dt, this.danger, this.player.x);

    // Boost-Optik
    this.aura.setVisible(boosting);
    if (boosting) {
      this.aura.setPosition(this.player.x, this.player.y - 40);
      this.aura.setAlpha(0.35 + Math.sin(this.clock * 0.02) * 0.12);
      this.boostBar.width = 160 * Math.max(0, this.boostMs / BOOST_MS);
    }

    // Tür / Ziel
    if (this.runner.doorReady && !this.door) this.spawnDoor();
    if (this.door && this.player.x >= this.door.x - 26) {
      this.triggerVictory();
      return;
    }

    this.updateHud();
    this.updateBubble(dt);
  }

  private handleObstacles() {
    const pb = this.player.getBounds();
    const boosting = this.boostMs > 0;
    const protectedNow = this.player.invulnerableMs > 0 || boosting;

    for (const o of this.obstacles.getActive()) {
      const b = this.obstacles.getBounds(o);

      // NPC-Sprüche
      if (o.visual.npc && !o.spoke && o.container.x < W * 0.82) {
        o.spoke = true;
        this.showBubble(o.container);
      }

      // Abstand für "Knapp!"
      if (b.right > pb.left - 6 && b.left < pb.right + 6) {
        const gap = Math.max(b.top - pb.bottom, pb.top - b.bottom);
        if (gap < o.minClear) o.minClear = gap;
      }

      if (Phaser.Geom.Rectangle.Overlaps(pb, b)) {
        if (boosting) {
          this.obstacles.smash(o);
          this.audio.play('smash');
          this.fx.burst(b.centerX, b.centerY, 8, 'fx_dot', { speed: 260, life: 450, s0: 1.2, s1: 0.2, tint: 0xffd23f, gravity: 500 });
          this.addScore(20);
          this.cameras.main.shake(90, 0.004);
        } else if (!protectedNow) {
          this.hurtPlayer();
          return;
        }
        continue;
      }

      // Hindernis erfolgreich passiert
      if (!o.passed && b.right < pb.left) {
        o.passed = true;
        this.onPassed(o);
      }
    }
  }

  private onPassed(o: ActiveObstacle) {
    this.streak++;
    const old = this.mult;
    this.mult = Math.min(5, 1 + Math.floor(this.streak / 6));
    this.addScore(10);
    if (o.minClear >= 0 && o.minClear < 12 && this.boostMs <= 0) {
      this.addScore(25);
      this.audio.play('near_miss');
      this.fx.popup(this.player.x + 40, this.player.y - 90, 'KNAPP!', '#7dffb2', 22);
      this.fx.sparkle(this.player.x + 10, this.player.y - 40, 0x7dffb2);
    }
    if (this.mult > old) {
      this.fx.popup(W / 2, 110, `SERIE x${this.mult}!`, '#ffd23f', 26);
      this.audio.play('powerup');
    }
  }

  private addScore(base: number) {
    this.score += base * this.mult;
  }

  private onCollect(item: Item) {
    if (item.type === 'coin') {
      this.coins++;
      this.addScore(10);
      const pitch = 1 + Math.min(this.streak, 12) * 0.03;
      this.audio.play('coin', pitch);
      this.fx.sparkle(item.img.x, item.img.y);
    } else {
      this.startBoost();
    }
  }

  private startBoost() {
    this.boostMs = BOOST_MS;
    this.danger = Math.max(BASE_DANGER, this.danger - 0.3);
    this.audio.play('powerup');
    this.fx.setSpeedLines(true);
    this.fx.popup(W / 2, 130, 'ESPRESSO-BOOST!', '#ffb300', 30);
    this.boostBar.setVisible(true);
    this.boostBarBg.setVisible(true);
    this.cameras.main.flash(180, 255, 220, 120);
  }

  private endBoost() {
    this.fx.setSpeedLines(false);
    this.boostBar.setVisible(false);
    this.boostBarBg.setVisible(false);
    this.player.invulnerableMs = Math.max(this.player.invulnerableMs, 900);
  }

  private hurtPlayer() {
    this.hits++;
    this.streak = 0;
    this.mult = 1;
    this.sinceHitMs = 0;
    this.player.hurt();
    this.audio.play('collision');
    this.cameras.main.shake(240, 0.013);
    this.fx.stars(this.player.x, this.player.y - 70);
    this.fx.popup(this.player.x + 10, this.player.y - 100, 'AUTSCH!', '#ff8a8a', 24);
    this.danger += 0.4 + this.def.difficulty * 0.045;
    if (this.danger >= 1) this.triggerGameOver();
  }

  private updateDanger(dt: number) {
    if (this.sinceHitMs > 1400) {
      this.danger = Math.max(BASE_DANGER, this.danger - 0.045 * (dt / 1000));
    }
    this.growlTimer -= dt;
    if (this.growlTimer <= 0) {
      this.growlTimer = 5500 + Math.random() * 3000;
      if (this.danger > 0.4) {
        this.audio.play('growl');
        this.cameras.main.shake(260, 0.004);
      }
    }
    const pulse = 0.5 + 0.5 * Math.sin(this.clock * 0.009);
    const d = Phaser.Math.Clamp((this.danger - 0.35) / 0.65, 0, 1);
    this.vigRed.setAlpha(d * (0.35 + 0.35 * pulse));
  }

  // ------------------------------------------------------------ HUD / Tür / Bubble

  private updateHud() {
    const total = Math.floor(this.distance / 12) + this.score;
    if (total !== this.lastScoreShown) {
      this.lastScoreShown = total;
      this.scoreText.setText(String(total));
    }
    this.coinText.setText(String(this.coins));
    this.multText.setText(this.mult > 1 ? `x${this.mult}` : '');
    const p = this.runner.getProgress();
    this.barFill.width = Math.max(4, 360 * p);
    this.barIcon.x = W / 2 - 180 + 360 * p;
  }

  private currentScore(): number {
    return Math.floor(this.distance / 12) + this.score;
  }

  private spawnDoor() {
    const c = this.add.container(W + 140, GROUND_Y + 6).setDepth(18);
    const glow = pic(this, 0, -70, 'p_glow');
    glow.setTint(0x9dffb4);
    glow.setAlpha(0.45);
    glow.setScale(3.4);
    const img = pic(this, 0, 0, 'p_door', 0.5, 1);
    c.add([glow, img]);
    this.door = c;
    this.doorImg = img;
    this.tweens.add({ targets: glow, alpha: 0.2, duration: 500, yoyo: true, repeat: -1 });
  }

  private showBubble(target: Phaser.GameObjects.Container) {
    this.bubble?.destroy();
    makeTex(this, 'ui_bubble', 230, 62, c => {
      c.lineJoin = 'round';
      c.fillStyle = '#fffbe8';
      c.strokeStyle = INK;
      c.lineWidth = 3;
      rr(c, 2, 2, 222, 44, 12);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(98, 45);
      c.lineTo(118, 45);
      c.lineTo(106, 59);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(98, 46.5);
      c.lineTo(106, 59);
      c.lineTo(118, 46.5);
      c.stroke();
      c.fillStyle = '#fffbe8';
      c.fillRect(100, 43, 16, 4.5);
    });
    const cont = this.add.container(target.x, target.y - 104).setDepth(55);
    const bg = pic(this, 0, 0, 'ui_bubble', 0.5, 1);
    const t = txt(this, 0, -36, randomNpcLine(), 12, '#2a0f0c', { align: 'center', wordWrap: { width: 208 }, fontStyle: 'bold' });
    t.setOrigin(0.5);
    cont.add([bg, t]);
    this.bubble = cont;
    this.bubbleFollow = target;
    this.bubbleTimer = 1900;
  }

  private updateBubble(dt: number) {
    if (!this.bubble || !this.bubbleFollow) return;
    this.bubble.x = this.bubbleFollow.x;
    this.bubbleTimer -= dt;
    if (this.bubbleTimer <= 0 || this.bubble.x < -100) {
      this.bubble.destroy();
      this.bubble = undefined;
    }
  }

  // ------------------------------------------------------------ Ende

  private triggerGameOver() {
    if (this.isGameOver) return;
    this.isGameOver = true;
    this.endBoost();
    this.player.setDead();
    this.audio.play('growl');
    AudioSystem.stopMusic();
    this.cameras.main.shake(400, 0.02);
    this.cameras.main.flash(250, 255, 40, 40);
    this.vigRed.setAlpha(0.8);
    SaveSystem.addCoins(this.coins);
    const score = this.currentScore();
    const isBest = SaveSystem.recordRun(this.levelId, score, 0);
    this.time.delayedCall(1100, () => {
      this.audio.play('game_over');
      this.scene.start(SCENES.GAME_OVER, {
        levelId: this.levelId,
        score,
        coins: this.coins,
        meters: Math.floor(this.distance / 10),
        isBest
      });
    });
  }

  private triggerVictory() {
    if (this.isVictory || !this.door) return;
    this.isVictory = true;
    this.endBoost();
    this.player.victory();
    this.audio.play('door_exit');
    AudioSystem.stopMusic();
    this.doorImg?.setTexture('p_door_open');
    this.tweens.add({
      targets: this.player,
      x: this.door.x,
      duration: 380,
      onComplete: () => this.player.rig.root.setVisible(false)
    });
    this.fx.confetti(this.door.x, GROUND_Y - 80, 60);

    const ratio = this.runner.coinsSpawned > 0 ? this.coins / this.runner.coinsSpawned : 1;
    const stars = 1 + (this.hits === 0 ? 1 : 0) + (ratio >= 0.6 ? 1 : 0);
    const finalScore = this.currentScore() + stars * 150;
    SaveSystem.unlockLevel(this.levelId + 1);
    SaveSystem.recordTime(this.levelId, this.elapsedMs);
    SaveSystem.addCoins(this.coins);
    const isBest = SaveSystem.recordRun(this.levelId, finalScore, stars);

    this.time.delayedCall(1300, () => {
      this.audio.play('level_complete');
      go(this, SCENES.VICTORY, {
        levelId: this.levelId,
        timeMs: this.elapsedMs,
        score: finalScore,
        coins: this.coins,
        stars,
        isBest
      }, 220);
    });
  }
}
