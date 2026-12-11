import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = 'https://jlaowjvglecedhdypbqx.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_RMMH9YsXFFeO6rjctEh6nQ_zB6zNIps'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
})

export const phoneEmail = (phone) => `${String(phone).replace(/\D/g, '')}@phone.rentlib.app`

export async function callFn(name, body) {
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
  path ? supabase.storage.from('listing-photos').getPublicUrl(path).data.publicUrl : null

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
