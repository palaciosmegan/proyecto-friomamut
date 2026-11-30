import { useState } from 'react'
import { useRootData } from '../RootDataContext'
import { Nav } from '../ui/Nav'
import { BarraSuperior } from '../ui/BarraSuperior'
import { ConfigBalizas } from '../ui/ConfigBalizas'
import { EstadoBalizas } from '../ui/EstadoBalizas'

// Pagina de balizas: arriba el estado de cada torre (EstadoBalizas, la
// maquina de Node-RED) y abajo los parametros por fruta (ConfigBalizas).
//
// 30/11/2026: se quito el bloque de semaforos del HMI viejo de Pisco (INT/EXT
// por tunel y forzar un color, GET/POST /beacons). Ningun sitio lo usaba ya:
// Ica devolvia una lista vacia y Pisco 404. Los sets van por fruta y la
// prueba de luces esta en el estado.

// Que significa cada luz, como la maneja la maquina de balizas.
const LUCES: { color: string; parpadea?: boolean; texto: string }[] = [
  { color: '#22c55e', texto: 'Verde: primera parte del enfriamiento.' },
  { color: '#22c55e', parpadea: true, texto: 'Verde parpadeando: listo para invertir el flujo (o cambiar el set).' },
  { color: '#eab308', texto: 'Amarillo: segunda parte, después de invertir.' },
  { color: '#ef4444', texto: 'Rojo: fin de enfriamiento, sacar la fruta.' },
  { color: '#ef4444', parpadea: true, texto: 'Rojo parpadeando: una sonda o el ambiente bajo su set (fruta muy fría).' },
]

export function Balizas() {
  const { ambientes, activeTab, setActiveTab } = useRootData()
  const [instructivoOpen, setInstructivoOpen] = useState(false)

  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      <BarraSuperior
        titulo="Balizas"
        subtitulo="Semáforo de cada túnel y parámetros por fruta"
        derecha={
          <button type="button" onClick={() => setInstructivoOpen(o => !o)} className="btn btn-secondary">
            Instructivo
          </button>
        }
      />
      <main className="flex-1 overflow-y-auto relative">
        <div className="hmi-zoom hmi-margen flex flex-col gap-6 short:gap-3 py-4 short:py-2">
          <EstadoBalizas />
          <ConfigBalizas />
        </div>
      </main>
      {instructivoOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setInstructivoOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="instructivo-titulo"
            onClick={e => e.stopPropagation()}
            className="flex flex-col gap-4 w-full max-w-sm p-5 rounded-[14px] border border-white/10 bg-[rgba(40,44,54,0.96)] shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
          >
            <div className="flex items-center justify-between">
              <h4 id="instructivo-titulo" className="text-[15px] font-semibold text-white">Qué indica cada luz</h4>
              <button
                type="button"
                onClick={() => setInstructivoOpen(false)}
                aria-label="Cerrar"
                className="flex items-center justify-center w-7 h-7 rounded-full text-sm text-white/50 hover:text-white hover:bg-white/10"
              >
                ✕
              </button>
            </div>
            {LUCES.map(l => (
              <div key={l.texto} className="flex items-center gap-3">
                <div
                  className={`w-6 h-6 shrink-0 rounded-full ${l.parpadea ? 'baliza-parpadeo' : ''}`}
                  style={{ backgroundColor: l.color, boxShadow: `0 0 10px 2px ${l.color}88` }}
                />
                <p className="text-[13px] text-white/70">{l.texto}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      <Nav TABS={ambientes} activeId={activeTab} onSelect={setActiveTab} hideTabs />
    </div>
  )
}
