import { useEffect, useState } from 'react'
import { getApiUrl } from '../api/api.config'

// Reloj de la esquina inferior izquierda, en hora de Peru.
//
// No se confia en el reloj del equipo donde se ve el HMI (un panel o una PC
// de planta pueden estar corridos). La hora sale del servidor de Node-RED:
// la cabecera Date de un HEAD liviano, corregida por la mitad del viaje. El
// NanoPi esta sincronizado (verificado el 22/10/2026 contra Google: menos
// de 1 s). Con eso se calcula cuanto esta corrido el equipo y se le suma en
// cada segundo.
//
// Peru no tiene horario de verano: es siempre UTC-5. Se resta a mano en vez
// de usar Intl con timeZone, que algunos navegadores de panel no traen.
//
// En desarrollo la API esta en otro origen y el navegador no deja leer Date
// (no es una cabecera expuesta por CORS): ahi queda la hora del equipo. Sin
// rotulo: Pedro pidio solo fecha y hora (22/10/2026).
const RESINCRONIZAR_MS = 5 * 60 * 1000
const PERU_MS = -5 * 60 * 60 * 1000

async function medirDesfase(): Promise<number | null> {
  const antes = Date.now()
  const response = await fetch(getApiUrl('api/balizas/maquina'), { method: 'HEAD', cache: 'no-store' })
  const despues = Date.now()
  const fecha = response.headers.get('Date')
  if (!fecha) return null
  const servidor = Date.parse(fecha)
  if (Number.isNaN(servidor)) return null
  // Date viene en segundos enteros: +500 ms es el punto medio del segundo.
  return servidor + 500 - (antes + despues) / 2
}

const dos = (n: number) => String(n).padStart(2, '0')

export const RelojPeru = () => {
  const [desfase, setDesfase] = useState<number | null>(null)
  const [ahora, setAhora] = useState(() => Date.now())

  useEffect(() => {
    let vivo = true
    const sincronizar = () => {
      medirDesfase()
        .then((d) => { if (vivo && d !== null) setDesfase(d) })
        .catch(() => { /* sin red: se mantiene el ultimo desfase conocido */ })
    }
    sincronizar()
    const resync = setInterval(sincronizar, RESINCRONIZAR_MS)
    const alVolver = () => { if (document.visibilityState === 'visible') sincronizar() }
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      vivo = false
      clearInterval(resync)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [])

  useEffect(() => {
    // Alineado al cambio de segundo, para que no salte de a dos.
    let intervalo: ReturnType<typeof setInterval> | undefined
    const arranque = setTimeout(() => {
      setAhora(Date.now())
      intervalo = setInterval(() => setAhora(Date.now()), 1000)
    }, 1000 - (Date.now() % 1000))
    return () => {
      clearTimeout(arranque)
      if (intervalo) clearInterval(intervalo)
    }
  }, [])

  const peru = new Date(ahora + (desfase ?? 0) + PERU_MS)
  const hora = `${dos(peru.getUTCHours())}:${dos(peru.getUTCMinutes())}:${dos(peru.getUTCSeconds())}`
  const fecha = `${dos(peru.getUTCDate())}/${dos(peru.getUTCMonth() + 1)}/${peru.getUTCFullYear()}`
  return (
    <div className="flex flex-col items-start shrink-0">
      <span className="text-[11px] font-medium tracking-wider text-white/45 leading-none mb-1 tabular-nums">{fecha}</span>
      <span className="text-[15px] font-semibold text-white/90 leading-tight tabular-nums">{hora}</span>
    </div>
  )
}
