import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router'
import { session } from './api'
import { Toast } from './ui'
import Auth from './pages/Auth'
import { Home, Packages, Detail, Gallery, Bookings } from './pages/Main'
import { Chat, CustomRequests, Reviews, Profile } from './pages/Extra'

// [path, label, icon]
const MENU = [
  ['/', 'Home', '🏠'], ['/packages', 'Packages', '🛍️'], ['/gallery', 'Gallery', '🖼️'],
  ['/bookings', 'My Bookings', '📅'], ['/chat', 'Chat', '💬'], ['/custom-requests', 'Custom Requests', '📝'],
  ['/favorites', 'Favorites', '♥'], ['/reviews', 'Reviews', '⭐'],
]
const PROFILE = ['/profile', 'Profile', '👤']
const BOTTOM = [
  ['/', 'Home', '🏠'], ['/packages', 'Packages', '🛍️'], ['/custom-requests', 'Custom', '📝'],
  ['/bookings', 'Bookings', '📅'], ['/chat', 'Chat', '💬'],
]
const HIDE_BOTTOM = ['/profile', '/favorites', '/reviews'] // Flutter app e ei page gulote bottom nav thake na

export default function App() {
  const [user, setUser] = useState(() => session.get()?.user)
  const [toast, setToast] = useState()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const show = (text, error) => { const t = { text, error }; setToast(t); setTimeout(() => setToast(c => c === t ? null : c), 3000) }
  const logout = () => { session.set(null); setUser(null); setOpen(false) }

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = e => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open])

  const item = ([to, label, icon]) =>
    <NavLink key={to} to={to} end={to === '/'}><span className="ico" aria-hidden="true">{icon}</span>{label}</NavLink>

  return (
    <Toast.Provider value={show}>
      {!user ? <Auth onLogin={setUser} /> : <>
        <header>
          <button className="ghost menu-btn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>☰</button>
          <b className="brand">Event Decorator</b>
          <nav className="top-nav" aria-label="Main">
            {[...MENU, PROFILE].map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
          </nav>
          <button className="ghost top-logout" onClick={logout}>Logout</button>
        </header>

        <div className={'scrim' + (open ? ' open' : '')} onClick={() => setOpen(false)} />
        <aside className={'drawer' + (open ? ' open' : '')} aria-label="Menu" inert={!open}>
          <div className="drawer-head">
            {user.avatarUrl
              ? <img className="avatar" src={user.avatarUrl} alt="" />
              : <span className="avatar">{(user.name || '?')[0].toUpperCase()}</span>}
            <b>{user.name || 'Customer'}</b>
            <small>{user.email}</small>
          </div>
          <nav className="drawer-nav" aria-label="Menu">{MENU.map(item)}</nav>
          <div className="drawer-foot">
            {item(PROFILE)}
            <button className="drawer-logout" onClick={logout}><span className="ico" aria-hidden="true">⎋</span>Logout</button>
          </div>
        </aside>

        <main><Routes>
          <Route path="/" element={<Home user={user} />} />
          <Route path="/packages" element={<Packages />} />
          <Route path="/favorites" element={<Packages key="fav" favOnly />} />
          <Route path="/packages/:id" element={<Detail />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/chat" element={<Chat user={user} />} />
          <Route path="/custom-requests" element={<CustomRequests />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/profile" element={<Profile onUser={setUser} onLogout={logout} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes></main>

        {!HIDE_BOTTOM.includes(pathname) &&
          <nav className="bottom-nav" aria-label="Quick links">{BOTTOM.map(item)}</nav>}
      </>}
      {toast && <div role="status" className={'toast' + (toast.error ? ' bad' : '')}>{toast.text}</div>}
    </Toast.Provider>
  )
}
