import { createClient } from '@supabase/supabase-js'
import { demoClient, demoFn } from './demo'

// Demo data is the default. Build with VITE_DATA=live to use the real database.
export const DEMO = import.meta.env.VITE_DATA !== 'live'

export const SUPABASE_URL = 'https://jlaowjvglecedhdypbqx.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_RMMH9YsXFFeO6rjctEh6nQ_zB6zNIps'

export const supabase = DEMO ? demoClient : createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
})

// 0770 123 456, 770123456 and +231 770 123 456 are all the same Liberian number.
export function normalizePhone(p) {
  const raw = String(p).trim()
  let d = raw.replace(/\D/g, '')
  if (raw.startsWith('+')) return d.replace(/^2310/, '231')
  if (d.startsWith('00')) return d.slice(2).replace(/^2310/, '231')
  if (d.startsWith('231') && d.length >= 11) return d.replace(/^2310/, '231')
  if (d.startsWith('0')) return '231' + d.slice(1)
  if (d.length >= 7 && d.length <= 9) return '231' + d
  return d
}

export const phoneEmail = (phone) => `${String(phone).replace(/\D/g, '')}@phone.rentlib.app`

export async function callFn(name, body) {
  if (DEMO) return demoFn(name, body)
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY },
    body: JSON.stringify(body),
  })
  let data = {}
  try { data = await res.json() } catch { /* ignore */ }
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.')
  return data
}

export const photoUrl = (path) =>
  path?.startsWith('/') ? path : path ? supabase.storage.from('listing-photos').getPublicUrl(path).data.publicUrl : null

// A small copy is saved beside each photo, so search results stay light. Older photos have none.
export const thumbPath = (path) => path?.replace(/(\.\w+)$/, '_t$1')
export const thumbUrl = (path) => photoUrl(thumbPath(path))

// Shrink a photo on the phone before uploading, to save data.
export async function compressImage(file, maxSide = 1600, quality = 0.8) {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return await new Promise((r) => c.toBlob(r, 'image/jpeg', quality))
}
