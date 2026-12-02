// Wordweave's bootstrap: read ?seed= and ?shot=, stage a screenshot scene or start
// the live game loop, and keep the clock running while a round is in progress.
import { SHOT_SEED } from './config.js';
import { bindInput } from './input.js';
import { buildBoard, render } from './render.js';
import { stageShot } from './shots.js';
import { SCREEN_PLAY, createWorld, freshChain, playCard, swapCard, tick } from './world.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? SHOT_SEED) || SHOT_SEED;
const shot = params.get('shot');
const world = createWorld(seed);
world.showHowto = false;

buildBoard(
  (index) => {
    world.selected = index;
    playCard(world, index);
    render(world);
  },
  (index) => {
    swapCard(world, index);
    render(world);
  },
  () => {
    freshChain(world);
    render(world);
  },
);

bindInput(world, {
  afterAction: () => render(world),
  toggleHowto: () => {
    world.showHowto = !world.showHowto;
    render(world);
  },
});

if (shot !== null) {
  // A screenshot scene: stage it once and hold the frame, no live clock.
  stageShot(shot, world);
  render(world);
} else {
  let last = performance.now();
  const loop = (now) => {
    const seconds = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (world.screen === SCREEN_PLAY && !world.showHowto) tick(world, seconds);
    render(world);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
