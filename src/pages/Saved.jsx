import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSaved } from '../lib/useSaved'
import { Empty, ListingCard, Spinner } from '../components/ui'

export default function Saved() {
  const { ids, toggle } = useSaved()
  const [rows, setRows] = useState(null)
  useEffect(() => {
    supabase.from('favorites')
      .select('created_at, listing:listings(id,title,property_type,bedrooms,bathrooms,price_usd,price_period,advance_months,county,area,photos,status)')
      .order('created_at', { ascending: false })
      .then(({ data }) => setRows((data || []).map((r) => r.listing).filter(Boolean)))
  }, [])
  if (!rows) return <Spinner />
  const shown = rows.filter((l) => ids.has(l.id) || !ids.size)
  return (
    <div className="wrap">
      <h1 className="page-title">Saved places</h1>
      {!shown.length ? (
        <Empty icon="heart" title="Nothing saved yet">
          <p className="muted">Tap the heart on a place to keep it here and compare later.</p>
          <Link to="/" className="btn btn-primary">Find a place</Link>
        </Empty>
      ) : <div className="grid">{shown.map((l) => <ListingCard key={l.id} l={l} saved={ids.has(l.id)} onToggleSave={toggle} />)}</div>}
    </div>
  )
}
