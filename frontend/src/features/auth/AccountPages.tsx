import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Mountain } from 'lucide-react'
import { useAuth } from './AuthProvider'
import { api } from '../../lib/api'

function AuthPage({ signup = false }: { signup?: boolean }) {
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)
  const { signIn, identity, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!signup && !loading && identity) navigate('/', { replace: true })
  }, [signup, loading, identity, navigate])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')
    setNotice('')
    const form = new FormData(event.currentTarget)
    try {
      const email = String(form.get('email')).trim()
      const password = String(form.get('password'))
      if (signup) {
        await api<{ id: string; message: string }>('/api/auth/register', {
          method: 'POST',
          authenticated: false,
          body: JSON.stringify({
            fullName: String(form.get('name')).trim(),
            email,
            phone: String(form.get('phoneNumber')).trim(),
            password,
          }),
        })
        setNotice('Account created. Check email, then sign in.')
        return
      }
      await signIn(email, password)
      navigate('/', { replace: true })
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Authentication request failed.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-brand"><Mountain size={30} />SquadYatra</div>
      <form className="login-form form-stack" onSubmit={submit}>
        <p className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</p>
        <h1>{signup ? 'Find your people out there.' : 'Welcome back, wanderer.'}</h1>
        <p className="muted">{signup ? 'Create a SquadYatra account.' : 'Sign in to continue.'}</p>
        {signup && <label>Full name<input name="name" required minLength={2} placeholder="Your name" /></label>}
        {signup && <label>Phone number<input name="phoneNumber" type="tel" pattern="\+[1-9][0-9]{6,14}" required placeholder="+919876543210" /></label>}
        <label>Email address<input name="email" type="email" required placeholder="you@example.com" /></label>
        <label>Password<input name="password" type="password" required minLength={signup ? 12 : 1} maxLength={128} /></label>
        {!signup && <Link className="auth-forgot" to="/forgot-password">Forgot password?</Link>}
        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button primary" disabled={pending}>
          {pending ? 'Please wait...' : signup ? 'Create account' : 'Sign in'} <ArrowRight size={17} />
        </button>
        <p className="muted auth-switch">
          {signup ? 'Already have an account? ' : 'New to SquadYatra? '}
          <Link to={signup ? '/login' : '/signup'}>{signup ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </form>
    </main>
  )
}

export function LoginPage() { return <AuthPage /> }
export function SignupPage() { return <AuthPage signup /> }

export function ForgotPasswordPage() {
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      await api('/api/auth/password-reset/request', {
        method: 'POST',
        authenticated: false,
        body: JSON.stringify({ email: String(form.get('email')).trim() }),
      })
      setNotice('If eligible, password reset instructions will be sent.')
      setError('')
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Recovery request failed.')
    }
  }
  return (
    <main className="login-page">
      <div className="login-brand"><Mountain size={30} />SquadYatra</div>
      <form className="login-form form-stack" onSubmit={submit}>
        <p className="eyebrow">ACCOUNT RECOVERY</p><h1>Reset your password.</h1>
        <label>Email address<input name="email" type="email" required /></label>
        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button primary">Send reset link</button>
        <p className="muted auth-switch"><Link to="/login">Back to sign in</Link></p>
      </form>
    </main>
  )
}

export function ResetPasswordPage() {
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const navigate = useNavigate()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const token = new URLSearchParams(window.location.search).get('token')
    if (!token) { setError('A valid reset token is required.'); return }
    try {
      await api('/api/auth/password-reset/confirm', {
        method: 'POST',
        authenticated: false,
        body: JSON.stringify({ token, newPassword: String(form.get('password')) }),
      })
      setNotice('Password updated. You can sign in.')
      setError('')
      window.setTimeout(() => navigate('/login', { replace: true }), 1200)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Password reset failed.')
    }

  }
  return (
    <main className="login-page">
      <div className="login-brand"><Mountain size={30} />SquadYatra</div>
      <form className="login-form form-stack" onSubmit={submit}>
        <p className="eyebrow">NEW PASSWORD</p><h1>Choose a strong password.</h1>
        <label>New password<input name="password" type="password" minLength={12} maxLength={128} required /></label>
        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button primary">Update password</button>
      </form>
    </main>
  )
}

export function ProfilePage() {
  const { identity, signOut } = useAuth()
  const navigate = useNavigate()
  async function logout() {
    await signOut()
    navigate('/login', { replace: true })
  }
  return (
    <main className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR ACCOUNT</p>
          <h1>{identity?.name ?? 'SquadYatra traveler'}</h1>
          <p>{identity?.email}</p>
        </div>
      </div>
      <section className="management-section">
        <h2>Account details</h2>
        <p className="muted">Role: {identity?.role ?? 'consumer'}</p>
        <button className="button outline" onClick={() => void logout()}>Sign out</button>
      </section>
    </main>
  )
}
