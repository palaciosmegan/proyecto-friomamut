import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Datos de demostracion de balizas: solo en `yarn dev` con ?demo en la URL.
if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('demo')) {
	const { activarDemoBalizas } = await import('./mocks/balizas.mock')
	activarDemoBalizas()
}

// Zoom automatico (02/12/2026): en la pantalla Weintek de Pisco MP habia que
// poner el navegador al 75 % para que no se encimaran las tarjetas. El HMI
// esta pensado para 1600x900 o mas; si la ventana es mas chica se achica todo
// en la misma proporcion, como el zoom del navegador. ?zoom=0.75 lo fija a mano
// (queda guardado en ese navegador; ?zoom=auto vuelve al automatico).
const REF_ANCHO = 1600, REF_ALTO = 900, ZOOM_MAX = 1.2
// Piso del zoom automatico por sitio, al compilar: Ica (Weintek, no se puede
// cambiar la URL) se compila con VITE_ZOOM_MIN=1 y nunca achica (03/12/2026).
const ZOOM_MIN = Number(import.meta.env.VITE_ZOOM_MIN) || 0
function zoomFijo(): number | null {
	try {
		const q = new URLSearchParams(window.location.search).get('zoom')
		if (q === 'auto') localStorage.removeItem('hmi-zoom')
		else if (q && Number(q) >= 0.3 && Number(q) <= 2) localStorage.setItem('hmi-zoom', q)
		const g = Number(localStorage.getItem('hmi-zoom'))
		return g >= 0.3 && g <= 2 ? g : null
	} catch { return null }
}
function ajustarZoom() {
	// Tambien agranda hasta ZOOM_MAX en pantallas grandes (pedido de Ica, 03/12/2026:
	// en 1920x1080 queda al 120 %).
	const z = zoomFijo() ?? Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, window.innerWidth / REF_ANCHO, window.innerHeight / REF_ALTO))
	const r = Math.round(z * 100) / 100
	document.documentElement.style.zoom = String(r)
	document.documentElement.style.setProperty('--hmi-zoom', String(r))
	document.documentElement.dataset.ventana = window.innerWidth + 'x' + window.innerHeight + ' zoom ' + r
}
ajustarZoom()
window.addEventListener('resize', ajustarZoom)

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<App />
	</StrictMode>,
)
