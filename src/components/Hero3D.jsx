import { useEffect, useRef, useState } from 'react'

// The still picture always shows first. The 3D only loads once the page is usable, and not on phones that would struggle.
function canRun3D() {
  const c = navigator.connection
  if (c?.saveData || (c?.effectiveType && c.effectiveType !== '4g')) return false
  if (navigator.deviceMemory && navigator.deviceMemory < 3) return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

export default function Hero3D() {
  const ref = useRef(null)
  const [on, setOn] = useState(false)
  const [live, setLive] = useState(false)

  useEffect(() => {
    if (!canRun3D()) return
    const start = () => setOn(true)
    const later = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 600))
    if (document.readyState === 'complete') { later(); return }
    window.addEventListener('load', later, { once: true })
    return () => window.removeEventListener('load', later)
  }, [])

  useEffect(() => {
    if (!on || !ref.current) return
    let apt, gone = false
    import('../three/apartment.js')
      .then(({ createApartment }) => { if (!gone) apt = createApartment(ref.current, { onReady: () => setLive(true) }) })
      .catch(() => setOn(false))
    return () => { gone = true; setLive(false); apt?.dispose() }
  }, [on])

  return (
    <div className={`stage ${live ? 'live' : ''}`}>
      <img src="/apartment.webp" width="1100" height="880" fetchPriority="high" alt="Cutaway model of a one-bedroom apartment with a porch, kitchen, bathroom, palm trees and a water tank" />
      {on && <canvas ref={ref} aria-hidden="true" />}
      {live && <span className="stage-hint">Drag to look around</span>}
    </div>
  )
}
