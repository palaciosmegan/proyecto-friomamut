import { useEffect, useState } from 'react'
import { clsx } from 'clsx'
import { obtenerResumen, type ResumenTunel } from '../api/resumen.api'

/**
 * Columna de contexto a la izquierda del tunel.
 *
 * POR QUE EXISTE
 * La pantalla mostraba las sondas y nada mas: ni el setpoint, ni la
 * humedad, ni el ICAD. El Layout de la aplicacion si los muestra, y en
 * una columna vertical a la izquierda -- que es ademas donde esta el
 * equipo en el dibujo. Esto es lo mismo.
 *
 * El refresco va segundo a segundo, igual que las sondas: es la pantalla
 * que se mira para decidir.
 */

const REFRESCO_MS = 1000

interface DatoProps {
  rotulo: string
  valor: string
  unidad?: string
  alerta?: boolean
}

const Dato = ({ rotulo, valor, unidad, alerta }: DatoProps) => (
  <div
    className={clsx(
      'flex flex-col justify-center rounded-xl border px-3 py-2',
      'bg-[rgba(10,20,40,0.72)] border-white/12 backdrop-blur-sm',
      alerta && 'bg-amber-400/12 border-amber-300/35',
    )}
  >
    <span className="text-[10px] uppercase tracking-wider text-[var(--color-text-muted)] whitespace-nowrap">
      {rotulo}
    </span>
    <span className="flex items-baseline gap-1 leading-none">
      <span
        className={clsx(
          'text-2xl font-semibold tabular-nums',
          alerta ? 'text-amber-200' : 'text-[var(--color-text-primary)]',
        )}
      >
        {valor}
      </span>
      {unidad && <span className="text-[11px] text-[var(--color-text-muted)]">{unidad}</span>}
    </span>
  </div>
)

const n1 = (v: number | null | undefined) =>
  typeof v === 'number' && isFinite(v) ? v.toFixed(1) : '--'

export const PanelTunel = ({ ambienteId }: { ambienteId: number }) => {
  const [r, setR] = useState<ResumenTunel | null>(null)

  useEffect(() => {
    let vivo = true

    const traer = () => {
      obtenerResumen(ambienteId)
        .then((data) => { if (vivo) setR(data) })
        .catch((e) => { console.error('[resumen] fallo al cargar', e) })
    }

    traer()
    const id = setInterval(traer, REFRESCO_MS)
    return () => { vivo = false; clearInterval(id) }
  }, [ambienteId])

  if (r === null) return null

  return (
    <aside className="shrink-0 flex flex-col justify-center gap-2 w-[112px] py-2">
      <Dato rotulo="Setpoint" valor={n1(r.setpoint)} unidad="°C" />
      {/*
        El 521 se llama AMBIENTE 02 en el catalogo pero en planta es el
        RETORNO. Se rotula como lo que es.
      */}
      <Dato rotulo="Retorno" valor={n1(r.ambiente)} unidad="°C" />
      <Dato rotulo="Humedad" valor={n1(r.humedad)} unidad="%" />
      <Dato rotulo="ICAD" valor={n1(r.icad)} unidad="%" />

      {/*
        El aviso de dato viejo se queda aunque el resto se haya recortado:
        si la cache se frena, los numeros siguen en pantalla como si
        fueran de ahora. Es el modo de falla que mas veces mordio a este
        sistema, asi que no se oculta -- pero solo aparece cuando pasa.
      */}
      {r.viejo && (
        <Dato
          rotulo="Sin refrescar"
          valor={r.edadSeg === null ? '--' : String(Math.round(r.edadSeg / 60))}
          unidad="min"
          alerta
        />
      )}
    </aside>
  )
}
