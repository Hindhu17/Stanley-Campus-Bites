import { useEffect, useState } from 'react'
import '../Admin.css'
import AdminDashboard from './AdminDashboard'
import AdminLogin from './AdminLogin'
import { adminLogin, adminLogout, getAdminProfile } from '../services/api'

function AdminApp() {
  const [admin, setAdmin] = useState(null)
  const [isCheckingSession, setIsCheckingSession] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignoreResponse = false

    async function checkSession() {
      try {
        const profile = await getAdminProfile()
        if (!ignoreResponse) setAdmin(profile.admin)
      } catch {
        if (!ignoreResponse) setAdmin(null)
      } finally {
        if (!ignoreResponse) setIsCheckingSession(false)
      }
    }

    checkSession()
    return () => {
      ignoreResponse = true
    }
  }, [])

  async function handleLogin(credentials) {
    setIsSubmitting(true)
    setError('')
    try {
      const response = await adminLogin(credentials)
      setAdmin(response.admin)
      window.history.replaceState({}, '', '/admin/dashboard')
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleLogout() {
    try {
      await adminLogout()
    } finally {
      setAdmin(null)
      window.history.replaceState({}, '', '/admin/login')
    }
  }

  if (isCheckingSession) {
    return <div className="admin-loading">Checking staff session...</div>
  }

  if (!admin) {
    return (
      <AdminLogin
        onLogin={handleLogin}
        isSubmitting={isSubmitting}
        error={error}
      />
    )
  }

  return <AdminDashboard admin={admin} onLogout={handleLogout} />
}

export default AdminApp
