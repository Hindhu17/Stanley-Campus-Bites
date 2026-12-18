import { useState } from 'react'
import PropTypes from 'prop-types'

function AdminLogin({ onLogin, isSubmitting, error }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    onLogin({ username: username.trim(), password })
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <a className="admin-brand" href="/" aria-label="Stanley Campus Bites home">
          <span className="brand-mark">SC</span>
          <span>
            <strong>Stanley Campus Bites</strong>
            <small>SCETW Canteen</small>
          </span>
        </a>

        <div className="admin-login-heading">
          <span className="section-kicker">Staff access</span>
          <h1>Welcome back</h1>
          <p>Sign in to manage menu items, orders and canteen operations.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label>
            Username
            <input
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          {error && <p className="admin-form-error" role="alert">{error}</p>}

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign in to dashboard'}
          </button>
        </form>

        <a className="admin-back-link" href="/">← Return to student website</a>
      </section>
    </main>
  )
}

AdminLogin.propTypes = {
  onLogin: PropTypes.func.isRequired,
  isSubmitting: PropTypes.bool.isRequired,
  error: PropTypes.string.isRequired,
}

export default AdminLogin
