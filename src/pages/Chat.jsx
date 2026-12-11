import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { supabase, photoUrl } from '../lib/supabase'
import { priceLine, roleLabel } from '../lib/constants'
import { useAuth } from '../auth'
import { Icon, Spinner, VerifiedTick } from '../components/ui'
import { CONV_SELECT } from './Messages'

const fmtTime = (d) => new Date(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
const fmtDay = (d) => {
  const x = new Date(d), t = new Date()
  if (x.toDateString() === t.toDateString()) return 'Today'
  t.setDate(t.getDate() - 1)
  if (x.toDateString() === t.toDateString()) return 'Yesterday'
  return x.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

export default function Chat() {
  const { id } = useParams()
  const nav = useNavigate()
  const loc = useLocation()
  const { user, refreshBadges } = useAuth()
  const [conv, setConv] = useState(null)
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState(loc.state?.draft || '')
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState('')
  const endRef = useRef()

  const markRead = async (c) => {
    const col = c.renter_id === user.id ? 'renter_read_at' : 'lister_read_at'
    await supabase.from('conversations').update({ [col]: new Date().toISOString() }).eq('id', id)
    refreshBadges()
  }

  useEffect(() => {
    let c0
    ;(async () => {
      const { data: c } = await supabase.from('conversations').select(CONV_SELECT).eq('id', id).maybeSingle()
      if (!c) { nav('/messages', { replace: true }); return }
      c0 = c; setConv(c)
      const { data: m } = await supabase.from('messages').select('*').eq('conversation_id', id).order('created_at').limit(500)
      setMsgs(m || [])
      markRead(c)
    })()
    const ch = supabase.channel('chat-' + id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${id}` }, (p) => {
        setMsgs((m) => (m.some((x) => x.id === p.new.id) ? m : [...m.filter((x) => !(x.temp && x.body === p.new.body && x.sender_id === p.new.sender_id)), p.new]))
        if (p.new.sender_id !== user.id && c0) markRead(c0)
      })
      .subscribe()
    return () => { supabase.removeChannel(ch) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [msgs])

  async function send(e) {
    e.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    setSending(true); setErr('')
    const temp = { id: 'tmp' + Date.now(), temp: true, body, sender_id: user.id, created_at: new Date().toISOString() }
    setMsgs((m) => [...m, temp]); setText('')
    const { data, error } = await supabase.from('messages').insert({ conversation_id: id, sender_id: user.id, body }).select().single()
    setSending(false)
    if (error) { setMsgs((m) => m.filter((x) => x.id !== temp.id)); setText(body); setErr('Message not sent. Check your connection and try again.'); return }
    setMsgs((m) => (m.some((x) => x.id === data.id) ? m.filter((x) => x.id !== temp.id) : m.map((x) => (x.id === temp.id ? data : x))))
  }

  if (!conv) return <Spinner />
  const other = conv.renter_id === user.id ? conv.lister : conv.renter
  const img = photoUrl(conv.listing?.photos?.[0])
  let lastDay = ''

  return (
    <div className="chat">
      <div className="chat-head">
        <button className="icon-btn" onClick={() => nav('/messages')} aria-label="Back to messages"><Icon name="back" /></button>
        <div className="avatar sm">{other?.name?.[0]?.toUpperCase()}</div>
        <div className="grow minw0">
          <div className="ellipsis"><b>{other?.name}</b> {other?.verified && <VerifiedTick />}</div>
          <div className="muted small">{roleLabel(other)}</div>
        </div>
      </div>
      {conv.listing && (
        <Link to={`/listing/${conv.listing.id}`} className="chat-listing">
          <div className="thumb sm">{img ? <img src={img} alt="" /> : <Icon name="home" />}</div>
          <div className="grow minw0">
            <div className="ellipsis small"><b>{conv.listing.title}</b></div>
            <div className="muted small">{priceLine(conv.listing)} · {conv.listing.area}{conv.listing.status !== 'available' ? ` · ${conv.listing.status}` : ''}</div>
          </div>
          {conv.renter_id === user.id && conv.listing.status === 'available' && <span className="btn btn-ghost btn-sm">Book viewing</span>}
        </Link>
      )}
      <div className="chat-body">
        {!msgs.length && <p className="muted center small" style={{ marginTop: 24 }}>Say hello and ask anything about the place.</p>}
        {msgs.map((m) => {
          const day = fmtDay(m.created_at)
          const showDay = day !== lastDay; lastDay = day
          return (
            <div key={m.id}>
              {showDay && <div className="day-sep">{day}</div>}
              <div className={`bubble ${m.sender_id === user.id ? 'me' : 'them'} ${m.temp ? 'temp' : ''}`}>
                <span className="b-text">{m.body}</span>
                <span className="b-time">{m.temp ? 'Sending…' : fmtTime(m.created_at)}</span>
              </div>
            </div>
          )
        })}
        <div ref={endRef} />
      </div>
      {err && <div className="error" style={{ margin: '0 12px 8px' }}>{err}</div>}
      <form className="chat-input" onSubmit={send}>
        <textarea
          rows="1" maxLength="2000" value={text} placeholder="Type a message" aria-label="Message"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 700) send(e) }}
        />
        <button className="send-btn" disabled={!text.trim()} aria-label="Send"><Icon name="send" /></button>
      </form>
    </div>
  )
}
