// Wordweave's screen: builds the card hand once and repaints the HUD, the chain,
// the message bar and the overlays from the world on every frame.
import { MIN_OVERLAP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, handOverlaps } from './world.js';

const $ = (id) => document.getElementById(id);

/** Build the five card slots once; later updates only change their text and classes. */
export function buildBoard(onPlay, onSwap, onFresh) {
  const hand = $('hand');
  hand.innerHTML = '';
  for (let index = 0; index < 5; index += 1) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.dataset.index = String(index);
    card.innerHTML = '<span class="card-key"></span><span class="card-word"></span><span class="card-link"></span><span class="card-swap" title="Swap this card (−5 pts)">↻</span>';
    card.addEventListener('click', (event) => {
      if (event.target.classList.contains('card-swap')) {
        event.stopPropagation();
        onSwap(index);
      } else {
        onPlay(index);
      }
    });
    hand.appendChild(card);
  }
  $('btn-fresh').addEventListener('click', () => onFresh());
}

/** Repaint everything the player sees from the world's current state. */
export function render(world) {
  $('hud-score').textContent = String(world.score);
  $('hud-combo').textContent = `×${(1 + 0.1 * world.combo).toFixed(1)}`;
  $('hud-links').textContent = String(world.links);
  $('hud-best').textContent = String(world.best);
  $('hud-time').textContent = String(Math.ceil(world.timeLeft));
  const fill = $('timer-fill');
  fill.style.width = `${Math.max(0, (world.timeLeft / 90) * 100)}%`;
  fill.classList.toggle('low', world.timeLeft <= 10);
  $('swap-count').textContent = `· ${world.swapsLeft} swap${world.swapsLeft === 1 ? '' : 's'} left (−5 pts each)`;

  renderChain(world);
  renderHand(world);
  renderMessage(world);
  renderGain(world);
  $('btn-fresh').hidden = !(world.screen === SCREEN_PLAY && world.stuck);

  $('overlay-title').hidden = world.screen !== SCREEN_TITLE && !world.showHowto;
  $('overlay-over').hidden = world.screen !== SCREEN_OVER;
  if (world.screen === SCREEN_TITLE) $('title-best').textContent = String(world.best);
  if (world.screen === SCREEN_OVER) renderResults(world);
  $('status').textContent = world.message.text;
}

/** The chain as letter tiles; the last link's shared letters glow gold. */
function renderChain(world) {
  const chainEl = $('chain');
  chainEl.innerHTML = '';
  if (world.chain === '') {
    chainEl.textContent = '—';
    $('chain-count').textContent = '';
    $('chain-words').textContent = '';
    return;
  }
  const last = world.chainWords[world.chainWords.length - 1];
  const overlapStart = last && last.overlap > 0 ? world.chain.length - last.word.length : -1;
  for (let index = 0; index < world.chain.length; index += 1) {
    const tile = document.createElement('span');
    tile.className = 'tile';
    tile.textContent = world.chain[index];
    if (overlapStart >= 0 && index >= overlapStart && index < overlapStart + last.overlap) {
      tile.classList.add('overlap');
    }
    if (index === 0) tile.classList.add('first');
    chainEl.appendChild(tile);
  }
  const totalWords = world.chainWords.length + world.segments.reduce((sum, segment) => sum + segment.words.length, 0);
  const totalLetters = world.chain.length + world.segments.reduce((sum, segment) => sum + segment.chain.length, 0);
  $('chain-count').textContent = `· ${totalLetters} letters woven · ${totalWords} word${totalWords === 1 ? '' : 's'}`;
  const segments = world.segments.map((segment) => segment.words.join(' → '));
  const current = world.chainWords.map((entry) => entry.word).join(' → ');
  $('chain-words').textContent = [...segments, current].filter((part) => part !== '').join('  ✂  ');
}

/** Each card shows its word, whether it links, and by how many letters. */
function renderHand(world) {
  const overlaps = handOverlaps(world);
  const cards = $('hand').children;
  for (let index = 0; index < cards.length; index += 1) {
    const card = cards[index];
    const word = world.hand[index] ?? '';
    const overlap = overlaps[index] ?? 0;
    const playable = world.screen === SCREEN_PLAY && overlap >= MIN_OVERLAP;
    card.classList.toggle('playable', playable);
    card.classList.toggle('dead', world.screen === SCREEN_PLAY && !playable);
    card.classList.toggle('selected', world.selected === index);
    card.querySelector('.card-key').textContent = String(index + 1);
    card.querySelector('.card-word').textContent = word;
    const link = card.querySelector('.card-link');
    if (world.screen !== SCREEN_PLAY || word === '') {
      link.textContent = '';
    } else if (playable) {
      link.textContent = `links +${overlap} ✓`;
    } else {
      link.textContent = 'no link ✕';
    }
  }
}

function renderMessage(world) {
  const message = $('message');
  message.textContent = world.message.text;
  message.className = `message ${world.message.kind}`;
}

function renderGain(world) {
  const gain = $('gain');
  if (!world.lastGain || world.screen !== SCREEN_PLAY) {
    gain.hidden = true;
    return;
  }
  gain.hidden = false;
  gain.textContent = `+${world.lastGain.points}  ${world.lastGain.word} (+${world.lastGain.overlap} link${world.lastGain.golden ? ' · GOLDEN!' : ''}${world.lastGain.speedBonus ? ' · quick!' : ''})`;
}

function renderResults(world) {
  $('final-score').textContent = String(world.score);
  const chainEl = $('final-chain');
  chainEl.innerHTML = '';
  const allChains = [...world.segments.map((segment) => segment.chain), world.chain];
  const longestChain = allChains.reduce((best, chain) => (chain.length > best.length ? chain : best), '');
  for (let index = 0; index < longestChain.length; index += 1) {
    const tile = document.createElement('span');
    tile.className = 'tile';
    tile.textContent = longestChain[index];
    chainEl.appendChild(tile);
  }
  $('stat-links').textContent = String(world.links);
  const longest = Math.max(world.chain.length, ...world.segments.map((segment) => segment.chain.length));
  $('stat-chain').textContent = `${longest} letters`;
  $('stat-overlap').textContent = `${world.bestOverlap} letters`;
  $('stat-combo').textContent = `×${(1 + 0.1 * world.bestCombo).toFixed(1)}`;
  $('stat-word').textContent = world.longestWord || '—';
  const attempts = world.links + world.misses;
  $('stat-accuracy').textContent = attempts === 0 ? '—' : `${Math.round((world.links / attempts) * 100)}% (${world.links}/${attempts})`;
  $('new-best').hidden = !(world.score > 0 && world.score >= world.best);
}
