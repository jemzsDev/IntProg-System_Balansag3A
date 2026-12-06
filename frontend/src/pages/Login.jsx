import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { homeFor } from '../roles'

const DEMO = [
  { role: 'HR admin', email: 'hr@lcc.edu', password: 'admin@123' },
  { role: 'Supervisor', email: 'sam@lcc.edu', password: 'super@123' },
  { role: 'Employee', email: 'ethan@lcc.edu', password: 'emp@123' },
]

const SCORES = [
  { label: 'Quality', value: 5 },
  { label: 'Efficiency', value: 4 },
  { label: 'Timeliness', value: 4 },
]

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const u = await login(email.trim(), password)
      navigate(homeFor(u.role))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login">
      <section className="login-art">
        <div>
          <h1>See how every rating is reached.</h1>
          <div className="gauge">
            {SCORES.map((s, row) => (
              <div className="score-row" key={s.label} style={{ '--row': row }}>
                <span>{s.label}</span>
                <span className="segments" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <i key={n} className={n <= s.value ? 'on' : ''} style={{ '--i': n }} />
                  ))}
                </span>
                <b>{s.value}</b>
              </div>
            ))}
            <div className="final">
              <strong>4.33</strong>
              <span>Very Satisfactory</span>
            </div>
          </div>
          <p className="caption">
            Sample rating for “Set up lab computers”. The server averages the three scores.
          </p>
        </div>
      </section>

      <main className="login-main">
        <div className="login-form">
          <h2 className="brand login-brand">TargetLumina</h2>
          <p className="login-sub">Employee Performance Targets</p>
          <form onSubmit={onSubmit}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && <p className="login-error" role="alert">{error}</p>}
            <button type="submit" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
          </form>

          <div className="demo">
            <ul>
              {DEMO.map((d) => (
                <li key={d.email}>
                  <div>
                    <strong>{d.role}</strong><br />
                    <code>{d.email}</code> / <code>{d.password}</code>
                  </div>
                  <button type="button" onClick={() => { setEmail(d.email); setPassword(d.password) }}>
                    Fill in
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </div>
  )
}