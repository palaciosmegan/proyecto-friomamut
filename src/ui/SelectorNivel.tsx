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

// Selector de nivel para los tuneles de doble altura. Va arriba, al lado del
// estado del proceso, con la misma forma y el mismo alto que ese chip: es
// un control de la vista, no parte del dibujo. Los cuadraditos son la misma
// marca que llevan las tarjetas de cada nivel, asi que sirven de leyenda.
export const SelectorNivel = ({ value, onChange }: SelectorNivelProps) => (
  <div
    role="radiogroup"
    aria-label="Nivel visible"
    className="inline-flex items-center gap-1 p-1 rounded-full border border-white/15 bg-[var(--color-surface)] shadow-md text-sm font-bold select-none"
  >
    {OPCIONES.map(([valor, texto]) => (
      <button
        key={texto}
        type="button"
        role="radio"
        aria-checked={value === valor}
        onClick={() => onChange(valor)}
        className={clsx(
          'inline-flex items-center gap-2 px-3 py-1 rounded-full transition-colors duration-150',
          value === valor
            ? 'bg-white/90 text-[var(--color-text-inverse)]'
            : 'text-[var(--color-text-secondary)] hover:text-white'
        )}
      >
        {valor !== 'todos' && (
          <span
            className="w-2.5 h-2.5 rounded-[3px] border border-white/30"
            style={{ backgroundColor: NIVEL_BG[valor], boxShadow: NIVEL_MARCA[valor] }}
          />
        )}
        {texto}
      </button>
    ))}
  </div>
)
