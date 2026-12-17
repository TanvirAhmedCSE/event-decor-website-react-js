import { createContext, useContext } from 'react'
export const Toast = createContext(() => {})
export const useToast = () => useContext(Toast)
export function State({ q, empty, children }) {
  if (q.loading) return <p className="note">Loading… (server may take a minute to wake up)</p>
  if (q.error) return <div className="note err">{q.error}<br /><button onClick={q.reload}>Retry</button></div>
  if (empty && !q.data.length) return <p className="note">{empty}</p>
  return children(q.data)
}
