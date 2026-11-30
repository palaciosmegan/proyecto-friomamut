import type { ReactNode } from 'react'

interface BarraSuperiorProps {
  titulo: ReactNode
  subtitulo?: ReactNode
  // Control central (el selector de nivel en tuneles).
  centro?: ReactNode
  // Estado o acciones, pegados al borde derecho.
  derecha?: ReactNode
}

// Barra superior de todas las pantallas del HMI.
//
// Sigue la barra de herramientas de una ventana de macOS (Human Interface
// Guidelines): pegada al borde de arriba, el titulo y su contexto al
// principio, el control principal en el centro y el estado o las acciones al
// final, con una linea fina contra el contenido. No es una tarjeta: asi el
// selector del centro es la unica pieza con contorno. Sin pildoras de
// colores, porque en un HMI industrial el color se reserva para lo que
// significa algo (ISA-101).
//
// Tres columnas (1fr auto 1fr) y no flex: asi el control del centro queda en
// el centro de verdad, sin importar lo largo del titulo o del estado.
export const BarraSuperior = ({ titulo, subtitulo, centro, derecha }: BarraSuperiorProps) => (
  <header className="hmi-franja hmi-zoom hmi-margen shrink-0 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 py-3 border-b border-white/[0.08]">
    <div className="flex flex-col min-w-0">
      <h1 className="text-lg lg:text-xl font-semibold tracking-tight text-white leading-tight truncate" style={{ fontFamily: 'var(--font-body)' }}>
        {titulo}
      </h1>
      {subtitulo && (
        <div className="flex items-center gap-1.5 text-[13px] leading-snug text-white/55 min-w-0">
          {subtitulo}
        </div>
      )}
    </div>

    <div className="justify-self-center">{centro}</div>

    <div className="justify-self-end flex items-center gap-3 min-w-0">{derecha}</div>
  </header>
)

// Dato de "inspector": rotulo chico arriba y valor abajo. Para el lado
// derecho de la barra (estado del tunel, por ejemplo).
export const DatoBarra = ({ rotulo, valor }: { rotulo: string; valor: ReactNode }) => (
  <div className="flex flex-col items-end text-right">
    <span className="text-[11px] font-medium uppercase tracking-wider text-white/45 leading-none mb-1">{rotulo}</span>
    <span className="text-[15px] font-semibold text-white/90 leading-tight">{valor}</span>
  </div>
)
