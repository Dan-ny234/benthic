import type { CSSProperties } from 'react'
import { CATEGORIES, PROMPTS, type Category } from '../data/questions'
import {
  MAX_DEPTH,
  MAX_SCORE,
  STRATA,
  TIERS,
  dailyStreak,
  localDateKey,
  type SavedState,
} from '../lib/game'
import { CategoryGlyph, Logo } from '../components/Logo'
import { PixelSub } from '../components/PixelSub'

interface HomeProps {
  saved: SavedState
  onStart: (category: Category | 'Mixed', mode: 'daily' | 'practice') => void
}

export function Home({ saved, onStart }: HomeProps) {
  const today = localDateKey()
  const todayScore = saved.daily[today]
  const streak = dailyStreak(saved.daily)
  const totalAnswers = PROMPTS.reduce((total, prompt) => total + prompt.answers.length, 0)

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-mark">◆</span>
            A daily engineering dive
          </p>
          <h1 className="hero-title">
            BENTHIC
            <span className="hero-title-ghost" aria-hidden="true">
              BENTHIC
            </span>
          </h1>
          <p className="hero-tag">THE ENGINEERING DIVE</p>
          <p className="hero-lede">
            Seven prompts. One deep answer. Name a real engineering part, method or material —
            the rarer and more specific your answer, the further the bathysphere sinks.
          </p>
          <div className="hero-actions">
            <button className="px-btn px-btn--hot" onClick={() => onStart('Mixed', 'daily')}>
              {todayScore === undefined ? 'Begin descent' : 'Replay today'}
              <span aria-hidden="true">▼</span>
            </button>
            <button className="px-btn" onClick={() => onStart('Mixed', 'practice')}>
              Unlimited dive
            </button>
          </div>
          <div className="hero-meta">
            <span>7 prompts</span>
            <span>25 seconds each</span>
            <span>7,000 m floor</span>
            <span>works offline</span>
          </div>

          <div className="hero-stats" aria-label="Your dive record">
            <div className="stat">
              <span>Best depth</span>
              <strong>{saved.bestDepth.toLocaleString('en-GB')} m</strong>
            </div>
            <div className="stat">
              <span>Best score</span>
              <strong>{saved.bestScore}/{MAX_SCORE}</strong>
            </div>
            <div className="stat">
              <span>Dives logged</span>
              <strong>{saved.rounds}</strong>
            </div>
            <div className="stat">
              <span>{streak > 1 ? `${streak}-day streak` : 'Today'}</span>
              <strong>{todayScore !== undefined ? `${todayScore} pts` : '—'}</strong>
            </div>
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="depth-column">
            <div className="depth-column-head">
              <span>DESCENT PROFILE</span>
              <span>0—{MAX_DEPTH.toLocaleString('en-GB')} m</span>
            </div>
            <div className="depth-line">
              <span className="depth-sonar" />
              {STRATA.map((stratum) => (
                <div
                  className={`depth-label depth-label--${stratum.side}`}
                  key={stratum.name}
                  style={{ top: `${(stratum.at / MAX_DEPTH) * 100}%` }}
                >
                  <span className="depth-label-dash" />
                  <span>
                    <strong>{stratum.name}</strong>
                    <em>{stratum.at.toLocaleString('en-GB')} m</em>
                  </span>
                </div>
              ))}
              <div className="depth-sub" style={{ top: '38%' }}>
                <PixelSub size={76} />
                <span className="depth-ping">PING</span>
              </div>
              <div className="depth-floor">
                <span>TRENCH FLOOR</span>
                <span>ONE IN A KRILLION</span>
              </div>
            </div>
            <div className="depth-column-foot">
              <span>Current zone</span>
              <strong>{saved.bestDepth > 0 ? `${saved.bestDepth.toLocaleString('en-GB')} m` : 'SURFACE'}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="branches" id="branches" aria-labelledby="branches-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">Choose a current</p>
            <h2 id="branches-title">Pick your branch</h2>
          </div>
          <p className="section-note">
            {PROMPTS.length} prompts · {totalAnswers} accepted answers · seven prompts per dive.
          </p>
        </div>

        <div className="branch-grid">
          {CATEGORIES.map((category) => {
            const count = PROMPTS.filter((prompt) => prompt.category === category.id).length
            return (
              <article
                className="branch-card"
                key={category.id}
                style={{ '--accent': category.accent } as CSSProperties}
              >
                <div className="branch-top">
                  <span className="branch-icon">
                    <CategoryGlyph category={category.id} size={24} />
                  </span>
                  <span className="branch-code">{category.code}</span>
                </div>
                <h3>{category.id}</h3>
                <p>{category.blurb}</p>
                <div className="branch-foot">
                  <span>{count} prompts</span>
                  <button className="branch-start" onClick={() => onStart(category.id, 'practice')}>
                    Dive
                    <span aria-hidden="true">▼</span>
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="how" id="how" aria-labelledby="how-title">
        <div className="section-head">
          <div>
            <p className="eyebrow">How to play</p>
            <h2 id="how-title">Common answers float. Rare ones sink.</h2>
          </div>
          <p className="section-note">
            No multiple choice. Type one valid answer and let the tier decide how deep you land.
          </p>
        </div>

        <div className="how-grid">
          <div className="how-step">
            <span className="step-index">01</span>
            <h3>Read the prompt</h3>
            <p>Three seconds to take in the branch and its limits. The 25-second clock starts after that.</p>
          </div>
          <div className="how-step">
            <span className="step-index">02</span>
            <h3>Name one answer</h3>
            <p>Type a single valid member of the set. Spelling is autocorrected, and near-misses are checked carefully.</p>
          </div>
          <div className="how-step">
            <span className="step-index">03</span>
            <h3>Sink by rarity</h3>
            <p>Every accepted answer sits in a rarity tier. The rarer it is, the deeper the bathysphere descends.</p>
          </div>
        </div>

        <div className="tier-table" role="table" aria-label="Rarity tiers and depth">
          <div className="tier-row tier-head" role="row">
            <span role="columnheader">Tier</span>
            <span role="columnheader">What it means</span>
            <span role="columnheader">Points</span>
            <span role="columnheader">Depth</span>
          </div>
          {TIERS.map((tier) => (
            <div className="tier-row" role="row" key={tier.tier}>
              <span role="cell" className="tier-name" style={{ color: tier.color }}>
                <span className="tier-dot" style={{ background: tier.color }} />
                {tier.name}
              </span>
              <span role="cell" className="tier-desc">{tier.blurb}</span>
              <span role="cell" className="tier-points">{tier.points}</span>
              <span role="cell" className="tier-depth">{tier.points * 10} m</span>
            </div>
          ))}
        </div>
      </section>

      <section className="closing">
        <div>
          <p className="eyebrow">The water is waiting</p>
          <h2>Seven answers between you and the foundry floor.</h2>
        </div>
        <button className="px-btn px-btn--hot" onClick={() => onStart('Mixed', 'daily')}>
          Begin descent
          <span aria-hidden="true">▼</span>
        </button>
      </section>

      <footer className="footer">
        <div className="footer-brand">
          <Logo size={30} />
          <span>BENTHIC · BUILT FOR CURIOUS ENGINEERS</span>
        </div>
        <p>
          An independent engineering quiz inspired by open-answer rarity games. Not affiliated with
          Krillion. Tiers are editorial, not crowd-sampled.
        </p>
        <div className="footer-links">
          <a href="https://github.com/Dan-ny234" target="_blank" rel="noreferrer">Daniel on GitHub</a>
          <a href="https://github.com/Dan-ny234/benthic" target="_blank" rel="noreferrer">Source</a>
          <span>v2 · engineering descent</span>
        </div>
      </footer>
    </div>
  )
}
