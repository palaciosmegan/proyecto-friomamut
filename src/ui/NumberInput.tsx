interface NumberInputProps {
  id?: string
  value: number
  step?: number
  unit?: string
  onChange: (value: number) => void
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

export const NumberInput = ({ id, value, step = 0.1, unit, onChange }: NumberInputProps) => {
  const decimals = step.toString().split('.')[1]?.length ?? 0

  return (
    <>
      <button
        type="button"
        aria-label="Restar"
        className={BOTON}
        onClick={() => onChange(parseFloat((value - step).toFixed(decimals)))}
      >
        −
      </button>
      <div className="flex items-center justify-center py-1 short:py-0">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          placeholder={`0.${'0'.repeat(decimals)}`}
          value={value.toFixed(decimals)}
          onChange={() => {}}
          disabled
          className="w-11 text-center bg-transparent outline-none text-[15px] font-semibold tabular-nums text-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-white/40"
        />
        {unit && <span className="text-[13px] select-none text-white/50 mr-1">{unit}</span>}
      </div>
      <button
        type="button"
        aria-label="Sumar"
        className={BOTON}
        onClick={() => onChange(parseFloat((value + step).toFixed(decimals)))}
      >
        +
      </button>
    </>
  )
}
