import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { photoUrl, thumbUrl } from '../lib/supabase'
import { bedsLine, money, perMonthLine, typeLabel } from '../lib/constants'
import { APP_NAME, BRAND } from '../lib/brand'

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }
const paths = {
  home: <><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  pin: <><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></>,
  back: <path d="m15 18-6-6 6-6" />,
  send: <path d="M4 12 20 4l-6 16-3-7z" />,
  share: <><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6" /></>,
  check: <path d="m5 12 5 5 9-10" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  map: <><path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z" /><path d="M9 4v14M15 6v14" /></>,
  flag: <path d="M5 21V4h12l-2 4 2 4H5" />,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  shield: <><path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z" /><path d="m9 12 2 2 4-4" /></>,
}
export function Icon({ name, size = 20, style, fill }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={style} {...P} fill={fill || 'none'}>
      {paths[name]}
    </svg>
  )
}

export function Logo({ size = 30 }) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#0B5D4B" />
        <path d="M14 31 32 16l18 15v17a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2z" fill="#fff" />
        <rect x="27" y="36" width="10" height="14" rx="1.5" fill="#F2A93B" />
        <circle cx="32" cy="28" r="3.2" fill="#0B5D4B" />
      </svg>
      <span>{BRAND.first}<b>{BRAND.second}</b></span>
    </span>
  )
}

export function Spinner({ label = 'Loading…' }) {
  return <div className="center muted" style={{ padding: 48 }}><div className="spinner" />{label}</div>
}

export function Empty({ icon = 'home', title, children }) {
  return (
    <div className="empty">
      <div className="empty-ic"><Icon name={icon} size={28} /></div>
      <h3>{title}</h3>
      {children}
    </div>
  )
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [onClose])
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Badge({ tone = 'gray', children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function VerifiedTick() {
  return <span className="verified" title={`Verified by ${APP_NAME}`}><Icon name="shield" size={15} /> Verified</span>
}

// Small copy first. Photos from before small copies existed fall back to the full one.
export function Thumb({ path, alt = '' }) {
  const [full, setFull] = useState(false)
  return <img src={full ? photoUrl(path) : thumbUrl(path)} alt={alt} loading="lazy" onError={() => setFull(true)} />
}

export function ListingCard({ l, saved, onToggleSave }) {
  const cover = l.photos?.[0]
  return (
    <Link to={`/listing/${l.id}`} className="card">
      <div className="card-img">
        {cover ? <Thumb key={cover} path={cover} /> : <div className="noimg"><Icon name="home" size={36} /></div>}
        <span className="card-type">{typeLabel(l.property_type)}</span>
        {l.sample && <span className="card-sample">Sample, not for rent</span>}
        {l.status === 'rented' && <span className="card-rented">Rented</span>}
        {onToggleSave && !l.sample && (
          <button
            className={`save-btn ${saved ? 'on' : ''}`}
            aria-label={saved ? 'Remove from saved' : 'Save'}
            onClick={(e) => { e.preventDefault(); onToggleSave(l.id) }}
          >
            <Icon name="heart" size={18} fill={saved ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>
      <div className="card-body">
        <div className="card-price">{money(l.price_usd)} <small>for {l.price_period === 'year' ? '1 year' : l.price_period === 'month' ? '1 month' : l.price_period}</small></div>
        <div className="card-title">{l.title}</div>
        <div className="card-meta"><Icon name="pin" size={14} /> {l.area}{l.county !== 'Montserrado' ? `, ${l.county}` : ''}</div>
        <div className="card-foot">
          <span>{bedsLine(l)}</span>
          <span>{perMonthLine(l)}</span>
        </div>
      </div>
    </Link>
  )
}
