import { clsx } from 'clsx'
import { NIVEL_BG, NIVEL_MARCA } from '../config/niveles.config'

export type VistaNivel = 'todos' | 1 | 2

interface SelectorNivelProps {
  value: VistaNivel
  onChange: (vista: VistaNivel) => void
}

const OPCIONES: ReadonlyArray<readonly [VistaNivel, string]> = [
  ['todos', 'Todos'],
  [1, 'Nivel 1'],
  [2, 'Nivel 2'],
]

// Selector de nivel para los tuneles de doble altura.
//
// Es el control segmentado de macOS: un riel apenas mas claro que el fondo
// y el segmento elegido levantado con un relleno un poco mas claro, sin
// colores. Los cuadraditos son la misma marca que llevan las tarjetas de
// cada nivel, asi que sirven de leyenda.
export const SelectorNivel = ({ value, onChange }: SelectorNivelProps) => (
  <div
    role="radiogroup"
    aria-label="Nivel visible"
    className="inline-flex items-center p-[2px] rounded-[9px] bg-white/[0.08] border border-white/[0.06] select-none"
  >
    {OPCIONES.map(([valor, texto]) => (
      <button
        key={texto}
        type="button"
        role="radio"
        aria-checked={value === valor}
        onClick={() => onChange(valor)}
        className={clsx(
          'inline-flex items-center gap-1.5 h-7 px-3 rounded-[7px] text-[13px] font-medium transition-colors duration-150',
          value === valor
            ? 'bg-white/[0.18] text-white shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
            : 'text-white/65 hover:text-white'
        )}
      >
        {valor !== 'todos' && (
          <span
            className="w-2 h-2 rounded-[2px] border border-white/30"
            style={{ backgroundColor: NIVEL_BG[valor], boxShadow: NIVEL_MARCA[valor] }}
          />
        )}
        {texto}
      </button>
    ))}
  </div>
)
