# Benthic

**A STEM knowledge dive.** Seven prompts, one deep answer.

Benthic is a daily science and engineering quiz in the open-answer rarity format: every prompt
has a set of accepted answers, each sitting in a rarity tier. Name one valid answer. The rarer it
is, the deeper you dive — from the sunlit shelf down to the hadal trench.

- **Subjects:** physics, chemistry, biology, mathematics, engineering and general science
- **Rounds:** seven prompts, 25 seconds each, no multiple choice
- **Scoring:** 10–100 points per answer, mapped to 0–7,000 m of depth
- **Daily dive:** a deterministic seven-prompt round seeded by the local date
- **Offline-ready:** installable PWA with a precached app shell
- **No account, no analytics, no backend** — progress lives in `localStorage`

## Stack

React 19 · TypeScript · Vite 8 · hand-written CSS · local Outfit/JetBrains Mono fonts.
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
  data/questions.ts   60 prompts and their tiered accepted answers
  lib/game.ts         matching, seeding, scoring, daily streak, storage
  screens/Home.tsx    landing page, subject grid, how-to-play
  screens/Dive.tsx    read → answer → reveal flow with timers
  screens/Result.tsx  dive curve, tier strip, answer review, share
  components/         logo, category glyphs, depth meter
  index.css           theme tokens and all layout
public/
  sw.js               runtime offline cache
  manifest.webmanifest
  icons/              generated PNG app icons
```

## Answer matching

Guesses are normalised (case, accents, punctuation, simple plurals) and compared against each
answer's canonical text and aliases. It is intentionally generous, not fuzzy: a technically valid
answer that is not in the curated set will not score. Accepted sets are editorial, not
crowd-sampled.

## Credits

An independent quiz inspired by open-answer rarity games. Not affiliated with Krillion.
Prompt sets, tiers and copy are original to this project.
