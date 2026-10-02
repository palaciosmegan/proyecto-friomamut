import type { ReactNode } from 'react'
import { textoEstadoTunel } from '../config/estados.config'

interface BarraTunelProps {
  titulo: string
  procesoActivo: boolean
  codigoProceso: string | null
  estadoTunel?: number | null
  // El control de la derecha (el selector de nivel), si corresponde.
  accesorio?: ReactNode
}

// Barra superior de la pantalla de tuneles.
//
// Sigue la barra de herramientas de una ventana de macOS (Human Interface
// Guidelines): el titulo y su contexto al principio, los controles al final,
// un material translucido de fondo y una linea fina abajo. Sin pildoras de
// colores: en un HMI industrial el color se reserva para lo que significa
// algo (ISA-101), asi que el unico color es el punto del proceso activo.
export const BarraTunel = ({ titulo, procesoActivo, codigoProceso, estadoTunel, accesorio }: BarraTunelProps) => (
  <header className="shrink-0 mx-2 sm:mx-4 lg:mx-8 mb-3 flex flex-wrap items-center gap-x-6 gap-y-2 px-4 lg:px-5 py-2.5 rounded-xl border border-white/[0.08] bg-white/[0.04] backdrop-blur-xl">
    {/* Titulo y contexto */}
    <div className="flex flex-col min-w-0 mr-auto">
      <h1 className="text-lg lg:text-xl font-semibold tracking-tight text-white leading-tight" style={{ fontFamily: 'var(--font-body)' }}>
        {titulo}
      </h1>
      <p className="flex items-center gap-1.5 text-[13px] leading-snug text-white/55 truncate">
        <span
          aria-hidden
          className="inline-block w-2 h-2 rounded-full shrink-0"
          style={{ backgroundColor: procesoActivo ? '#30d158' : 'rgba(255,255,255,0.28)' }}
        />
        {procesoActivo ? (
          <>
            <span className="text-white/80">Proceso activo</span>
            {codigoProceso && <span className="font-mono text-xs text-white/50 truncate">{codigoProceso}</span>}
          </>
        ) : (
          'Sin proceso activo'
        )}
      </p>
    </div>

    {/* Estado del tunel, como un dato de inspector: rotulo chico y valor */}
    {estadoTunel != null && (
      <div className="flex flex-col">
        <span className="text-[11px] font-medium uppercase tracking-wider text-white/45 leading-none mb-1">Estado del túnel</span>
        <span className="text-[15px] font-semibold text-white/90 leading-tight">{textoEstadoTunel(estadoTunel)}</span>
      </div>
    )}

    {accesorio}
  </header>
)
