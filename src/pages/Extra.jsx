import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { api, session, useLoad } from '../api'
import { State, useToast } from '../ui'

const SOCKET_URL = 'https://event-decor-backend.onrender.com'
const fmt = d => {
  const t = new Date(d)
  return isNaN(t) ? '-' : t.toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })
}
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n)
const Chips = ({ options, value, onChange }) =>
  <div className="chips">{options.map(([v, l]) => <button key={v} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}</div>

/* ============================== CHAT ============================== */
export function Chat({ user }) {
  const toast = useToast()
  const [msgs, setMsgs] = useState([]), [text, setText] = useState('')
  const [online, setOnline] = useState(false), [sending, setSending] = useState(false), [full, setFull] = useState(false)
  const box = useRef(), file = useRef(), sock = useRef()

  useEffect(() => {
    let off = false
    const s = io(SOCKET_URL, { transports: ['websocket'], auth: { token: session.get()?.token } })
    sock.current = s
    s.on('connect', () => setOnline(true))
    s.on('disconnect', () => setOnline(false))
    s.on('receive_message', m => setMsgs(l => m.id && l.some(x => x.id === m.id) ? l : [...l, m]))
    api('/chat/meta/admin-id').then(r => api('/chat/' + r.id)).then(
      h => !off && setMsgs(l => [...h, ...l.filter(m => !m.id || !h.some(x => x.id === m.id))]),
      () => !off && toast('Could not load chat history', true))
    return () => { off = true; s.disconnect() }
  }, [])

  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' }) }, [msgs])
  useEffect(() => {
    document.body.classList.toggle('chat-full', full)
    return () => document.body.classList.remove('chat-full')
  }, [full])

  function send(p, done) {
    if (!sock.current?.connected) return
    setSending(true)
    sock.current.emit('send_message', { receiverId: 'admin', text: p.text || null, imageUrl: p.imageUrl || null }, res => {
      setSending(false)
      if (res?.error) toast(res.error, true)
      else done?.()
    })
  }
  function submit(e) {
    e.preventDefault()
    const t = text.trim()
    if (t) send({ text: t }, () => setText(''))
  }
  async function upload(e) {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    try {
      const fd = new FormData(); fd.append('image', f)
      const r = await api('/chat/upload', { method: 'POST', body: fd })
      send({ imageUrl: r.url })
    } catch (err) { toast(err.message, true) }
  }

  return <>
    <h1>Support chat</h1>
    <section className="chat">
      <div className="chat-head">
        <span className={'pill' + (online ? ' on' : '')}>{online ? 'Online' : 'Offline'}</span>
        <button type="button" className="ghost" onClick={() => setFull(f => !f)}>{full ? 'Exit full screen' : 'Full screen'}</button>
      </div>
      <div className="chat-msgs" ref={box}>
        {msgs.length === 0 && <p className="note">No messages yet<br />Start a conversation with our team</p>}
        {msgs.map((m, i) => <div key={m.id || i} className={'bubble' + (m.senderId === user.id ? ' mine' : '')}>
          {m.text && <span>{m.text}</span>}
          {m.imageUrl && <a href={m.imageUrl} target="_blank" rel="noreferrer"><img src={m.imageUrl} alt="Shared" /></a>}
          <small>{fmt(m.createdAt)}</small>
        </div>)}
      </div>
      <form className="chat-form" onSubmit={submit}>
        <input ref={file} type="file" accept="image/*" hidden onChange={upload} />
        <button type="button" className="ghost" aria-label="Send image" onClick={() => file.current.click()}>🖼️</button>
        <textarea rows="1" placeholder="Type a message..." aria-label="Message" value={text} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(e) } }} />
        <button disabled={!online || sending}>{sending ? '…' : 'Send'}</button>
      </form>
    </section>
  </>
}

/* ========================= CUSTOM REQUESTS ========================= */
export function CustomRequests() {
  const [creating, setCreating] = useState(false)
  return creating ? <RequestForm onDone={() => setCreating(false)} /> : <RequestList onNew={() => setCreating(true)} />
}

function RequestList({ onNew }) {
  const [status, setStatus] = useState('')
  const q = useLoad('/custom-requests/me' + (status ? `?status=${status}` : '')), cats = useLoad('/categories'), toast = useToast()
  const label = v => cats.data?.find(c => c.value === v)?.label || v || '-'
  async function cancel(id) {
    if (!confirm("Cancel this request? This can't be undone.")) return
    try { await api(`/custom-requests/${id}`, { method: 'DELETE' }); toast('Request cancelled'); q.reload() } catch (e) { toast(e.message, true) }
  }
  return <>
    <div className="bar"><h1>Custom requests</h1><button onClick={onNew}>+ New request</button></div>
    <Chips options={[['', 'All'], ['pending', 'pending'], ['accepted', 'accepted'], ['rejected', 'rejected']]} value={status} onChange={setStatus} />
    <State q={q} empty="No requests yet">{d => <div className="grid">{d.map(r => <article className="card pkg" key={r.id}><div>
      <h3>{label(r.eventType)}</h3><span className={'badge ' + r.status}>{r.status || '-'}</span>
      <p>{fmt(r.eventDate)}<br />Venue: {r.venue || '-'}{r.description && <><br />{r.description}</>}</p>
      {r.budget != null && <b className="price">৳{r.budget}</b>}
      {r.images?.length > 0 && <div className="thumbs">{r.images.map(i => <a key={i.imageUrl} href={i.imageUrl} target="_blank" rel="noreferrer"><img src={i.imageUrl} alt="Inspiration" /></a>)}</div>}
      {r.status === 'pending' && <button className="ghost danger" onClick={() => cancel(r.id)}>Cancel request</button>}
    </div></article>)}</div>}</State>
  </>
}

function RequestForm({ onDone }) {
  const cats = useLoad('/categories'), toast = useToast(), [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const fd = new FormData(e.target)
    fd.set('eventDate', new Date(fd.get('eventDate')).toISOString())
    if (!fd.getAll('images')[0]?.size) fd.delete('images')
    setBusy(true)
    try { await api('/custom-requests', { method: 'POST', body: fd }); toast('Request submitted successfully'); onDone() }
    catch (err) { toast(err.message, true); setBusy(false) }
  }
  return <>
    <button className="link" onClick={onDone}>← Back to requests</button>
    <h1>Create custom request</h1>
    <p>Tell us what you have in mind and we'll get back to you.</p>
    <form className="card pad narrow" onSubmit={submit}>
      <label htmlFor="eventType">Event type *</label>
      <select id="eventType" name="eventType" required defaultValue="">
        <option value="" disabled>Select event type</option>
        {cats.data?.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
      </select>
      <label htmlFor="budget">Budget (৳) *</label>
      <input id="budget" name="budget" type="number" min="0" required />
      <label htmlFor="eventDate">Event date *</label>
      <input id="eventDate" name="eventDate" type="datetime-local" min={new Date().toISOString().slice(0, 16)} required />
      <label htmlFor="venue">Venue *</label>
      <input id="venue" name="venue" required />
      <label htmlFor="description">Description</label>
      <textarea id="description" name="description" placeholder="A few details about what you're picturing..." />
      <label htmlFor="images">Inspiration images (optional)</label>
      <input id="images" name="images" type="file" accept="image/*" multiple />
      <button disabled={busy}>{busy ? 'Submitting…' : 'Submit request'}</button>
    </form>
  </>
}

/* ============================== REVIEWS ============================== */
export function Reviews() {
  const pk = useLoad('/packages'), [id, setId] = useState()
  return <><h1>Reviews &amp; ratings</h1>
    <State q={pk} empty="No packages yet">{d => <ReviewList pkgs={d} id={id ?? d[0].id} setId={setId} />}</State></>
}

function ReviewList({ pkgs, id, setId }) {
  const q = useLoad('/reviews?packageId=' + id), toast = useToast(), dlg = useRef()
  const [rating, setRating] = useState(5), [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const form = e.target, comment = new FormData(form).get('comment').trim()
    setBusy(true)
    try {
      await api('/reviews', { method: 'POST', body: { packageId: id, rating, comment: comment || null } })
      toast('Review submitted successfully'); form.reset(); dlg.current.close(); q.reload()
    } catch (err) { toast(err.message, true) }
    setBusy(false)
  }
  return <>
    <label htmlFor="pkg">Select package</label>
    <select id="pkg" value={id} onChange={e => setId(e.target.value)}>
      {pkgs.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
    </select>
    <div className="bar right"><button onClick={() => { setRating(5); dlg.current.showModal() }}>+ Add review</button></div>
    <State q={q} empty="No reviews yet">{d => d.map((r, i) => <article className="card pad review" key={r.id || i}>
      <div className="bar"><div><b>{r.user?.name || '-'}</b><br /><small>{fmt(r.createdAt)}</small></div>
        <span className="stars" aria-label={`${r.rating} out of 5`}>{stars(r.rating || 0)}</span></div>
      {r.comment && <p>{r.comment}</p>}
    </article>)}</State>
    <dialog ref={dlg}><form onSubmit={submit}>
      <h2>Write a review</h2>
      <label>Rating</label>
      <div className="rate">{[1, 2, 3, 4, 5].map(n =>
        <button type="button" key={n} aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-pressed={n <= rating} onClick={() => setRating(n)}>{n <= rating ? '★' : '☆'}</button>)}</div>
      <label htmlFor="comment">Comment (optional)</label>
      <textarea id="comment" name="comment" placeholder="Share your experience..." />
      <button disabled={busy}>{busy ? 'Submitting…' : 'Submit review'}</button>
      <button type="button" className="link" onClick={() => dlg.current.close()}>Close</button>
    </form></dialog>
  </>
}

/* ============================== PROFILE ============================== */
export function Profile({ onUser, onLogout }) {
  const q = useLoad('/profile'), [tab, setTab] = useState('view')
  return <><h1>Profile</h1>
    <Chips options={[['view', 'View'], ['edit', 'Edit'], ['password', 'Password']]} value={tab} onChange={setTab} />
    <State q={q}>{p => tab === 'view' ? <ProfileView p={p} onLogout={onLogout} />
      : tab === 'edit' ? <ProfileEdit p={p} onSaved={u => { onUser(u); q.reload() }} />
      : <PasswordForm />}</State></>
}

function ProfileView({ p, onLogout }) {
  const row = (l, v) => <div className="info"><small>{l}</small><b>{v || '-'}</b></div>
  return <section className="card pad narrow">
    {p.avatarUrl && <img className="avatar-lg" src={p.avatarUrl} alt="" />}
    {row('Name', p.name)}{row('Email', p.email)}{row('Phone', p.phone)}{row('Account created', p.createdAt && fmt(p.createdAt))}
    <button className="ghost danger" onClick={() => confirm('Are you sure you want to logout?') && onLogout()}>Logout</button>
  </section>
}

function ProfileEdit({ p, onSaved }) {
  const toast = useToast(), [busy, setBusy] = useState(false)
  async function save(e) {
    e.preventDefault()
    const fd = new FormData(e.target)
    if (!fd.get('avatar')?.size) fd.delete('avatar')
    setBusy(true)
    try {
      const res = await api('/profile', { method: 'PUT', body: fd })
      const u = { ...session.get()?.user, ...(res.user || res) }
      session.set({ ...session.get(), user: u })
      toast('Profile updated successfully'); onSaved(u)
    } catch (err) { toast(err.message, true) }
    setBusy(false)
  }
  return <form className="card pad narrow" onSubmit={save}>
    <h2>Edit profile</h2>
    <label htmlFor="name">Name</label><input id="name" name="name" defaultValue={p.name || ''} required />
    <label htmlFor="phone">Phone</label><input id="phone" name="phone" type="tel" defaultValue={p.phone || ''} />
    <label htmlFor="avatar">Avatar</label><input id="avatar" name="avatar" type="file" accept="image/*" />
    <button disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
  </form>
}

function PasswordForm() {
  const toast = useToast(), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const form = e.target, f = Object.fromEntries(new FormData(form))
    if (f.next !== f.confirm) return setErr('Passwords do not match')
    if (f.next.length < 6) return setErr('Password must be at least 6 characters')
    setErr(''); setBusy(true)
    try {
      await api('/auth/change-password', { method: 'POST', body: { oldPassword: f.old, newPassword: f.next } })
      toast('Password changed successfully'); form.reset()
    } catch (x) { setErr(x.message) }
    setBusy(false)
  }
  return <form className="card pad narrow" onSubmit={submit}>
    <h2>Change password</h2>
    <label htmlFor="old">Old password</label><input id="old" name="old" type="password" required />
    <label htmlFor="next">New password</label><input id="next" name="next" type="password" required />
    <label htmlFor="confirm">Confirm password</label><input id="confirm" name="confirm" type="password" required />
    {err && <p className="err" role="alert">{err}</p>}
    <button disabled={busy}>{busy ? 'Updating…' : 'Update'}</button>
  </form>
}
