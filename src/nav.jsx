const P = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  bag: 'M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 016 0v2',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5h.01',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  chat: 'M4 5h16v11H9l-5 4V5z',
  quote: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  heart: 'M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',
  logout: 'M10 4H5v16h5M15 8l5 4-5 4M20 12H9',
  menu: 'M4 6h16M4 12h16M4 18h16',
  send: 'M21 3L10 14M21 3l-7 18-4-8-8-4z',
  fullscreen: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  fullscreen_exit: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
}
export const Icon = ({ n }) => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d={P[n]} /></svg>

// Flutter drawer order (Profile সবার শেষে)
export const MENU = [
  ['/', 'Home', 'home'],
  ['/packages', 'Packages', 'bag'],
  ['/gallery', 'Gallery', 'image'],
  ['/bookings', 'My Bookings', 'calendar'],
  ['/chat', 'Chat', 'chat'],
  ['/custom-requests', 'Custom Requests', 'quote'],
  ['/favorites', 'Favorites', 'heart'],
  ['/reviews', 'Reviews', 'star'],
  ['/profile', 'Profile', 'user'],
]
// Flutter bottom nav
export const BOTTOM = [
  ['/', 'Home', 'home'],
  ['/packages', 'Packages', 'bag'],
  ['/custom-requests', 'Custom', 'quote'],
  ['/bookings', 'Bookings', 'calendar'],
  ['/chat', 'Chat', 'chat'],
]
