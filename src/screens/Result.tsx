import { useMemo, useState } from 'react'
import type { Category } from '../data/questions'
import {
  MAX_SCORE,
  TIERS,
  depthFromScore,
  shareText,
  tierInfo,
  zoneFor,
  type RoundEntry,
  type SavedState,
} from '../lib/game'

interface ResultProps {
  entries: RoundEntry[]
  category: Category | 'Mixed'
  mode: 'daily' | 'practice'
  saved: SavedState
  onReplay: () => void
  onHome: () => void
}

export function Result({ entries, category, mode, saved, onReplay, onHome }: ResultProps) {
  const [copied, setCopied] = useState(false)
  const score = entries.reduce((total, entry) => total + entry.points, 0)
  const depth = depthFromScore(score)
  const zone = zoneFor(depth)
  const valid = entries.filter((entry) => entry.answer).length
  const bestTier = entries.reduce((best, entry) => Math.max(best, entry.answer?.tier ?? 0), 0)
  const isBest = score > 0 && score >= saved.bestScore
  const curve = useMemo(() => {
    const cumulative = [0]
    for (const entry of entries) {
      cumulative.push(cumulative[cumulative.length - 1] + entry.points)
    }
    const width = 420
    const height = 170
    const padX = 10
    const padY = 12
    const points = cumulative.map((value, index) => {
      const x = padX + (index / entries.length) * (width - padX * 2)
      const y = padY + (1 - value / MAX_SCORE) * (height - padY * 2)
      return [x, y] as const
    })
    const line = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
    const area = `${line} L${width - padX} ${height} L${padX} ${height} Z`
    return { width, height, line, area, points }
  }, [entries])

  const tierCounts = TIERS.map((tier) => ({
    ...tier,
    count: entries.filter((entry) => entry.answer?.tier === tier.tier).length,
  })).filter((tier) => tier.count > 0)

  async function share() {
    const text = shareText(score, entries, category)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="result">
      <section className="result-hero">
        <div className="result-copy">
          <p className="kicker">
            {mode === 'daily' ? 'Daily dive complete' : 'Practice dive complete'} ·{' '}
            {category === 'Mixed' ? 'open mix' : category}
          </p>
          <h1>
            {depth.toLocaleString('en-GB')}
            <span> m</span>
          </h1>
          <p className="result-zone">
            {zone.name} — {zone.note}
          </p>
          <div className="result-stats">
            <div>
              <span>Score</span>
              <strong>
                {score}
                <small> / {MAX_SCORE}</small>
              </strong>
            </div>
            <div>
              <span>Valid answers</span>
              <strong>
                {valid}
                <small> / {entries.length}</small>
              </strong>
            </div>
            <div>
              <span>Deepest tier</span>
              <strong>{bestTier ? tierInfo(bestTier as 1 | 2 | 3 | 4 | 5 | 6).name : '—'}</strong>
            </div>
          </div>
          {isBest ? <span className="best-flag">Personal best</span> : null}
        </div>

        <div className="curve-card" aria-hidden="true">
          <div className="curve-head">
            <span>Dive curve</span>
            <span>{score} / 700</span>
          </div>
          <svg viewBox={`0 0 ${curve.width} ${curve.height}`} preserveAspectRatio="none">
            <defs>
              <linearGradient id="curveFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7ef0d0" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#7ef0d0" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75].map((ratio) => (
              <line
                key={ratio}
                x1="0"
                x2={curve.width}
                y1={curve.height * ratio}
                y2={curve.height * ratio}
                className="curve-grid"
              />
            ))}
            <path d={curve.area} fill="url(#curveFill)" />
            <path d={curve.line} className="curve-line" />
            {curve.points.map(([x, y], index) => (
              <circle key={index} cx={x} cy={y} r={index === curve.points.length - 1 ? 4 : 2.4} className="curve-dot" />
            ))}
          </svg>
          <div className="curve-scale">
            <span>0 m</span>
            <span>3,500 m</span>
            <span>7,000 m</span>
          </div>
        </div>
      </section>

      {tierCounts.length > 0 ? (
        <div className="tier-strip" aria-label="Tiers landed">
          {tierCounts.map((tier) => (
            <span className="tier-pill" key={tier.tier}>
              <span className="tier-dot" style={{ background: tier.color }} />
              {tier.name} ×{tier.count}
            </span>
          ))}
        </div>
      ) : null}

      <section className="review" aria-labelledby="review-title">
        <div className="section-head">
          <div>
            <p className="kicker">The catch</p>
            <h2 id="review-title">What the water gave up</h2>
          </div>
          <p className="section-note">Open a prompt to see other accepted answers.</p>
        </div>

        <div className="review-list">
          {entries.map((entry, index) => {
            const info = entry.answer ? tierInfo(entry.answer.tier) : null
            const otherAnswers = entry.prompt.answers
              .filter((answer) => answer.text !== entry.answer?.text)
              .filter((_, position, all) => position === 0 || position === Math.floor(all.length / 2) || position === all.length - 1)
              .slice(0, 4)
            return (
              <details className="review-row" key={`${entry.prompt.id}-${index}`}>
                <summary>
                  <span className="review-index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="review-main">
                    <span className="review-prompt">{entry.prompt.prompt}</span>
                    <span className="review-answer">
                      {entry.answer ? entry.guess || entry.answer.text : 'No answer'}
                    </span>
                  </span>
                  {info ? (
                    <span className="review-tier" style={{ color: info.color }}>
                      {info.name}
                      <em>+{entry.points}</em>
                    </span>
                  ) : (
                    <span className="review-tier is-miss">Missed</span>
                  )}
                </summary>
                <div className="review-more">
                  <span className="review-more-label">Other accepted answers</span>
                  <div className="example-list">
                    {otherAnswers.map((answer) => (
                      <span className="example-chip" key={answer.text}>
                        {answer.text}
                        <em>{tierInfo(answer.tier).points}</em>
                      </span>
                    ))}
                  </div>
                </div>
              </details>
            )
          })}
        </div>
      </section>

      <div className="result-actions">
        <button className="btn btn-primary" onClick={onReplay}>
          Dive again
        </button>
        <button className="btn btn-ghost" onClick={share}>
          {copied ? 'Copied to clipboard' : 'Copy result'}
        </button>
        <button className="btn btn-text" onClick={onHome}>
          Back to the surface
        </button>
      </div>
    </div>
  )
}
