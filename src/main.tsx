import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { STREAM_URL } from './config'
import { PlayerProvider } from './player'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PlayerProvider streamUrl={STREAM_URL}>
      <App />
    </PlayerProvider>
  </StrictMode>,
)
