import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Datos de demostracion de balizas: solo en `yarn dev` con ?demo en la URL.
if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('demo')) {
	const { activarDemoBalizas } = await import('./mocks/balizas.mock')
	activarDemoBalizas()
}

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<App />
	</StrictMode>,
)
