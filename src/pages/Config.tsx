import { Link } from 'react-router-dom'
import { BarraSuperior } from '../ui/BarraSuperior'
import { ConfigBalizas } from '../ui/ConfigBalizas'

// CONFIG (#/config): agregar y quitar frutas y elegir la de por defecto.
// No esta en el menu a proposito: se entra con el link. Los parametros de
// cada fruta tambien se editan en Balizas, donde se trabaja a diario
// (30/11/2026). Es solo para que no se toque por accidente; la API de
// Node-RED sigue abierta. Lo definitivo es pedir usuario de Mamut
// (POST /api/auth/token) antes de mostrar esta pagina.
export function Config() {
  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      <BarraSuperior
        titulo="Config"
        subtitulo="Frutas de la máquina de balizas"
        derecha={<Link to="/balizas" className="btn btn-secondary">Volver a Balizas</Link>}
      />
      <main className="flex-1 overflow-y-auto relative">
        <div className="hmi-zoom hmi-margen flex flex-col gap-6 short:gap-3 py-4 short:py-2">
          <ConfigBalizas gestionar />
        </div>
      </main>
    </div>
  )
}
