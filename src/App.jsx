import { useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router'
import { session } from './api'
import { Toast } from './ui'
import Auth from './pages/Auth'
import { Home, Packages, Detail, Gallery, Bookings } from './pages/Main'

const links = [['/', 'Home'], ['/packages', 'Packages'], ['/gallery', 'Gallery'], ['/bookings', 'Bookings'], ['/favorites', 'Favorites']]
export default function App() {
  const [user, setUser] = useState(() => session.get()?.user)
  const [toast, setToast] = useState()
  const show = (text, error) => { const t = { text, error }; setToast(t); setTimeout(() => setToast(c => c === t ? null : c), 3000) }
  const logout = () => { session.set(null); setUser(null) }
  return (
    <Toast.Provider value={show}>
      {!user ? <Auth onLogin={setUser} /> : <>
        <header><b className="brand">Event Decorator</b>
          <nav>{links.map(([to, l]) => <NavLink key={to} to={to} end={to === '/'}>{l}</NavLink>)}</nav>
          <button className="ghost" onClick={logout}>Logout</button>
        </header>
        <main><Routes>
          <Route path="/" element={<Home user={user} />} />
          <Route path="/packages" element={<Packages />} />
          <Route path="/favorites" element={<Packages key="fav" favOnly />} />
          <Route path="/packages/:id" element={<Detail />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes></main>
      </>}
      {toast && <div role="status" className={'toast' + (toast.error ? ' bad' : '')}>{toast.text}</div>}
    </Toast.Provider>
  )
}
