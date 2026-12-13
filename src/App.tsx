import { useEffect, useState } from 'react'
import type { Category, Prompt } from './data/questions'
import { dailyRound, loadState, localDateKey, pickRound, recordRound, type RoundEntry, type SavedState } from './lib/game'
import { Logo, Wordmark } from './components/Logo'
import { Home } from './screens/Home'
import { Dive } from './screens/Dive'
import { Result } from './screens/Result'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type View =
  | { name: 'home' }
  | { name: 'dive'; category: Category | 'Mixed'; mode: 'daily' | 'practice'; prompts: Prompt[] }
  | { name: 'result'; category: Category | 'Mixed'; mode: 'daily' | 'practice'; entries: RoundEntry[] }

export default function App() {
  const [view, setView] = useState<View>({ name: 'home' })
  const [saved, setSaved] = useState<SavedState>(() => loadState())
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => setInstallEvent(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [view.name])

  function start(category: Category | 'Mixed', mode: 'daily' | 'practice') {
    const prompts = mode === 'daily' ? dailyRound(category) : pickRound(category)
    setView({ name: 'dive', category, mode, prompts })
  }

  function finish(entries: RoundEntry[]) {
    if (view.name !== 'dive') return
    const score = entries.reduce((total, entry) => total + entry.points, 0)
    const dailyKey = view.mode === 'daily' ? localDateKey() : undefined
    setSaved(recordRound(saved, score, dailyKey))
    setView({ name: 'result', category: view.category, mode: view.mode, entries })
  }

  function replay() {
    if (view.name !== 'result') return
    start(view.category, view.mode)
  }

  function goHow() {
    setView({ name: 'home' })
    requestAnimationFrame(() => {
      document.getElementById('how')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  async function install() {
    if (!installEvent) return
    await installEvent.prompt()
    await installEvent.userChoice
    setInstallEvent(null)
  }

  return (
    <div className="app">
      <div className="ocean-bg" aria-hidden="true">
        <span className="glow glow-1" />
        <span className="glow glow-2" />
        <span className="snow snow-1" />
        <span className="snow snow-2" />
        <span className="snow snow-3" />
      </div>

      <header className="topbar">
        <div className="topbar-inner">
          <button className="brand" onClick={() => setView({ name: 'home' })} aria-label="Benthic home">
            <Logo size={38} />
            <Wordmark />
          </button>
          <nav className="topnav" aria-label="Primary">
            <button className="nav-link" onClick={() => setView({ name: 'home' })}>
              Home
            </button>
            <button className="nav-link" onClick={goHow}>
              How to play
            </button>
            {installEvent ? (
              <button className="btn btn-ghost btn-small install-btn" onClick={install}>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M8 2v8m-3-3 3 3 3-3M3 13h10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Install
              </button>
            ) : null}
          </nav>
        </div>
      </header>

      <main className="page">
        {view.name === 'home' ? <Home saved={saved} onStart={start} /> : null}
        {view.name === 'dive' ? (
          <Dive
            prompts={view.prompts}
            category={view.category}
            mode={view.mode}
            onExit={() => setView({ name: 'home' })}
            onFinish={finish}
          />
        ) : null}
        {view.name === 'result' ? (
          <Result
            entries={view.entries}
            category={view.category}
            mode={view.mode}
            saved={saved}
            onReplay={replay}
            onHome={() => setView({ name: 'home' })}
          />
        ) : null}
      </main>
    </div>
  )
}
