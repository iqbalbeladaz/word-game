// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh round for a fixed amount of game time, steered by the
// autopilot (always the highest-scoring card in hand), so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, autopilot, freshChain, playCard, startRound, tick } from './world.js';

const PLAY_SECONDS = 38;
const STEP = 0.25;
const LINK_EVERY_SECONDS = 2.5;

/** Set `world` to the named scene and return the screen to show over it. */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'end') {
    world.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  startRound(world);
  const target = name === 'end' ? Infinity : PLAY_SECONDS;
  // The end scene plays until the clock really runs out: a golden link adds
  // seconds, so a fixed number of simulated seconds may not finish the round.
  const cap = name === 'end' ? 1200 : PLAY_SECONDS;
  let sinceLink = LINK_EVERY_SECONDS;
  for (let elapsed = 0; elapsed < cap; elapsed += STEP) {
    tick(world, STEP);
    if (world.screen === SCREEN_OVER) break;
    sinceLink += STEP;
    if (sinceLink >= LINK_EVERY_SECONDS) {
      sinceLink = 0;
      if (world.stuck) {
        freshChain(world);
      } else {
        const pick = autopilot(world);
        if (pick >= 0) playCard(world, pick);
      }
    }
    if (name !== 'end' && elapsed >= target) break;
  }
  return { screen: world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
}
