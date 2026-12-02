// Keyboard and button input: number keys play a card, S swaps the selected card,
// H opens how-to-play, R starts a new round, Enter starts from the title screen.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, freshChain, playCard, startRound, swapCard } from './world.js';

/**
 * Wire the page's controls to the world. `hooks` is what the host (main.js) does
 * after each action: re-render, and open/close the how-to overlay.
 */
export function bindInput(world, hooks) {
  document.getElementById('btn-start').addEventListener('click', () => {
    startRound(world);
    hooks.afterAction();
  });
  document.getElementById('btn-again').addEventListener('click', () => {
    startRound(world);
    hooks.afterAction();
  });

  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'enter' && world.screen === SCREEN_TITLE) {
      startRound(world);
      hooks.afterAction();
      return;
    }
    if (key === 'h') {
      hooks.toggleHowto();
      return;
    }
    if (key === 'r' && (world.screen === SCREEN_PLAY || world.screen === SCREEN_OVER)) {
      startRound(world);
      hooks.afterAction();
      return;
    }
    if (world.screen !== SCREEN_PLAY) return;
    if (key >= '1' && key <= '5') {
      const index = Number(key) - 1;
      world.selected = index;
      playCard(world, index);
      hooks.afterAction();
      return;
    }
    if (key === 's' && world.selected >= 0) {
      swapCard(world, world.selected);
      hooks.afterAction();
      return;
    }
    if (key === 'b' && world.stuck) {
      freshChain(world);
      hooks.afterAction();
    }
  });
}
