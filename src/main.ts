import Phaser from 'phaser';
// Spiele-Schriften (SIL Open Font License), lokal gebündelt – funktioniert auch offline
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import { createGameConfig } from './game/GameConfig';
import { AudioSystem } from './game/systems/AudioSystem';
import { INTERRUPT_EVENT } from './game/scenes/GameScene';
import { initView } from './game/view';

// Fehler sichtbar machen (hilft beim Testen auf dem iPhone ohne Entwicklerkonsole)
function showError(msg: string) {
  const el = document.getElementById('err');
  if (!el) return;
  el.style.display = 'block';
  el.textContent += msg + '\n';
}
window.addEventListener('error', e => showError(`Fehler: ${e.message} (${e.filename}:${e.lineno})`));
window.addEventListener('unhandledrejection', e => showError(`Fehler: ${String((e as PromiseRejectionEvent).reason)}`));

const parent = document.getElementById('app');
if (!parent) {
  throw new Error('#app Element nicht gefunden');
}

const isPortrait = () => window.innerHeight > window.innerWidth;

// Das Spiel wird erst im Querformat gestartet: Die Spielbreite richtet sich nach dem
// echten Seitenverhältnis (bildschirmfüllend, ohne Ränder), und die Notch-Abstände
// stimmen nur im Querformat.
let game: Phaser.Game | null = null;
let booting = false;
function boot() {
  if (game || booting || isPortrait()) return;
  booting = true;
  initView();
  // Schriften vorab laden, damit schon der erste Text im Spiel richtig gesetzt wird
  const fontsReady = Promise.race([
    Promise.all([document.fonts.load('700 24px Fredoka'), document.fonts.load('40px "Lilita One"')]),
    new Promise(resolve => setTimeout(resolve, 3000))
  ]).catch(() => undefined);
  void fontsReady.then(() => {
    game = new Phaser.Game(createGameConfig(parent as HTMLElement));
    applyOrientation();
  });
}

function applyOrientation() {
  if (!game) {
    boot();
    return;
  }
  if (isPortrait()) {
    game.events.emit(INTERRUPT_EVENT);
    game.loop.sleep();
  } else {
    game.loop.wake();
    setTimeout(() => game?.scale.refresh(), 60);
  }
}
window.addEventListener('resize', applyOrientation);
window.addEventListener('orientationchange', () => setTimeout(applyOrientation, 150));
applyOrientation();

// Wo möglich Querformat erzwingen (Android/Vollbild-PWA; iOS ignoriert das, dort greift der Hinweis)
try {
  const so = screen.orientation as unknown as { lock?: (o: string) => Promise<void> };
  so.lock?.('landscape').catch(() => undefined);
} catch {
  /* nicht unterstützt */
}

// iOS braucht eine Nutzergeste, bevor Audio abgespielt werden darf
const unlock = () => AudioSystem.unlock();
['touchend', 'pointerup', 'click', 'keydown'].forEach(ev => window.addEventListener(ev, unlock, { passive: true }));

// Pause bei App-Wechsel / Tab-Wechsel (wichtig für Mobile UX)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    game?.scene.scenes.forEach((scene: Phaser.Scene) => {
      if (scene.scene.isActive()) scene.scene.pause();
    });
    AudioSystem.suspend();
  } else {
    game?.scene.scenes.forEach((scene: Phaser.Scene) => {
      if (scene.scene.isPaused()) scene.scene.resume();
    });
    AudioSystem.unlock();
  }
});

// Service Worker für PWA-Installation (Offline-fähig, Home-Screen-Icon)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Service Worker ist optional - Spiel funktioniert auch ohne
    });
  });
}
