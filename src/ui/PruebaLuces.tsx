import { useEffect, useRef, useState } from 'react'
import { getApiUrl } from '../api/api.config'
import { probarLuces, type PruebaLuz } from '../api/api.balizasMaquina'

// PRUEBA DE LUCES (30/11/2026, tercera version). Se prueba tocando las luces
// de la torre dibujada en cada tarjeta (EstadoBalizas): tocar una luz la
// prende MINUTOS_PRUEBA, tocarla otra vez la apaga. Aca solo queda la
// instruccion y "Apagar todas".
//
// REGLAS (Pedro, 30/11/2026)
//   - Solo torres de tuneles SIN proceso: la de un tunel con proceso le dice
//     al operador en que fase esta. Lo exige tambien balizas_prueba.js (409),
//     y la salida corta la prueba si en el medio arranca un proceso.
//   - Nada queda prendido: la prueba vence sola a los MINUTOS_PRUEBA, y al
//     salir del modo prueba o de la pagina se apagan las que queden. Con la
//     pagina cerrada de golpe igual vencen solas en Node-RED.
//
// Usa POST /api/balizas/prueba: escribe en el PLC aunque la maquina no este
// mandando las luces.

export const MINUTOS_PRUEBA = 2

interface Props {
  pruebas: Record<string, PruebaLuz>
  ahora: number
  libres: number
  onCambio: () => void
}

export const PruebaLuces = ({ pruebas, ahora, libres, onCambio }: Props) => {
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const activas = Object.entries(pruebas).filter(([, p]) => p.hastaMs > ahora).map(([n]) => Number(n))

  // Al salir del modo prueba (el panel se desmonta) o de la pagina, se
  // apagan las que queden. Al cerrar la pestana un fetch normal se corta:
  // va con keepalive para que salga igual.
  const activasRef = useRef(activas)
  useEffect(() => { activasRef.current = activas })
  useEffect(() => {
    const apagar = () => {
      for (const tunel of activasRef.current) {
        fetch(getApiUrl('/api/balizas/prueba'), {
          method: 'POST',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tunel, color: 'QUITAR' }),
        }).catch(() => undefined)
      }
      activasRef.current = []
    }
    window.addEventListener('pagehide', apagar)
    return () => {
      window.removeEventListener('pagehide', apagar)
      apagar()
    }
  }, [])

  const apagarTodas = async () => {
    setOcupado(true)
    setError(null)
    try {
      await Promise.all(activas.map(tunel => probarLuces({ tunel, color: 'QUITAR', parpadea: false, minutos: 1 })))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo apagar')
    } finally {
      setOcupado(false)
      onCambio()
    }
  }

  return (
    <div className="hmi-material rounded-xl px-3 sm:px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <span aria-hidden="true" className="flex flex-col gap-0.5 shrink-0">
          {['#ef4444', '#eab308', '#22c55e'].map(c => <span key={c} className="w-2 h-2 rounded-full" style={{ backgroundColor: c }} />)}
        </span>
        <span className="text-[13px] text-white/80 leading-snug">
          {libres ? (
            <>
              <span className="font-semibold text-white">Toca una luz de la torre</span> para prenderla; se apaga sola a los {MINUTOS_PRUEBA} min o al tocarla otra vez.
              {' '}Solo en túneles sin proceso.
            </>
          ) : (
            <span className="font-semibold text-white">Todos los túneles tienen proceso: no hay torres libres para probar.</span>
          )}
          {error && <span className="block text-[12px] text-[#fca5a5]">{error}</span>}
        </span>
      </div>
      <button type="button" className="btn btn-secondary shrink-0" onClick={apagarTodas} disabled={ocupado || !activas.length}>
        Apagar todas{activas.length ? ` (${activas.length})` : ''}
      </button>
    </div>
  )
}
