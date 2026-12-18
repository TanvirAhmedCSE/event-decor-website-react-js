import { useRef, useState } from 'react'
import { api, useLoad } from '../api'
import { State, fmtDate, useToast } from '../ui'

const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n)

export default function Reviews() {
  const pk = useLoad('/packages')
  return <><h1>Reviews & Ratings</h1>
    <State q={pk} empty="No packages yet">{d => <ByPackage packages={d} />}</State></>
}

function ByPackage({ packages }) {
  const [id, setId] = useState(packages[0].id)
  const q = useLoad(`/reviews?packageId=${id}`), toast = useToast()
  const dialog = useRef(), [rating, setRating] = useState(5), [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault(); const f = e.target; setBusy(true)
    try {
      await api('/reviews', { method: 'POST', body: { packageId: id, rating, comment: f.comment.value || null } })
      toast('Review submitted successfully'); f.reset(); setRating(5); dialog.current.close(); q.reload()
    } catch (err) { toast(err.message, true) }
    setBusy(false)
  }
  return <>
    <label className="field"><span>Select Package</span>
      <select value={id} onChange={e => setId(e.target.value)}>{packages.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
    <div className="bar end"><button onClick={() => dialog.current.showModal()}>+ Add Review</button></div>
    <State q={q} empty="No reviews yet">{d => <div className="grid">{d.map((r, i) => <article className="card review" key={r.id ?? i}>
      <div className="review-top">
        <div><b>{r.user?.name || '-'}</b><br /><small>{fmtDate(r.createdAt)}</small></div>
        <span className="stars-ro" aria-label={`${r.rating} out of 5`}>{stars(r.rating || 0)}</span>
      </div>
      {r.comment && <p>{r.comment}</p>}
    </article>)}</div>}</State>

    <dialog ref={dialog}><form onSubmit={submit}>
      <h2>Write a Review</h2>
      <div className="stars" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-label={`${n} star`} onClick={() => setRating(n)}>{n <= rating ? '★' : '☆'}</button>)}
      </div>
      <textarea name="comment" placeholder="Share your experience... (optional)" />
      <button disabled={busy}>{busy ? 'Submitting…' : 'Submit Review'}</button>
      <button type="button" className="link" onClick={() => dialog.current.close()}>Close</button>
    </form></dialog>
  </>
}
