import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase, photoUrl } from '../lib/supabase'
import { niceDate, todayStr } from '../lib/constants'
import { useAuth } from '../auth'
import { Badge, Empty, Icon, Modal, Spinner } from '../components/ui'

const SEL = `*, listing:listings(id,title,area,photos),
  renter:profiles!viewings_renter_id_fkey(id,name),
  lister:profiles!viewings_lister_id_fkey(id,name,role,agency_name)`
const tone = { pending: 'amber', confirmed: 'green', declined: 'red', cancelled: 'gray' }
const label = { pending: 'Waiting for reply', confirmed: 'Confirmed', declined: 'Declined', cancelled: 'Cancelled' }

export default function Viewings() {
  const { user, isLister, refreshBadges } = useAuth()
  const nav = useNavigate()
  const [tab, setTab] = useState(isLister ? 'incoming' : 'mine')
  const [rows, setRows] = useState(null)
  const [past, setPast] = useState(false)
  const [reply, setReply] = useState(null)

  async function load() {
    let q = supabase.from('viewings').select(SEL).eq(tab === 'mine' ? 'renter_id' : 'lister_id', user.id)
    q = past ? q.lt('view_date', todayStr()).order('view_date', { ascending: false })
      : q.gte('view_date', todayStr()).order('view_date').order('created_at')
    const { data } = await q.limit(100)
    setRows(data || [])
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setRows(null); load() }, [tab, past])
  useEffect(() => {
    const ch = supabase.channel('viewings-page').on('postgres_changes', { event: '*', schema: 'public', table: 'viewings' }, () => load()).subscribe()
    return () => { supabase.removeChannel(ch) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, past])

  async function update(v, patch) {
    const { error } = await supabase.from('viewings').update(patch).eq('id', v.id)
    if (error) alertMsg(error.message)
    await load(); refreshBadges()
  }
  const alertMsg = (m) => window.alert(m)

  async function openChat(v) {
    const renterId = v.renter_id
    let { data: c } = await supabase.from('conversations').select('id').eq('listing_id', v.listing_id).eq('renter_id', renterId).maybeSingle()
    if (!c && renterId === user.id) {
      const r = await supabase.from('conversations').insert({ listing_id: v.listing_id, renter_id: user.id, lister_id: v.lister_id }).select('id').single()
      c = r.data
    }
    if (c) nav(`/messages/${c.id}`)
    else alertMsg('The renter has not started a chat yet. Reply with a note when you confirm or decline.')
  }

  return (
    <div className="wrap narrow">
      <h1 className="page-title">Viewings</h1>
      <div className="tabs">
        <button className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>My viewing requests</button>
        {isLister && <button className={tab === 'incoming' ? 'on' : ''} onClick={() => setTab('incoming')}>Requests for my places</button>}
      </div>
      <div className="row-between" style={{ margin: '4px 0 12px' }}>
        <span className="muted small">{past ? 'Past viewings' : 'Upcoming'}</span>
        <button className="link small" onClick={() => setPast(!past)}>{past ? 'Show upcoming' : 'Show past'}</button>
      </div>
      {!rows ? <Spinner /> : !rows.length ? (
        <Empty icon="calendar" title={past ? 'No past viewings' : 'No upcoming viewings'}>
          {tab === 'mine'
            ? <><p className="muted">Found a place you like? Tap “Book a viewing” on it.</p><Link to="/" className="btn btn-primary">Find a place</Link></>
            : <p className="muted">When renters ask to see your places, the requests show up here.</p>}
        </Empty>
      ) : (
        <div className="list">
          {rows.map((v) => {
            const img = photoUrl(v.listing?.photos?.[0])
            const pending = v.status === 'pending'
            return (
              <div key={v.id} className="list-row vcard">
                <Link to={`/listing/${v.listing_id}`} className="thumb">{img ? <img src={img} alt="" /> : <Icon name="home" />}</Link>
                <div className="grow minw0">
                  <div className="row-between gap8"><b className="ellipsis">{v.listing?.title || 'Listing removed'}</b><Badge tone={tone[v.status]}>{label[v.status]}</Badge></div>
                  <div className="v-when"><Icon name="calendar" size={16} /> {niceDate(v.view_date)} · {v.time_slot}</div>
                  <div className="muted small">{tab === 'mine' ? `With ${v.lister?.name}` : `From ${v.renter?.name}`} · {v.listing?.area}</div>
                  {v.note && <div className="v-note"><b>{tab === 'mine' ? 'Your note' : 'Renter'}:</b> {v.note}</div>}
                  {v.lister_note && <div className="v-note"><b>{tab === 'mine' ? (v.lister?.role === 'agent' ? 'Agent' : 'Landlord') : 'Your reply'}:</b> {v.lister_note}</div>}
                  {!past && (
                    <div className="row gap8 wrap-row" style={{ marginTop: 10 }}>
                      {tab === 'incoming' && pending && <>
                        <button className="btn btn-primary btn-sm" onClick={() => setReply({ v, status: 'confirmed' })}><Icon name="check" size={16} /> Confirm</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => setReply({ v, status: 'declined' })}>Decline</button>
                      </>}
                      {tab === 'incoming' && v.status === 'confirmed' &&
                        <button className="btn btn-ghost btn-sm" onClick={() => setReply({ v, status: 'declined' })}>Can't make it</button>}
                      {tab === 'mine' && ['pending', 'confirmed'].includes(v.status) &&
                        <button className="btn btn-ghost btn-sm" onClick={() => window.confirm('Cancel this viewing?') && update(v, { status: 'cancelled' })}>Cancel</button>}
                      <button className="btn btn-ghost btn-sm" onClick={() => openChat(v)}><Icon name="chat" size={16} /> Message</button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {reply && <ReplyModal r={reply} onClose={() => setReply(null)} onSave={async (note) => { await update(reply.v, { status: reply.status, lister_note: note || null }); setReply(null) }} />}
    </div>
  )
}

function ReplyModal({ r, onClose, onSave }) {
  const [note, setNote] = useState(r.v.lister_note || '')
  const [busy, setBusy] = useState(false)
  const ok = r.status === 'confirmed'
  return (
    <Modal title={ok ? 'Confirm viewing' : 'Decline viewing'} onClose={onClose}>
      <div className="form">
        <p style={{ margin: 0 }}>{niceDate(r.v.view_date)} · {r.v.time_slot} with <b>{r.v.renter?.name}</b></p>
        <label>{ok ? 'Directions or meeting point (optional)' : 'Reason or another time (optional)'}
          <textarea rows="3" maxLength="300" value={note} onChange={(e) => setNote(e.target.value)}
            placeholder={ok ? 'e.g. Meet me at the Total station, I will walk you there. Call when you reach.' : 'e.g. Sorry, can you come Saturday morning instead?'} />
        </label>
        <button className={`btn btn-block ${ok ? 'btn-primary' : 'btn-danger'}`} disabled={busy}
          onClick={async () => { setBusy(true); await onSave(note.trim()) }}>{busy ? 'Saving…' : ok ? 'Confirm viewing' : 'Decline viewing'}</button>
      </div>
    </Modal>
  )
}
