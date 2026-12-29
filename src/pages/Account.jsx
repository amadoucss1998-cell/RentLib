import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { roleLabel } from '../lib/constants'
import { APP_NAME } from '../lib/brand'
import { useAuth } from '../auth'
import { Icon, Logo, Spinner, VerifiedTick } from '../components/ui'

export default function Account() {
  const { user, profile, ready, isLister, signOut, reloadProfile, pendingViewings, unread } = useAuth()
  const nav = useNavigate()
  const [phone, setPhone] = useState('')
  const [edit, setEdit] = useState(false)
  const [f, setF] = useState({})
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (user) supabase.from('user_phones').select('phone').eq('user_id', user.id).maybeSingle().then(({ data }) => setPhone(data?.phone || ''))
  }, [user])

  if (!ready) return <Spinner />
  if (!user) return (
    <div className="wrap narrow center" style={{ paddingTop: 40 }}>
      <Logo size={48} />
      <h1 className="page-title">Welcome to {APP_NAME}</h1>
      <p className="muted">Log in to save places, chat with landlords and book viewings.</p>
      <div className="stack" style={{ maxWidth: 320, margin: '20px auto' }}>
        <Link to="/login" className="btn btn-primary btn-block">Log in</Link>
        <Link to="/signup" className="btn btn-ghost btn-block">Create an account</Link>
      </div>
    </div>
  )
  if (!profile) return <Spinner />

  async function save(e) {
    e.preventDefault()
    const { error } = await supabase.from('profiles').update({
      name: f.name.trim(), role: f.role, agency_name: f.role === 'agent' ? (f.agency_name || '').trim() || null : null,
      bio: (f.bio || '').trim() || null,
    }).eq('id', user.id)
    if (error) return setMsg(error.message)
    await reloadProfile(); setEdit(false); setMsg('Saved')
    setTimeout(() => setMsg(''), 2000)
  }

  return (
    <div className="wrap narrow">
      <h1 className="page-title">Account</h1>
      <div className="panel">
        {!edit ? (
          <div className="row gap12">
            <div className="avatar lg">{profile.name?.[0]?.toUpperCase()}</div>
            <div className="grow minw0">
              <div className="h3" style={{ margin: 0 }}>{profile.name} {profile.verified && <VerifiedTick />}</div>
              <div className="muted small">{roleLabel(profile)} · {phone}</div>
              {profile.bio && <div className="small" style={{ marginTop: 4 }}>{profile.bio}</div>}
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => { setF({ ...profile }); setEdit(true) }}>Edit</button>
          </div>
        ) : (
          <form className="form" onSubmit={save}>
            <label>Name<input required maxLength="60" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label>I am a
              <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
                <option value="renter">Renter (looking for a place)</option>
                <option value="landlord">Landlord</option>
                <option value="agent">Agent / broker</option>
              </select>
            </label>
            {f.role === 'agent' && <label>Agency name<input maxLength="80" value={f.agency_name || ''} onChange={(e) => setF({ ...f, agency_name: e.target.value })} /></label>}
            {f.role !== 'renter' && <label>About you (shown on your listings)<textarea rows="2" maxLength="400" value={f.bio || ''} onChange={(e) => setF({ ...f, bio: e.target.value })} /></label>}
            <div className="row gap8"><button className="btn btn-primary">Save</button><button type="button" className="btn btn-ghost" onClick={() => setEdit(false)}>Cancel</button></div>
          </form>
        )}
        {msg && <p className="small muted">{msg}</p>}
      </div>

      <div className="list menu">
        {isLister && <Link to="/my-listings" className="list-row"><Icon name="grid" /> <span className="grow">My places</span></Link>}
        {isLister && <Link to="/post" className="list-row"><Icon name="plus" /> <span className="grow">List a new place</span></Link>}
        <Link to="/viewings" className="list-row"><Icon name="calendar" /> <span className="grow">Viewings</span>{pendingViewings > 0 && <span className="count">{pendingViewings}</span>}</Link>
        <Link to="/messages" className="list-row"><Icon name="chat" /> <span className="grow">Messages</span>{unread > 0 && <span className="count">{unread}</span>}</Link>
        <Link to="/saved" className="list-row"><Icon name="heart" /> <span className="grow">Saved places</span></Link>
        {!isLister && <Link to="/post" className="list-row"><Icon name="home" /> <span className="grow">Have a home to rent out? Post it</span></Link>}
      </div>

      <button className="btn btn-ghost btn-block" onClick={async () => { await signOut(); nav('/') }}>Log out</button>
      <p className="muted small center" style={{ marginTop: 24 }}>{APP_NAME} · Made in Liberia 🇱🇷</p>
    </div>
  )
}
