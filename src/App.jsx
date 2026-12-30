import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuth } from './auth'
import { APP_NAME } from './lib/brand'
import { Icon, Logo, Spinner } from './components/ui'
import DemoBar from './components/DemoBar'
import { DEMO } from './lib/supabase'
import Browse from './pages/Browse'
import ListingPage from './pages/ListingPage'
import PostListing from './pages/PostListing'
import Saved from './pages/Saved'
import Messages from './pages/Messages'
import Chat from './pages/Chat'
import Viewings from './pages/Viewings'
import MyListings from './pages/MyListings'
import Account from './pages/Account'
import { Login, Signup, Forgot } from './pages/AuthPages'

function RequireAuth({ children }) {
  const { user, ready } = useAuth()
  const loc = useLocation()
  if (!ready) return <Spinner />
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return children
}

function NavItem({ to, icon, label, count, end }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
      <span className="nav-ic"><Icon name={icon} size={22} />{count > 0 && <span className="dot">{count > 9 ? '9+' : count}</span>}</span>
      <span>{label}</span>
    </NavLink>
  )
}

export default function App() {
  const { user, isLister, unread, pendingViewings } = useAuth()
  const loc = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  const inChat = /^\/messages\/.+/.test(loc.pathname)

  return (
    <div className={`app ${inChat ? 'in-chat' : ''} ${DEMO ? 'demo' : ''}`}>
      {DEMO && <DemoBar />}
      <header className="topbar">
        <div className="wrap topbar-in">
          <Link to="/" aria-label={`${APP_NAME} home`}><Logo /></Link>
          <nav className="topnav">
            <NavItem to="/" end icon="search" label="Find a home" />
            <NavItem to="/saved" icon="heart" label="Saved" />
            <NavItem to="/messages" icon="chat" label="Messages" count={unread} />
            <NavItem to="/viewings" icon="calendar" label="Viewings" count={pendingViewings} />
            {isLister && <NavItem to="/my-listings" icon="grid" label="My places" />}
            <NavItem to="/account" icon="user" label={user ? 'Account' : 'Log in'} />
          </nav>
          <Link to="/post" className="btn btn-primary btn-sm post-cta"><Icon name="plus" size={18} /> Post a home</Link>
        </div>
      </header>

      <main className="main">
        <Routes>
          <Route path="/" element={<Browse />} />
          <Route path="/listing/:id" element={<ListingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot" element={<Forgot />} />
          <Route path="/post" element={<RequireAuth><PostListing /></RequireAuth>} />
          <Route path="/edit/:id" element={<RequireAuth><PostListing /></RequireAuth>} />
          <Route path="/saved" element={<RequireAuth><Saved /></RequireAuth>} />
          <Route path="/messages" element={<RequireAuth><Messages /></RequireAuth>} />
          <Route path="/messages/:id" element={<RequireAuth><Chat /></RequireAuth>} />
          <Route path="/viewings" element={<RequireAuth><Viewings /></RequireAuth>} />
          <Route path="/my-listings" element={<RequireAuth><MyListings /></RequireAuth>} />
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<div className="wrap center" style={{ padding: 60 }}><h2>Page not found</h2><Link to="/">Go home</Link></div>} />
        </Routes>
      </main>

      {!inChat && (
        <nav className="bottomnav">
          <NavItem to="/" end icon="search" label="Find" />
          <NavItem to="/saved" icon="heart" label="Saved" />
          {isLister || !user
            ? <NavItem to="/post" icon="plus" label="Post" />
            : <NavItem to="/viewings" icon="calendar" label="Viewings" count={pendingViewings} />}
          <NavItem to="/messages" icon="chat" label="Chats" count={unread} />
          <NavItem to="/account" icon="user" label={user ? 'Me' : 'Log in'} count={isLister ? pendingViewings : 0} />
        </nav>
      )}
    </div>
  )
}
