import { IconWarning } from './icons'

interface MessageProps {
  text?: string
}

// Mensaje de "no hay nada que mostrar". Material neutro y el ambar solo en
// el icono: antes era una pildora ambar entera, que se leia como una alarma.
export const Message = ({ text = 'Sin sensores configurados' }: MessageProps) => {
  return (
    <div className="absolute inset-x-0 top-[30vh] flex justify-center">
      <div className="hmi-material inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium text-white/80 select-none">
        <span className="text-[#ffd60a]"><IconWarning /></span>
        {text}
      </div>
    </div>
  )
}
