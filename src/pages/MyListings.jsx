import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, thumbPath } from '../lib/supabase'
import { priceLine, timeAgo, todayStr } from '../lib/constants'
import { useAuth } from '../auth'
import { Badge, Empty, Icon, Spinner, Thumb } from '../components/ui'

export default function MyListings() {
  const { user, isLister } = useAuth()
  const [rows, setRows] = useState(null)
  const [pending, setPending] = useState({})
  const [chats, setChats] = useState({})

  async function load() {
    const { data } = await supabase.from('listings').select('*').eq('owner_id', user.id).order('created_at', { ascending: false })
    setRows(data || [])
    const { data: v } = await supabase.from('viewings').select('listing_id').eq('lister_id', user.id).eq('status', 'pending').gte('view_date', todayStr())
    const p = {}; (v || []).forEach((x) => { p[x.listing_id] = (p[x.listing_id] || 0) + 1 }); setPending(p)
    const { data: c } = await supabase.from('conversations').select('listing_id').eq('lister_id', user.id).not('last_message', 'is', null)
    const cc = {}; (c || []).forEach((x) => { cc[x.listing_id] = (cc[x.listing_id] || 0) + 1 }); setChats(cc)
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [])

  async function setStatus(l, status) {
    setRows((r) => r.map((x) => (x.id === l.id ? { ...x, status } : x)))
    const { error } = await supabase.from('listings').update({ status }).eq('id', l.id)
    if (error) { window.alert(error.message); load() }
  }
  async function remove(l) {
    if (!window.confirm(`Delete "${l.title}" for good? Its chats and viewing requests will be deleted too. To just stop showing it, mark it Rented or Hidden instead.`)) return
    const { error } = await supabase.from('listings').delete().eq('id', l.id)
    if (error) return window.alert(error.message)
    if (l.photos?.length) supabase.storage.from('listing-photos').remove(l.photos.flatMap((p) => [p, thumbPath(p)]))
    setRows((r) => r.filter((x) => x.id !== l.id))
  }

  if (!rows) return <Spinner />
  return (
    <div className="wrap narrow">
      <div className="row-between">
        <h1 className="page-title">My places</h1>
        <Link to="/post" className="btn btn-primary btn-sm"><Icon name="plus" size={18} /> New</Link>
      </div>
      {!rows.length ? (
        <Empty icon="home" title="You haven't listed a place yet">
          <p className="muted">{isLister ? 'Post your first place. It takes about 3 minutes.' : 'Anyone can post a home for rent.'}</p>
          <Link to="/post" className="btn btn-primary">List a place</Link>
        </Empty>
      ) : (
        <div className="list">
          {rows.map((l) => {
            const cover = l.photos?.[0]
            return (
              <div key={l.id} className="list-row mine">
                <Link to={`/listing/${l.id}`} className="thumb lg">{cover ? <Thumb key={cover} path={cover} /> : <Icon name="home" />}</Link>
                <div className="grow minw0">
                  <Link to={`/listing/${l.id}`} className="ellipsis block"><b>{l.title}</b></Link>
                  <div className="muted small">{priceLine(l)} · {l.area} · listed {timeAgo(l.created_at)}</div>
                  <div className="row gap8 wrap-row small" style={{ margin: '6px 0' }}>
                    <span className="stat"><Icon name="eye" size={15} /> {l.views} views</span>
                    <span className="stat"><Icon name="chat" size={15} /> {chats[l.id] || 0} chats</span>
                    {pending[l.id] > 0 && <Link to="/viewings"><Badge tone="amber">{pending[l.id]} viewing request{pending[l.id] > 1 ? 's' : ''}</Badge></Link>}
                  </div>
                  <div className="row gap8 wrap-row">
                    <select className="sm-select" value={l.status} onChange={(e) => setStatus(l, e.target.value)} aria-label="Status">
                      <option value="available">Available</option>
                      <option value="rented">Rented</option>
                      <option value="hidden">Hidden</option>
                    </select>
                    <Link to={`/edit/${l.id}`} className="btn btn-ghost btn-sm">Edit</Link>
                    <button className="btn btn-ghost btn-sm danger-text" onClick={() => remove(l)}>Delete</button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
