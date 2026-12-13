import { PROMPTS, type AcceptedAnswer, type Category, type Prompt, type Tier } from '../data/questions'

export interface TierInfo {
  tier: Tier
  name: string
  points: number
  color: string
}

export const TIERS: TierInfo[] = [
  { tier: 1, name: 'Plankton', points: 10, color: '#8fd6c6' },
  { tier: 2, name: 'Drifter', points: 15, color: '#9fd7f0' },
  { tier: 3, name: 'Schooler', points: 30, color: '#b9c9ff' },
  { tier: 4, name: 'Rare', points: 60, color: '#ffd166' },
  { tier: 5, name: 'Deep Cut', points: 85, color: '#ff9b7a' },
  { tier: 6, name: 'Trench Gem', points: 100, color: '#ff7fa8' },
]

export const MAX_SCORE = 700
export const ROUND_LENGTH = 7
export const READ_SECONDS = 3
export const ANSWER_SECONDS = 25

export const tierInfo = (tier: Tier): TierInfo => TIERS[tier - 1]
export const depthFromScore = (score: number) => score * 10

export function zoneFor(depth: number): { name: string; note: string } {
  if (depth >= 6000) return { name: 'Hadal trench', note: 'Only a handful of machines have been here.' }
  if (depth >= 4500) return { name: 'Abyssal plain', note: 'Cold, dark and almost empty.' }
  if (depth >= 3000) return { name: 'Midnight zone', note: 'The last of the sunlight is long gone.' }
  if (depth >= 1500) return { name: 'Twilight zone', note: 'A little light, a lot of shadows.' }
  if (depth >= 500) return { name: 'Sunlit shelf', note: 'Still close to the surface.' }
  return { name: 'Surface waters', note: 'Every dive starts here.' }
}

/* --------------------------------------------------------------- matching */

function normalise(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^the /, '')
}

function variants(value: string): Set<string> {
  const set = new Set<string>([value])
  if (value.length > 3 && value.endsWith('s') && !value.endsWith('ss')) {
    set.add(value.slice(0, -1))
  }
  if (value.length > 4 && value.endsWith('es')) {
    set.add(value.slice(0, -2))
  }
  return set
}

export function findAnswer(prompt: Prompt, guess: string): AcceptedAnswer | null {
  const cleaned = normalise(guess)
  if (!cleaned) return null
  const guesses = variants(cleaned)
  for (const answer of prompt.answers) {
    for (const form of [answer.text, ...(answer.aliases ?? [])]) {
      const forms = variants(normalise(form))
      for (const candidate of forms) {
        if (guesses.has(candidate)) return answer
      }
    }
  }
  return null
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

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function pickRound(category: Category | 'Mixed', seed?: number): Prompt[] {
  const pool = category === 'Mixed' ? PROMPTS : PROMPTS.filter((prompt) => prompt.category === category)
  const random = mulberry32(seed ?? Math.floor(Math.random() * 0xffffffff))
  const shuffled = [...pool]
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled.slice(0, ROUND_LENGTH)
}

export function dailyRound(category: Category | 'Mixed', date = new Date()): Prompt[] {
  const key = localDateKey(date)
  return pickRound(category, hash(`benthic:${key}:${category}`))
}

/* ---------------------------------------------------------------- storage */

export interface SavedState {
  bestScore: number
  bestDepth: number
  rounds: number
  daily: Record<string, number>
}

const STORAGE_KEY = 'benthic.v1'

export function loadState(): SavedState {
  const empty: SavedState = { bestScore: 0, bestDepth: 0, rounds: 0, daily: {} }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return empty
    const parsed = JSON.parse(raw) as Partial<SavedState>
    return {
      bestScore: Number(parsed.bestScore) || 0,
      bestDepth: Number(parsed.bestDepth) || 0,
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

export function recordRound(state: SavedState, score: number, dailyKey?: string): SavedState {
  const next: SavedState = {
    ...state,
    rounds: state.rounds + 1,
    bestScore: Math.max(state.bestScore, score),
    bestDepth: Math.max(state.bestDepth, depthFromScore(score)),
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
  return [
    `Benthic — ${category} dive`,
    `${score}/${MAX_SCORE} · ${depth} m`,
    breakdown || 'No valid answers this time',
    '',
    'Seven questions. One deep answer.',
  ].join('\n')
}
