import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { api, useLoad } from '../api'
import { State, useToast } from '../ui'

const img = p => p.images?.[0]?.imageUrl
function useFavorites() {
  const q = useLoad('/favorites'), toast = useToast()
  const [local, setLocal] = useState({})
  const has = id => local[id] ?? !!q.data?.some(p => p.id === id)
  async function toggle(id) {
    const on = has(id)
    try {
      await api(on ? `/favorites/${id}` : '/favorites', on ? { method: 'DELETE' } : { method: 'POST', body: { packageId: id } })
      setLocal(l => ({ ...l, [id]: !on })); toast(on ? 'Removed from favorites' : 'Added to favorites')
    } catch (e) { toast(e.message, true) }
  }
  return { q, has, toggle }
}
const Heart = ({ id, fav }) => <button className="heart" aria-pressed={fav.has(id)} aria-label="Favorite" onClick={() => fav.toggle(id)}>{fav.has(id) ? '♥' : '♡'}</button>
const Card = ({ p, fav }) => (
  <article className="card pkg">
    <Link to={`/packages/${p.id}`}>{img(p) && <img src={img(p)} alt="" loading="lazy" />}
      <div><h3>{p.title}</h3><p>{p.description}</p><b className="price">৳{p.price}</b></div></Link>
    {fav && <Heart id={p.id} fav={fav} />}
  </article>
)
function Photos({ items, detail }) {
  const [open, setOpen] = useState()
  return <>
    <div className={'photos' + (detail ? ' n' + Math.min(items.length, 6) : '')}>{items.map(g => <button key={g.imageUrl} onClick={() => setOpen(g)}><img src={g.imageUrl} alt={g.caption || 'Decoration'} loading="lazy" /></button>)}</div>
    {open && <button className="viewer" onClick={() => setOpen(null)} aria-label="Close"><img src={open.imageUrl} alt={open.caption || ''} /></button>}
  </>
}
export function Home({ user }) {
  const company = useLoad('/company'), featured = useLoad('/packages?featured=true'), gallery = useLoad('/gallery')
  const c = company.data
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI(n => n + 1), 2000); return () => clearInterval(t) }, [])
  const s = c?.services || []
  return <>
    <section className="hero">
      <div><h1>{c?.name || `Welcome, ${user.name}`}</h1><p>{c?.about}</p><p>{c?.phone}<br />{c?.address}</p><Link className="btn" to="/packages">Browse packages</Link></div>
      {s.length > 0 && <ul aria-label="Services">{[-2, -1, 0, 1, 2].map(d => <li key={d} className={d ? '' : 'on'}>{String(s[(((i + d) % s.length) + s.length) % s.length])}</li>)}</ul>}
    </section>
    <h2>Featured packages</h2>
    <State q={featured} empty="No featured packages yet">{d => <div className="grid">{d.map(p => <Card key={p.id} p={p} />)}</div>}</State>
    <h2>Latest gallery <Link to="/gallery">See all</Link></h2>
    <State q={gallery} empty="No gallery images yet">{d => <Photos items={d.slice(0, 8)} />}</State>
  </>
}
export function Filters({ options, value, onChange }) {
  return <div className="chips">{[{ value: '', label: 'All' }, ...options].map(o => <button key={o.value} aria-pressed={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>)}</div>
}
export function Packages({ favOnly }) {
  const q = useLoad('/packages'), cats = useLoad('/categories'), fav = useFavorites()
  const [cat, setCat] = useState(''), [text, setText] = useState('')
  return <>
    <h1>{favOnly ? 'Favorites' : 'Packages'}</h1>
    <input type="search" placeholder="Search packages..." aria-label="Search packages" value={text} onChange={e => setText(e.target.value)} />
    <Filters options={cats.data || []} value={cat} onChange={setCat} />
    <State q={q}>{d => {
      const list = d.filter(p => (!favOnly || fav.has(p.id)) && (!cat || p.category === cat) && `${p.title} ${p.description}`.toLowerCase().includes(text.toLowerCase()))
      return list.length ? <div className="grid">{list.map(p => <Card key={p.id} p={p} fav={fav} />)}</div> : <p className="note">No packages found</p>
    }}</State>
  </>
}
export function Detail() {
  const { id } = useParams(), q = useLoad('/packages'), fav = useFavorites(), toast = useToast()
  const dialog = useRef(), [busy, setBusy] = useState(false)
  async function book(e) {
    e.preventDefault(); const form = e.target, f = Object.fromEntries(new FormData(form)); setBusy(true)
    try {
      await api('/bookings', { method: 'POST', body: { packageId: id, eventDate: new Date(f.eventDate).toISOString(), venue: f.venue, guestCount: +f.guestCount, note: f.note || null } })
      toast('Booking created successfully'); form.reset(); dialog.current.close()
    } catch (err) { toast(err.message, true) }
    setBusy(false)
  }
  return <State q={q}>{d => {
    const p = d.find(x => String(x.id) === id)
    if (!p) return <p className="note">Package not found</p>
    return <div className="detail">
      <Photos items={p.images || []} detail />
      <div><h1>{p.title} <Heart id={p.id} fav={fav} /></h1><b className="price">৳{p.price}</b><p>{p.category}</p><p>{p.description}</p>
        <ul>{p.features?.map(x => <li key={x}>{x}</li>)}</ul>
        <button onClick={() => dialog.current.showModal()}>Book this package</button></div>
      <dialog ref={dialog}><form onSubmit={book}>
        <h2>Book {p.title}</h2>
        <input name="eventDate" type="datetime-local" min={new Date().toISOString().slice(0, 16)} aria-label="Event date and time" required />
        <input name="venue" placeholder="Venue" required />
        <input name="guestCount" type="number" min="1" placeholder="Guest count" required />
        <textarea name="note" placeholder="Special note (optional)" />
        <button disabled={busy}>{busy ? 'Booking…' : 'Confirm booking'}</button>
        <button type="button" className="link" onClick={() => dialog.current.close()}>Close</button>
      </form></dialog>
    </div>
  }}</State>
}
export function Gallery() {
  const [cat, setCat] = useState('')
  const q = useLoad('/gallery' + (cat ? `?category=${cat}` : '')), cats = useLoad('/categories')
  return <><h1>Gallery</h1><Filters options={cats.data || []} value={cat} onChange={setCat} />
    <State q={q} empty="No images found">{d => <Photos items={d} />}</State></>
}
export function Bookings() {
  const [status, setStatus] = useState('')
  const q = useLoad('/bookings/me' + (status && `?status=${status}`)), toast = useToast()
  async function cancel(id) {
    if (!confirm('Cancel this booking? This cannot be undone.')) return
    try { await api(`/bookings/${id}`, { method: 'DELETE' }); toast('Booking cancelled'); q.reload() } catch (e) { toast(e.message, true) }
  }
  return <><h1>My bookings</h1>
    <Filters options={['pending', 'confirmed', 'completed', 'cancelled'].map(v => ({ value: v, label: v }))} value={status} onChange={setStatus} />
    <State q={q} empty="No bookings found">{d => <div className="grid">{d.map(b => <article className="card pkg" key={b.id}>
      {b.package && img(b.package) && <img src={img(b.package)} alt="" />}
      <div><h3>{b.package?.title}</h3><span className={'badge ' + b.status}>{b.status}</span>
        <p>{new Date(b.eventDate).toLocaleDateString('en-GB')} at {b.venue}<br />{b.guestCount} guests<br />{b.note}</p>
        <b className="price">৳{b.package?.price}</b>
        {b.status === 'pending' && <button className="ghost danger" onClick={() => cancel(b.id)}>Cancel booking</button>}</div>
    </article>)}</div>}</State></>
}