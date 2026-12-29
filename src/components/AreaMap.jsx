import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { areaPoint } from '../lib/areas'
import { priceLine } from '../lib/constants'
import { thumbUrl, photoUrl } from '../lib/supabase'

// One pin per community, with the homes in it. Exact addresses are never shown.
export default function AreaMap({ rows }) {
  const el = useRef(null)
  const nav = useNavigate()
  const placed = rows.filter((l) => areaPoint(l.area))
  const missing = rows.length - placed.length

  useEffect(() => {
    const map = L.map(el.current, { scrollWheelZoom: false }).setView([6.31, -10.76], 12)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 15, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map)
    const groups = {}
    rows.forEach((l) => { const p = areaPoint(l.area); if (p) (groups[p.join()] ||= { p, area: l.area, list: [] }).list.push(l) })
    const pins = Object.values(groups).map(({ p, area, list }) => {
      const text = list.length === 1 ? priceLine(list[0]) : `${list.length} homes`
      const box = document.createElement('div')
      box.className = 'pin-pop'
      const h = document.createElement('b'); h.textContent = area; box.append(h)
      list.slice(0, 6).forEach((l) => {
        const a = document.createElement('a'); a.href = `/listing/${l.id}`
        a.onclick = (e) => { e.preventDefault(); nav(`/listing/${l.id}`) }
        if (l.photos?.[0]) {
          const im = document.createElement('img'); im.src = thumbUrl(l.photos[0]); im.alt = ''
          im.onerror = () => { im.onerror = null; im.src = photoUrl(l.photos[0]) }; a.append(im)
        }
        const t = document.createElement('span'); t.textContent = l.title
        const s = document.createElement('small'); s.textContent = (l.sample ? 'Sample · ' : '') + priceLine(l)
        t.append(s); a.append(t); box.append(a)
      })
      return L.marker(p, { title: `${area}: ${text}`, icon: L.divIcon({ className: 'pin', html: `<span>${text}</span>`, iconSize: null }) }).bindPopup(box, { minWidth: 220 }).addTo(map)
    })
    if (pins.length > 1) map.fitBounds(L.featureGroup(pins).getBounds().pad(0.35), { maxZoom: 13 })
    else if (pins.length) map.setView(pins[0].getLatLng(), 13)
    return () => { map.remove() }
  }, [rows, nav])

  return (
    <div className="mapbox">
      <div ref={el} className="map" />
      <p className="muted small">Pins show the community, not the exact house.{missing > 0 ? ` ${missing} ${missing === 1 ? 'home is' : 'homes are'} in areas not on the map yet. Use the list to see ${missing === 1 ? 'it' : 'them'}.` : ''}</p>
    </div>
  )
}
