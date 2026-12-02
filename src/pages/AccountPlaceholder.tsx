import { Link } from 'react-router-dom'
import '../App.css'

type AccountPlaceholderProps = {
  mode: 'login' | 'signup'
}

export default function AccountPlaceholder({ mode }: AccountPlaceholderProps) {
  const title = mode === 'login' ? 'Log in' : 'Create an account'

  return (
    <main className="route-state">
      <Link className="text-link" to="/">← Coresbase</Link>
      <section className="save-choice-card">
        <p className="eyebrow">Coming later</p>
        <h1>{title}</h1>
        <p>For now, play as a guest. Your progress is saved in this browser.</p>
        <Link className="btn primary" to="/play">Play as a guest</Link>
      </section>
    </main>
  )
}
