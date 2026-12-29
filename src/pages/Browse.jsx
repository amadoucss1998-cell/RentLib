import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { AREAS, COUNTIES, TERMS, TYPES, AMENITIES, perMonth } from '../lib/constants'
import { filterSamples } from '../lib/samples'
import { useSaved } from '../lib/useSaved'
import Hero3D from '../components/Hero3D'
import { Empty, Icon, ListingCard, Modal, Spinner } from '../components/ui'

const AreaMap = lazy(() => import('../components/AreaMap'))
const PAGE = 24
const PRICE_SORT_LIMIT = 300 // price order compares rent per month, which is worked out here, not in the database
const SELECT = 'id,title,property_type,bedrooms,bathrooms,price_usd,price_period,advance_months,county,area,photos,status,created_at'
const POPULAR = ['Sinkor', 'Congo Town', 'Paynesville', 'ELWA', 'Gardnersville', 'Bushrod Island']

export default function Browse() {
  const [sp, setSp] = useSearchParams()
  const { ids: saved, toggle } = useSaved()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [more, setMore] = useState(false)
  const [samples, setSamples] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [q, setQ] = useState(sp.get('q') || '')

  const f = {
    q: sp.get('q') || '', type: sp.get('type') || '', county: sp.get('county') || '',
    max: sp.get('max') || '', beds: sp.get('beds') || '', period: sp.get('period') || '',
    furnished: sp.get('furnished') === '1', am: (sp.get('am') || '').split(',').filter(Boolean),
    sort: sp.get('sort') || 'new',
  }
  const view = sp.get('view') === 'map' ? 'map' : 'list'
  const filterKey = (() => { const n = new URLSearchParams(sp); n.delete('view'); return n.toString() })()
  const setF = (patch) => {
    const n = new URLSearchParams(sp)
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '' || v === false || v == null || (Array.isArray(v) && !v.length)) n.delete(k)
      else n.set(k, Array.isArray(v) ? v.join(',') : v === true ? '1' : v)
    })
    setSp(n, { replace: true, preventScrollReset: true })
  }
  const activeCount = [f.county, f.max, f.beds, f.furnished].filter(Boolean).length + f.am.length
  const searching = activeCount > 0 || f.q || f.type || f.period
  const byPrice = f.sort === 'cheap' || f.sort === 'dear'
  const order = (list) => (byPrice ? [...list].sort((a, b) => (perMonth(a) - perMonth(b)) * (f.sort === 'cheap' ? 1 : -1)) : list)

  async function load(offset, stale) {
    setLoading(true); setFailed(false)
    let qb = supabase.from('listings').select(SELECT).eq('status', 'available')
    if (f.q) {
      const s = f.q.replace(/[%,()"\\]/g, ' ').trim()
      qb = qb.or(`area.ilike.%${s}%,title.ilike.%${s}%,landmark.ilike.%${s}%,county.ilike.%${s}%`)
    }
    if (f.type) qb = qb.eq('property_type', f.type)
    if (f.county) qb = qb.eq('county', f.county)
    const max = Number(f.max)
    if (max > 0) qb = qb.or(`and(price_period.eq.month,price_usd.lte.${max}),and(price_period.eq."6 months",price_usd.lte.${max * 6}),and(price_period.eq.year,price_usd.lte.${max * 12})`)
    if (f.beds) qb = qb.gte('bedrooms', Number(f.beds))
    if (f.period) qb = qb.eq('price_period', f.period)
    if (f.furnished) qb = qb.eq('furnished', true)
    if (f.am.length) qb = qb.contains('amenities', f.am)
    qb = qb.order('created_at', { ascending: false })
    const { data, error } = await (byPrice ? qb.limit(PRICE_SORT_LIMIT) : qb.range(offset, offset + PAGE - 1))
    // Samples only stand in while the app has no real homes at all, never beside a real search that found nothing.
    let empty = false
    if (!error && !data.length && !offset) {
      if (!searching) empty = true
      else {
        const { count, error: e2 } = await supabase.from('listings').select('id', { count: 'exact', head: true }).eq('status', 'available')
        empty = !e2 && count === 0
      }
    }
    if (stale()) return
    if (error) setFailed(true)
    else {
      setSamples(empty)
      setRows((r) => (empty ? order(filterSamples(f)) : offset ? [...r, ...data] : order(data)))
      setMore(!byPrice && data.length === PAGE)
    }
    setLoading(false)
  }
  useEffect(() => {
    let gone = false
    load(0, () => gone)
    return () => { gone = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey])

  const goArea = (a) => { setQ(a); setF({ q: a }); document.getElementById('homes')?.scrollIntoView({ behavior: 'smooth' }) }

  return (
    <>
      <section className="hero">
        <div className="wrap hero-in">
          <div className="hero-copy">
            <h1>Rent a home in Liberia, by the 6 months or the year.</h1>
            <p>Look through rooms, apartments and houses, message the landlord or agent, and book a time to see the place before you pay.</p>
            <form className="searchbar" onSubmit={(e) => { e.preventDefault(); goArea(q.trim()) }}>
              <Icon name="search" />
              <input list="areas" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Area, e.g. Sinkor" aria-label="Search by area" />
              <datalist id="areas">{AREAS.map((a) => <option key={a} value={a} />)}</datalist>
              <button className="btn btn-accent" type="submit">Search</button>
            </form>
            <div className="popular">{POPULAR.map((a) => <button key={a} onClick={() => goArea(a)}>{a}</button>)}</div>
          </div>
          <Hero3D />
        </div>
      </section>

      <div className="wrap" id="homes">
        <div className="find-row">
          <div className="seg term" role="group" aria-label="Rent for">
            {[{ id: '', label: 'Any length' }, ...TERMS].map((t) => <button key={t.id} className={f.period === t.id ? 'on' : ''} aria-pressed={f.period === t.id} onClick={() => setF({ period: t.id })}>{t.label}</button>)}
          </div>
          <div className="chips" role="group" aria-label="Type of home">
            <button className={`chip ${!f.type ? 'on' : ''}`} onClick={() => setF({ type: '' })}>All homes</button>
            {TYPES.map((t) => (
              <button key={t.id} className={`chip ${f.type === t.id ? 'on' : ''}`} aria-pressed={f.type === t.id} onClick={() => setF({ type: f.type === t.id ? '' : t.id })}>{t.label}</button>
            ))}
          </div>
        </div>

        <div className="toolbar">
          <h2 className="results">
            {f.q ? <>Homes near {f.q} <button className="link small" onClick={() => { setQ(''); setF({ q: '' }) }}>Clear</button></> : samples ? 'How homes will look here' : 'Newest homes'}
          </h2>
          <div className="toolbar-r">
            <select value={f.sort} onChange={(e) => setF({ sort: e.target.value === 'new' ? '' : e.target.value })} aria-label="Sort">
              <option value="new">Newest</option>
              <option value="cheap">Lowest rent first</option>
              <option value="dear">Highest rent first</option>
            </select>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowFilters(true)}>
              <Icon name="filter" size={18} /> Filters{activeCount ? ` (${activeCount})` : ''}
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setF({ view: view === 'map' ? '' : 'map' })}>
              <Icon name={view === 'map' ? 'grid' : 'map'} size={18} /> {view === 'map' ? 'List' : 'Map'}
            </button>
          </div>
        </div>
        {samples && rows.length > 0 && <p className="note sample-note"><b>These are samples.</b> No homes have been posted yet, so the homes and photos below are made up to show how the app works.</p>}

        {loading && !rows.length ? <Spinner /> : failed ? (
          <Empty icon="home" title="The homes did not load">
            <p className="muted">Check your internet connection, then try again.</p>
            <button className="btn btn-primary" onClick={() => load(0, () => false)}>Try again</button>
          </Empty>
        ) : rows.length ? (
          <>
            {view === 'map' ? <Suspense fallback={<Spinner label="Loading map…" />}><AreaMap rows={rows} /></Suspense> : (
              <div className={`grid ${loading ? 'dim' : ''}`}>
                {rows.map((l) => <ListingCard key={l.id} l={l} saved={saved.has(l.id)} onToggleSave={toggle} />)}
              </div>
            )}
            {more && <div className="center" style={{ margin: '24px 0' }}>
              <button className="btn btn-ghost" disabled={loading} onClick={() => load(rows.length, () => false)}>{loading ? 'Loading…' : 'Show more'}</button>
            </div>}
          </>
        ) : (
          <Empty icon="home" title={searching ? 'No homes match your search' : 'No homes posted yet'}>
            <p className="muted">{searching ? 'Try another area or remove some filters.' : 'Be the first to post one.'}</p>
            {searching && <button className="btn btn-ghost" onClick={() => { setQ(''); setSp({}, { replace: true }) }}>Clear search</button>}
          </Empty>
        )}

        <section className="post-band">
          <div>
            <h2>Have a home to rent out?</h2>
            <p>Anyone can post, whether you own the place or work as an agent. Add photos, set the rent for 6 months or a year, and answer renters in the app.</p>
          </div>
          <Link to="/post" className="btn btn-accent btn-lg">Post a home</Link>
        </section>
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
          <label>Most you can pay a month (US$)
            <input type="number" inputMode="numeric" min="0" value={s.max} onChange={(e) => setS({ ...s, max: e.target.value })} placeholder="Any" />
          </label>
          <label>Rent for
            <select value={s.period} onChange={(e) => setS({ ...s, period: e.target.value })}>
              <option value="">6 months or 1 year</option>
              {TERMS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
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
