import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { AREAS, COUNTIES, TYPES, AMENITIES } from '../lib/constants'
import { useSaved } from '../lib/useSaved'
import { useAuth } from '../auth'
import { Empty, Icon, ListingCard, Modal, Spinner } from '../components/ui'

const PAGE = 24
const SELECT = 'id,title,property_type,bedrooms,bathrooms,price_usd,price_period,advance_months,county,area,photos,status,created_at'

export default function Browse() {
  const [sp, setSp] = useSearchParams()
  const { user, isLister } = useAuth()
  const { ids: saved, toggle } = useSaved()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [more, setMore] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [q, setQ] = useState(sp.get('q') || '')

  const f = {
    q: sp.get('q') || '', type: sp.get('type') || '', county: sp.get('county') || '',
    max: sp.get('max') || '', beds: sp.get('beds') || '', period: sp.get('period') || '',
    furnished: sp.get('furnished') === '1', am: (sp.get('am') || '').split(',').filter(Boolean),
    sort: sp.get('sort') || 'new',
  }
  const key = sp.toString()
  const setF = (patch) => {
    const n = new URLSearchParams(sp)
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '' || v === false || v == null || (Array.isArray(v) && !v.length)) n.delete(k)
      else n.set(k, Array.isArray(v) ? v.join(',') : v === true ? '1' : v)
    })
    setSp(n, { replace: true })
  }
  const activeCount = [f.county, f.max, f.beds, f.period, f.furnished].filter(Boolean).length + f.am.length

  async function load(offset = 0) {
    setLoading(true)
    let qb = supabase.from('listings').select(SELECT).eq('status', 'available')
    if (f.q) {
      const s = f.q.replace(/[%,()]/g, ' ').trim()
      qb = qb.or(`area.ilike.%${s}%,title.ilike.%${s}%,landmark.ilike.%${s}%,county.ilike.%${s}%`)
    }
    if (f.type) qb = qb.eq('property_type', f.type)
    if (f.county) qb = qb.eq('county', f.county)
    if (f.max) qb = qb.lte('price_usd', Number(f.max))
    if (f.beds) qb = qb.gte('bedrooms', Number(f.beds))
    if (f.period) qb = qb.eq('price_period', f.period)
    if (f.furnished) qb = qb.eq('furnished', true)
    if (f.am.length) qb = qb.contains('amenities', f.am)
    qb = f.sort === 'cheap' ? qb.order('price_usd', { ascending: true })
      : f.sort === 'dear' ? qb.order('price_usd', { ascending: false })
      : qb.order('created_at', { ascending: false })
    const { data, error } = await qb.range(offset, offset + PAGE - 1)
    if (!error) {
      setRows((r) => (offset ? [...r, ...data] : data))
      setMore(data.length === PAGE)
    }
    setLoading(false)
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(0) }, [key])

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <h1>Find your next place in Liberia</h1>
          <p>Rooms, apartments and houses from landlords and agents. Chat in the app and book a viewing.</p>
          <form className="searchbar" onSubmit={(e) => { e.preventDefault(); setF({ q: q.trim() }) }}>
            <Icon name="search" />
            <input
              list="areas" value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Where? e.g. Sinkor, Paynesville, ELWA" aria-label="Search by area"
            />
            <datalist id="areas">{AREAS.map((a) => <option key={a} value={a} />)}</datalist>
            <button className="btn btn-accent" type="submit">Search</button>
          </form>
        </div>
      </section>

      <div className="wrap">
        <div className="chips" role="group" aria-label="Property type">
          <button className={`chip ${!f.type ? 'on' : ''}`} onClick={() => setF({ type: '' })}>All</button>
          {TYPES.map((t) => (
            <button key={t.id} className={`chip ${f.type === t.id ? 'on' : ''}`} onClick={() => setF({ type: f.type === t.id ? '' : t.id })}>{t.label}</button>
          ))}
        </div>

        <div className="toolbar">
          <div className="muted small">
            {f.q ? <>Places near <b>{f.q}</b> · <button className="link" onClick={() => { setQ(''); setF({ q: '' }) }}>clear</button></> : 'Newest places for rent'}
          </div>
          <div className="toolbar-r">
            <select value={f.sort} onChange={(e) => setF({ sort: e.target.value === 'new' ? '' : e.target.value })} aria-label="Sort">
              <option value="new">Newest</option>
              <option value="cheap">Cheapest first</option>
              <option value="dear">Most expensive first</option>
            </select>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowFilters(true)}>
              <Icon name="filter" size={18} /> Filters{activeCount ? ` (${activeCount})` : ''}
            </button>
          </div>
        </div>

        {loading && !rows.length ? <Spinner /> : rows.length ? (
          <>
            <div className="grid">
              {rows.map((l) => <ListingCard key={l.id} l={l} saved={saved.has(l.id)} onToggleSave={toggle} />)}
            </div>
            {more && <div className="center" style={{ margin: '24px 0' }}>
              <button className="btn btn-ghost" disabled={loading} onClick={() => load(rows.length)}>{loading ? 'Loading…' : 'Show more'}</button>
            </div>}
          </>
        ) : (
          <Empty icon="home" title={activeCount || f.q || f.type ? 'No places match your search' : 'No places listed yet'}>
            <p className="muted">{activeCount || f.q || f.type ? 'Try another area or remove some filters.' : 'Be the first landlord or agent to list a place on RentLib.'}</p>
            {(isLister || !user) && <Link className="btn btn-primary" to="/post">List a place</Link>}
          </Empty>
        )}
      </div>

      {showFilters && <Filters f={f} onClose={() => setShowFilters(false)} onApply={(p) => { setF(p); setShowFilters(false) }} />}
    </>
  )
}

function Filters({ f, onClose, onApply }) {
  const [s, setS] = useState({ county: f.county, max: f.max, beds: f.beds, period: f.period, furnished: f.furnished, am: f.am })
  const toggleAm = (id) => setS((x) => ({ ...x, am: x.am.includes(id) ? x.am.filter((a) => a !== id) : [...x.am, id] }))
  return (
    <Modal title="Filters" onClose={onClose}>
      <div className="form">
        <label>County
          <select value={s.county} onChange={(e) => setS({ ...s, county: e.target.value })}>
            <option value="">Any county</option>
            {COUNTIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <div className="row2">
          <label>Max price (US$)
            <input type="number" inputMode="numeric" min="0" value={s.max} onChange={(e) => setS({ ...s, max: e.target.value })} placeholder="Any" />
          </label>
          <label>Paid per
            <select value={s.period} onChange={(e) => setS({ ...s, period: e.target.value })}>
              <option value="">Month or year</option>
              <option value="month">Month</option>
              <option value="year">Year</option>
            </select>
          </label>
        </div>
        <label>Bedrooms (at least)
          <div className="seg">
            {['', '1', '2', '3', '4'].map((b) => (
              <button type="button" key={b} className={s.beds === b ? 'on' : ''} onClick={() => setS({ ...s, beds: b })}>{b ? `${b}+` : 'Any'}</button>
            ))}
          </div>
        </label>
        <label className="check"><input type="checkbox" checked={s.furnished} onChange={(e) => setS({ ...s, furnished: e.target.checked })} /> Furnished only</label>
        <div>
          <div className="label">Must have</div>
          <div className="chips wrapchips">
            {AMENITIES.map((a) => (
              <button type="button" key={a.id} className={`chip ${s.am.includes(a.id) ? 'on' : ''}`} onClick={() => toggleAm(a.id)}>{a.label}</button>
            ))}
          </div>
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={() => setS({ county: '', max: '', beds: '', period: '', furnished: false, am: [] })}>Clear all</button>
          <button className="btn btn-primary" onClick={() => onApply(s)}>Show places</button>
        </div>
      </div>
    </Modal>
  )
}
