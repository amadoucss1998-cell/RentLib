import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, photoUrl } from '../lib/supabase'
import { timeAgo } from '../lib/constants'
import { useAuth } from '../auth'
import { Empty, Icon, Spinner } from '../components/ui'

export const CONV_SELECT = `*, listing:listings(id,title,photos,area,price_usd,price_period,status),
  renter:profiles!conversations_renter_id_fkey(id,name,role,agency_name,verified),
  lister:profiles!conversations_lister_id_fkey(id,name,role,agency_name,verified)`

export default function Messages() {
  const { user } = useAuth()
  const [rows, setRows] = useState(null)

  useEffect(() => {
    const load = () => supabase.from('conversations').select(CONV_SELECT)
      .not('last_message', 'is', null).order('last_message_at', { ascending: false })
      .then(({ data }) => setRows(data || []))
    load()
    const ch = supabase.channel('conv-list').on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, load).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [])

  if (!rows) return <Spinner />
  return (
    <div className="wrap narrow">
      <h1 className="page-title">Messages</h1>
      {!rows.length ? (
        <Empty icon="chat" title="No messages yet">
          <p className="muted">When you message a landlord or agent about a place, the chat shows up here.</p>
          <Link className="btn btn-primary" to="/">Find a place</Link>
        </Empty>
      ) : (
        <div className="list">
          {rows.map((c) => {
            const meRenter = c.renter_id === user.id
            const other = meRenter ? c.lister : c.renter
            const unread = new Date(c.last_message_at) > new Date(meRenter ? c.renter_read_at : c.lister_read_at)
            const img = photoUrl(c.listing?.photos?.[0])
            return (
              <Link key={c.id} to={`/messages/${c.id}`} className={`list-row ${unread ? 'unread' : ''}`}>
                <div className="thumb">{img ? <img src={img} alt="" /> : <Icon name="home" />}</div>
                <div className="grow minw0">
                  <div className="row-between"><b className="ellipsis">{other?.name}</b><span className="muted small nowrap">{timeAgo(c.last_message_at)}</span></div>
                  <div className="muted small ellipsis">{c.listing?.title}</div>
                  <div className="ellipsis small">{c.last_message}</div>
                </div>
                {unread && <span className="unread-dot" aria-label="Unread" />}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
