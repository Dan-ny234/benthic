import { useMemo, useState } from 'react'
import type { Category } from '../data/questions'
import {
  MAX_DEPTH,
  MAX_SCORE,
  STRATA,
  TIERS,
  depthFromScore,
  shareText,
  tierInfo,
  zoneFor,
  type RoundEntry,
  type SavedState,
} from '../lib/game'
import { PixelSub } from '../components/PixelSub'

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
    for (const entry of entries) cumulative.push(cumulative[cumulative.length - 1] + entry.points)
    const width = 440
    const height = 180
    const padX = 12
    const padY = 12
    const points = cumulative.map((value, index) => {
      const x = padX + (index / entries.length) * (width - padX * 2)
      const y = padY + (1 - value / MAX_SCORE) * (height - padY * 2)
      return [x, y] as const
    })
    const line = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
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
    <div className="result-screen">
      <div className="result-sea-bg" aria-hidden="true">
        <div className="result-grid-floor" />
      </div>

      <div className="result-wrap">
        <p className="eyebrow">
          <span className="eyebrow-mark">◆</span>
          {mode === 'daily' ? 'Daily dive complete' : 'Practice dive complete'} · {category === 'Mixed' ? 'open mix' : category}
        </p>

        <section className="result-hero">
          <div className="result-copy">
            <div className="result-depth-block">
              <span className="result-depth-label">FINAL DEPTH</span>
              <h1 className="result-depth">
                {depth.toLocaleString('en-GB')}
                <span>m</span>
              </h1>
              <p className="result-zone">
                {zone.name} <span className="result-zone-dash">—</span> {zone.note}
              </p>
            </div>

            <div className="result-stats">
              <div className="stat">
                <span>Score</span>
                <strong>{score}<small> / {MAX_SCORE}</small></strong>
              </div>
              <div className="stat">
                <span>Valid answers</span>
                <strong>{valid}<small> / {entries.length}</small></strong>
              </div>
              <div className="stat">
                <span>Deepest tier</span>
                <strong style={{ color: bestTier ? tierInfo(bestTier as 1 | 2 | 3 | 4 | 5 | 6).color : undefined }}>
                  {bestTier ? tierInfo(bestTier as 1 | 2 | 3 | 4 | 5 | 6).name : '—'}
                </strong>
              </div>
            </div>

            {isBest ? <p className="best-flag">★ PERSONAL BEST</p> : null}
            {bestTier === 6 ? <p className="krillion-flag">ONE IN A KRILLION FIND</p> : null}
          </div>

          <div className="result-art" aria-hidden="true">
            <div className="result-sub-scene">
              <div className="result-sub-track">
                <div className="result-sub-line" />
                <div className="result-sub-marker" style={{ top: `${(depth / MAX_DEPTH) * 100}%` }}>
                  <PixelSub size={58} />
                </div>
              </div>
              <div className="result-scale">
                <span>0 m</span>
                <span>3,500 m</span>
                <span>7,000 m</span>
              </div>
            </div>
          </div>
        </section>

        <section className="curve-card">
          <div className="curve-head">
            <span>DIVE CURVE</span>
            <span>{depth.toLocaleString('en-GB')} m / {MAX_DEPTH.toLocaleString('en-GB')} m</span>
          </div>
          <svg viewBox={`0 0 ${curve.width} ${curve.height}`} preserveAspectRatio="none" aria-label="Dive curve">
            <defs>
              <linearGradient id="curveFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4de3ff" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#4de3ff" stopOpacity="0" />
              </linearGradient>
            </defs>
            {STRATA.map((s) => {
              const y = 12 + (1 - (s.at / 10) / MAX_SCORE) * (curve.height - 24)
              return <line key={s.name} x1="0" x2={curve.width} y1={y} y2={y} className="curve-grid" />
            })}
            <path d={curve.area} fill="url(#curveFill)" />
            <path d={curve.line} className="curve-line" />
            {curve.points.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={i === curve.points.length - 1 ? 4.5 : 2.5} className="curve-dot" />
            ))}
          </svg>
          <div className="curve-foot">
            <span>surface</span>
            <span>prompt 1</span>
            <span>prompt 4</span>
            <span>prompt 7</span>
            <span>floor</span>
          </div>
        </section>

        {tierCounts.length > 0 ? (
          <div className="tier-strip" aria-label="Tiers landed">
            {tierCounts.map((tier) => (
              <span className="tier-pill" key={tier.tier} style={{ borderColor: `${tier.color}55` }}>
                <span className="tier-dot" style={{ background: tier.color }} />
                {tier.name} ×{tier.count}
              </span>
            ))}
          </div>
        ) : null}

        <section className="review" aria-labelledby="review-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">The catch</p>
              <h2 id="review-title">What the water gave up</h2>
            </div>
            <p className="section-note">Open a prompt to see other accepted answers.</p>
          </div>

          <div className="review-list">
            {entries.map((entry, index) => {
              const info = entry.answer ? tierInfo(entry.answer.tier) : null
              const otherAnswers = entry.prompt.answers
                .filter((answer) => answer.text !== entry.answer?.text)
                .filter((_, pos, all) => pos === 0 || pos === Math.floor(all.length / 3) || pos === Math.floor((all.length * 2) / 3) || pos === all.length - 1)
                .slice(0, 5)
              return (
                <details className="review-row" key={`${entry.prompt.id}-${index}`}>
                  <summary>
                    <span className="review-index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="review-main">
                      <span className="review-prompt">{entry.prompt.prompt}</span>
                      <span className="review-answer">
                        {entry.answer ? (
                          <>
                            {entry.answer.text}
                            {entry.corrected ? <em className="review-corrected"> (autocorrected from “{entry.guess}”)</em> : null}
                          </>
                        ) : (
                          'No answer'
                        )}
                      </span>
                    </span>
                    {info ? (
                      <span className="review-tier" style={{ color: info.color }}>
                        {info.name}
                        <em>+{entry.points}</em>
                      </span>
                    ) : (
                      <span className="review-tier is-miss">MISSED</span>
                    )}
                  </summary>
                  <div className="review-more">
                    <span className="review-more-label">Other accepted answers ({entry.prompt.answers.length} total)</span>
                    <div className="example-list">
                      {otherAnswers.map((answer) => (
                        <span className="example-chip" key={answer.text}>
                          {answer.text}
                          <em style={{ color: tierInfo(answer.tier).color }}>{tierInfo(answer.tier).name}</em>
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
          <button className="px-btn px-btn--hot" onClick={onReplay}>
            Dive again <span aria-hidden="true">▼</span>
          </button>
          <button className="px-btn" onClick={share}>
            {copied ? 'Copied to clipboard' : 'Copy result'}
          </button>
          <button className="px-btn px-btn--ghost" onClick={onHome}>
            Back to surface
          </button>
        </div>
      </div>
    </div>
  )
}
