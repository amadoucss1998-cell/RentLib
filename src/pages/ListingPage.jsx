import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase, photoUrl } from '../lib/supabase'
import {
  amenityLabel, bedsLine, niceDate, perMonthLine, priceLine, roleLabel, termLine, SLOTS, todayStr, typeLabel, timeAgo,
} from '../lib/constants'
import { APP_NAME } from '../lib/brand'
import { getSample, isSample } from '../lib/samples'
import { useAuth } from '../auth'
import { useSaved } from '../lib/useSaved'
import { Badge, Empty, Icon, Modal, Spinner, VerifiedTick } from '../components/ui'

export default function ListingPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user } = useAuth()
  const { ids: saved, toggle } = useSaved()
  const [l, setL] = useState(null)
  const [loading, setLoading] = useState(true)
  const [idx, setIdx] = useState(0)
  const [booking, setBooking] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [myViewing, setMyViewing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => {
    let off = false
    setIdx(0)
    if (isSample(id)) { setL(getSample(id)); setLoading(false); return }
    ;(async () => {
      const { data } = await supabase.from('listings')
        .select('*, owner:profiles(id,name,role,agency_name,verified,created_at)').eq('id', id).maybeSingle()
      if (off) return
      setL(data); setLoading(false)
      if (data && !sessionStorage.getItem('v' + id)) {
        sessionStorage.setItem('v' + id, '1'); supabase.rpc('bump_view', { p_listing: id })
      }
    })()
    return () => { off = true }
  }, [id])

  useEffect(() => {
    if (!user || !l || l.sample || l.owner_id === user.id) return
    supabase.from('viewings').select('*').eq('listing_id', id).eq('renter_id', user.id)
      .in('status', ['pending', 'confirmed']).gte('view_date', todayStr())
      .order('created_at', { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => setMyViewing(data))
  }, [user, l, id])

  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 2500) }
  const needLogin = (msg) => nav('/login', { state: { from: `/listing/${id}`, msg } })

  async function message() {
    if (!user) return needLogin('Log in to chat with the landlord or agent.')
    setBusy(true)
    let { data: c } = await supabase.from('conversations').select('id').eq('listing_id', id).eq('renter_id', user.id).maybeSingle()
    if (!c) {
      const r = await supabase.from('conversations').insert({ listing_id: id, renter_id: user.id, lister_id: l.owner_id }).select('id').single()
      if (r.error) { setBusy(false); return flash(r.error.message) }
      c = r.data
    }
    nav(`/messages/${c.id}`, { state: { draft: `Hi, is "${l.title}" still available?` } })
  }

  async function share() {
    const url = location.href
    const text = `${l.title} — ${priceLine(l)} in ${l.area} on ${APP_NAME}`
    if (navigator.share) { try { await navigator.share({ title: l.title, text, url }) } catch { /* cancelled */ } }
    else { await navigator.clipboard.writeText(url); flash('Link copied') }
  }

  if (loading) return <Spinner />
  if (!l) return <div className="wrap"><Empty title="This place is no longer listed"><Link className="btn btn-primary" to="/">Find other places</Link></Empty></div>

  const mine = !!user && user.id === l.owner_id
  const photos = l.photos?.length ? l.photos : [null]

  return (
    <div className="wrap listing">
      <button className="back" onClick={() => (history.length > 1 ? nav(-1) : nav('/'))}><Icon name="back" /> Back</button>

      <div className="gallery">
        <div className="gallery-main">
          {photos[idx] ? <img src={photoUrl(photos[idx])} alt={`Photo ${idx + 1} of ${l.title}`} /> : <div className="noimg"><Icon name="home" size={56} /></div>}
          {photos.length > 1 && <>
            <button className="gal-nav l" aria-label="Previous photo" onClick={() => setIdx((idx - 1 + photos.length) % photos.length)}><Icon name="back" /></button>
            <button className="gal-nav r" aria-label="Next photo" onClick={() => setIdx((idx + 1) % photos.length)}><Icon name="back" style={{ transform: 'rotate(180deg)' }} /></button>
            <span className="gal-count">{idx + 1} / {photos.length}</span>
          </>}
          {l.status !== 'available' && <span className="card-rented big">{l.status === 'rented' ? 'Rented' : 'Hidden'}</span>}
        </div>
        {photos.length > 1 && (
          <div className="thumbs">
            {photos.map((p, i) => (
              <button key={p} className={i === idx ? 'on' : ''} onClick={() => setIdx(i)} aria-label={`Photo ${i + 1}`}><img src={photoUrl(p)} alt="" loading="lazy" /></button>
            ))}
          </div>
        )}
      </div>

      <div className="listing-grid">
        <div>
          <div className="row-between">
            <Badge tone="green">{typeLabel(l.property_type)}</Badge>
            <div className="row gap8">
              <button className="icon-btn" onClick={share} aria-label="Share"><Icon name="share" /></button>
              {!mine && !l.sample && <button className={`icon-btn ${saved.has(l.id) ? 'saved' : ''}`} onClick={() => toggle(l.id)} aria-label="Save">
                <Icon name="heart" fill={saved.has(l.id) ? 'currentColor' : 'none'} /></button>}
            </div>
          </div>
          <h1 className="l-title">{l.title}</h1>
          <div className="muted row gap8"><Icon name="pin" size={16} /> {l.area}, {l.county}{l.landmark ? ` · ${l.landmark}` : ''}</div>

          <div className="facts">
            <div><span>Rent</span><b>{priceLine(l)}</b></div>
            <div><span>Works out to</span><b>{perMonthLine(l)}</b></div>
            <div><span>Size</span><b>{bedsLine(l)}</b></div>
            <div><span>Furnished</span><b>{l.furnished ? 'Yes' : 'No'}</b></div>
            {l.available_from && <div><span>Available from</span><b>{niceDate(l.available_from)}</b></div>}
            {l.agent_fee && <div><span>Agent fee</span><b>{l.agent_fee}</b></div>}
          </div>

          {l.amenities?.length > 0 && <>
            <h2 className="h2">What's included</h2>
            <div className="amen">{l.amenities.map((a) => <span key={a}><Icon name="check" size={16} /> {amenityLabel(a)}</span>)}</div>
          </>}

          {l.description && <>
            <h2 className="h2">About this place</h2>
            <p className="desc">{l.description}</p>
          </>}
          {!l.sample && <div className="row-between"><p className="muted small">Listed {timeAgo(l.created_at)} · {l.views} view{l.views === 1 ? '' : 's'}</p>
            {!mine && <button className="link small row gap8" onClick={() => (user ? setReporting(true) : needLogin('Log in to report a listing.'))}><Icon name="flag" size={16} /> Report this listing</button>}</div>}

          <div className="safety">
            <Icon name="shield" />
            <div><b>Stay safe:</b> always see the place in person and meet the real owner or agent before you pay any money. Never send an advance for a place you haven't seen.</div>
          </div>
        </div>

        <aside className="side">
          <div className="side-card">
            <div className="side-price">{priceLine(l)}</div>
            <div className="muted small">{termLine(l)}{l.price_period !== 'month' && ` · ${perMonthLine(l).toLowerCase()}`}</div>
            <div className="lister">
              <div className="avatar">{l.owner?.name?.[0]?.toUpperCase()}</div>
              <div>
                <div className="lister-name">{l.owner?.name} {l.owner?.verified && <VerifiedTick />}</div>
                <div className="muted small">{roleLabel(l.owner)}</div>
              </div>
            </div>
            {l.sample ? (
              <div className="viewing-box"><b>This is a sample</b><div>The photos are computer-made and there is no home to rent here. It shows how a listing looks.</div><Link to="/post" className="btn btn-primary btn-block" style={{ marginTop: 8 }}>Post a real home</Link></div>
            ) : mine ? (
              <>
                <Link className="btn btn-primary btn-block" to={`/edit/${l.id}`}>Edit this listing</Link>
                <Link className="btn btn-ghost btn-block" to="/my-listings">Manage my places</Link>
              </>
            ) : l.status === 'available' ? (
              <>
                {myViewing ? (
                  <div className={`viewing-box ${myViewing.status}`}>
                    <b>{myViewing.status === 'confirmed' ? 'Viewing confirmed' : 'Viewing requested'}</b>
                    <div>{niceDate(myViewing.view_date)} · {myViewing.time_slot}</div>
                    <Link to="/viewings" className="small">See my viewings</Link>
                  </div>
                ) : (
                  <button className="btn btn-primary btn-block" onClick={() => (user ? setBooking(true) : needLogin('Log in to book a viewing.'))}>
                    <Icon name="calendar" size={18} /> Book a viewing
                  </button>
                )}
                <button className="btn btn-ghost btn-block" disabled={busy} onClick={message}><Icon name="chat" size={18} /> Message {l.owner?.role === 'agent' ? 'agent' : 'landlord'}</button>
              </>
            ) : <p className="muted center">This place is no longer available.</p>}
          </div>
        </aside>
      </div>

      {booking && <BookViewing l={l} onClose={() => setBooking(false)} onBooked={(v) => { setMyViewing(v); setBooking(false); flash('Viewing request sent') }} />}
      {reporting && <Report l={l} onClose={() => setReporting(false)} onSent={() => { setReporting(false); flash('Report sent. Thank you.') }} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

const REASONS = [
  ['fake', 'This home is not real'], ['wrong_info', 'The price or details are wrong'], ['already_rented', 'It is already rented'],
  ['asked_for_money', 'I was asked to pay before seeing it'], ['other', 'Something else'],
]
function Report({ l, onClose, onSent }) {
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    if (!reason) return setErr('Please choose a reason.')
    setBusy(true); setErr('')
    const { error } = await supabase.from('listing_reports').insert({ listing_id: l.id, reason, details: details.trim() || null })
    setBusy(false)
    if (error) return setErr(error.code === '23505' ? 'You already reported this listing.' : 'The report was not sent. Please try again later.')
    onSent()
  }
  return (
    <Modal title="Report this listing" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <div className="seg col">{REASONS.map(([k, t]) => <button type="button" key={k} className={reason === k ? 'on' : ''} aria-pressed={reason === k} onClick={() => setReason(k)}>{t}</button>)}</div>
        <label>What happened? (optional)<textarea rows="3" maxLength="500" value={details} onChange={(e) => setDetails(e.target.value)} /></label>
        {err && <div className="error">{err}</div>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Sending…' : 'Send report'}</button>
      </form>
    </Modal>
  )
}

function BookViewing({ l, onClose, onBooked }) {
  const { user } = useAuth()
  const [date, setDate] = useState(todayStr())
  const [slot, setSlot] = useState(SLOTS[0])
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('')
    const { data, error } = await supabase.from('viewings').insert({
      listing_id: l.id, renter_id: user.id, lister_id: l.owner_id, view_date: date, time_slot: slot, note: note.trim() || null,
    }).select().single()
    setBusy(false)
    if (error) return setErr(error.message)
    onBooked(data)
  }
  return (
    <Modal title="Book a viewing" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <p className="muted small" style={{ margin: 0 }}>{l.title} · {l.area}</p>
        <label>Day
          <input type="date" required min={todayStr()} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <div>
          <div className="label">Time</div>
          <div className="seg col">
            {SLOTS.map((s) => <button type="button" key={s} className={slot === s ? 'on' : ''} onClick={() => setSlot(s)}>{s}</button>)}
          </div>
        </div>
        <label>Note for the {l.owner?.role === 'agent' ? 'agent' : 'landlord'} (optional)
          <textarea rows="2" maxLength="300" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. I'll come with my wife" />
        </label>
        {err && <div className="error">{err}</div>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
        <p className="muted small center" style={{ margin: 0 }}>They'll confirm the time. You can chat with them in Messages.</p>
      </form>
    </Modal>
  )
}
