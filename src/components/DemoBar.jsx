import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DEMO_PEOPLE } from '../lib/demoData'
import { demoReports, demoReset, demoSignInAs } from '../lib/demo'
import { roleLabel } from '../lib/constants'
import { useAuth } from '../auth'
import { Modal } from './ui'

const REASON = { fake: 'Home is not real', wrong_info: 'Wrong price or details', already_rented: 'Already rented', asked_for_money: 'Asked for money first', other: 'Something else' }

export function DemoPeople({ onPick }) {
  const { user } = useAuth()
  return (
    <div className="demo-people">
      {DEMO_PEOPLE.map((p) => (
        <button type="button" key={p.id} className={user?.id === p.id ? 'on' : ''} aria-pressed={user?.id === p.id} onClick={() => { demoSignInAs(p.id); onPick(p) }}>
          <span className="avatar sm">{p.name[0]}</span>
          <span className="minw0"><b>{p.name}</b> <span className="muted small">{roleLabel(p)}</span><span className="block muted small">{p.does}</span></span>
        </button>
      ))}
    </div>
  )
}

export default function DemoBar() {
  const { profile } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const reports = open ? demoReports() : []
  return (
    <>
      <div className="demo-bar">
        <span className="ellipsis"><b>Demo.</b> {profile ? `Homes are made up. You: ${profile.name}` : 'Homes and people are made up.'}</span>
        <button onClick={() => setOpen(true)}>Switch person</button>
      </div>
      {open && (
        <Modal title="Try the demo" onClose={() => setOpen(false)}>
          <div className="form">
            <p style={{ margin: 0 }}>Use the app as one of these people to see each side of it. What you do stays in this browser.</p>
            <DemoPeople onPick={() => { setOpen(false); nav('/') }} />
            <button className="btn btn-ghost btn-block" onClick={() => { demoSignInAs(null); setOpen(false); nav('/signup') }}>Create my own demo account</button>
            {reports.length > 0 && <div>
              <div className="label">Reports sent</div>
              {reports.map((r) => <div key={r.id} className="v-note"><b>{REASON[r.reason]}:</b> {r.title}, from {r.by}{r.details && <span className="block">{r.details}</span>}</div>)}
            </div>}
            <button className="link small" onClick={async () => { if (!window.confirm('Start the demo again? Homes, chats and accounts you added in this browser will be deleted.')) return; await demoReset(); window.location.assign('/') }}>Start the demo again</button>
          </div>
        </Modal>
      )}
    </>
  )
}
