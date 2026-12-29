// Made-up homes with generated photos, shown only while there are no real listings. They can't be booked or messaged.
const owner = { name: 'Sample lister', role: 'landlord', verified: false }
const base = { status: 'available', sample: true, county: 'Montserrado', owner, views: 0, landmark: null, agent_fee: null, available_from: null, furnished: false }
const mk = (id, x) => ({ ...base, id: `sample-${id}`, advance_months: x.price_period === 'year' ? 12 : 6, ...x })

export const SAMPLES = [
  mk(1, { title: 'Two-storey duplex near the beach', property_type: 'duplex', bedrooms: 3, bathrooms: 2, price_usd: 9600, price_period: 'year', area: 'Congo Town', photos: ['/samples/duplex.webp', '/samples/kitchen.webp', '/samples/bedroom.webp'], amenities: ['lec', 'generator', 'water_tap', 'toilet_inside', 'kitchen', 'fenced', 'parking', 'balcony', 'tiled'], description: 'An example of a full listing. It shows how a landlord can describe the road, the light, the water and the rooms.' }),
  mk(2, { title: 'Family house with porch and yard', property_type: 'house', bedrooms: 3, bathrooms: 2, price_usd: 2700, price_period: '6 months', area: 'Paynesville', photos: ['/samples/house.webp', '/samples/bedroom.webp'], amenities: ['lec', 'well', 'toilet_inside', 'fenced', 'parking', 'tiled'], description: 'An example of a house rented for six months at a time.' }),
  mk(3, { title: 'Apartment with fitted kitchen', property_type: 'apartment', bedrooms: 2, bathrooms: 1, price_usd: 2400, price_period: '6 months', area: 'Sinkor', photos: ['/samples/kitchen.webp', '/samples/bedroom.webp'], furnished: true, amenities: ['lec', 'water_tap', 'toilet_inside', 'kitchen', 'security', 'tiled', 'ceiling'], description: 'An example of a furnished two-bedroom apartment.' }),
  mk(4, { title: 'Bright room with inside bath', property_type: 'room', bedrooms: 1, bathrooms: 1, price_usd: 900, price_period: 'year', area: 'Gardnersville', photos: ['/samples/bedroom.webp'], amenities: ['lec', 'well', 'toilet_inside', 'tiled'], description: 'An example of a single room rented by the year.' }),
]
export const isSample = (id) => String(id).startsWith('sample-')
export const getSample = (id) => SAMPLES.find((s) => s.id === id) || null

export function filterSamples(f) {
  const q = f.q.toLowerCase()
  return SAMPLES.filter((l) =>
    (!q || `${l.area} ${l.title} ${l.county}`.toLowerCase().includes(q)) && (!f.type || l.property_type === f.type) &&
    (!f.county || l.county === f.county) && (!f.period || l.price_period === f.period) && (!f.beds || l.bedrooms >= Number(f.beds)) &&
    (!f.furnished || l.furnished) && f.am.every((a) => l.amenities.includes(a)) &&
    (!f.max || l.price_usd / l.advance_months <= Number(f.max)))
}
