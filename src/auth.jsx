import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [ready, setReady] = useState(false)
  const [unread, setUnread] = useState(0)
  const [pendingViewings, setPendingViewings] = useState(0)
  const user = session?.user || null

  const loadProfile = useCallback(async (uid) => {
    if (!uid) { setProfile(null); return }
    const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()
    setProfile(data)
  }, [])

  const refreshBadges = useCallback(async () => {
    if (!user) { setUnread(0); setPendingViewings(0); return }
    const { data: convs } = await supabase.from('conversations')
      .select('renter_id, lister_id, last_message, last_message_at, renter_read_at, lister_read_at')
    setUnread((convs || []).filter((c) => c.last_message &&
      new Date(c.last_message_at) > new Date(c.renter_id === user.id ? c.renter_read_at : c.lister_read_at)).length)
    const { count } = await supabase.from('viewings').select('id', { count: 'exact', head: true })
      .eq('lister_id', user.id).eq('status', 'pending')
    setPendingViewings(count || 0)
  }, [user])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      await loadProfile(data.session?.user?.id)
      setReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      setTimeout(() => loadProfile(s?.user?.id), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  useEffect(() => {
    if (!user) { setUnread(0); setPendingViewings(0); return }
    refreshBadges()
    const ch = supabase.channel('badges-' + user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => refreshBadges())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'viewings' }, () => refreshBadges())
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [user, refreshBadges])

  const value = {
    session, user, profile, ready, unread, pendingViewings, refreshBadges,
    reloadProfile: () => loadProfile(user?.id),
    isLister: profile?.role === 'landlord' || profile?.role === 'agent',
    signOut: () => supabase.auth.signOut(),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
