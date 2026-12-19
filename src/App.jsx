import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router'
import { session } from './api'
import { Toast } from './ui'
import { Icon, MENU, BOTTOM } from './nav'
import Auth from './pages/Auth'
import { Home, Packages, Detail, Gallery, Bookings } from './pages/Main'
import Chat from './pages/Chat'
import Requests from './pages/Requests'
import Reviews from './pages/Reviews'
import Profile from './pages/Profile'

const NO_BOTTOM = ['/profile', '/favorites', '/reviews']
const item = ([to, label, icon]) => <NavLink key={to} to={to} end={to === '/'}><Icon n={icon} />{label}</NavLink>
const TOP_MAX = 6 // বড় স্ক্রিনেও সর্বোচ্চ এতগুলো মেনু header-এ থাকবে, বাকিগুলো "+"-এ
const isOn = (path, to) => to === '/' ? path === '/' : path === to || path.startsWith(to + '/')

// Desktop nav: যতগুলো মেনু জায়গায় ধরে ততগুলো দেখায়, বাকিগুলো "+" ড্রপডাউনে যায়
function TopNav() {
  const { pathname } = useLocation()
  const nav = useRef()
  const [n, setN] = useState(MENU.length), [more, setMore] = useState(false)

  useLayoutEffect(() => {
    const el = nav.current
    const fit = () => {
      const w = [...el.querySelectorAll('.tn-measure a')].map(a => a.offsetWidth)
      const gap = 2, room = el.clientWidth
      if (w.reduce((s, x) => s + x, 0) + gap * (w.length - 1) <= room) return setN(Math.min(w.length, TOP_MAX))
      let used = 42 + gap, k = 0
      while (k < w.length && used + w[k] + gap <= room) { used += w[k] + gap; k++ }
      setN(Math.min(k, TOP_MAX))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    document.fonts?.ready.then(fit)
    return () => ro.disconnect()
  }, [])

  useEffect(() => { setMore(false) }, [pathname, n])
  useEffect(() => {
    if (!more) return
    const down = e => { if (!nav.current.querySelector('.tn-more')?.contains(e.target)) setMore(false) }
    const key = e => e.key === 'Escape' && setMore(false)
    document.addEventListener('pointerdown', down)
    addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); removeEventListener('keydown', key) }
  }, [more])

  const rest = MENU.slice(n)
  return (
    <nav className="top-nav" ref={nav}>
      <div className="tn-items">{MENU.slice(0, n).map(item)}</div>
      {rest.length > 0 && <div className="tn-more">
        <button className={'ghost more-btn' + (rest.some(([to]) => isOn(pathname, to)) ? ' active' : '')}
          aria-label="More menu" aria-haspopup="true" aria-expanded={more} onClick={() => setMore(m => !m)}>+</button>
        {more && <div className="more-menu" onClick={() => setMore(false)}>{rest.map(item)}</div>}
      </div>}
      <div className="tn-measure" aria-hidden="true" inert>{MENU.map(item)}</div>
    </nav>
  )
}

export default function App() {
  const [user, setUser] = useState(() => session.get()?.user)
  const [toast, setToast] = useState()
  const [open, setOpen] = useState(false)
  const [chatFull, setChatFull] = useState(false)
  const { pathname } = useLocation()
  const show = (text, error) => { const t = { text, error }; setToast(t); setTimeout(() => setToast(c => c === t ? null : c), 3000) }
  const logout = () => { setOpen(false); session.set(null); setUser(null) }

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    if (!open) return
    const onKey = e => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open])

  return (
    <Toast.Provider value={show}>
      {!user ? <Auth onLogin={setUser} /> : <>
        <header>
          <button className="ghost menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}><Icon n="menu" /></button>
          <b className="brand">Event Decorator</b>
          <TopNav />
          <button className="ghost top-logout" onClick={logout}>Logout</button>
        </header>

        <div className={'scrim' + (open ? ' open' : '')} onClick={() => setOpen(false)} />
        <aside className={'drawer' + (open ? ' open' : '')} aria-label="Menu" inert={!open}>
          <div className="drawer-head">
            {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : <span className="avatar"><Icon n="user" /></span>}
            <b>{user.name || 'Customer'}</b><small>{user.email}</small>
          </div>
          <div className="drawer-list">{MENU.slice(0, 8).map(item)}</div>
          <hr />
          <div className="drawer-list">{item(MENU[8])}</div>
          <button className="drawer-logout" onClick={logout}><Icon n="logout" />Logout</button>
        </aside>

        <main className={pathname === '/chat' ? 'chat-page' + (chatFull ? ' full' : '') : undefined}><Routes>
          <Route path="/" element={<Home user={user} />} />
          <Route path="/packages" element={<Packages />} />
          <Route path="/favorites" element={<Packages key="fav" favOnly />} />
          <Route path="/packages/:id" element={<Detail />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/chat" element={<Chat user={user} full={chatFull} onFull={() => setChatFull(f => !f)} />} />
          <Route path="/custom-requests" element={<Requests />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/profile" element={<Profile user={user} onUser={setUser} onLogout={logout} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes></main>
        {pathname !== '/chat' && <div className="garland" />}

        {!NO_BOTTOM.includes(pathname) && !(pathname === '/chat' && chatFull) && <nav className="bottom-nav">{BOTTOM.map(item)}</nav>}
      </>}
      {toast && <div role="status" className={'toast' + (toast.error ? ' bad' : '')}>{toast.text}</div>}
    </Toast.Provider>
  )
}
