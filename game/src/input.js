// Keyboard + mouse input. Keys are edge-triggered actions (jump, dash, hide,
// confirm, pause, mute) plus a held left/right for nudging the turkey; the mouse
// clicks the on-screen buttons and steers with a click (jump) or a click-and-hold
// on the lower half (duck/hide). takeActions() drains the edge queue each frame.
export const ACTION_JUMP = 1;
export const ACTION_DASH = 2;
export const ACTION_HIDE = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_MUTE = 32;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const HIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyX']);
const CONFIRM_KEYS = new Set(['Enter', 'KeyR']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  let queued = 0;
  let heldLeft = false;
  let heldRight = false;
  let mouseDown = false;
  let mouseDownY = 0;

  function queue(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (JUMP_KEYS.has(event.code)) { queue(ACTION_JUMP); event.preventDefault(); }
    else if (HIDE_KEYS.has(event.code)) { queue(ACTION_HIDE); event.preventDefault(); }
    else if (DASH_KEYS.has(event.code)) { queue(ACTION_DASH); event.preventDefault(); }
    else if (CONFIRM_KEYS.has(event.code)) { queue(ACTION_CONFIRM); event.preventDefault(); }
    else if (PAUSE_KEYS.has(event.code)) { queue(ACTION_PAUSE); event.preventDefault(); }
    else if (MUTE_KEYS.has(event.code)) { queue(ACTION_MUTE); }
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') heldLeft = true;
    if (event.code === 'ArrowRight' || event.code === 'KeyD') heldRight = true;
  }

  function onKeyUp(event) {
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') heldLeft = false;
    if (event.code === 'ArrowRight' || event.code === 'KeyD') heldRight = false;
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    mouseDown = true;
    mouseDownY = (event.clientY - rect.top) / rect.height;
    // A click anywhere counts as confirm on the menus and as a jump in play;
    // holding low on the screen ducks behind the nearest hay bale instead.
    queue(ACTION_CONFIRM);
    if (mouseDownY < 0.62) queue(ACTION_JUMP);
    else queue(ACTION_HIDE);
  }

  function onPointerUp() {
    mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  return {
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    nudge() {
      if (heldLeft && !heldRight) return -1;
      if (heldRight && !heldLeft) return 1;
      return 0;
    },
    mouseHeldLow() {
      return mouseDown && mouseDownY >= 0.62;
    },
  };
}
