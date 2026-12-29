import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase, photoUrl, compressImage, thumbPath } from '../lib/supabase'
import { AMENITIES, AREAS, COUNTIES, TERMS, TYPES, money, perMonth } from '../lib/constants'
import { useAuth } from '../auth'
import { Icon, Spinner } from '../components/ui'

const blank = {
  title: '', property_type: 'apartment', bedrooms: 2, bathrooms: 1, price_usd: '', price_period: '6 months',
  advance_months: 6, county: 'Montserrado', area: '', landmark: '', description: '', furnished: false,
  amenities: [], agent_fee: '', available_from: '', photos: [], status: 'available',
}

export default function PostListing() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user, profile, isLister, reloadProfile } = useAuth()
  const [f, setF] = useState(blank)
  const [loading, setLoading] = useState(!!id)
  const [uploading, setUploading] = useState(0)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef()
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))

  useEffect(() => {
    if (!id) return
    supabase.from('listings').select('*').eq('id', id).maybeSingle().then(({ data }) => {
      if (!data || data.owner_id !== user.id) { nav('/my-listings', { replace: true }); return }
      setF({ ...blank, ...data, landmark: data.landmark || '', agent_fee: data.agent_fee || '', available_from: data.available_from || '', price_usd: data.price_period === 'month' ? '' : String(data.price_usd), price_period: data.price_period === 'month' ? '6 months' : data.price_period })
      setLoading(false)
    })
  }, [id, user, nav])

  if (!profile) return <Spinner />
  if (!isLister) return <BecomeLister onDone={reloadProfile} />
  if (loading) return <Spinner />

  async function addPhotos(files) {
    const list = [...files].slice(0, 12 - f.photos.length)
    if (!list.length) return
    setUploading(list.length); setErr('')
    for (const file of list) {
      try {
        const blob = await compressImage(file)
        const path = `${user.id}/${crypto.randomUUID()}.jpg`
        const { error } = await supabase.storage.from('listing-photos').upload(path, blob, { contentType: 'image/jpeg' })
        if (error) throw error
        // small copy for search results; if it fails, cards use the full photo
        await supabase.storage.from('listing-photos').upload(thumbPath(path), await compressImage(file, 560, 0.7), { contentType: 'image/jpeg' })
        setF((x) => ({ ...x, photos: [...x.photos, path] }))
      } catch (e) {
        setErr('A photo could not be uploaded: ' + (e.message || 'try again'))
      }
      setUploading((n) => n - 1)
    }
  }
  const removePhoto = (p) => set('photos', f.photos.filter((x) => x !== p))
  const makeCover = (p) => set('photos', [p, ...f.photos.filter((x) => x !== p)])
  const toggleAm = (a) => set('amenities', f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a])

  const noBeds = ['room', 'studio', 'shop'].includes(f.property_type)

  async function save(e) {
    e.preventDefault(); setErr('')
    if (!f.photos.length) return setErr('Please add at least one photo. Places with photos get far more messages.')
    if (!f.area.trim()) return setErr('Please enter the area.')
    setBusy(true)
    const row = {
      title: f.title.trim(), property_type: f.property_type,
      bedrooms: noBeds ? (f.property_type === 'studio' ? 0 : 1) : Number(f.bedrooms), bathrooms: Number(f.bathrooms),
      price_usd: Number(f.price_usd), price_period: f.price_period, advance_months: TERMS.find((t) => t.id === f.price_period).months,
      county: f.county, area: f.area.trim(), landmark: f.landmark.trim() || null, description: f.description.trim(),
      furnished: f.furnished, amenities: f.amenities, agent_fee: f.agent_fee.trim() || null,
      available_from: f.available_from || null, photos: f.photos,
    }
    const res = id
      ? await supabase.from('listings').update(row).eq('id', id).select('id').single()
      : await supabase.from('listings').insert({ ...row, owner_id: user.id }).select('id').single()
    setBusy(false)
    if (res.error) return setErr(/price_period/.test(res.error.message) ? 'Rent for 6 months is not switched on yet. Please try again later.' : res.error.message)
    nav(`/listing/${res.data.id}`, { replace: true })
  }

  const term = TERMS.find((t) => t.id === f.price_period)

  return (
    <div className="wrap narrow">
      <h1 className="page-title">{id ? 'Edit your listing' : 'Post a home for rent'}</h1>
      <form className="form" onSubmit={save}>
        <section className="panel">
          <h2 className="h3">Photos <span className="muted small">({f.photos.length}/12) · first photo is the cover</span></h2>
          <div className="photo-grid">
            {f.photos.map((p, i) => (
              <div key={p} className="ph">
                <img src={photoUrl(p)} alt={`Photo ${i + 1}`} />
                {i === 0 ? <span className="ph-cover">Cover</span> : <button type="button" className="ph-btn l" onClick={() => makeCover(p)}>Make cover</button>}
                <button type="button" className="ph-btn r" aria-label="Remove photo" onClick={() => removePhoto(p)}><Icon name="x" size={16} /></button>
              </div>
            ))}
            {Array.from({ length: uploading }).map((_, i) => <div key={'u' + i} className="ph loading"><div className="spinner" /></div>)}
            {f.photos.length + uploading < 12 && (
              <button type="button" className="ph add" onClick={() => fileRef.current.click()}>
                <Icon name="camera" size={28} /><span>Add photos</span>
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = '' }} />
          <p className="muted small">Tip: show the outside, every room, the toilet and the kitchen.</p>
        </section>

        <section className="panel">
          <h2 className="h3">The place</h2>
          <label>Title
            <input required minLength="4" maxLength="90" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Clean 2-bedroom apartment near ELWA junction" />
          </label>
          <div>
            <div className="label">Type</div>
            <div className="chips wrapchips">
              {TYPES.map((t) => <button type="button" key={t.id} className={`chip ${f.property_type === t.id ? 'on' : ''}`} onClick={() => set('property_type', t.id)}>{t.label}</button>)}
            </div>
          </div>
          <div className="row2">
            {!noBeds && <label>Bedrooms
              <input type="number" min="1" max="20" required value={f.bedrooms} onChange={(e) => set('bedrooms', e.target.value)} />
            </label>}
            <label>Bathrooms
              <input type="number" min="0" max="20" required value={f.bathrooms} onChange={(e) => set('bathrooms', e.target.value)} />
            </label>
          </div>
          <label className="check"><input type="checkbox" checked={f.furnished} onChange={(e) => set('furnished', e.target.checked)} /> Furnished</label>
        </section>

        <section className="panel">
          <h2 className="h3">Location</h2>
          <div className="row2">
            <label>County
              <select value={f.county} onChange={(e) => set('county', e.target.value)}>{COUNTIES.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
            <label>Area / community
              <input required list="areas2" value={f.area} onChange={(e) => set('area', e.target.value)} placeholder="e.g. Sinkor" />
              <datalist id="areas2">{AREAS.map((a) => <option key={a} value={a} />)}</datalist>
            </label>
          </div>
          <label>Nearby landmark (optional)
            <input maxLength="120" value={f.landmark} onChange={(e) => set('landmark', e.target.value)} placeholder="e.g. Behind Total gas station, 15th Street" />
          </label>
          <p className="muted small">Don't put the exact house address. Share it in chat when you agree a viewing.</p>
        </section>

        <section className="panel">
          <h2 className="h3">Rent</h2>
          <div>
            <div className="label">The renter pays for</div>
            <div className="seg">
              {TERMS.map((t) => <button type="button" key={t.id} className={f.price_period === t.id ? 'on' : ''} aria-pressed={f.price_period === t.id} onClick={() => set('price_period', t.id)}>{t.label}</button>)}
            </div>
          </div>
          <label>Total rent for {term.label} (US$)
            <input type="number" required min="1" max="999999" step="1" inputMode="numeric" value={f.price_usd} onChange={(e) => set('price_usd', e.target.value)} placeholder={term.months === 12 ? '3600' : '1800'} />
          </label>
          {Number(f.price_usd) > 0 && <p className="note">Renters will see <b>{money(f.price_usd)} for {term.label}</b>, about {money(perMonth(f))} a month.</p>}
          <div className="row2">
            <label>Agent fee (optional)
              <input maxLength="80" value={f.agent_fee} onChange={(e) => set('agent_fee', e.target.value)} placeholder="e.g. 1 month rent" />
            </label>
            <label>Available from (optional)
              <input type="date" value={f.available_from} onChange={(e) => set('available_from', e.target.value)} />
            </label>
          </div>
        </section>

        <section className="panel">
          <h2 className="h3">What's included</h2>
          <div className="chips wrapchips">
            {AMENITIES.map((a) => <button type="button" key={a.id} className={`chip ${f.amenities.includes(a.id) ? 'on' : ''}`} onClick={() => toggleAm(a.id)}>{a.label}</button>)}
          </div>
          <label>Description
            <textarea rows="5" maxLength="3000" value={f.description} onChange={(e) => set('description', e.target.value)}
              placeholder="Tell renters about the place: the road, the neighbourhood, water and current, who it suits, any house rules…" />
          </label>
        </section>

        {err && <div className="error">{err}</div>}
        <button className="btn btn-primary btn-block btn-lg" disabled={busy || uploading > 0}>
          {busy ? 'Saving…' : uploading ? 'Uploading photos…' : id ? 'Save changes' : 'Publish listing'}
        </button>
      </form>
    </div>
  )
}

function BecomeLister({ onDone }) {
  const { user } = useAuth()
  const [role, setRole] = useState('landlord')
  const [agency, setAgency] = useState('')
  const [busy, setBusy] = useState(false)
  async function go() {
    setBusy(true)
    await supabase.from('profiles').update({ role, agency_name: role === 'agent' ? agency.trim() || null : null }).eq('id', user.id)
    await onDone(); setBusy(false)
  }
  return (
    <div className="wrap narrow">
      <h1 className="page-title">Post a home for rent</h1>
      <div className="panel form">
        <p style={{ margin: 0 }}>Your account is set up as a renter. To post places, tell us who you are:</p>
        <div className="seg">
          <button type="button" className={role === 'landlord' ? 'on' : ''} onClick={() => setRole('landlord')}>I'm a landlord</button>
          <button type="button" className={role === 'agent' ? 'on' : ''} onClick={() => setRole('agent')}>I'm an agent</button>
        </div>
        {role === 'agent' && <label>Agency name (optional)<input maxLength="80" value={agency} onChange={(e) => setAgency(e.target.value)} /></label>}
        <button className="btn btn-primary btn-block" disabled={busy} onClick={go}>{busy ? 'Saving…' : 'Continue'}</button>
        <p className="muted small" style={{ margin: 0 }}>You can still search and book viewings as normal.</p>
      </div>
    </div>
  )
}
