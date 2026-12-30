// Made-up people, homes, chats and visits for the demo. Photos are generated. Nobody here is real.
const HOUR = 3600e3, DAY = 24 * HOUR
const ago = (ms) => new Date(Date.now() - ms).toISOString()
export const dayFromNow = (n) => { const d = new Date(); d.setDate(d.getDate() + n); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10) }

export const DEMO_PEOPLE = [
  { id: 'demo-renter', name: 'Patience Dolo', role: 'renter', agency_name: null, verified: false, bio: null, does: 'Looks for a home, chats, books visits' },
  { id: 'demo-landlord', name: 'Musu Kollie', role: 'landlord', agency_name: null, verified: true, bio: 'I rent out my own family houses.', does: 'Owns homes, answers renters, confirms visits' },
  { id: 'demo-agent', name: 'Emmanuel Toe', role: 'agent', agency_name: 'Palm Coast Rentals', verified: true, bio: 'Agent for homes across Monrovia.', does: 'Posts homes for several owners' },
]
export const isDemoPerson = (id) => DEMO_PEOPLE.some((p) => p.id === id)

const L = 'demo-landlord', A = 'demo-agent'
const p = (...names) => names.map((n) => `/samples/${n}.webp`)
const HOMES = [
  ['duplex', A, 5 * HOUR, 'Two-storey duplex near the beach', 'duplex', 3, 2, 9600, 'year', 'Congo Town', 'Off Tubman Boulevard', p('duplex', 'living', 'kitchen', 'bedroom', 'bathroom'), ['lec', 'generator', 'water_tap', 'toilet_inside', 'kitchen', 'fenced', 'security', 'parking', 'balcony', 'tiled', 'ac'], 'Two floors with a balcony upstairs. The car road is paved up to the gate. The generator covers the lights and fans when current goes, and the tank fills from the tap line.', { furnished: true, agent_fee: '1 month rent', views: 48 }],
  ['kitchen', A, 9 * HOUR, 'Two-bedroom apartment with fitted kitchen', 'apartment', 2, 1, 2700, '6 months', 'Sinkor', 'Near the 15th Street junction', p('kitchen', 'living', 'bedroom', 'bathroom'), ['lec', 'water_tap', 'toilet_inside', 'kitchen', 'security', 'tiled', 'ceiling'], 'Second floor, with cabinets and a counter already in the kitchen. Each apartment has its own LEC meter. A watchman is at the gate at night.', { agent_fee: '1 month rent', views: 61 }],
  ['house', L, 1 * DAY, 'Family house with porch and yard', 'house', 3, 2, 2700, '6 months', 'Paynesville', 'Not far from the ELWA junction', p('house', 'living', 'bedroom', 'bathroom'), ['lec', 'well', 'toilet_inside', 'fenced', 'parking', 'tiled'], 'A quiet yard with room for two cars and space for children to play. The well gives water all year.', { views: 33 }],
  ['building', A, 2 * DAY, 'New apartment with balcony, second floor', 'apartment', 3, 2, 6000, 'year', 'Sinkor', 'Two minutes from the main road', p('building', 'living', 'kitchen', 'bathroom'), ['lec', 'solar', 'water_tap', 'toilet_inside', 'kitchen', 'fenced', 'security', 'parking', 'balcony', 'tiled', 'ceiling'], 'The building was finished this year. Solar lights in the hallway and yard, and one parking space for each apartment.', { agent_fee: '5% of the rent', views: 57 }],
  ['living', L, 3 * DAY, 'Bright two-bedroom with big sitting room', 'apartment', 2, 1, 1800, '6 months', 'Old Road', 'Close to the market', p('living', 'bedroom', 'bathroom'), ['lec', 'water_tap', 'toilet_inside', 'kitchen', 'fenced', 'tiled', 'ceiling'], 'Ground floor with wide windows, so the sitting room stays cool. Shared yard with one other family.', { views: 26 }],
  ['bluehouse', L, 4 * DAY, 'Small blue house with its own yard', 'house', 2, 1, 1500, 'year', 'Brewerville', 'Off the main highway', p('bluehouse', 'bedroom'), ['solar', 'well', 'fenced', 'balcony'], 'A simple house on its own land, with a hand pump and a mango tree in the yard. Good for a small family.', { views: 19 }],
  ['bedroom', L, 6 * DAY, 'Clean single room with inside bath', 'room', 1, 1, 480, '6 months', 'Gardnersville', 'Near Somalia Drive', p('bedroom', 'bathroom'), ['lec', 'well', 'toilet_inside', 'tiled'], 'One room with its own bath, inside a family compound. Suits a student or one working person.', { views: 40 }],
]

export function seed() {
  const listings = HOMES.map(([key, owner_id, age, title, property_type, bedrooms, bathrooms, price_usd, price_period, area, landmark, photos, amenities, description, extra]) => ({
    id: `demo-${key}`, owner_id, title, property_type, bedrooms, bathrooms, price_usd, price_period, advance_months: price_period === 'year' ? 12 : 6,
    county: 'Montserrado', area, landmark, photos, amenities, description, furnished: false, agent_fee: null, available_from: null, status: 'available', views: 0,
    created_at: ago(age), ...extra,
  }))
  const chat = (n, listing, renter_id, lister_id, lines, unreadFor) => {
    const messages = lines.map(([who, body, age], i) => ({ id: `demo-m${n}-${i}`, conversation_id: `demo-c${n}`, sender_id: who === 'r' ? renter_id : lister_id, body, created_at: ago(age) }))
    const last = messages.at(-1)
    const read = (me) => (me === unreadFor ? ago(lines.at(-1)[2] + HOUR) : ago(0))
    return { messages, conv: { id: `demo-c${n}`, listing_id: listing, renter_id, lister_id, last_message: last.body, last_message_at: last.created_at, renter_read_at: read(renter_id), lister_read_at: read(lister_id), created_at: messages[0].created_at } }
  }
  const chats = [
    chat(1, 'demo-kitchen', 'demo-renter', A, [
      ['r', 'Hello, is the Sinkor apartment still available?', 7 * HOUR], ['l', 'Hello Patience, yes it is. When would you like to see it?', 6.5 * HOUR],
      ['r', 'Saturday morning, if that works. Does the water run every day?', 6 * HOUR], ['l', 'Saturday is fine. The tap runs most days, and there is a tank for when it stops.', 2 * HOUR],
    ], 'demo-renter'),
    chat(2, 'demo-house', 'demo-renter', L, [
      ['r', 'Good morning, can I pay for six months first and then renew?', 26 * HOUR], ['l', 'Yes, six months is fine. Come and see the place first.', 25 * HOUR], ['r', 'Thank you. I have asked for a visit in the app.', 3 * HOUR],
    ], L),
  ]
  const viewing = (n, listing_id, lister_id, days, time_slot, status, note, lister_note = null) => ({ id: `demo-v${n}`, listing_id, renter_id: 'demo-renter', lister_id, view_date: dayFromNow(days), time_slot, status, note, lister_note, created_at: ago(3 * HOUR) })
  return {
    session: null,
    profiles: DEMO_PEOPLE.map(({ does, ...x }) => ({ ...x, created_at: ago(200 * DAY) })), // eslint-disable-line no-unused-vars
    user_phones: [], accounts: [], listings,
    conversations: chats.map((c) => c.conv), messages: chats.flatMap((c) => c.messages),
    viewings: [
      viewing(1, 'demo-house', L, 3, 'Morning (9am-12pm)', 'pending', 'I will come with my sister.'),
      viewing(2, 'demo-kitchen', A, 4, 'Morning (9am-12pm)', 'confirmed', null, 'Meet me at the junction and I will walk you there.'),
    ],
    favorites: [{ user_id: 'demo-renter', listing_id: 'demo-building', created_at: ago(DAY) }],
    listing_reports: [],
  }
}

// What a demo person answers, so chats feel alive.
export function demoReply(body, asRenter) {
  const t = body.toLowerCase()
  if (asRenter) return /when|time|day|come|visit|see/.test(t) ? 'Tomorrow afternoon works for me. I will book the time in the app.' : 'Thank you. Can I come and see the place this week?'
  if (/price|rent|pay|less|reduce|discount|\$/.test(t)) return 'The rent on the page is for the full term. Come and see the place first, then we can talk about it.'
  if (/water|current|light|lec|generator/.test(t)) return 'What is on the page is what the place has. I can show you the meter and the water when you come.'
  if (/visit|see|view|come|when|time/.test(t)) return 'Yes, you can come and see it. Please pick a day with "Book a viewing" and I will confirm.'
  if (/available|still/.test(t)) return 'Yes, it is still available. Would you like to come and see it?'
  return 'Thank you for your message. Would you like to come and see the place?'
}
