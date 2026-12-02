// Wordweave's rules as pure state: the chain, the hand, the clock and the score.
// The renderer only reads this; input only calls playCard, swapCard, tick and startRound.
import {
  GOLDEN_BONUS_SECONDS,
  GOLDEN_OVERLAP,
  HAND_SIZE,
  MAX_SWAPS,
  MIN_OVERLAP,
  POINTS_PER_LETTER,
  POINTS_PER_OVERLAP,
  ROUND_SECONDS,
  SPEED_BONUS_POINTS,
  SPEED_BONUS_SECONDS,
  SWAP_COST,
} from './config.js';
import { WORDS, mergeChain, overlapOf } from './words.js';
import { makeRandom, shuffle } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** A fresh world: title screen, nothing played yet. */
export function createWorld(seed) {
  return {
    seed,
    random: makeRandom(seed),
    screen: SCREEN_TITLE,
    chain: '',
    chainWords: [],
    hand: [],
    deck: [],
    used: new Set(),
    score: 0,
    combo: 0,
    bestCombo: 0,
    links: 0,
    misses: 0,
    swapsLeft: MAX_SWAPS,
    timeLeft: ROUND_SECONDS,
    elapsed: 0,
    lastLinkAt: -Infinity,
    bestOverlap: 0,
    longestWord: '',
    segments: [],
    stuck: false,
    message: { text: 'Pick a word that links onto the chain.', kind: 'info' },
    lastGain: null,
    selected: -1,
    best: loadBest(),
  };
}

function loadBest() {
  try {
    return Number(window.localStorage.getItem('wordweave-best') ?? 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem('wordweave-best', String(score));
  } catch {
    // A private window or a blocked store: the round still plays.
  }
}

/** The overlap each hand card has with the chain's end (0 when it cannot link). */
export function handOverlaps(world) {
  return world.hand.map((word) => overlapOf(world.chain, word));
}

/** Begin a round: a seed word starts the chain and five cards are dealt. */
export function startRound(world) {
  world.deck = shuffle(WORDS, world.random);
  world.used = new Set();
  world.chainWords = [];
  world.chain = '';
  world.score = 0;
  world.combo = 0;
  world.bestCombo = 0;
  world.links = 0;
  world.misses = 0;
  world.swapsLeft = MAX_SWAPS;
  world.timeLeft = ROUND_SECONDS;
  world.elapsed = 0;
  world.lastLinkAt = -Infinity;
  world.bestOverlap = 0;
  world.longestWord = '';
  world.segments = [];
  world.stuck = false;
  world.lastGain = null;
  world.selected = -1;
  const seedWord = pickSeedWord(world);
  world.chain = seedWord;
  world.chainWords.push({ word: seedWord, overlap: 0 });
  world.used.add(seedWord);
  world.hand = [];
  for (let index = 0; index < HAND_SIZE; index += 1) world.hand.push(drawWord(world));
  ensurePlayable(world);
  updateStuck(world);
  world.message = { text: `The chain starts with ${seedWord} — link a word onto its ending!`, kind: 'info' };
  world.screen = SCREEN_PLAY;
}

/** Draw the next unused word from the deck, reshuffling the unused words when it runs dry. */
function drawWord(world) {
  if (world.deck.length === 0) {
    const fresh = WORDS.filter((word) => !world.used.has(word));
    world.deck = shuffle(fresh.length > 0 ? fresh : WORDS, world.random);
    if (fresh.length === 0) world.used = new Set();
  }
  const word = world.deck.pop();
  world.used.add(word);
  return word;
}

/** A word the chain can grow from: some unused word shares 2+ letters with its ending. */
function hasContinuation(word, used) {
  return WORDS.some((candidate) => candidate !== word && !used.has(candidate) && overlapOf(word, candidate) >= MIN_OVERLAP);
}

/** Pick a seed word that can actually be linked onto, so a round never opens stuck. */
function pickSeedWord(world) {
  for (let index = 0; index < world.deck.length; index += 1) {
    const candidate = world.deck[index];
    if (hasContinuation(candidate, world.used)) {
      world.deck.splice(index, 1);
      return candidate;
    }
  }
  return drawWord(world);
}

/**
 * A chain is stuck when no unused word anywhere links onto it — not just none in
 * hand. The player then starts a fresh chain instead of staring at dead cards.
 */
function updateStuck(world) {
  world.stuck = !WORDS.some((candidate) => !world.used.has(candidate) && overlapOf(world.chain, candidate) >= MIN_OVERLAP);
  if (world.stuck) {
    world.message = {
      text: `No word links onto …${world.chain.slice(-3)} — start a fresh chain! Your score stays.`,
      kind: 'bad',
    };
  }
}

/** Start a fresh chain segment: the old chain is banked, the combo resets, play goes on. */
export function freshChain(world) {
  if (world.screen !== SCREEN_PLAY || !world.stuck) return { ok: false, reason: 'not-stuck' };
  world.segments.push({ chain: world.chain, words: world.chainWords.map((entry) => entry.word) });
  world.chainWords = [];
  world.combo = 0;
  world.lastGain = null;
  const seedWord = pickSeedWord(world);
  world.chain = seedWord;
  world.chainWords.push({ word: seedWord, overlap: 0 });
  world.used.add(seedWord);
  world.hand = [];
  for (let index = 0; index < HAND_SIZE; index += 1) world.hand.push(drawWord(world));
  ensurePlayable(world);
  updateStuck(world);
  if (!world.stuck) {
    world.message = { text: `Fresh chain from ${seedWord} — link a word onto its ending!`, kind: 'info' };
  }
  world.selected = -1;
  return { ok: true };
}

/** When no card in hand can link, swap one card for a word from the deck that can. */
function ensurePlayable(world) {
  if (world.hand.some((word) => overlapOf(world.chain, word) >= MIN_OVERLAP)) return false;
  for (let index = 0; index < world.deck.length; index += 1) {
    const candidate = world.deck[index];
    if (overlapOf(world.chain, candidate) >= MIN_OVERLAP && !world.hand.includes(candidate)) {
      world.deck.splice(index, 1);
      const replaced = Math.floor(world.random() * world.hand.length);
      world.deck.push(world.hand[replaced]);
      world.hand[replaced] = candidate;
      world.used.add(candidate);
      return true;
    }
  }
  return false;
}

/**
 * Play the card at `index` onto the chain. Returns what happened, so the renderer
 * can show the points, the overlap and the reason a card could not link.
 */
export function playCard(world, index) {
  if (world.screen !== SCREEN_PLAY || index < 0 || index >= world.hand.length) {
    return { ok: false, reason: 'not-playing' };
  }
  const word = world.hand[index];
  const overlap = overlapOf(world.chain, word);
  if (overlap < MIN_OVERLAP) {
    world.misses += 1;
    world.combo = 0;
    world.lastGain = null;
    const tail = world.chain.slice(-3);
    world.message = {
      text: `${word} cannot link — it must start with the chain's ending letters (…${tail}). Try a green card!`,
      kind: 'bad',
    };
    return { ok: false, reason: 'no-overlap', overlap };
  }
  const added = word.length - overlap;
  world.combo += 1;
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  let points = added * POINTS_PER_LETTER + overlap * POINTS_PER_OVERLAP;
  points = Math.round(points * (1 + 0.1 * (world.combo - 1)));
  let speedBonus = false;
  if (world.links > 0 && world.elapsed - world.lastLinkAt <= SPEED_BONUS_SECONDS) {
    points += SPEED_BONUS_POINTS;
    speedBonus = true;
  }
  const golden = overlap >= GOLDEN_OVERLAP;
  if (golden) world.timeLeft = Math.min(ROUND_SECONDS, world.timeLeft + GOLDEN_BONUS_SECONDS);
  world.chain = mergeChain(world.chain, word, overlap);
  world.chainWords.push({ word, overlap });
  world.score += points;
  world.links += 1;
  world.lastLinkAt = world.elapsed;
  world.bestOverlap = Math.max(world.bestOverlap, overlap);
  if (word.length > world.longestWord.length) world.longestWord = word;
  world.lastGain = { points, word, overlap, golden, speedBonus };
  world.message = {
    text: golden
      ? `GOLDEN LINK! ${word} shares ${overlap} letters — +${GOLDEN_BONUS_SECONDS}s and ${points} points!`
      : speedBonus
        ? `Quick link! ${word} shares ${overlap} letters — ${points} points (includes +${SPEED_BONUS_POINTS} speed bonus).`
        : `${word} links with ${overlap} shared letters — ${points} points!`,
    kind: 'good',
  };
  world.hand[index] = drawWord(world);
  ensurePlayable(world);
  updateStuck(world);
  world.selected = -1;
  return { ok: true, points, overlap, golden, speedBonus };
}

/** Swap the card at `index` for a fresh one: costs points, limited per round. */
export function swapCard(world, index) {
  if (world.screen !== SCREEN_PLAY || index < 0 || index >= world.hand.length) {
    return { ok: false, reason: 'not-playing' };
  }
  if (world.swapsLeft <= 0) {
    world.message = { text: 'No swaps left this round — play a green card instead.', kind: 'bad' };
    return { ok: false, reason: 'no-swaps' };
  }
  world.swapsLeft -= 1;
  world.score = Math.max(0, world.score - SWAP_COST);
  const old = world.hand[index];
  world.hand[index] = drawWord(world);
  ensurePlayable(world);
  updateStuck(world);
  if (!world.stuck) world.message = { text: `Swapped ${old} for ${world.hand[index]} (−${SWAP_COST} points, ${world.swapsLeft} swap${world.swapsLeft === 1 ? '' : 's'} left).`, kind: 'info' };
  world.selected = -1;
  return { ok: true };
}

/** Advance the clock; the round ends when it reaches zero. */
export function tick(world, seconds) {
  if (world.screen !== SCREEN_PLAY) return;
  world.elapsed += seconds;
  world.timeLeft -= seconds;
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    world.screen = SCREEN_OVER;
    if (world.score > world.best) {
      world.best = world.score;
      saveBest(world.score);
    }
  }
}

/** The autopilot the screenshot scenes use: the highest-scoring card in hand. */
export function autopilot(world) {
  let best = -1;
  let bestPoints = -1;
  for (let index = 0; index < world.hand.length; index += 1) {
    const overlap = overlapOf(world.chain, world.hand[index]);
    if (overlap < MIN_OVERLAP) continue;
    const points = (world.hand[index].length - overlap) * POINTS_PER_LETTER + overlap * POINTS_PER_OVERLAP;
    if (points > bestPoints) {
      bestPoints = points;
      best = index;
    }
  }
  return best;
}
