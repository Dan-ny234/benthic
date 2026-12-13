import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Category, Prompt } from '../data/questions'
import {
  ANSWER_SECONDS,
  READ_SECONDS,
  findAnswer,
  tierInfo,
  type RoundEntry,
} from '../lib/game'
import { CategoryGlyph } from '../components/Logo'
import { DepthMeter } from '../components/DepthMeter'

interface DiveProps {
  prompts: Prompt[]
  category: Category | 'Mixed'
  mode: 'daily' | 'practice'
  onExit: () => void
  onFinish: (entries: RoundEntry[]) => void
}

type Phase = 'read' | 'answer' | 'reveal' | 'timeout'

export function Dive({ prompts, category, mode, onExit, onFinish }: DiveProps) {
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('read')
  const [remaining, setRemaining] = useState(READ_SECONDS * 1000)
  const [guess, setGuess] = useState('')
  const [error, setError] = useState('')
  const [entries, setEntries] = useState<RoundEntry[]>([])
  const [current, setCurrent] = useState<{ answer: ReturnType<typeof findAnswer>; points: number; timedOut: boolean } | null>(null)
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
    // `resolveTimeout` only reads the current prompt and a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index])

  useEffect(() => {
    if (phase === 'answer') inputRef.current?.focus()
  }, [phase])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [index])

  function resolveTimeout() {
    if (resolved.current) return
    resolved.current = true
    setEntries((previous) => [
      ...previous,
      { prompt, guess: '', answer: null, points: 0, timedOut: true },
    ])
    setCurrent({ answer: null, points: 0, timedOut: true })
    setPhase('timeout')
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (phase !== 'answer' || resolved.current) return
    const found = findAnswer(prompt, guess)
    if (!found) {
      setError('Not in this answer set. Try another valid answer while the clock runs.')
      return
    }
    resolved.current = true
    const points = tierInfo(found.tier).points
    setEntries((previous) => [...previous, { prompt, guess: guess.trim(), answer: found, points, timedOut: false }])
    setCurrent({ answer: found, points, timedOut: false })
    setError('')
    setPhase('reveal')
  }

  function next() {
    if (index + 1 >= prompts.length) {
      onFinish(entries)
      return
    }
    resolved.current = false
    setIndex((value) => value + 1)
    setPhase('read')
    setGuess('')
    setError('')
    setCurrent(null)
  }

  const totalSeconds = phase === 'read' ? READ_SECONDS : ANSWER_SECONDS
  const fraction = Math.max(0, Math.min(1, remaining / (totalSeconds * 1000)))
  const ring = 2 * Math.PI * 23
  const examples = prompt.answers.filter((_, position) => position === 0 || position === Math.floor(prompt.answers.length / 2) || position === prompt.answers.length - 1)

  return (
    <div className="dive">
      <aside className="dive-rail">
        <button className="rail-exit" onClick={onExit} aria-label="Leave the dive">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10 3 5 8l5 5M5 8h10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Surface
        </button>
        <DepthMeter score={score} />
        <div className="rail-meta">
          <span>{category === 'Mixed' ? 'Open mix' : category}</span>
          <span>{mode === 'daily' ? 'Daily dive' : 'Practice'}</span>
        </div>
      </aside>

      <main className="dive-main">
        <div className="dive-top">
          <div className="dive-progress">
            <span className="progress-label">
              Prompt <strong>{index + 1}</strong> / {prompts.length}
            </span>
            <div className="progress-dots" aria-hidden="true">
              {prompts.map((item, position) => (
                <span
                  key={item.id}
                  className={position < index ? 'is-done' : position === index ? 'is-now' : ''}
                />
              ))}
            </div>
          </div>
          <div className="mobile-score">
            <span>{score}</span> / 700
          </div>
          <button className="dive-exit" onClick={onExit}>
            Exit
          </button>
        </div>

        <div className="prompt-card">
          <div className="prompt-category">
            <CategoryGlyph category={prompt.category} size={17} />
            {prompt.category}
          </div>

          <h1 className="prompt-text">{prompt.prompt}</h1>

          {phase === 'read' ? (
            <div className="read-stage">
              <div className="timer-ring" aria-label={`${Math.ceil(remaining / 1000)} seconds`}>
                <svg viewBox="0 0 56 56" aria-hidden="true">
                  <circle cx="28" cy="28" r="23" className="ring-track" />
                  <circle
                    cx="28"
                    cy="28"
                    r="23"
                    className="ring-value"
                    strokeDasharray={ring}
                    strokeDashoffset={ring * (1 - fraction)}
                    transform="rotate(-90 28 28)"
                  />
                </svg>
                <span>{Math.ceil(remaining / 1000)}</span>
              </div>
              <div className="read-copy">
                <strong>Read the prompt</strong>
                <p>Check the category and its limits before you answer.</p>
              </div>
              <button className="btn btn-ghost btn-small" onClick={() => setPhase('answer')}>
                I'm ready
              </button>
            </div>
          ) : null}

          {phase === 'answer' ? (
            <div className="answer-stage">
              <form className="answer-form" onSubmit={submit}>
                <label className="sr-only" htmlFor="answer">
                  Your answer
                </label>
                <input
                  id="answer"
                  ref={inputRef}
                  value={guess}
                  onChange={(event) => {
                    setGuess(event.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Name one valid answer…"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                />
                <button type="submit" className="btn btn-primary" disabled={!guess.trim()}>
                  Submit
                </button>
              </form>
              <div className="answer-meta">
                <div className="timer-ring timer-ring--small" aria-hidden="true">
                  <svg viewBox="0 0 56 56">
                    <circle cx="28" cy="28" r="23" className="ring-track" />
                    <circle
                      cx="28"
                      cy="28"
                      r="23"
                      className="ring-value"
                      strokeDasharray={ring}
                      strokeDashoffset={ring * (1 - fraction)}
                      transform="rotate(-90 28 28)"
                    />
                  </svg>
                  <span>{Math.ceil(remaining / 1000)}</span>
                </div>
                <span>Rarer answers score deeper. Spelling variants count.</span>
              </div>
              <p className="answer-error" role="alert">
                {error}
              </p>
            </div>
          ) : null}

          {phase === 'reveal' || phase === 'timeout' ? (
            <div className={`reveal-stage ${current?.timedOut ? 'is-miss' : ''}`}>
              <div className="reveal-head">
                <span
                  className="tier-badge"
                  style={{ background: current?.answer ? tierInfo(current.answer.tier).color : '#5b6b78' }}
                >
                  {current?.answer ? tierInfo(current.answer.tier).name : 'Missed'}
                </span>
                <span className="reveal-points">
                  +{current?.points ?? 0} pts
                  <small>{((current?.points ?? 0) * 10).toLocaleString('en-GB')} m</small>
                </span>
              </div>

              {current?.answer ? (
                <>
                  <p className="reveal-copy">
                    <strong>{current.answer.text}</strong> is a {tierInfo(current.answer.tier).name.toLowerCase()} answer.
                    {current.answer.tier >= 5 ? ' That one is a genuinely deep cut.' : current.answer.tier <= 2 ? ' A safe start — next time try to go stranger.' : ''}
                  </p>
                </>
              ) : (
                <>
                  <p className="reveal-copy">
                    {current?.timedOut ? 'Out of time.' : 'No valid answer.'} Every prompt has a spread of accepted answers:
                  </p>
                  <div className="example-list">
                    {examples.map((answer) => (
                      <span className="example-chip" key={answer.text}>
                        {answer.text}
                        <em>{tierInfo(answer.tier).points}</em>
                      </span>
                    ))}
                  </div>
                </>
              )}

              <button className="btn btn-primary" onClick={next}>
                {index + 1 >= prompts.length ? 'See the dive curve' : 'Next prompt'}
              </button>
            </div>
          ) : null}
        </div>

        <div className="dive-hint">
          <span className="hint-key">Enter</span>
          <span>submits · </span>
          <span className="hint-key">Tab</span>
          <span>moves focus</span>
          <span className="hint-note">Accepted answers are curated, so some technically valid names may not be listed.</span>
        </div>
      </main>
    </div>
  )
}
