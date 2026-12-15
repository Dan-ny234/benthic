# Benthic

**The engineering dive.** Seven prompts, one deep answer.

Benthic is a daily engineering quiz in the open-answer rarity format: every prompt has a set of
accepted answers, each sitting in a rarity tier. Name one valid answer. The rarer it is, the deeper
the bathysphere sinks — from the surface yard down to the foundry floor.

- **Branches:** Mechanical, Electrical, Civil, Materials, Chemical, Systems
- **Rounds:** seven prompts, 25 seconds each, no multiple choice
- **Answer base:** 72 prompts with 940+ accepted answers/aliases
- **Scoring:** 10–100 points per answer, mapped to 0–7,000 m of depth
- **Daily dive:** a deterministic seven-prompt round seeded by the local date
- **Matching:** normalised answers plus conservative typo autocorrect (close, unambiguous misspellings only)
- **Offline-ready:** installable PWA with a precached app shell
- **No account, no analytics, no backend** — progress lives in `localStorage`

## Stack

React 19 · TypeScript · Vite 8 · hand-written CSS · local VT323/Outfit/JetBrains Mono fonts.
No UI or state libraries.

## Run locally

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Project layout

```
src/
  data/questions.ts   engineering prompts and tiered accepted answers
  lib/game.ts         matching/autocorrect, seeding, scoring, daily streak, storage
  screens/Home.tsx    landing page, branch grid, how-to-play
  screens/Dive.tsx    read → answer → reveal flow with a sinking depth world
  screens/Result.tsx  dive curve, tier strip, answer review, share
  components/         logo, category glyphs, pixel bathysphere
  index.css           Krillion-inspired pixel/CRT theme and layout
public/
  sw.js               runtime offline cache
  manifest.webmanifest
  icons/              generated PNG app icons
```

## Answer matching

Guesses are normalised (case, accents, punctuation, common plurals/spacing) and compared against
each answer's canonical text and aliases. If there is no exact match, a conservative autocorrect
pass accepts a close typo only when it is unambiguous (small edit distance, same first letter,
clear best match). Ambiguous near-misses are rejected to avoid false positives.

## Credits

An independent engineering quiz inspired by open-answer rarity games (including Krillion's sinking
presentation). Not affiliated with Krillion. Prompt sets, tiers and copy are original to this
project.

Built by [Daniel](https://github.com/Dan-ny234).
