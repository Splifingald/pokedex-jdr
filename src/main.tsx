import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { Root } from './app/Root.tsx'
import { PlayerProvider } from './context/PlayerContext.tsx'
import { ToastProvider } from './context/ToastContext.tsx'
import { UnsavedChangesProvider } from './context/UnsavedChangesContext.tsx'
import { initSafeArea } from './lib/safeArea.ts'
import { initMotion } from './lib/motion.ts'
import { ConfirmProvider } from './ui/Confirm.tsx'

initSafeArea()
initMotion()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PlayerProvider>
      <ToastProvider>
        <ConfirmProvider>
          <UnsavedChangesProvider>
            <Root />
          </UnsavedChangesProvider>
        </ConfirmProvider>
      </ToastProvider>
    </PlayerProvider>
  </StrictMode>,
)
