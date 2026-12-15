import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import type { AcceptedAnswer, Category, Prompt } from '../data/questions'
import {
  ANSWER_SECONDS,
  MAX_DEPTH,
  READ_SECONDS,
  STRATA,
  depthForPoints,
  findAnswer,
  tierInfo,
  zoneFor,
  type RoundEntry,
} from '../lib/game'
import { CategoryGlyph } from '../components/Logo'
import { PixelSub } from '../components/PixelSub'

interface DiveProps {
  prompts: Prompt[]
  category: Category | 'Mixed'
  mode: 'daily' | 'practice'
  onExit: () => void
  onFinish: (entries: RoundEntry[]) => void
}

type Phase = 'read' | 'answer' | 'reveal' | 'timeout'

interface Current {
  answer: AcceptedAnswer | null
  points: number
  timedOut: boolean
  corrected: boolean
  guess: string
}

const WORLD_SCALE = 1.3
const FLOOR_GAP = 1100
const WORLD_HEIGHT = MAX_DEPTH * WORLD_SCALE + FLOOR_GAP

export function Dive({ prompts, category, mode, onExit, onFinish }: DiveProps) {
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('read')
  const [remaining, setRemaining] = useState(READ_SECONDS * 1000)
  const [guess, setGuess] = useState('')
  const [error, setError] = useState('')
  const [entries, setEntries] = useState<RoundEntry[]>([])
  const [depth, setDepth] = useState(0)
  const [current, setCurrent] = useState<Current | null>(null)
  const resolved = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const prompt = prompts[index]
  const score = entries.reduce((total, entry) => total + entry.points, 0)

  useEffect(() => {
    if (phase !== 'read' && phase !== 'answer') return
    const total = (phase === 'read' ? READ_SECONDS : ANSWER_SECONDS) * 1000
    const end = Date.now() + total
    setRemaining(total)

    const tick = () => {
      const left = Math.max(0, end - Date.now())
      setRemaining(left)
      if (left > 0) return
      window.clearInterval(timer)
      if (phase === 'read') {
        setPhase('answer')
      } else {
        resolveTimeout()
      }
    }

    const timer = window.setInterval(tick, 100)
    return () => window.clearInterval(timer)
    // resolveTimeout only reads the current prompt and a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index])

  useEffect(() => {
    if (phase === 'answer') inputRef.current?.focus()
  }, [phase])

  useEffect(() => {
    setGuess('')
    setError('')
    setCurrent(null)
    resolved.current = false
  }, [index])

  function resolveTimeout() {
    if (resolved.current) return
    resolved.current = true
    setEntries((previous) => [
      ...previous,
      { prompt, guess: '', answer: null, points: 0, timedOut: true, corrected: false },
    ])
    setCurrent({ answer: null, points: 0, timedOut: true, corrected: false, guess: '' })
    setPhase('timeout')
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (phase !== 'answer' || resolved.current) return
    const match = findAnswer(prompt, guess)
    if (!match) {
      setError('Not in this answer set. Try another valid answer — the clock keeps running.')
      return
    }
    resolved.current = true
    const points = tierInfo(match.answer.tier).points
    setEntries((previous) => [
      ...previous,
      {
        prompt,
        guess: guess.trim(),
        answer: match.answer,
        points,
        timedOut: false,
        corrected: match.corrected,
      },
    ])
    setCurrent({
      answer: match.answer,
      points,
      timedOut: false,
      corrected: match.corrected,
      guess: guess.trim(),
    })
    setDepth((value) => value + depthForPoints(points))
    setError('')
    setPhase('reveal')
  }

  function next() {
    if (index + 1 >= prompts.length) {
      onFinish(entries)
      return
    }
    setIndex((value) => value + 1)
    setPhase('read')
  }

  const totalSeconds = phase === 'read' ? READ_SECONDS : ANSWER_SECONDS
  const fraction = Math.max(0, Math.min(1, remaining / (totalSeconds * 1000)))
  const seconds = Math.ceil(remaining / 1000)
  const revealDepth = current ? depthForPoints(current.points) : 0
  const examples = prompt.answers.filter(
    (_, position) =>
      position === 0 ||
      position === Math.floor(prompt.answers.length / 2) ||
      position === prompt.answers.length - 1,
  )

  return (
    <div className="dive-screen">
      <div className="dive-world" style={{ height: WORLD_HEIGHT, transform: `translate3d(0, ${-depth * WORLD_SCALE}px, 0)` }}>
        <div className="world-sun" />
        <div className="world-surface">
          <span>0 m · SURFACE YARD</span>
          <span>payload: one bathysphere and a good idea</span>
        </div>
        {STRATA.map((stratum) => (
          <div
            className={`stratum stratum--${stratum.side}`}
            key={stratum.name}
            style={{ top: stratum.at * WORLD_SCALE }}
          >
            <span className="stratum-dash">────</span>
            <div className="stratum-copy">
              <strong>{stratum.name}</strong>
              <em>{stratum.note}</em>
              <span>{stratum.at.toLocaleString('en-GB')} m</span>
            </div>
          </div>
        ))}
        <div className="world-floor" style={{ top: MAX_DEPTH * WORLD_SCALE }}>
          <div className="floor-grid" />
          <span className="floor-label">FOUNDRY FLOOR · 7,000 M</span>
          <span className="floor-note">a perfect dive ends here</span>
        </div>
      </div>

      <div className="dive-shade" style={{ opacity: Math.min(0.78, (depth / MAX_DEPTH) * 0.9) }} />
      <div className="sea-snow" aria-hidden="true">
        {Array.from({ length: 16 }).map((_, particle) => (
          <span
            key={particle}
            style={{
              left: `${(particle * 47) % 100}%`,
              '--dur': `${11 + (particle % 7) * 2.3}s`,
              '--delay': `${-((particle * 3.1) % 18)}s`,
              '--size': `${particle % 4 === 0 ? 3 : 2}px`,
            } as CSSProperties}
          />
        ))}
      </div>
      <div className="dive-crt" aria-hidden="true" />

      <button className="dive-exit" onClick={onExit}>
        <span aria-hidden="true">◀</span> SURFACE
      </button>

      <div className="dive-hud" aria-label="Dive status">
        <div className="hud-pod">
          <span className="hud-label">DEPTH</span>
          <strong className="hud-depth">{depth.toLocaleString('en-GB')}<small>m</small></strong>
        </div>
        <div className="hud-mid">
          <div className="hud-dots" aria-hidden="true">
            {prompts.map((item, position) => (
              <i
                key={item.id}
                className={position < index ? 'is-done' : position === index ? 'is-now' : ''}
              />
            ))}
          </div>
          <span className="hud-prompt">PROMPT {index + 1} OF {prompts.length}</span>
        </div>
        <div className="hud-pod hud-pod--score">
          <span className="hud-label">SCORE</span>
          <strong className="hud-score">{score}</strong>
        </div>
      </div>

      <div className="dive-sub" aria-hidden="true">
        <PixelSub size={78} />
        <span className="dive-sub-label">{mode === 'daily' ? 'DAILY' : category === 'Mixed' ? 'MIXED' : category.toUpperCase()}</span>
      </div>

      <main className={`prompt-card phase-${phase}`}>
        <div className="card-top">
          <span className="card-round">
            {phase === 'read' || phase === 'answer' ? `PROMPT ${index + 1} OF ${prompts.length}` : 'DIVE LOG'}
            <b>·</b>
            <span className="card-branch">
              <CategoryGlyph category={prompt.category} size={15} />
              {prompt.category.toUpperCase()}
            </span>
          </span>
          <span className="card-mode">{mode === 'daily' ? 'THE DAILY DIVE' : 'UNLIMITED'}</span>
        </div>

        <p className="card-prompt">{prompt.prompt}</p>

        {phase === 'read' ? (
          <div className="read-stage">
            <div className="read-clock">
              <span>THE CLOCK STARTS IN</span>
              <strong>{seconds}</strong>
            </div>
            <div className="read-copy">
              <p>Check the branch and the wording. Then name one valid answer.</p>
              <button className="px-btn px-btn--small" onClick={() => setPhase('answer')}>
                Start now ▼
              </button>
            </div>
            <div className="card-timer" aria-hidden="true">
              <span style={{ width: `${fraction * 100}%` }} />
            </div>
          </div>
        ) : null}

        {phase === 'answer' ? (
          <div className="answer-card-stage">
            <p className="card-hint">▼ rarer answers sink deeper ▼</p>
            <div className="card-clock">
              <span>{seconds}s</span>
              <div className="card-timer" aria-hidden="true">
                <span
                  className={seconds <= 6 ? 'is-low' : ''}
                  style={{ width: `${fraction * 100}%` }}
                />
              </div>
            </div>
          </div>
        ) : null}

        {phase === 'reveal' && current?.answer ? (
          <div className="reveal-stage" aria-live="polite">
            <div className="reveal-head">
              <span className="tier-badge" style={{ background: tierInfo(current.answer.tier).color }}>
                {tierInfo(current.answer.tier).name}
              </span>
              <span className="reveal-depth">
                +{current.points} PTS
                <small>▼ {revealDepth.toLocaleString('en-GB')} m</small>
              </span>
            </div>
            <p className="reveal-answer">{current.answer.text}</p>
            {current.corrected ? (
              <p className="reveal-corrected">AUTOCORRECTED FROM “{current.guess}”</p>
            ) : null}
            <p className="reveal-note">
              {tierInfo(current.answer.tier).blurb}.
              {current.answer.tier >= 5
                ? ' That is a genuinely deep cut.'
                : current.answer.tier <= 2
                  ? ' A safe landing — go stranger next time.'
                  : ''}
            </p>
            <button className="px-btn px-btn--hot" onClick={next}>
              {index + 1 >= prompts.length ? 'Read the dive log' : 'Descend to next prompt'}
              <span aria-hidden="true">▼</span>
            </button>
          </div>
        ) : null}

        {phase === 'timeout' ? (
          <div className="reveal-stage reveal-stage--miss" aria-live="polite">
            <div className="reveal-head">
              <span className="tier-badge tier-badge--miss">Nothing landed</span>
              <span className="reveal-depth">+0 PTS<small>the clock beat you to it</small></span>
            </div>
            <p className="reveal-answer reveal-answer--miss">NO ANSWER</p>
            <p className="reveal-note">The water did not take it. Some accepted answers were:</p>
            <div className="example-list">
              {examples.map((answer) => (
                <span className="example-chip" key={answer.text}>
                  {answer.text}
                  <em>{tierInfo(answer.tier).points}</em>
                </span>
              ))}
            </div>
            <button className="px-btn" onClick={next}>
              {index + 1 >= prompts.length ? 'Read the dive log' : 'Next prompt'}
              <span aria-hidden="true">▼</span>
            </button>
          </div>
        ) : null}
      </main>

      <div className="answer-dock">
        {phase === 'answer' ? (
          <form className="answer-form" onSubmit={submit}>
            <div className="answer-error" role="alert">{error}</div>
            <div className="answer-line">
              <span className="answer-prompt" aria-hidden="true">&gt;</span>
              <label className="sr-only" htmlFor="answer">Your answer</label>
              <input
                id="answer"
                ref={inputRef}
                value={guess}
                onChange={(event) => {
                  setGuess(event.target.value)
                  if (error) setError('')
                }}
                placeholder="type one valid answer…"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
              <button type="submit" className="px-btn px-btn--hot px-btn--small" disabled={!guess.trim()}>
                Submit
              </button>
            </div>
            <div className="answer-foot">
              <span>ENTER submits</span>
              <span>wrong answers cost time, not depth</span>
              <span className="answer-autocorrect">autocorrect on</span>
            </div>
          </form>
        ) : (
          <div className="answer-standby">
            <span className="standby-dot" />
            {phase === 'read'
              ? 'descending · the clock starts in ' + seconds
              : phase === 'reveal'
                ? 'descending · watch the depth'
                : 'the water is still'}
          </div>
        )}
      </div>

      <div className="dive-readout">
        <span>{category === 'Mixed' ? 'OPEN MIX' : category.toUpperCase()}</span>
        <span>ZONE · {zoneFor(depth).name}</span>
        <span>FLOOR · 7,000 M</span>
      </div>
    </div>
  )
}
