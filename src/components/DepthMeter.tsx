import { MAX_SCORE, depthFromScore, zoneFor } from '../lib/game'

export function DepthMeter({ score }: { score: number }) {
  const depth = depthFromScore(score)
  const percent = Math.min(100, (score / MAX_SCORE) * 100)
  const zone = zoneFor(depth)

  return (
    <div className="depth-meter">
      <div className="depth-head">
        <span>Score</span>
        <strong>
          {score}
          <small> / {MAX_SCORE}</small>
        </strong>
      </div>
      <div className="depth-track" aria-hidden="true">
        {[1000, 2000, 3000, 4000, 5000, 6000, 7000].map((metres) => (
          <span key={metres} className="depth-tick" style={{ bottom: `${(metres / 7000) * 100}%` }} />
        ))}
        <div className="depth-fill" style={{ height: `${percent}%` }} />
        <span className="depth-marker" style={{ bottom: `${percent}%` }} />
      </div>
      <div className="depth-foot">
        <strong>{depth.toLocaleString('en-GB')} m</strong>
        <span>{zone.name}</span>
      </div>
    </div>
  )
}
