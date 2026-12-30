import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/instrument-sans/index.css'
import '@fontsource-variable/bricolage-grotesque/index.css'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './auth.jsx'
import { DEMO } from './lib/supabase'
import { demoReady } from './lib/demo'

if (DEMO) await demoReady // photos added earlier in this browser

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
