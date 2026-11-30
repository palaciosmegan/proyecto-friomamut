import { useState } from 'react'

interface NumberInputProps {
  id?: string
  value: number | null
  step?: number
  unit?: string
  // Deja tipear el valor ademas de usar los botones. Para la calibracion no
  // hace falta (son correcciones de decimas), pero en la configuracion de
  // balizas un 5.9 a pasos de 0.1 serian 59 toques.
  editable?: boolean
  min?: number
  max?: number
  // Ancho fijo para la unidad, para alinear steppers con unidades distintas
  // (°C, min, %) en una misma columna.
  unitWidth?: string
  onChange: (value: number) => void
  // Si esta, el campo se puede dejar vacio (value null): borrar el numero
  // llama a onVaciar. Se usa en 'fuera de rango' de Balizas: vacio = sin
  // alarma, porque el 0 es un set real.
  onVaciar?: () => void
}

// Stepper de macOS: dos botones grises translucidos y el valor en el medio.
// Antes eran botones con borde azul brillante, que competian con la accion
// principal de la pantalla.
//
// Devuelve tres elementos sueltos (fragmento) a proposito: Balizas los
// reparte en columnas de su propia grilla.
const BOTON =
  'inline-flex items-center justify-center w-8 h-8 short:w-7 short:h-7 rounded-[7px] ' +
  'bg-white/[0.08] border border-white/[0.08] text-white/85 text-lg leading-none ' +
  'hover:bg-white/[0.14] active:scale-95 transition-all select-none'

export const NumberInput = ({ id, value, step = 0.1, unit, editable = false, min, max, unitWidth, onChange, onVaciar }: NumberInputProps) => {
  const decimals = step.toString().split('.')[1]?.length ?? 0
  // Lo que se esta tipeando. null = no se esta editando y se muestra el valor.
  const [borrador, setBorrador] = useState<string | null>(null)

  const acotar = (n: number) => {
    const redondeado = parseFloat(n.toFixed(decimals))
    return Math.min(max ?? Infinity, Math.max(min ?? -Infinity, redondeado))
  }

  // Se aplica al salir del campo o con Enter. Si no es un numero, queda el
  // valor que habia. Acepta coma decimal, que es como se escribe en planta.
  const confirmar = () => {
    if (borrador === null) return
    if (onVaciar && borrador.trim() === '') { onVaciar(); setBorrador(null); return }
    const n = parseFloat(borrador.replace(',', '.'))
    if (Number.isFinite(n)) onChange(acotar(n))
    setBorrador(null)
  }

  return (
    <>
      <button
        type="button"
        aria-label="Restar"
        className={BOTON}
        onClick={() => onChange(acotar((value ?? 0) - step))}
      >
        −
      </button>
      <div className="flex items-center justify-center py-1 short:py-0">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          placeholder={onVaciar ? '—' : decimals > 0 ? `0.${'0'.repeat(decimals)}` : '0'}
          value={borrador ?? (value == null ? '' : value.toFixed(decimals))}
          onFocus={e => { setBorrador(value == null ? '' : value.toFixed(decimals)); e.currentTarget.select() }}
          onChange={e => setBorrador(e.target.value)}
          onBlur={confirmar}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
          disabled={!editable}
          className="w-11 text-center bg-transparent outline-none rounded-[5px] text-[15px] font-semibold tabular-nums text-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-white/40 focus:bg-white/[0.08]"
        />
        {unit && <span className="text-[13px] select-none text-white/50 mr-1" style={unitWidth ? { width: unitWidth } : undefined}>{unit}</span>}
      </div>
      <button
        type="button"
        aria-label="Sumar"
        className={BOTON}
        onClick={() => onChange(acotar((value ?? 0) + step))}
      >
        +
      </button>
    </>
  )
}
