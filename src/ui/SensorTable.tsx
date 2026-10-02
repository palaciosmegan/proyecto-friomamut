import { memo } from "react"
import { Toggle } from "./Toggle"
import type { Sensor } from "../types/sensor.types"
import { NumberInput } from "./NumberInput"
import type { PendingChange } from "../types/ui-types"

interface SensorTableProps {
  sensores: Sensor[]
  pendingChanges: Record<string, PendingChange>
  onOffsetChange?: (codigoLectura: string, value: number) => void
  onVisibilidadChange?: (codigoLectura: string) => void
  autoCalibrated?: Set<string>
  onAutocalibrar?: (codigoLectura: string, valor: number) => void
  unidad: string
}

const orientationParsed = { INT: 'Interior', EXT: 'Exterior' }

const getDisplayName = (sensor: Sensor) => {
  const sensorName = sensor.id
  // Un sensor prestado de otro tunel lleva el tunel adelante: sin eso, la
  // S1 de T08 y la S1 propia se verian iguales en la tabla.
  const prestado = sensor.registroAmbienteLectura !== undefined && sensor.registroAmbienteLectura !== sensor.registroAmbiente
  return (prestado ? sensor.environmentAbbreviation + ' ' : '') +
    'S' + sensorName.split('S')[1].replace(/^0+(?!$)/, '') + ' - ' + orientationParsed[sensor.orientation]
}

export const SensorTable = memo(({ sensores, pendingChanges, onOffsetChange, onVisibilidadChange, autoCalibrated, onAutocalibrar, unidad }: SensorTableProps) => {
  const getChange = (sensor: Sensor): PendingChange =>
    pendingChanges[sensor.codigoLectura] ?? { offset: 0, visibilidad: true }

  const autocalibrar = (sensor: Sensor) => {
    if (sensor.valor == null) return
    // Autocalibrar siempre arroja el mismo valor, lee el offset guardado del endpoint, no el actualizado por numberinput
    onAutocalibrar?.(sensor.codigoLectura, sensor.valor)
  }

  return (
    // Cada mitad del tunel en un panel con el material de las barras.
    <div className="hmi-material rounded-xl px-3 flex flex-1 min-h-0 min-w-0 h-full justify-center overflow-y-auto">
      <table className="border-collapse w-fit h-full">
        <thead>
          <tr className="border-b border-white/[0.08]">
            {['', 'Descripción', 'Corrección', 'Temperatura', 'Auto'].map(col => (
              <th key={col} className="py-2 short:py-0.5 text-center text-[11px] font-medium tracking-wider uppercase text-white/45">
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
                  <td className="w-31 py-1 short:py-0.5 text-sm tracking-wider text-[var(--color-text-secondary)]">
                    <label htmlFor={sensor.id}>
                      {getDisplayName(sensor)}
                    </label>
                  </td>
                  <td className="py-1 short:py-0.5 align-middle">
                    <div className="flex justify-center items-center gap-2">
                      <NumberInput
                        id={sensor.id}
                        value={change.offset}
                        unit={unidad}
                        onChange={val => onOffsetChange?.(sensor.codigoLectura, val)}
                      />
                    </div>
                  </td>
                  <td className="text-center py-1 short:py-0.5 px-3 text-sm font-mono text-[var(--color-text-primary)] tabular-nums">
                    {sensor.valor != null ? sensor.valor.toFixed(1) : '—'} {unidad}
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
