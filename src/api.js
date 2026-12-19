import { useCallback, useEffect, useState } from 'react'
const BASE = 'https://event-decor-backend.onrender.com/api'
const sleep = ms => new Promise(r => setTimeout(r, ms))
async function fetchRetry(url, opts, tries = 12) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, opts)
      if (![502, 503].includes(res.status) || i >= tries) return res
    } catch (e) { if (i >= tries) throw e }
    await sleep(5000)
  }
}
fetch(BASE + '/categories').catch(() => {}) // page load: server wake up
export const session = {
  get: () => JSON.parse(localStorage.getItem('session') || 'null'),
  set: s => s ? localStorage.setItem('session', JSON.stringify(s)) : localStorage.removeItem('session'),
}
export async function api(path, { method = 'GET', body } = {}) {
  const token = session.get()?.token
  const form = body instanceof FormData
  const res = await fetchRetry(BASE + path, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && !form && { 'Content-Type': 'application/json' }) },
    body: form ? body : body && JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && token) { session.set(null); location.assign('/') }
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`)
  return data
}
export function useLoad(path) {
  const [s, set] = useState({ loading: true })
  const load = useCallback(signal => {
    set({ loading: true })
    api(path).then(data => !signal?.off && set({ data }), e => !signal?.off && set({ error: e.message }))
  }, [path])
  useEffect(() => { const sig = {}; load(sig); return () => { sig.off = true } }, [load])
  return { ...s, reload: () => load() }
}
