import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import { useAuth } from '../auth'

export function useSaved() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [ids, setIds] = useState(new Set())

  useEffect(() => {
    if (!user) { setIds(new Set()); return }
    supabase.from('favorites').select('listing_id').then(({ data }) =>
      setIds(new Set((data || []).map((r) => r.listing_id))))
  }, [user])

  const toggle = useCallback(async (id) => {
    if (!user) { nav('/login', { state: { from: location.pathname, msg: 'Log in to save places you like.' } }); return }
    const on = ids.has(id)
    setIds((s) => { const n = new Set(s); on ? n.delete(id) : n.add(id); return n })
    const q = on
      ? supabase.from('favorites').delete().eq('user_id', user.id).eq('listing_id', id)
      : supabase.from('favorites').insert({ user_id: user.id, listing_id: id })
    const { error } = await q
    if (error) setIds((s) => { const n = new Set(s); on ? n.add(id) : n.delete(id); return n })
  }, [user, ids, nav])

  return { ids, toggle }
}
