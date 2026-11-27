// Boot and the one loop for Gobble's Great Escape: input is read every frame,
// the world advances in fixed 1/60 s steps, and the painter draws what is
// there. The game moves between four screens: title, play, paused and end.
// ?seed=N fixes the run. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_DISTANCE_KEY, BEST_KEY, LIVES, STEP } from './tuning.js';
import { createEscapeWorld, resetEscapeWorld, stepEscapeWorld, worldSummary } from './escape-world.js';
import { ACTION_CONFIRM, ACTION_DASH, ACTION_HIDE, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createPainter, SCREEN_END, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './painter.js';
import { createGobbleSounds } from './sound.js';
import { stageShot } from './shot-stager.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createEscapeWorld(seed);
const painter = createPainter(canvas);
const sounds = createGobbleSounds();

function readBest(key) {
  try {
    return Number.parseInt(window.localStorage.getItem(key) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Storage can be off: the best then lasts this visit only.
  }
}

world.best = readBest(BEST_KEY);
world.bestDistance = readBest(BEST_DISTANCE_KEY);

function runShot(name) {
  const staged = stageShot(name, world);
  if (world.outcome) {
    world.score = Math.floor(world.score);
  }
  let painted = 0;
  function paint() {
    painter.draw(world, staged.screen, world.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Test hooks (read-only): the play-test script reads the screen and the run.
  window.__gobbleScreen = () => screen;
  window.__gobbleState = () => worldSummary(world);

  function announce(message) {
    status.textContent = message;
  }

  function startRun() {
    resetEscapeWorld(world, Math.floor(Math.random() * 4294967296));
    world.best = readBest(BEST_KEY);
    world.bestDistance = readBest(BEST_DISTANCE_KEY);
    accumulator = 0;
    screen = SCREEN_PLAY;
    sounds.unlock();
    sounds.gobble();
    announce(`Playing. ${LIVES} lives. Escape at 1200 metres.`);
  }

  function endRun() {
    screen = SCREEN_END;
    const summary = worldSummary(world);
    if (summary.score > readBest(BEST_KEY)) saveBest(BEST_KEY, summary.score);
    if (summary.distance > readBest(BEST_DISTANCE_KEY)) saveBest(BEST_DISTANCE_KEY, summary.distance);
    world.best = readBest(BEST_KEY);
    world.bestDistance = readBest(BEST_DISTANCE_KEY);
    if (world.outcome === 'escaped') sounds.escaped();
    else sounds.caught();
    announce(`${world.outcome === 'escaped' ? 'Escaped' : 'Caught'}. Score ${summary.score}. Distance ${summary.distance} metres.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const jump = Boolean(actions & ACTION_JUMP);
    const dash = Boolean(actions & ACTION_DASH);
    const hide = Boolean(actions & ACTION_HIDE);
    if (actions & ACTION_MUTE) {
      const muted = sounds.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_END) {
      if (actions & ACTION_CONFIRM) startRun();
      return { jump: false, dash: false, hide: false };
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return { jump: false, dash: false, hide: false };
    }
    if ((actions & (ACTION_PAUSE | ACTION_CONFIRM)) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return { jump: false, dash: false, hide: false };
    }
    return { jump, dash, hide };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const stepInput = { actions: handleActions(), nudge: input.nudge(), mouseJump: false, mouseHide: input.mouseHeldLow() };
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const event = stepEscapeWorld(world, stepInput, STEP);
        accumulator -= STEP;
        if (event === 'hit') {
          sounds.thud();
          announce(world.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.lives} lives left.`);
        } else if (event === 'jump') sounds.jump();
        else if (event === 'dash') sounds.dash();
        else if (event === 'hide') sounds.spotted();
        else if (event === 'caught' || event === 'escaped') {
          endRun();
          break;
        }
        if (world.outcome) {
          endRun();
          break;
        }
      }
    } else {
      accumulator = 0;
    }
    painter.draw(world, screen, world.time);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
