export const COUNTIES = [
  'Montserrado', 'Margibi', 'Grand Bassa', 'Bong', 'Nimba', 'Lofa', 'Bomi', 'Grand Cape Mount',
  'Gbarpolu', 'River Cess', 'Grand Gedeh', 'Sinoe', 'River Gee', 'Maryland', 'Grand Kru',
]

export const AREAS = [
  'Sinkor', 'Congo Town', 'Old Road', 'Paynesville', 'ELWA', 'Rehab', 'Mamba Point', 'Capitol Hill',
  'Central Monrovia', 'Bushrod Island', 'Logan Town', 'New Kru Town', 'Duala', 'Gardnersville',
  'Barnersville', 'Brewerville', 'Virginia', 'Johnsonville', 'Red Light', 'Fiamah', 'Jallah Town',
  'Duport Road', 'Thinker\'s Village', 'GSA Road', 'Somalia Drive', 'Caldwell', 'Chocolate City',
  '72nd', 'Airfield', 'Matadi', 'Oldest Congo Town', 'Camp Johnson Road', 'Peace Island', 'Kakata', 'Harbel',
]

export const TYPES = [
  { id: 'room', label: 'Single room' },
  { id: 'studio', label: 'Studio' },
  { id: 'apartment', label: 'Apartment' },
  { id: 'house', label: 'House' },
  { id: 'duplex', label: 'Duplex' },
  { id: 'shop', label: 'Shop / office' },
]
export const typeLabel = (id) => TYPES.find((t) => t.id === id)?.label || id

export const AMENITIES = [
  { id: 'lec', label: 'LEC current' },
  { id: 'generator', label: 'Generator' },
  { id: 'solar', label: 'Solar' },
  { id: 'water_tap', label: 'Tap water' },
  { id: 'well', label: 'Well / hand pump' },
  { id: 'toilet_inside', label: 'Inside toilet & shower' },
  { id: 'kitchen', label: 'Inside kitchen' },
  { id: 'fenced', label: 'Fenced & gated' },
  { id: 'security', label: 'Security guard' },
  { id: 'parking', label: 'Parking' },
  { id: 'tiled', label: 'Tiled floor' },
  { id: 'ceiling', label: 'POP ceiling' },
  { id: 'ac', label: 'Air conditioning' },
  { id: 'balcony', label: 'Balcony / porch' },
  { id: 'storeroom', label: 'Storeroom' },
]
export const amenityLabel = (id) => AMENITIES.find((a) => a.id === id)?.label || id

export const SLOTS = ['Morning (9am-12pm)', 'Afternoon (12pm-3pm)', 'Evening (3pm-6pm)']

export const QUESTIONS = [
  "What is your mother's first name?",
  'What town or village were you born in?',
  'What was the name of your first school?',
  "What is your best friend's name?",
  'What is your favourite food?',
]

export const money = (n) => '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 })

// Rent is for 6 months or for 1 year. 'month' only appears on listings made before this rule.
export const TERMS = [{ id: '6 months', label: '6 months', months: 6 }, { id: 'year', label: '1 year', months: 12 }]
const termMonths = (l) => (l.price_period === 'year' ? 12 : l.price_period === '6 months' ? 6 : 1)

export function priceLine(l) {
  return `${money(l.price_usd)} / ${l.price_period}`
}
export const perMonth = (l) => Number(l.price_usd) / termMonths(l)
export function perMonthLine(l) {
  return l.price_period === 'month' ? 'Paid monthly' : `About ${money(perMonth(l))} a month`
}
export const termLine = (l) => (l.price_period === 'year' ? 'Paid for 1 year' : l.price_period === '6 months' ? 'Paid for 6 months' : 'Paid monthly')

export function bedsLine(l) {
  if (l.property_type === 'room') return 'Single room'
  if (l.property_type === 'shop') return 'Shop / office'
  if (l.property_type === 'studio') return 'Studio'
  return `${l.bedrooms} bed${l.bedrooms === 1 ? '' : 's'} · ${l.bathrooms} bath${l.bathrooms === 1 ? '' : 's'}`
}

export function timeAgo(d) {
  const s = (Date.now() - new Date(d).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
export const niceDate = (d) =>
  new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
export const todayStr = () => {
  const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10)
}
export const roleLabel = (p) =>
  p?.role === 'agent' ? (p.agency_name ? `Agent · ${p.agency_name}` : 'Agent') : p?.role === 'landlord' ? 'Landlord' : 'Renter'
