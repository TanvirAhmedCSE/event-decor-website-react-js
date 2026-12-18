import { createContext, useContext } from 'react'
export const Toast = createContext(() => {})
export const useToast = () => useContext(Toast)
export function State({ q, empty, children }) {
  if (q.loading) return <p className="note">Loading… (server may take a minute to wake up)</p>
  if (q.error) return <div className="note err">{q.error}<br /><button onClick={q.reload}>Retry</button></div>
  if (empty && !q.data.length) return <p className="note">{empty}</p>
  return children(q.data)
}
export const fmtDate = d => {
  const t = new Date(d)
  if (!d || isNaN(t)) return '-'
  const h = t.getHours() % 12 || 12
  return `${String(t.getDate()).padStart(2, '0')}/${String(t.getMonth() + 1).padStart(2, '0')}/${t.getFullYear()} ${h}:${String(t.getMinutes()).padStart(2, '0')} ${t.getHours() >= 12 ? 'PM' : 'AM'}`
}
