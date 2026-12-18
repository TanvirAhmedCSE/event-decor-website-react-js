import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { api, session } from '../api'
import { fmtDate, useToast } from '../ui'
import { Icon } from '../nav'

const ORIGIN = 'https://event-decor-backend.onrender.com'
const merge = (a, b) => [...a, ...b.filter(m => !m.id || !a.some(x => x.id === m.id))]

export default function Chat({ user, full, onFull }) {
  const toast = useToast()
  const [msgs, setMsgs] = useState([]), [text, setText] = useState('')
  const [online, setOnline] = useState(false), [sending, setSending] = useState(false), [open, setOpen] = useState()
  const sock = useRef(), list = useRef(), area = useRef(), file = useRef()

  useEffect(() => {
    const s = io(ORIGIN, { transports: ['websocket'], auth: { token: session.get()?.token } })
    sock.current = s
    s.on('connect', () => setOnline(true))
    s.on('disconnect', () => setOnline(false))
    s.on('receive_message', m => setMsgs(a => merge(a, [m])))
    let off = false
    ;(async () => {
      try {
        const { id } = await api('/chat/meta/admin-id')
        const h = await api(`/chat/${id}`)
        if (!off) setMsgs(a => merge(h, a))
      } catch { if (!off) toast('Could not load chat history', true) }
    })()
    return () => { off = true; s.disconnect() }
  }, [])

  useEffect(() => { list.current && (list.current.scrollTop = list.current.scrollHeight) }, [msgs])

  function send({ text: t, imageUrl }) {
    const s = sock.current
    if (!s?.connected || sending) return
    setSending(true)
    s.timeout(10000).emit('send_message', { receiverId: 'admin', text: t || null, imageUrl: imageUrl || null }, (err, res) => {
      setSending(false)
      if (err) return toast('Message timed out', true)
      if (res?.error) return toast(res.error, true)
      if (res?.message && t) { setText(''); if (area.current) area.current.style.height = 'auto' }
    })
  }

  function submit(e) { e.preventDefault(); const t = text.trim(); if (t) send({ text: t }) }

  async function pick(e) {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    try {
      const fd = new FormData(); fd.append('image', f)
      const { url } = await api('/chat/upload', { method: 'POST', body: fd })
      send({ imageUrl: url })
    } catch (err) { toast(err.message, true) }
  }

  return <div className={'chat card' + (full ? ' full' : '')}>
    <div className="chat-head">
      <h2>Support Chat</h2>
      <span className={'pill' + (online ? ' on' : '')}>{online ? 'Online' : 'Offline'}</span>
      <button className="ghost chat-full" aria-label={full ? 'Exit full screen' : 'Full screen'} onClick={onFull}><Icon n={full ? 'fullscreen_exit' : 'fullscreen'} /></button>
    </div>
    <div className="chat-list" ref={list}>
      {msgs.length ? msgs.map((m, i) => <div key={m.id ?? i} className={'bubble' + (m.senderId === user.id ? ' mine' : '')}>
        {m.text && <p>{m.text}</p>}
        {m.imageUrl && <button className="chat-img" onClick={() => setOpen(m.imageUrl)}><img src={m.imageUrl} alt="" /></button>}
        <small>{fmtDate(m.createdAt)}</small>
      </div>) : <p className="note">No messages yet<br />Start a conversation with our team</p>}
    </div>
    <form className="chat-form" onSubmit={submit}>
      <button type="button" className="ghost" aria-label="Send image" onClick={() => file.current.click()}><Icon n="image" /></button>
      <input ref={file} type="file" accept="image/*" hidden onChange={pick} />
      <textarea ref={area} rows={1} value={text} placeholder="Type a message..." aria-label="Message"
        onChange={e => { setText(e.target.value); e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px' }}
        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form.requestSubmit() } }} />
      <button aria-label="Send" disabled={!online || sending}><Icon n="send" /></button>
    </form>
    {open && <button className="viewer" onClick={() => setOpen(null)} aria-label="Close"><img src={open} alt="" /></button>}
  </div>
}
