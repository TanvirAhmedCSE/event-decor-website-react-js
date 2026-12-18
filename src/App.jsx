import { useEffect, useState } from 'react'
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
          <nav className="top-nav">{MENU.map(item)}</nav>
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

        <main><Routes>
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

        {!NO_BOTTOM.includes(pathname) && !(pathname === '/chat' && chatFull) && <nav className="bottom-nav">{BOTTOM.map(item)}</nav>}
      </>}
      {toast && <div role="status" className={'toast' + (toast.error ? ' bad' : '')}>{toast.text}</div>}
    </Toast.Provider>
  )
}
