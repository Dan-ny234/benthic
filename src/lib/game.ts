import { PROMPTS, type AcceptedAnswer, type Category, type Prompt, type Tier } from '../data/questions'

export interface TierInfo {
  tier: Tier
  name: string
  points: number
  color: string
  blurb: string
}

export const TIERS: TierInfo[] = [
  { tier: 1, name: 'Stock', points: 10, color: '#8fd6c6', blurb: 'The first part off the shelf' },
  { tier: 2, name: 'Standard', points: 15, color: '#9fd7f0', blurb: 'A sound, familiar choice' },
  { tier: 3, name: 'Machined', points: 30, color: '#b9c9ff', blurb: 'Needs a real workshop answer' },
  { tier: 4, name: 'Precision', points: 60, color: '#ffd166', blurb: 'Specific and less typed' },
  { tier: 5, name: 'Prototype', points: 85, color: '#ff9b7a', blurb: 'You have been in the lab' },
  { tier: 6, name: 'One in a Krillion', points: 100, color: '#ff5d8f', blurb: 'The answer that sinks to the floor' },
]

export const MAX_SCORE = 700
export const MAX_DEPTH = 7000
export const ROUND_LENGTH = 7
export const READ_SECONDS = 3
export const ANSWER_SECONDS = 25

export const tierInfo = (tier: Tier): TierInfo => TIERS[tier - 1]
export const depthFromScore = (score: number) => Math.min(MAX_DEPTH, score * 10)
export const depthForPoints = (points: number) => points * 10

/* ------------------------------------------------------------ the strata */

export interface Stratum {
  at: number
  name: string
  note: string
  side: 'left' | 'right'
}

export const STRATA: Stratum[] = [
  { at: 120, name: 'SURFACE YARD', note: 'Hand tools, simple machines, obvious answers', side: 'left' },
  { at: 720, name: 'MACHINE LAYER', note: 'Gears, bearings, shafts and linkages', side: 'right' },
  { at: 1740, name: 'POWER LAYER', note: 'Motors, converters and the grid above', side: 'left' },
  { at: 2960, name: 'STRUCTURE LAYER', note: 'Loads, materials and things that must stand', side: 'right' },
  { at: 4180, name: 'PROCESS LAYER', note: 'Reactors, separations and plant', side: 'left' },
  { at: 5420, name: 'CONTROL ABYSS', note: 'Embedded systems, networks and simulation', side: 'right' },
  { at: 6480, name: 'FOUNDRY FLOOR', note: 'Only the rarest answers reach the bottom', side: 'left' },
]

export function zoneFor(depth: number): Stratum {
  let current = STRATA[0]
  for (const stratum of STRATA) {
    if (depth >= stratum.at) current = stratum
  }
  return current
}

/* --------------------------------------------------------------- matching */

function normalise(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^the /, '')
}

/**
 * Returns the forms that should be compared for one answer or guess:
 * the written form, a singular/plural variant, and a compact form with
 * spaces removed so "ballbearing" still lands on "ball bearing".
 */
function variants(value: string): Set<string> {
  const set = new Set<string>([value])
  if (value.includes(' ')) set.add(value.replace(/\s+/g, ''))
  if (value.length > 3 && value.endsWith('ies')) set.add(`${value.slice(0, -3)}y`)
  if (value.length > 3 && value.endsWith('s') && !value.endsWith('ss')) set.add(value.slice(0, -1))
  if (value.length > 4 && value.endsWith('es')) set.add(value.slice(0, -2))
  if (value.length > 4 && value.endsWith('ed')) set.add(value.slice(0, -2))
  if (value.length > 5 && value.endsWith('ing')) set.add(value.slice(0, -3))
  return set
}

/** Damerau-Levenshtein distance, optimised for the short strings used here. */
function editDistance(left: string, right: string): number {
  const rows = left.length + 1
  const cols = right.length + 1
  const grid: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0))
  for (let row = 0; row < rows; row += 1) grid[row][0] = row
  for (let col = 0; col < cols; col += 1) grid[0][col] = col
  for (let row = 1; row < rows; row += 1) {
    for (let col = 1; col < cols; col += 1) {
      const cost = left[row - 1] === right[col - 1] ? 0 : 1
      grid[row][col] = Math.min(
        grid[row - 1][col] + 1,
        grid[row][col - 1] + 1,
        grid[row - 1][col - 1] + cost,
      )
      if (
        row > 1 &&
        col > 1 &&
        left[row - 1] === right[col - 2] &&
        left[row - 2] === right[col - 1]
      ) {
        grid[row][col] = Math.min(grid[row][col], grid[row - 2][col - 2] + cost)
      }
    }
  }
  return grid[left.length][right.length]
}

function allowedTypos(length: number): number {
  if (length < 4) return 0
  if (length < 9) return 1
  return 2
}

export interface AnswerMatch {
  answer: AcceptedAnswer
  corrected: boolean
  distance: number
}

/**
 * Exact matching first, then a deliberately conservative autocorrect pass.
 * A typo is only accepted when it is close, shares the first letter and is
 * clearly the closest answer in the prompt. Ambiguous near-misses are
 * rejected instead of guessed, which keeps false positives out.
 */
export function findAnswer(prompt: Prompt, guess: string): AnswerMatch | null {
  const cleaned = normalise(guess)
  if (!cleaned) return null
  const guesses = variants(cleaned)

  for (const answer of prompt.answers) {
    for (const form of [answer.text, ...(answer.aliases ?? [])]) {
      for (const candidate of variants(normalise(form))) {
        if (guesses.has(candidate)) return { answer, corrected: false, distance: 0 }
      }
    }
  }

  type Scored = { answer: AcceptedAnswer; distance: number }
  const scored: Scored[] = []
  for (const answer of prompt.answers) {
    let best = Number.POSITIVE_INFINITY
    for (const form of [answer.text, ...(answer.aliases ?? [])]) {
      for (const candidate of variants(normalise(form))) {
        for (const typed of guesses) {
          if (!typed || !candidate) continue
          if (typed[0] !== candidate[0] && Math.abs(typed.length - candidate.length) > 1) continue
          const distance = editDistance(typed, candidate)
          if (distance < best) best = distance
        }
      }
    }
    if (Number.isFinite(best)) scored.push({ answer, distance: best })
  }
  scored.sort((a, b) => a.distance - b.distance)

  const first = scored[0]
  const second = scored[1]
  if (!first) return null

  const longest = Math.max(cleaned.length, normalise(first.answer.text).length)
  const allowed = allowedTypos(longest)
  if (allowed === 0 || first.distance === 0 || first.distance > allowed) return null

  // If another answer is just as close, there is no safe correction.
  if (second && second.distance <= first.distance) return null

  const similarity = 1 - first.distance / longest
  if (similarity < 0.74) return null

  const firstLetter = normalise(first.answer.text)[0]
  if (cleaned[0] !== firstLetter) return null

  return { answer: first.answer, corrected: true, distance: first.distance }
}

/* ------------------------------------------------------------ round picks */

function hash(value: string): number {
  let h = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = t
    r = Math.imul(r ^ (r >>> 15), r | 1)
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function pickRound(category: Category | 'Mixed', seed?: number): Prompt[] {
  const random = mulberry32(seed ?? Math.floor(Math.random() * 0xffffffff))
  if (category !== 'Mixed') {
    return shuffle(
      PROMPTS.filter((prompt) => prompt.category === category),
      random,
    ).slice(0, ROUND_LENGTH)
  }

  // Mixed dives take one prompt from each branch before taking a second.
  const branches = new Map<Category, Prompt[]>()
  for (const prompt of PROMPTS) {
    const bucket = branches.get(prompt.category) ?? []
    bucket.push(prompt)
    branches.set(prompt.category, bucket)
  }
  const queues = [...branches.values()].map((bucket) => shuffle(bucket, random))
  const picked: Prompt[] = []
  let cursor = 0
  while (picked.length < ROUND_LENGTH && queues.some((queue) => queue.length > 0)) {
    const queue = queues[cursor % queues.length]
    const next = queue.pop()
    if (next) picked.push(next)
    cursor += 1
  }
  return shuffle(picked, random).slice(0, ROUND_LENGTH)
}

export function dailyRound(category: Category | 'Mixed', date = new Date()): Prompt[] {
  const key = localDateKey(date)
  return pickRound(category, hash(`benthic:${key}:${category}`))
}

/* ---------------------------------------------------------------- storage */

export interface SavedState {
  bestScore: number
  bestDepth: number
  bestTier: number
  rounds: number
  daily: Record<string, number>
}

const STORAGE_KEY = 'benthic.v1'

export function loadState(): SavedState {
  const empty: SavedState = { bestScore: 0, bestDepth: 0, bestTier: 0, rounds: 0, daily: {} }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return empty
    const parsed = JSON.parse(raw) as Partial<SavedState>
    return {
      bestScore: Number(parsed.bestScore) || 0,
      bestDepth: Number(parsed.bestDepth) || 0,
      bestTier: Number(parsed.bestTier) || 0,
      rounds: Number(parsed.rounds) || 0,
      daily: parsed.daily && typeof parsed.daily === 'object' ? parsed.daily : {},
    }
  } catch {
    return empty
  }
}

export function saveState(state: SavedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Private mode or a full quota: the round still works, it just won't persist.
  }
}

export function recordRound(
  state: SavedState,
  score: number,
  bestTier: number,
  dailyKey?: string,
): SavedState {
  const next: SavedState = {
    ...state,
    rounds: state.rounds + 1,
    bestScore: Math.max(state.bestScore, score),
    bestDepth: Math.max(state.bestDepth, depthFromScore(score)),
    bestTier: Math.max(state.bestTier, bestTier),
    daily: { ...state.daily },
  }
  if (dailyKey) {
    next.daily[dailyKey] = Math.max(next.daily[dailyKey] ?? 0, score)
  }
  saveState(next)
  return next
}

export function dailyStreak(daily: Record<string, number>, today = new Date()): number {
  const cursor = new Date(today)
  if (daily[localDateKey(cursor)] === undefined) {
    cursor.setDate(cursor.getDate() - 1)
  }
  let streak = 0
  while (daily[localDateKey(cursor)] !== undefined) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export interface RoundEntry {
  prompt: Prompt
  guess: string
  answer: AcceptedAnswer | null
  points: number
  timedOut: boolean
  corrected: boolean
}

export function shareText(score: number, entries: RoundEntry[], category: Category | 'Mixed'): string {
  const depth = depthFromScore(score).toLocaleString('en-GB')
  const tierCounts = new Map<string, number>()
  for (const entry of entries) {
    if (!entry.answer) continue
    const info = tierInfo(entry.answer.tier)
    tierCounts.set(info.name, (tierCounts.get(info.name) ?? 0) + 1)
  }
  const breakdown = [...tierCounts.entries()].map(([name, count]) => `${name} ×${count}`).join(' · ')
  const best = entries.reduce((top, entry) => Math.max(top, entry.answer?.tier ?? 0), 0)
  return [
    `BENTHIC — ${category} dive`,
    `${depth} m · ${score}/${MAX_SCORE} pts`,
    breakdown || 'No valid answers this time',
    best === 6 ? 'I found a one in a krillion.' : zoneFor(depthFromScore(score)).name,
    '',
    'Seven prompts. One deep answer.',
    'https://benthic-delta.vercel.app',
  ].join('\n')
}
