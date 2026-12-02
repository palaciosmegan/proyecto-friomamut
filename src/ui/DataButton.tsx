import { memo } from 'react'
import { clsx } from 'clsx'
import type { Sensor } from '../types/sensor.types'
import { IconDot, IconPlug } from './icons'
import { NIVEL_BG, NIVEL_MARCA } from '../config/niveles.config'

type DataButtonProps = Pick<Sensor, 'id' | 'sensorId' | 'valor' | 'habilitado' | 'orientation' | 'nivel' | 'posicion'> & {
  unidad: string
  onToggle: () => void
  imageVariant: string
  // Tarjeta compacta: codigo en dos renglones (T06 / S01) y el valor al
  // lado. Es la de todas las sondas de la H, con uno o dos niveles.
  compacto?: boolean
  // Ocupa el ancho de su lugar en vez del ancho fijo. Lo usan las tarjetas
  // de contexto cuando la franja del evaporador se parte en dos columnas.
  llenar?: boolean
}

// Rotulo de las tarjetas de contexto (las que no son sondas).
const ROTULO_CONTEXTO: Record<string, string> = {
  A01: 'AMBIENTE',
  A02: 'RETORNO',
  A03: 'P. PAL DER',
  A04: 'P. VEN.',
  A05: 'CAUDAL',
  A06: 'P. PAL IZQ',
  A07: 'SETPOINT',
  A08: 'HUMEDAD',
  A09: 'ICAD',
  A10: 'ΔP VEN.',
  A11: 'ΔP PALLET',
  A12: 'ESTADO',
  // Promedio de pulpa del tunel (02/12/2026): no es un sensor, lo calcula el HMI.
  APP: 'PROM. PULPA',
}

// Version corta, para cuando la franja del evaporador va en dos columnas
// y la pantalla es chica. Son las abreviaturas del catalogo de sensores.
const ROTULO_CORTO: Record<string, string> = {
  A01: 'AMB.',
  APP: 'PROM.',
  A02: 'RET.',
  A07: 'SETP.',
  A08: 'HR',
  A05: 'CAU.',
  A04: 'P.VEN',
  A10: 'ΔP.VEN',
  A11: 'ΔP.PAL',
}

// Los valores grandes (el caudal anda por 120000 m3/h) van en miles:
// "119.7" con la unidad "mil m3/h". Seis cifras no entran en una tarjeta de
// la franja del evaporador.
const MIL = 10000
// El Layout muestra 1 decimal CORTADO, no redondeado: 12.37 -> 12.3, igual
// que lo que se manda a Mamut. La API trae 2 porque el calibrador los usa.
function cortar1(valor: number) {
  return (Math.trunc(Number((valor * 10).toFixed(6))) / 10).toFixed(1)
}
function formatear(valor: number) {
  if (Math.abs(valor) >= MIL) return cortar1(valor / 1000)
  return Number.isInteger(valor) && valor > 10 ? String(valor) : cortar1(valor)
}

function isInNormalRange(value: number | null, id: string) {
  if (value === null) return false
  if (id.substring(0, 1) === "A") return true
  else if (value < -50 || value > 50) return false
  else return true
}

export const DataButton = memo(({
  id, sensorId, valor, habilitado, orientation, nivel = 1, posicion, unidad, onToggle, imageVariant, compacto = false, llenar = false
}: DataButtonProps) => {
  const outOfRangeStyle = habilitado && !isInNormalRange(valor, id) && id.substring(0, 1) !== 'A'

  // El punto verde de "leyendo bien" va FIJO. En un HMI industrial el
  // parpadeo se reserva para lo que pide atencion (ISA-101); con todas las
  // tarjetas latiendo a la vez, una alarma de verdad no se distinguiria.
  const isInAnActiveProcess = sensorId !== undefined && sensorId !== null
  // Setpoint, retorno, humedad, ICAD: se dibujan como una sonda mas pero
  // no se habilitan ni deshabilitan.
  const esContexto = id.substring(0, 1) === 'A'

  const handleToggle = () => {
    if (!(id.substring(0, 1) === "A") && isInAnActiveProcess) {
      onToggle()
    }
  }

  if (compacto) {
    const enRango = valor !== null && isInNormalRange(valor, id)
    // "T06S01" -> "T06" arriba y "S01" abajo. Partido en dos renglones el
    // codigo entra entero en el ancho de un pallet y el valor va al lado.
    const m = id.match(/^(.*?)(S\d+)$/)
    const [tunel, sonda] = m && m[1] ? [m[1], m[2]] : ['', id]
    return (
      <button
        type="button"
        onClick={handleToggle}
        title={`${id} · ${orientation} · nivel ${nivel}`}
        style={{
          backgroundColor: habilitado ? NIVEL_BG[nivel] ?? NIVEL_BG[1] : undefined,
          borderColor: outOfRangeStyle ? '#8b1e1e' : undefined,
          boxShadow: NIVEL_MARCA[nivel],
        }}
        className={clsx(
          // Ancho de la celda, no fijo: con dos niveles la grilla es la
          // misma y cada pallet sigue midiendo 1/12 del dibujo. Con un ancho
          // fijo, en pantallas angostas la tarjeta pisaba a la del pallet de
          // al lado. Alto: el de su media fila, con tope.
          'flex flex-row items-center justify-between gap-1 rounded-md border pl-1.5 pr-1.5 py-[2px]',
          'w-full min-w-0 max-w-[7rem] h-full min-h-0 max-h-[2.75rem] overflow-hidden',
          'select-none outline-none transition-colors duration-150 active:scale-95',
          habilitado ? 'border-white/[0.10]' : 'border-white/10 bg-[#7b7b7b]',
        )}
      >
        <span className={clsx(
          'flex min-w-0 items-center gap-[3px] text-[0.5rem] md:text-[0.55rem] lg:text-[0.65rem] font-semibold leading-[1.1]',
          habilitado ? 'text-[#d7d7d7]' : 'text-[#c7c7c7]'
        )}>
          {habilitado && enRango && <IconDot className="shrink-0 text-green-400" />}
          {outOfRangeStyle && <IconDot className="shrink-0 text-[#8b1e1e]" />}
          <span className="flex flex-col min-w-0 text-left">
            {tunel && <span className="truncate">{tunel}</span>}
            <span className="truncate">{sonda}</span>
          </span>
        </span>
        {enRango && valor !== null ? (
          <span className={clsx(
            'shrink-0 text-[0.7rem] md:text-xs lg:text-sm xl:text-base font-bold tabular-nums leading-none',
            habilitado ? 'text-white' : 'text-[#c7c7c7]'
          )}>
            {cortar1(valor)}
          </span>
        ) : (
          <IconPlug className="shrink-0 text-[#c7c7c7] text-xs lg:text-sm" />
        )}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      style={{
        backgroundColor: habilitado ? NIVEL_BG[nivel] ?? NIVEL_BG[1] : undefined,
        borderColor: outOfRangeStyle ? '#8b1e1e' : undefined,
        boxShadow: NIVEL_MARCA[nivel],
      }}
      className={clsx(
        'items-center rounded-lg border lg:whitespace-nowrap',
        llenar ? 'w-full min-w-0 py-1.5 px-1' : 'sm:w-15 lg:w-20 xl:w-22 2xl:w-25',
        'flex flex-col py-2 px-2 gap-0.2',
        'select-none outline-none transition-colors duration-150',
        // Borde neutro: el color de la tarjeta lo dan el punto (leyendo
        // bien) y el borde rojo (fuera de rango), no el marco de todas.
        habilitado
          ? 'border-white/[0.10]'
          : 'border-white/10 bg-[#7b7b7b]',
        // Las tarjetas de contexto (A01..A09) llevan EL MISMO ancho que las
        // sondas. Antes tenian w-fit, asi que cada una media distinto segun
        // el largo de su rotulo y la columna izquierda quedaba despareja:
        // "ICAD" angosta, "SETPOINT" ancha. Con el ancho comun la grilla se
        // lee como una sola pieza.
        !isInAnActiveProcess && !llenar && 'w-17 sm:w-20 lg:w-24 xl:w-27 2xl:w-30 py-2.5 px-2.5 gap-1',
        esContexto ? 'cursor-default' : 'active:scale-95'
      )}
    >
      <span className={clsx('flex items-start gap-[2px]', llenar && 'min-w-0 max-w-full')}>
        {habilitado && isInNormalRange(valor, id) && (
          <IconDot className="shrink-0 text-green-400 mt-[1px]" />
        )}
        {outOfRangeStyle && (
          <IconDot className="shrink-0 text-[#8b1e1e] mt-[1px]" />
        )}
        <p className={clsx(
          llenar ? 'truncate text-[0.5rem] md:text-[0.55rem] xl:text-[0.6rem] 2xl:text-xs' : 'text-s sm:text-[0.6rem] lg:text-xs',
          'align-baseline leading-none font-semibold mb-1',
          habilitado ? 'text-[#d7d7d7]' : 'text-[#c7c7c7]'
        )}>
          {llenar && ROTULO_CORTO[id] ? (
            <>
              <span className="2xl:hidden">{ROTULO_CORTO[id]}</span>
              <span className="hidden 2xl:inline">{ROTULO_CONTEXTO[id]}</span>
            </>
          ) : ROTULO_CONTEXTO[id] ?? (
            <>
              {id}
              <span className="hidden short:hidden 2xl:inline"> · {orientation}</span>
            </>
          )}
        </p>
      </span>

      {valor !== null && (isInNormalRange(valor, id) || id.substring(0, 1) == 'A') ? (
        <div className={clsx("flex items-baseline gap-[4px]", (posicion >= 100 && imageVariant === 'H') && 'flex-col')}>
          <span className={clsx(
            llenar ? 'text-sm lg:text-base xl:text-lg' : 'text-lg lg:text-xl',
            'font-bold tabular-nums leading-none',
            habilitado ? 'text-white' : 'text-[#c7c7c7]'
          )}>
            {formatear(valor)}
          </span>
          <span className={clsx(
            'text-xxs lg:text-xs font-semibold leading-none',
            habilitado ? 'text-[#d7d7d7]' : 'text-[#c7c7c7]',
            (posicion >= 100 && imageVariant == 'H') && 'text-center w-full'
          )}>
            {Math.abs(valor) >= MIL ? `mil ${unidad}` : unidad}
          </span>
        </div>
      ) : (
        <span className="text-sm lg:text-card-large  leading-none">
          <IconPlug className="text-[#c7c7c7]" />
        </span>
      )}
    </button>
  )
})

DataButton.displayName = 'DataButton'
