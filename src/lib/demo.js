// A stand-in for the real backend. It answers the same calls as supabase-js that this app makes, but keeps everything
// in this browser: records in localStorage, photos in IndexedDB. Nothing is sent anywhere.
import { seed, demoReply, isDemoPerson } from './demoData'

const KEY = 'homes-demo-v1'
const PROFILE_KEYS = ['name', 'role', 'agency_name', 'bio']
const clone = (x) => (x === undefined ? null : JSON.parse(JSON.stringify(x)))
const now = () => new Date().toISOString()
const fail = (message, code) => ({ data: null, count: null, error: { message, code } })

let db
function read() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.listings) return s } catch { /* start again */ }
  return null
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* storage is full or blocked: the demo still works until the page closes */ } }
db = read() || seed()

/* photos */
const blobs = new Map() // path -> object URL
const idb = () => new Promise((ok, no) => {
  const r = indexedDB.open('homes-demo', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('photos')
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error)
})
async function photoStore(mode, fn) {
  const d = await idb()
  try {
    return await new Promise((ok, no) => { const t = d.transaction('photos', mode); const out = fn(t.objectStore('photos')); t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error) })
  } finally { d.close() }
}
export const demoReady = (async () => {
  try {
    await photoStore('readonly', (s) => { s.openCursor().onsuccess = (e) => { const c = e.target.result; if (c) { blobs.set(c.key, URL.createObjectURL(c.value)); c.continue() } } })
  } catch { /* no saved photos */ }
})()

/* live updates */
const channels = new Set()
function emit(table, event, row) {
  for (const c of channels) for (const h of c.handlers) {
    if (h.table !== table || (h.event !== '*' && h.event !== event)) continue
    if (h.filter) { const [col, v] = h.filter.split('=eq.'); if (String(row[col]) !== v) continue }
    if (visible(table, row)) setTimeout(() => channels.has(c) && h.cb({ eventType: event, new: clone(row) }), 0)
  }
}
const authListeners = new Set()
const sessionNow = () => (db.session ? { user: { id: db.session } } : null)
function setSession(id) { db.session = id; save(); authListeners.forEach((f) => f(id ? 'SIGNED_IN' : 'SIGNED_OUT', sessionNow())) }

// Another tab changed something.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY || !e.newValue) return
  const old = db; db = read() || db
  if (old.session !== db.session) authListeners.forEach((f) => f('SIGNED_IN', sessionNow()))
  const had = new Set(old.messages.map((m) => m.id))
  db.messages.filter((m) => !had.has(m.id)).forEach((m) => emit('messages', 'INSERT', m))
  db.conversations.forEach((c) => emit('conversations', 'UPDATE', c))
  db.viewings.forEach((v) => emit('viewings', 'UPDATE', v))
})

/* who may see and change what, matching the real access rules */
function visible(table, r) {
  const me = db.session
  if (table === 'profiles') return true
  if (table === 'listings') return r.status !== 'hidden' || r.owner_id === me
  if (table === 'conversations' || table === 'viewings') return r.renter_id === me || r.lister_id === me
  if (table === 'messages') return db.conversations.some((c) => c.id === r.conversation_id && visible('conversations', c))
  if (table === 'favorites' || table === 'user_phones') return r.user_id === me
  return false
}
function mayChange(table, r) {
  const me = db.session
  if (table === 'profiles') return r.id === me
  if (table === 'listings') return r.owner_id === me
  return table !== 'messages' && visible(table, r)
}
const byId = (table, id) => db[table].find((x) => x.id === id)

function insert(table, row) {
  const me = db.session
  if (!me) return fail('Please log in again.')
  const r = { id: crypto.randomUUID(), created_at: now(), ...row }
  if (table === 'listings') {
    if (r.owner_id !== me || !['landlord', 'agent'].includes(byId('profiles', me)?.role)) return fail('Only landlords and agents can post.')
    if (!['6 months', 'year'].includes(r.price_period)) return fail('price_period is not valid')
    Object.assign(r, { status: r.status || 'available', views: 0 })
    if (me !== 'demo-renter') setTimeout(() => firstQuestion(r.id), 8000)
  } else if (table === 'conversations') {
    if (r.renter_id !== me || r.lister_id === me) return fail('This chat cannot be started.')
    Object.assign(r, { last_message: null, last_message_at: now(), renter_read_at: now(), lister_read_at: now() })
  } else if (table === 'messages') {
    const c = byId('conversations', r.conversation_id)
    if (!c || !visible('conversations', c) || r.sender_id !== me) return fail('This chat is no longer here.')
    addMessage(r)
    const other = c.renter_id === me ? c.lister_id : c.renter_id
    if (isDemoPerson(other)) setTimeout(() => byId('conversations', c.id) && addMessage({ id: crypto.randomUUID(), created_at: now(), conversation_id: c.id, sender_id: other, body: demoReply(r.body, other === c.renter_id) }), 1800)
    return { row: r }
  } else if (table === 'viewings') {
    if (r.renter_id !== me) return fail('Please log in again.')
    Object.assign(r, { status: 'pending', lister_note: null })
  } else if (table === 'favorites') {
    if (db.favorites.some((f) => f.user_id === me && f.listing_id === r.listing_id)) return fail('Already saved', '23505')
  } else if (table === 'listing_reports') {
    r.reporter_id = me
    if (db.listing_reports.some((x) => x.reporter_id === me && x.listing_id === r.listing_id)) return fail('Already reported', '23505')
  } else return fail('Not allowed')
  db[table].push(r); save(); emit(table, 'INSERT', r)
  return { row: r }
}
function addMessage(m) {
  const c = byId('conversations', m.conversation_id)
  db.messages.push(m)
  Object.assign(c, { last_message: m.body.slice(0, 200), last_message_at: m.created_at, [c.renter_id === m.sender_id ? 'renter_read_at' : 'lister_read_at']: m.created_at })
  save(); emit('messages', 'INSERT', m); emit('conversations', 'UPDATE', c)
}
// The demo renter writes about a home that was just posted, so posting has something to answer.
function firstQuestion(listing_id) {
  const l = byId('listings', listing_id)
  if (!l || l.status !== 'available') return
  const c = { id: crypto.randomUUID(), created_at: now(), listing_id, renter_id: 'demo-renter', lister_id: l.owner_id, renter_read_at: now(), lister_read_at: new Date(0).toISOString() }
  db.conversations.push(c)
  addMessage({ id: crypto.randomUUID(), created_at: now(), conversation_id: c.id, sender_id: 'demo-renter', body: `Hello, is "${l.title}" still available?` })
}

/* queries */
function embed(table, r, cols) {
  const o = clone(r)
  for (const [key, col, from] of [['listing', 'listing_id', 'listings'], ['owner', 'owner_id', 'profiles'], ['renter', 'renter_id', 'profiles'], ['lister', 'lister_id', 'profiles']]) {
    if (!new RegExp(`\\b${key}:`).test(cols)) continue
    const x = byId(from, r[col]); o[key] = x && visible(from, x) ? clone(x) : null
  }
  return o
}
// Splits on commas that are not inside brackets or quotes.
function split(s) {
  const out = []; let depth = 0, quoted = false, cur = ''
  for (const ch of s) {
    if (ch === '"') quoted = !quoted
    if (!quoted && ch === '(') depth++
    if (!quoted && ch === ')') depth--
    if (ch === ',' && !depth && !quoted) { out.push(cur); cur = '' } else cur += ch
  }
  return [...out, cur]
}
function test(expr, r) {
  if (expr.startsWith('and(')) return split(expr.slice(4, -1)).every((e) => test(e, r))
  const [, col, op, raw] = expr.match(/^(\w+)\.(\w+)\.(.*)$/s)
  const v = raw.replace(/^"|"$/g, '')
  if (op === 'ilike') return String(r[col] ?? '').toLowerCase().includes(v.replaceAll('%', '').toLowerCase())
  if (op === 'lte') return Number(r[col]) <= Number(v)
  return String(r[col]) === v
}

class Query {
  constructor(table) { Object.assign(this, { table, verb: 'select', cols: '', tests: [], sorts: [], opts: {} }) }
  select(cols = '*', opts = {}) { this.cols = cols; this.opts = opts; return this }
  insert(row) { this.verb = 'insert'; this.row = row; return this }
  update(row) { this.verb = 'update'; this.row = row; return this }
  delete() { this.verb = 'delete'; return this }
  where(f) { this.tests.push(f); return this }
  eq(c, v) { return this.where((r) => r[c] === v) }
  gte(c, v) { return this.where((r) => r[c] >= v) }
  lt(c, v) { return this.where((r) => r[c] < v) }
  in(c, v) { return this.where((r) => v.includes(r[c])) }
  not(c) { return this.where((r) => r[c] != null) } // the app only asks for "is not null"
  contains(c, v) { return this.where((r) => v.every((x) => r[c]?.includes(x))) }
  or(s) { const parts = split(s); return this.where((r) => parts.some((e) => test(e, r))) }
  order(c, { ascending = true } = {}) { this.sorts.push([c, ascending ? 1 : -1]); return this }
  limit(n) { this.span = [0, n]; return this }
  range(a, b) { this.span = [a, b + 1]; return this }
  single() { this.one = 'single'; return this }
  maybeSingle() { this.one = 'maybe'; return this }
  then(ok, no) { this.result ||= new Promise((r) => { setTimeout(r, 60) }).then(() => this.run()); return this.result.then(ok, no) }
  run() {
    const { table, verb } = this
    if (verb === 'insert') {
      const r = insert(table, clone(this.row))
      return r.error ? r : { data: this.cols ? clone(r.row) : null, error: null }
    }
    let rows = db[table].filter((r) => visible(table, r) && this.tests.every((t) => t(r)))
    if (verb !== 'select') {
      rows = rows.filter((r) => mayChange(table, r))
      if (verb === 'update') {
        const patch = clone(this.row)
        if (table === 'profiles') Object.keys(patch).forEach((k) => PROFILE_KEYS.includes(k) || delete patch[k])
        rows.forEach((r) => Object.assign(r, patch))
      } else {
        db[table] = db[table].filter((r) => !rows.includes(r))
        if (table === 'listings') rows.forEach(({ id }) => {
          const gone = db.conversations.filter((c) => c.listing_id === id).map((c) => c.id)
          db.messages = db.messages.filter((m) => !gone.includes(m.conversation_id))
          for (const t of ['conversations', 'viewings', 'favorites', 'listing_reports']) db[t] = db[t].filter((x) => x.listing_id !== id)
        })
      }
      save(); rows.forEach((r) => emit(table, verb.toUpperCase(), r))
    }
    const count = rows.length
    if (this.sorts.length) rows = [...rows].sort((a, b) => { for (const [c, d] of this.sorts) { if (a[c] < b[c]) return -d; if (a[c] > b[c]) return d } return 0 })
    if (this.span) rows = rows.slice(...this.span)
    if (this.opts.head) return { data: null, count, error: null }
    const data = rows.map((r) => embed(table, r, this.cols))
    if (this.one) return data.length || this.one === 'maybe' ? { data: data[0] || null, error: null } : fail('Not found')
    return { data, count, error: null }
  }
}

/* accounts made in the demo */
const digits = (s) => String(s).replace(/\D/g, '')
async function hash(phone, secret) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${phone}:${secret}`))
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
}
const answerKey = (a) => String(a).trim().toLowerCase()

export async function demoFn(name, b) {
  const phone = digits(b.phone)
  const acc = db.accounts.find((a) => a.phone === phone)
  if (name === 'signup') {
    if (acc) throw new Error('This phone number already has an account. Please log in.')
    const id = crypto.randomUUID()
    db.accounts.push({ id, phone, pass: await hash(phone, b.password), question: b.question, answer: await hash(phone, answerKey(b.answer)) })
    db.profiles.push({ id, name: b.name.trim(), role: b.role, agency_name: b.role === 'agent' ? b.agency_name.trim() || null : null, verified: false, bio: null, created_at: now() })
    db.user_phones.push({ user_id: id, phone }); save()
    return { ok: true }
  }
  if (!acc) throw new Error('No account found for this phone number.')
  if (b.action === 'question') return { question: acc.question }
  if (acc.answer !== await hash(phone, answerKey(b.answer))) throw new Error('That answer is not right.')
  acc.pass = await hash(phone, b.password); save()
  return { ok: true }
}

export const demoSignInAs = (id) => setSession(id)
export const demoReports = () => clone(db.listing_reports).map((r) => ({ ...r, title: byId('listings', r.listing_id)?.title, by: byId('profiles', r.reporter_id)?.name })).reverse()
export async function demoReset() {
  try { await photoStore('readwrite', (s) => s.clear()) } catch { /* nothing saved */ }
  blobs.forEach((u) => URL.revokeObjectURL(u)); blobs.clear()
  db = seed(); save()
}

export const demoClient = {
  from: (table) => new Query(table),
  rpc: async (_name, { p_listing }) => { const l = byId('listings', p_listing); if (l && l.owner_id !== db.session) { l.views++; save() } return { error: null } },
  auth: {
    getSession: async () => ({ data: { session: sessionNow() } }),
    onAuthStateChange: (f) => { authListeners.add(f); return { data: { subscription: { unsubscribe: () => authListeners.delete(f) } } } },
    signInWithPassword: async ({ email, password }) => {
      const phone = digits(email.split('@')[0]); const acc = db.accounts.find((a) => a.phone === phone)
      if (!acc || acc.pass !== await hash(phone, password)) return { error: { message: 'Invalid login credentials' } }
      setSession(acc.id); return { error: null }
    },
    signOut: async () => { setSession(null) },
  },
  channel: () => { const c = { handlers: [], on: (_t, o, cb) => { c.handlers.push({ ...o, cb }); return c }, subscribe: () => { channels.add(c); return c } }; return c },
  removeChannel: (c) => channels.delete(c),
  storage: {
    from: () => ({
      upload: async (path, blob) => {
        blobs.set(path, URL.createObjectURL(blob))
        try { await photoStore('readwrite', (s) => s.put(blob, path)) } catch { /* the photo lasts until the page closes */ }
        return { error: null }
      },
      getPublicUrl: (path) => ({ data: { publicUrl: blobs.get(path) || '' } }),
      remove: async (paths) => { try { await photoStore('readwrite', (s) => paths.forEach((x) => s.delete(x))) } catch { /* nothing saved */ } return { error: null } },
    }),
  },
}
