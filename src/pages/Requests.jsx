import { useState } from 'react'
import { api, useLoad } from '../api'
import { State, fmtDate, useToast } from '../ui'
import { Filters } from './Main'

const STATUS = ['pending', 'accepted', 'rejected'].map(v => ({ value: v, label: v }))

export default function Requests() {
  const [mode, setMode] = useState('list')
  return mode === 'list' ? <List onNew={() => setMode('new')} /> : <Form onBack={() => setMode('list')} />
}

function List({ onNew }) {
  const [status, setStatus] = useState('')
  const q = useLoad('/custom-requests/me' + (status && `?status=${status}`)), toast = useToast()
  async function cancel(id) {
    if (!confirm('Cancel this request? This cannot be undone.')) return
    try { await api(`/custom-requests/${id}`, { method: 'DELETE' }); toast('Request cancelled'); q.reload() } catch (e) { toast(e.message, true) }
  }
  return <>
    <div className="bar"><h1>Custom Requests</h1><button onClick={onNew}>+ New</button></div>
    <Filters options={STATUS} value={status} onChange={setStatus} />
    <State q={q} empty="No requests yet">{d => <div className="grid">{d.map(r => <article className="card pkg" key={r.id}>
      <div><h3>{r.eventType || '-'}</h3><span className={'badge ' + r.status}>{r.status}</span>
        <p>{fmtDate(r.eventDate)}<br />Venue: {r.venue}<br />{r.description}</p>
        {r.budget != null && <b className="price">৳{r.budget}</b>}
        {r.images?.length > 0 && <div className="thumbs">{r.images.map(i => <img key={i.imageUrl} src={i.imageUrl} alt="" />)}</div>}
        {r.status === 'pending' && <button className="ghost danger" onClick={() => cancel(r.id)}>Cancel Request</button>}</div>
    </article>)}</div>}</State>
  </>
}

function Form({ onBack }) {
  const cats = useLoad('/categories'), toast = useToast(), [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault(); const f = new FormData(e.target), fd = new FormData()
    for (const k of ['eventType', 'budget', 'venue', 'description']) fd.append(k, f.get(k))
    fd.append('eventDate', new Date(f.get('eventDate')).toISOString())
    for (const file of f.getAll('images')) if (file.size) fd.append('images', file)
    setBusy(true)
    try { await api('/custom-requests', { method: 'POST', body: fd }); toast('Request submitted successfully'); onBack(); return }
    catch (err) { toast(err.message, true) }
    setBusy(false)
  }
  return <div className="narrow">
    <button className="link" onClick={onBack}>← Back to Requests</button>
    <form className="card pad" onSubmit={submit}>
      <h2>Create Custom Request</h2>
      <p className="note-sm">Tell us what you have in mind and we'll get back to you</p>
      <label className="field"><span>Event Type *</span>
        <select name="eventType" defaultValue="" required><option value="" disabled>Select event type</option>
          {(cats.data || []).map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select></label>
      <label className="field"><span>Budget (৳) *</span><input name="budget" type="number" min="0" required /></label>
      <label className="field"><span>Event Date *</span><input name="eventDate" type="datetime-local" min={new Date().toISOString().slice(0, 16)} required /></label>
      <label className="field"><span>Venue *</span><input name="venue" required /></label>
      <label className="field"><span>Description</span><textarea name="description" placeholder="A few details about what you're picturing..." /></label>
      <label className="field"><span>Inspiration Images (optional)</span><input name="images" type="file" accept="image/*" multiple /></label>
      <button className="wide" disabled={busy}>{busy ? 'Submitting…' : 'Submit Request'}</button>
    </form>
  </div>
}
