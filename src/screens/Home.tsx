import type { CSSProperties } from 'react'
import { CATEGORIES, PROMPTS, type Category } from '../data/questions'
import { TIERS, dailyStreak, localDateKey, type SavedState } from '../lib/game'
import { CategoryGlyph, Logo } from '../components/Logo'

interface HomeProps {
  saved: SavedState
  onStart: (category: Category | 'Mixed', mode: 'daily' | 'practice') => void
}

export function Home({ saved, onStart }: HomeProps) {
  const today = localDateKey()
  const todayScore = saved.daily[today]
  const streak = dailyStreak(saved.daily)
  const mixedCount = PROMPTS.length

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy">
          <p className="kicker">
            <span className="kicker-dot" />
            Seven questions · one deep answer
          </p>
          <h1>
            Go deeper than
            <br />
            the <em>obvious answer.</em>
          </h1>
          <p className="hero-lede">
            A daily STEM quiz about physics, chemistry, biology, maths and engineering. Name one
            valid answer to each prompt. The rarer your answer, the deeper you dive.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary" onClick={() => onStart('Mixed', 'daily')}>
              <span>{todayScore === undefined ? 'Start the daily dive' : "Replay today's dive"}</span>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 2v12m-5-5 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button className="btn btn-ghost" onClick={() => onStart('Mixed', 'practice')}>
              Practice mixed
            </button>
          </div>
          <div className="hero-meta">
            <span>25 seconds per prompt</span>
            <span>No account</span>
            <span>Works offline</span>
          </div>
          {streak > 0 || todayScore !== undefined ? (
            <div className="streak-badge">
              <span className="streak-flame" aria-hidden="true">≈</span>
              <span>
                {streak > 1 ? `${streak}-day streak` : 'Dive logged'}
                {todayScore !== undefined ? ` · today ${todayScore}/700` : ''}
              </span>
            </div>
          ) : null}
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="sonar">
            <span className="sonar-ring ring-1" />
            <span className="sonar-ring ring-2" />
            <span className="sonar-ring ring-3" />
            <span className="sonar-sweep" />
            <div className="sonar-core">
              <Logo size={108} />
            </div>
            <span className="sonar-label label-1">0 m · surface</span>
            <span className="sonar-label label-2">2,400 m</span>
            <span className="sonar-label label-3">7,000 m · trench</span>
            <span className="sonar-dot dot-1" />
            <span className="sonar-dot dot-2" />
            <span className="sonar-dot dot-3" />
          </div>
          <div className="hero-readout">
            <div>
              <span className="readout-label">Objective</span>
              <strong>Find the rare answer</strong>
            </div>
            <div className="readout-depth">
              <span>Max depth</span>
              <strong>7,000 m</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="currents" aria-labelledby="currents-title">
        <div className="section-head">
          <div>
            <p className="kicker">Choose a current</p>
            <h2 id="currents-title">Pick your subject</h2>
          </div>
          <p className="section-note">
            {mixedCount} curated prompts. Every round pulls seven without repeats.
          </p>
        </div>

        <div className="category-grid">
          {CATEGORIES.map((category) => {
            const count = PROMPTS.filter((prompt) => prompt.category === category.id).length
            return (
              <article className="category-card" key={category.id} style={{ '--accent': category.accent } as CSSProperties}>
                <div className="category-head">
                  <span className="category-icon">
                    <CategoryGlyph category={category.id} size={20} />
                  </span>
                  <span className="category-count">{count} prompts</span>
                </div>
                <h3>{category.id}</h3>
                <p>{category.blurb}</p>
                <button className="card-start" onClick={() => onStart(category.id, 'practice')}>
                  Dive this current
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 8h9m-3.5-3.5L12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </article>
            )
          })}
        </div>
      </section>

      <section className="how" id="how" aria-labelledby="how-title">
        <div className="section-head">
          <div>
            <p className="kicker">How a dive works</p>
            <h2 id="how-title">Familiar answers float. Specific ones sink.</h2>
          </div>
        </div>

        <div className="how-grid">
          <div className="how-step">
            <span className="step-index">01</span>
            <h3>Read the prompt</h3>
            <p>Three seconds to take in the category and its limits. The clock starts after that.</p>
          </div>
          <div className="how-step">
            <span className="step-index">02</span>
            <h3>Name one answer</h3>
            <p>Type a single valid member of the set. No options, no hints, twenty-five seconds.</p>
          </div>
          <div className="how-step">
            <span className="step-index">03</span>
            <h3>See how deep you went</h3>
            <p>Each accepted answer sits in a rarity tier. Points become metres on the dive curve.</p>
          </div>
        </div>

        <div className="tier-table" role="table" aria-label="Rarity tiers and points">
          <div className="tier-row tier-head" role="row">
            <span role="columnheader">Tier</span>
            <span role="columnheader">Answer style</span>
            <span role="columnheader">Points</span>
            <span role="columnheader">Depth</span>
          </div>
          {TIERS.map((tier, index) => (
            <div className="tier-row" role="row" key={tier.tier}>
              <span role="cell" className="tier-name">
                <span className="tier-dot" style={{ background: tier.color }} />
                {tier.name}
              </span>
              <span role="cell" className="tier-desc">
                {[
                  'The first answer most people reach for',
                  'Common, but a step off the obvious',
                  'A solid classroom answer',
                  'Specific and less typed',
                  'Needs real depth in the subject',
                  'The answer that surprises the room',
                ][index]}
              </span>
              <span role="cell" className="tier-points">{tier.points}</span>
              <span role="cell" className="tier-depth">{tier.points * 10} m</span>
            </div>
          ))}
        </div>
      </section>

      <section className="closing">
        <div>
          <p className="kicker">Ready?</p>
          <h2>The trench is 7,000 metres down.</h2>
        </div>
        <button className="btn btn-primary" onClick={() => onStart('Mixed', 'daily')}>
          Start a dive
        </button>
      </section>

      <footer className="footer">
        <div className="footer-brand">
          <Logo size={28} />
          <span>Benthic · built for curious engineers</span>
        </div>
        <p>
          An independent STEM quiz inspired by open-answer rarity games. Not affiliated with
          Krillion. Answer tiers are editorial, not crowd-sampled.
        </p>
        <div className="footer-links">
          <a href="https://github.com/Dan-ny234" target="_blank" rel="noreferrer">
            Daniel on GitHub
          </a>
          <a href="https://github.com/Dan-ny234/benthic" target="_blank" rel="noreferrer">
            Source
          </a>
        </div>
      </footer>
    </div>
  )
}
