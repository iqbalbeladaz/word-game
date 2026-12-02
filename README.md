[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/iqbalbeladaz/word-game/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/iqbalbeladaz/word-game/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Wordweave — Link words, grow the chain

A word game people want to play: every word you play **melts into** the last one.
The chain is one long word you forge yourself — `GARDEN` + `DENIM` becomes
`GARDENIM`, because they share `DEN`. Hunt for the card that shares the most
letters, keep the chain alive for 90 seconds, and watch it grow.

Built for the make.fun bounty
[Build a Word Game People Want to Play](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## How to play

1. **Start:** the chain opens with one word, e.g. `GARDEN`.
2. **Link:** play a card whose first letters match the chain's ending letters —
   at least **2 shared letters**. `DENIM` links onto `GARDEN` because they
   share `DEN` → `GARDENIM`. Shared letters count once.
3. **Score:** every new letter is 10 points, every shared letter 25. Link fast
   for a speed bonus; link 4+ shared letters for a **GOLDEN LINK** worth
   +5 seconds.
4. **Keep the chain alive:** green cards can link, grey cards cannot. Swap a
   dead card for −5 points (3 swaps a round). A miss breaks your combo.
5. **Stuck?** If no word in the whole bank links onto the chain's ending,
   start a **fresh chain** — your score stays, only the combo resets.
6. **Round:** 90 seconds. When the clock hits zero, your chain is scored.

## The twist

Most word games ask you to guess a hidden word. Wordweave asks you to **build**
one: every word you play melts into the last, so the chain itself is the word
you are writing. Long overlaps are the prize — a 4-letter share is worth more
than any single word, and a chain that ends in a dead letter forces the
fresh-chain gamble: keep your score, lose your combo.

## Controls

- **Mouse:** click a card to play it, click ↻ on a card to swap it.
- **Keyboard:** `1–5` play a card · `S` swap the selected card ·
  `B` fresh chain when stuck · `H` how to play · `R` new round ·
  `Enter` start.

## Play it

No install, no network — just static files:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static HTTP server. The game runs in
desktop Chrome with keyboard and mouse. `?shot=start|play|end&seed=7` stages
the three screenshot scenes deterministically.

## Files

| Path | Job |
| --- | --- |
| `game/index.html` | The page: HUD, chain, hand, how-to-play and results panels |
| `game/styles.css` | All of the look: paper, ink tiles, gold overlap |
| `game/src/config.js` | Round length, hand size and scoring |
| `game/src/words.js` | The word bank and the overlap rules |
| `game/src/random.js` | Seeded shuffle, so a seed replays the same game |
| `game/src/world.js` | The rules as state: chain, hand, clock, score |
| `game/src/render.js` | The screen: paints the HUD, chain, cards and panels |
| `game/src/input.js` | Keyboard and button input |
| `game/src/shots.js` | The `?shot=` scenes the screenshots come from |
| `game/src/main.js` | Bootstrap and the game loop |
| `main.ts` | Hands `game/` and `screenshots/` in as `/output/dossier.json` |
| `screenshots/` | Real renders of the game in a browser |

## License

MIT — see [LICENSE](LICENSE).
