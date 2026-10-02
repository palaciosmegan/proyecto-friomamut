import clsx from 'clsx'

interface ToggleProps {
  checked: boolean
  onChange: () => void
}

// Interruptor de macOS: riel azul de acento cuando esta prendido, gris
// cuando no, y la perilla siempre blanca. Azul y no verde: en esta pantalla
// el verde dice "leyendo bien", y un interruptor es un control, no un estado.
export const Toggle = ({ checked, onChange }: ToggleProps) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={clsx(
        'relative w-10 h-6 rounded-full outline-none transition-colors duration-200',
        'focus-visible:ring-2 focus-visible:ring-[#0a84ff]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-abyss)]',
        checked ? 'bg-[#0a84ff]' : 'bg-white/[0.16]'
      )}
    >
      <span className={clsx(
        'absolute top-1/2 left-[2px] -translate-y-1/2 w-5 h-5 rounded-full bg-white',
        'shadow-[0_1px_3px_rgba(0,0,0,0.4)] transition-transform duration-200 ease-out',
        checked ? 'translate-x-[16px]' : 'translate-x-0'
      )}/>
    </button>
  )
}
