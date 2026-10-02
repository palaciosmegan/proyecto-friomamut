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

// Selector de nivel para los tuneles de doble altura: el control segmentado
// de macOS (clases hmi-segmentado / hmi-segmento en index.css). Los
// cuadraditos son la misma marca que llevan las tarjetas de cada nivel, asi
// que sirven de leyenda.
export const SelectorNivel = ({ value, onChange }: SelectorNivelProps) => (
  <div role="radiogroup" aria-label="Nivel visible" className="hmi-segmentado select-none">
    {OPCIONES.map(([valor, texto]) => (
      <button
        key={texto}
        type="button"
        role="radio"
        aria-checked={value === valor}
        onClick={() => onChange(valor)}
        className="hmi-segmento"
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
