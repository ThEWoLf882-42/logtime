import React from 'react'
import ReactDOM from 'react-dom/client'
// Self-hosted Archivo with its width axis: condensed for figures, normal for text.
import '@fontsource-variable/archivo/wdth.css'
import App from './App'
import './index.css'
import './dashboard-themes.css'
import './components/showcase-calendar.css'
import './chronicle.css'
import './components/chronicle-calendar.css'

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
