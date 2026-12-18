import { useState } from 'react'
import { api, session, useLoad } from '../api'
import { State, fmtDate, useToast } from '../ui'

const TABS = [['view', 'View'], ['edit', 'Edit'], ['password', 'Password']]

export default function Profile({ user, onUser, onLogout }) {
  const q = useLoad('/profile'), toast = useToast()
  const [tab, setTab] = useState('view'), [busy, setBusy] = useState(false)
  const [pwErr, setPwErr] = useState(''), [file, setFile] = useState()

  async function save(e) {
    e.preventDefault(); const v = Object.fromEntries(new FormData(e.target))
    const fd = new FormData(); fd.append('name', v.name); fd.append('phone', v.phone); if (file) fd.append('avatar', file)
    setBusy(true)
    try {
      const u = await api('/profile', { method: 'PUT', body: fd })
      const s = session.get(), next = { ...s.user, ...u }
      session.set({ ...s, user: next }); onUser(next)
      setFile(null); toast('Profile updated successfully'); q.reload()
    } catch (err) { toast(err.message, true) }
    setBusy(false)
  }

  async function changePassword(e) {
    e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f))
    if (v.newPassword !== v.confirmPassword) return setPwErr('Passwords do not match')
    if (v.newPassword.length < 6) return setPwErr('Password must be at least 6 characters')
    setPwErr(''); setBusy(true)
    try {
      await api('/auth/change-password', { method: 'POST', body: { oldPassword: v.oldPassword, newPassword: v.newPassword } })
      toast('Password changed successfully'); f.reset()
    } catch (err) { setPwErr(err.message) }
    setBusy(false)
  }

  return <div className="narrow">
    <h1>Profile</h1>
    <div className="chips tabs" style={{ '--n': 3 }}>
      {TABS.map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}
    </div>
    <State q={q}>{p => <section className="card pad">
      {tab === 'view' && <>
        {user.avatarUrl && <img className="avatar-lg" src={user.avatarUrl} alt="" />}
        <dl className="info">
          <div><dt>Name</dt><dd>{p.name || '-'}</dd></div>
          <div><dt>Email</dt><dd>{p.email || '-'}</dd></div>
          <div><dt>Phone</dt><dd>{p.phone || '-'}</dd></div>
          <div><dt>Account Created</dt><dd>{fmtDate(p.createdAt)}</dd></div>
        </dl>
        <button className="ghost danger wide" onClick={() => confirm('Are you sure you want to logout?') && onLogout()}>Logout</button>
      </>}
      {tab === 'edit' && <form onSubmit={save}>
        <h2>Edit Profile</h2>
        <label className="field"><span>Name</span><input name="name" defaultValue={p.name || ''} placeholder="Name" required /></label>
        <label className="field"><span>Phone</span><input name="phone" defaultValue={p.phone || ''} placeholder="Phone" /></label>
        <label className="field"><span>Avatar</span><input type="file" accept="image/*" onChange={e => setFile(e.target.files[0])} /></label>
        <button className="wide" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </form>}
      {tab === 'password' && <form onSubmit={changePassword}>
        <h2>Change Password</h2>
        <label className="field"><span>Old Password</span><input name="oldPassword" type="password" placeholder="Old password" required /></label>
        <label className="field"><span>New Password</span><input name="newPassword" type="password" placeholder="New password" required /></label>
        <label className="field"><span>Confirm Password</span><input name="confirmPassword" type="password" placeholder="Confirm password" required /></label>
        {pwErr && <p className="err-text">{pwErr}</p>}
        <button className="wide" disabled={busy}>{busy ? 'Updating…' : 'Update'}</button>
      </form>}
    </section>}</State>
  </div>
}
