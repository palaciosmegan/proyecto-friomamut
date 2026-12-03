import { memo } from "react"
import { Toggle } from "./Toggle"
import type { Sensor } from "../types/sensor.types"
import { NumberInput } from "./NumberInput"
import type { PendingChange } from "../types/ui-types"
import { claveBateria, type Bateria, type BateriaMap } from "../api/api.bateria"

interface SensorTableProps {
  sensores: Sensor[]
  pendingChanges: Record<string, PendingChange>
  baterias?: BateriaMap
  onOffsetChange?: (codigoLectura: string, value: number) => void
  onVisibilidadChange?: (codigoLectura: string) => void
  autoCalibrated?: Set<string>
  onAutocalibrar?: (codigoLectura: string, valor: number) => void
  unidad: string
}

const orientationParsed = { INT: 'Interior', EXT: 'Exterior' }

// Solo el codigo: "S1", o "T08 S1" si es prestado de otro tunel (sin eso,
// la S1 de T08 y la S1 propia se verian iguales). La cara (Interior /
// Exterior) ya no se repite en cada fila: cada tabla es de una sola cara y
// se dice una vez, en el encabezado. Asi la tabla es mas angosta y las dos
// entran lado a lado.
const getDisplayName = (sensor: Sensor) => {
  const sensorName = sensor.id
  const prestado = sensor.registroAmbienteLectura !== undefined && sensor.registroAmbienteLectura !== sensor.registroAmbiente
  return (prestado ? sensor.environmentAbbreviation + ' ' : '') +
    'S' + sensorName.split('S')[1].replace(/^0+(?!$)/, '')
}

// Bateria al costado del nombre de la sonda (Pedro, 22/10/2026). La clave es
// la misma que la calibracion: el tunel de lectura del sensor (un prestado
// va con el de SU tunel) y su registro. Rojo hasta el 15 % (bateriaAlertaPct
// de la configuracion de balizas), amarillo hasta el 30 %: en un HMI el color
// se guarda para lo que pide atencion. Sin dato -> raya.
const BATERIA_ROJA = 15
const BATERIA_AMARILLA = 30

const bateriaDe = (sensor: Sensor, baterias?: BateriaMap): Bateria | undefined => {
  if (!baterias || sensor.registroSensor === undefined) return undefined
  return baterias[claveBateria(sensor.registroAmbienteLectura ?? sensor.registroAmbiente, sensor.registroSensor)]
}

const horaCorta = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const CeldaBateria = ({ bateria }: { bateria?: Bateria }) => {
  if (!bateria || bateria.pct === null) {
    return <span className="text-white/30" title="Sin dato de batería">—</span>
  }
  const pct = bateria.pct
  const color = pct <= BATERIA_ROJA ? '#ef4444' : pct <= BATERIA_AMARILLA ? '#eab308' : 'rgba(255,255,255,0.7)'
  const titulo = `Batería ${pct} % · dato de las ${horaCorta(bateria.t)}${bateria.fallas ? ` · ${bateria.fallas} lectura(s) sin dato desde entonces` : ''}`
  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums" title={titulo} style={{ color }}>
      {/* Pila: el cuerpo se llena segun el porcentaje. */}
      <span aria-hidden="true" className="relative inline-block w-5 h-2.5 rounded-[3px] border" style={{ borderColor: color }}>
        <span className="absolute left-[1px] top-[1px] bottom-[1px] rounded-[1px]" style={{ width: `calc(${Math.max(4, pct)}% - 2px)`, backgroundColor: color }} />
        <span className="absolute -right-[3px] top-1/2 -translate-y-1/2 w-[2px] h-1 rounded-r-sm" style={{ backgroundColor: color }} />
      </span>
      <span className="text-[12px] font-medium">{pct} %</span>
      {/* Senal de radio (RSSI) de la sonda, si Node-RED la lee (Ica desde 03/12/2026). */}
      {typeof bateria.senal === 'number' && (
        <span
          className="text-[11px] font-medium"
          title={`Señal ${bateria.senal} dBm · dato de las ${horaCorta(bateria.tSenal ?? null)}`}
          style={{ color: bateria.senal < -105 ? '#ef4444' : bateria.senal < -95 ? '#eab308' : 'rgba(255,255,255,0.55)' }}
        >
          · {bateria.senal} dBm
        </span>
      )}
    </span>
  )
}

export const SensorTable = memo(({ sensores, pendingChanges, baterias, onOffsetChange, onVisibilidadChange, autoCalibrated, onAutocalibrar, unidad }: SensorTableProps) => {
  const getChange = (sensor: Sensor): PendingChange =>
    pendingChanges[sensor.codigoLectura] ?? { offset: 0, visibilidad: true }

  const autocalibrar = (sensor: Sensor) => {
    if (sensor.valor == null) return
    // Autocalibrar siempre arroja el mismo valor, lee el offset guardado del endpoint, no el actualizado por numberinput
    onAutocalibrar?.(sensor.codigoLectura, sensor.valor)
  }

  // Encabezado de la primera columna: la cara, si todas las sondas de la
  // tabla son de la misma (lo normal: una tabla INT y otra EXT).
  const caras = new Set(sensores.map(s => s.orientation))
  const cabecera = caras.size === 1 ? orientationParsed[sensores[0].orientation] : 'Sonda'

  return (
    // Cada mitad del tunel en un panel con el material de las barras.
    <div className="hmi-material rounded-xl px-3 flex flex-1 min-h-0 min-w-0 h-full justify-center overflow-y-auto">
      <table className="border-collapse w-fit h-full">
        <thead>
          <tr className="border-b border-white/[0.08]">
            {['', cabecera, 'Batería', 'Corrección', 'Temperatura', 'Auto'].map(col => (
              <th key={col} className="px-2 py-2 short:py-0.5 text-center text-[11px] font-medium tracking-wider uppercase text-white/45">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <>
            {sensores.map(sensor => {
              const change = getChange(sensor)
              return (
                <tr key={sensor.id} className="border-b border-white/[0.05] last:border-b-0">
                  <td className="px-3">
                    <Toggle
                      checked={change.visibilidad}
                      onChange={() => onVisibilidadChange?.(sensor.codigoLectura)}
                    />
                  </td>
                  <td className="px-2 py-1 short:py-0.5 text-sm font-medium whitespace-nowrap text-white/80">
                    <label htmlFor={sensor.id}>
                      {getDisplayName(sensor)}
                    </label>
                  </td>
                  <td className="px-2 py-1 short:py-0.5 text-center whitespace-nowrap">
                    <CeldaBateria bateria={bateriaDe(sensor, baterias)} />
                  </td>
                  <td className="py-1 short:py-0.5 align-middle">
                    <div className="flex justify-center items-center gap-2">
                      <NumberInput
                        id={sensor.id}
                        value={change.offset}
                        step={0.01}
                        editable
                        unit={unidad}
                        onChange={val => onOffsetChange?.(sensor.codigoLectura, val)}
                      />
                    </div>
                  </td>
                  <td className="text-center py-1 short:py-0.5 px-3 text-sm font-mono text-[var(--color-text-primary)] tabular-nums">
                    {sensor.valor != null ? sensor.valor.toFixed(2) : '—'} {unidad}
                  </td>
                  <td className="py-1 short:py-0.5 text-center">
                    <button
                      type="button"
                      onClick={() => autocalibrar(sensor)}
                      className="btn btn-secondary btn-sm"
                      disabled={autoCalibrated?.has(sensor.codigoLectura)}
                    >
                      auto calibrar
                    </button>
                  </td>
                </tr>
              )
            })}
          </>
        </tbody>
      </table>
    </div>
  )
})
SensorTable.displayName = 'SensorTable'
