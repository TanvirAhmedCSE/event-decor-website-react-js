import { useState } from 'react'
import { api, session } from '../api'
import { useToast } from '../ui'

const F = { name: ['Full name', 'text'], email: ['Email', 'email'], phone: ['Phone (optional)', 'tel'], code: ['6-digit code', 'text'], password: ['Password', 'password'], newPassword: ['New password', 'password'] }
const M = {
  login: ['Welcome back', ['email', 'password'], 'Login', '/auth/login'],
  register: ['Create account', ['name', 'email', 'phone', 'password'], 'Register', '/auth/register', 'verify'],
  verify: ['Verify your email', ['email', 'code'], 'Verify', '/auth/verify-email', 'login'],
  forgot: ['Forgot password', ['email'], 'Send reset code', '/auth/forgot-password', 'reset'],
  reset: ['Reset password', ['email', 'code', 'newPassword'], 'Reset password', '/auth/reset-password', 'login'],
}
export default function Auth({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [v, setV] = useState({})
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const [title, fields, label, path, next] = M[mode]
  async function submit(e) {
    e.preventDefault(); setBusy(true)
    try {
      const body = Object.fromEntries(fields.map(k => [k, v[k] || null]))
      const data = await api(path, { method: 'POST', body })
      if (mode === 'login') { session.set(data); onLogin(data.user) }
      else { toast(data.message || 'Done'); setMode(next); setV({ email: v.email }) }
    } catch (err) { toast(err.message, true) }
    setBusy(false)
  }
  return (
    <div className="auth"><form className="card" onSubmit={submit}>
      <h1>Event Decorator</h1><h2>{title}</h2>
      {fields.map(k => <input key={k} type={F[k][1]} placeholder={F[k][0]} aria-label={F[k][0]} required={k !== 'phone'}
        value={v[k] || ''} onChange={e => setV({ ...v, [k]: e.target.value })} />)}
      <button disabled={busy}>{busy ? 'Please wait…' : label}</button>
      {(mode === 'login' ? [['register', 'Create account'], ['forgot', 'Forgot password?']] : [['login', 'Back to login']])
        .map(([m, l]) => <button type="button" className="link" key={m} onClick={() => setMode(m)}>{l}</button>)}
    </form></div>
  )
}
