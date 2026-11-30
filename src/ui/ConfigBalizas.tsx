import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  guardarConfigBalizas,
  idDeNombre,
  obtenerConfigBalizas,
  productoVacio,
  type ConfigBalizas as Config,
  type ConfigProducto,
} from '../api/api.configBalizas'
import { NumberInput } from './NumberInput'
import { Toast } from './Toast'

// Configuracion de las balizas por producto, la pantalla que el HMI
// anterior tenia en el icono de ajustes. Mismo contenido, pero con el
// lenguaje del resto del HMI: un panel por producto y los grupos con el
// encabezado chico de las tablas del calibrador. Va en la pagina de
// Balizas, debajo de los semaforos.
//
// Un solo Guardar para todos los productos, y no uno por panel como antes.
//
// LOS PRODUCTOS SE AGREGAN Y QUITAN EN LA PAGINA CONFIG (#/config, sin
// entrada en el menu): ahi va gestionar=true. En Balizas los parametros se
// ven y se editan, pero no se crean ni se quitan frutas (30/11/2026), para que el
// mismo HMI sirva en Ica (uva y granada) y en Pisco (una sola fruta). La
// maquina de balizas elige el producto de cada tunel por el NOMBRE del
// producto del lanzamiento en Mamut, asi que el nombre tiene que parecerse
// a ese: 'uva' encuentra 'UVA RED GLOBE'. Si no encuentra ninguno usa el
// producto por defecto. Pasar a vincular por Id de Mamut queda para despues.

// El color solo identifica el producto, en el punto del titulo: el mismo
// cian y naranja que tenian los encabezados del HMI anterior.
const COLOR_PRODUCTO: Record<string, string> = {
  uva: '#64d2ff',
  granada: '#ff9f0a',
}

// Ancho fijo para la columna de cada stepper: asi los de todos los grupos
// quedan alineados entre si, aunque la unidad cambie (°C, min).
//
// En una pantalla angosta no entran el rotulo y dos steppers en la misma
// linea: el rotulo pasa arriba (ROTULO) y los valores van debajo, uno por
// columna.
const COLUMNAS = 'grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_9.5rem_9.5rem] items-center gap-x-3'
const ROTULO = 'col-span-2 sm:col-span-1'

const Grupo = ({ titulo, columnas, children }: { titulo: string; columnas?: [string, string]; children: ReactNode }) => (
  <div className="flex flex-col">
    <div className={`${COLUMNAS} pb-1.5 border-b border-white/[0.08]`}>
      <h4 className={`${ROTULO} text-[11px] font-medium tracking-wider uppercase text-white/45 truncate`}>{titulo}</h4>
      {columnas?.map(c => (
        <span key={c} className="text-center text-[11px] font-medium tracking-wider uppercase text-white/45">{c}</span>
      ))}
    </div>
    {children}
  </div>
)

// Una fila del grupo. Con un solo valor, el stepper va a la derecha, como
// en un formulario de ajustes de macOS; con dos, uno por columna.
const Fila = ({ rotulo, children }: { rotulo: string; children: ReactNode }) => (
  <div className={`${COLUMNAS} py-1 short:py-0.5 border-b border-white/[0.05] last:border-b-0`}>
    <span className={`${ROTULO} text-sm font-medium text-white/80 truncate`}>{rotulo}</span>
    {children}
  </div>
)

interface CampoProps {
  id: string
  value: number | null
  unit: string
  step?: number
  min?: number
  max?: number
  // Con un solo valor en la fila, el stepper ocupa la ultima columna.
  ultimaColumna?: boolean
  onChange: (value: number) => void
  // Solo fuera de rango: vacio = sin alarma.
  onVaciar?: () => void
}

const Campo = ({ ultimaColumna = false, ...props }: CampoProps) => (
  <div className={`flex items-center justify-center gap-1 ${ultimaColumna ? 'col-start-2 sm:col-start-3' : ''}`}>
    <NumberInput editable unitWidth="1.6rem" {...props} />
  </div>
)

// Una cara cuenta si tiene algo cargado y el maximo supera al minimo: la
// misma regla que rango() en balizas_maquina.js.
const caraUsable = (min: number, max: number) => !(min === 0 && max === 0) && max > min

// Sin ninguna cara configurada la maquina igual pasa por listo para invertir
// (cuando llega al fin), pero el aviso de cambio de flujo sale tarde: hay que
// configurarlo (Pedro, 30/11/2026).
const sinCambioDeFlujo = (p: ConfigProducto) =>
  !caraUsable(p.cambioFlujo.minima.ext, p.cambioFlujo.maxima.ext) &&
  !caraUsable(p.cambioFlujo.minima.int, p.cambioFlujo.maxima.int)

interface PanelProductoProps {
  producto: ConfigProducto
  porDefecto: boolean
  // Agregar, quitar y elegir el por defecto: solo en la pagina Config.
  gestionar: boolean
  // false con un solo producto: Node-RED exige al menos uno.
  sePuedeQuitar: boolean
  onChange: (id: string, cambio: (p: ConfigProducto) => ConfigProducto) => void
  onQuitar: (id: string) => void
  onPorDefecto: (id: string) => void
}

const PanelProducto = ({ producto: p, porDefecto, gestionar, sePuedeQuitar, onChange, onQuitar, onPorDefecto }: PanelProductoProps) => {
  const cambiar = (cambio: (p: ConfigProducto) => ConfigProducto) => onChange(p.id, cambio)
  const id = (campo: string) => `baliza-${p.id}-${campo}`

  return (
    <section className="hmi-material rounded-xl p-3 sm:p-5 short:p-3 flex flex-col gap-4 short:gap-2 min-w-0">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span
          aria-hidden
          className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: COLOR_PRODUCTO[p.id] ?? 'rgba(255,255,255,0.4)' }}
        />
        <h3 className="text-[15px] font-semibold text-white min-w-0">Proceso de {p.nombre.toLowerCase()}</h3>
        <div className="ml-auto flex items-center gap-2 shrink-0">
          {porDefecto ? (
            <span
              className="text-[11px] font-medium tracking-wider uppercase text-white/55"
              title="Se usa cuando el producto del proceso en Mamut no coincide con ninguno de la lista"
            >
              Por defecto
            </span>
          ) : gestionar && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onPorDefecto(p.id)}
              title="Usarlo cuando el producto del proceso en Mamut no coincide con ninguno de la lista"
            >
              Usar por defecto
            </button>
          )}
          {gestionar && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onQuitar(p.id)}
            disabled={!sePuedeQuitar}
            title={sePuedeQuitar ? `Quitar ${p.nombre}` : 'Tiene que quedar al menos un producto'}
          >
            Quitar
          </button>
          )}
        </div>
      </header>

      <Grupo titulo="Alarma de cambio de flujo" columnas={['Externos', 'Internos']}>
        <Fila rotulo="T° mínima">
          <Campo id={id('flujo-min-ext')} value={p.cambioFlujo.minima.ext} unit="°C"
            onChange={v => cambiar(x => ({ ...x, cambioFlujo: { ...x.cambioFlujo, minima: { ...x.cambioFlujo.minima, ext: v } } }))} />
          <Campo id={id('flujo-min-int')} value={p.cambioFlujo.minima.int} unit="°C"
            onChange={v => cambiar(x => ({ ...x, cambioFlujo: { ...x.cambioFlujo, minima: { ...x.cambioFlujo.minima, int: v } } }))} />
        </Fila>
        <Fila rotulo="T° máxima">
          <Campo id={id('flujo-max-ext')} value={p.cambioFlujo.maxima.ext} unit="°C"
            onChange={v => cambiar(x => ({ ...x, cambioFlujo: { ...x.cambioFlujo, maxima: { ...x.cambioFlujo.maxima, ext: v } } }))} />
          <Campo id={id('flujo-max-int')} value={p.cambioFlujo.maxima.int} unit="°C"
            onChange={v => cambiar(x => ({ ...x, cambioFlujo: { ...x.cambioFlujo, maxima: { ...x.cambioFlujo.maxima, int: v } } }))} />
        </Fila>
      </Grupo>

      <Grupo titulo="Fin de proceso">
        <Fila rotulo="T° mínima">
          <Campo ultimaColumna id={id('fin-min')} value={p.finProceso.minima} unit="°C"
            onChange={v => cambiar(x => ({ ...x, finProceso: { ...x.finProceso, minima: v } }))} />
        </Fila>
        <Fila rotulo="T° máxima">
          <Campo ultimaColumna id={id('fin-max')} value={p.finProceso.maxima} unit="°C"
            onChange={v => cambiar(x => ({ ...x, finProceso: { ...x.finProceso, maxima: v } }))} />
        </Fila>
      </Grupo>

      <Grupo titulo="Sensores fuera de rango">
        <Fila rotulo="T° de pulpa">
          <Campo ultimaColumna id={id('rango-pulpa')} value={p.fueraDeRango.pulpa} unit="°C"
            onChange={v => cambiar(x => ({ ...x, fueraDeRango: { ...x.fueraDeRango, pulpa: v } }))}
            onVaciar={() => cambiar(x => ({ ...x, fueraDeRango: { ...x.fueraDeRango, pulpa: null } }))} />
        </Fila>
        <Fila rotulo="T° de ambiente">
          <Campo ultimaColumna id={id('rango-ambiente')} value={p.fueraDeRango.ambiente} unit="°C"
            onChange={v => cambiar(x => ({ ...x, fueraDeRango: { ...x.fueraDeRango, ambiente: v } }))}
            onVaciar={() => cambiar(x => ({ ...x, fueraDeRango: { ...x.fueraDeRango, ambiente: null } }))} />
        </Fila>
      </Grupo>

      <Grupo titulo="Tiempo de espera">
        <Fila rotulo="Cambio de flujo">
          <Campo ultimaColumna id={id('espera-flujo')} value={p.esperaCambioFlujoMin} unit="min" step={1} min={0}
            onChange={v => cambiar(x => ({ ...x, esperaCambioFlujoMin: v }))} />
        </Fila>
        <Fila rotulo="Fin de proceso">
          <Campo ultimaColumna id={id('espera-fin')} value={p.esperaFinProcesoMin} unit="min" step={1} min={0}
            onChange={v => cambiar(x => ({ ...x, esperaFinProcesoMin: v }))} />
        </Fila>
      </Grupo>
    </section>
  )
}

export const ConfigBalizas = ({ gestionar = false }: { gestionar?: boolean }) => {
  const [guardada, setGuardada] = useState<Config | null>(null)
  const [borrador, setBorrador] = useState<Config | null>(null)
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string; key: number } | null>(null)

  useEffect(() => {
    obtenerConfigBalizas()
      .then(c => { setGuardada(c); setBorrador(c) })
      .catch(error => console.error('[Config balizas] Fallo al cargar la configuracion:', error))
  }, [])

  const cambiarProducto = useCallback((id: string, cambio: (p: ConfigProducto) => ConfigProducto) => {
    setBorrador(prev => prev && { ...prev, productos: prev.productos.map(p => (p.id === id ? cambio(p) : p)) })
  }, [])

  // Al quitar el producto por defecto pasa a serlo el primero que quede,
  // como hace Node-RED si recibe un por defecto que no esta en la lista.
  const quitarProducto = useCallback((id: string) => {
    setBorrador(prev => {
      if (!prev || prev.productos.length <= 1) return prev
      const productos = prev.productos.filter(p => p.id !== id)
      const productoPorDefecto = prev.productoPorDefecto === id ? productos[0].id : prev.productoPorDefecto
      return { ...prev, productos, productoPorDefecto }
    })
  }, [])

  const elegirPorDefecto = useCallback((id: string) => {
    setBorrador(prev => prev && { ...prev, productoPorDefecto: id })
  }, [])

  const [nombreNuevo, setNombreNuevo] = useState('')
  const idNuevo = idDeNombre(nombreNuevo)
  const repetido = !!borrador?.productos.some(p => p.id.toLowerCase() === idNuevo || idDeNombre(p.nombre) === idNuevo)
  const errorNuevo = !nombreNuevo.trim() ? null : !idNuevo ? 'Usar letras o números.' : repetido ? 'Ya hay un producto con ese nombre.' : null

  const agregarProducto = useCallback(() => {
    if (!nombreNuevo.trim() || errorNuevo) return
    setBorrador(prev => prev && { ...prev, productos: [...prev.productos, productoVacio(nombreNuevo)] })
    setNombreNuevo('')
  }, [errorNuevo, nombreNuevo])

  // Lo que usa la maquina si el borrador no dice nada: el primero.
  const idPorDefecto = borrador?.productoPorDefecto ?? borrador?.productos[0]?.id

  const hayCambios = borrador !== null && JSON.stringify(borrador) !== JSON.stringify(guardada)

  // Al guardar, si alguna fruta no tiene cambio de flujo se pregunta antes
  // (popup) en vez de mostrar el aviso fijo en el panel (30/11/2026).
  const [faltaCambio, setFaltaCambio] = useState<string[] | null>(null)

  const pedirGuardar = () => {
    if (!borrador) return
    const sin = borrador.productos.filter(sinCambioDeFlujo).map(p => p.nombre)
    if (sin.length) setFaltaCambio(sin)
    else guardar()
  }

  const guardar = () => {
    setFaltaCambio(null)
    if (!borrador) return
    guardarConfigBalizas(borrador)
      .then(() => {
        setGuardada(borrador)
        setAviso(prev => ({ ok: true, texto: 'Guardado. La máquina de balizas lo usa desde la próxima vuelta.', key: (prev?.key ?? 0) + 1 }))
      })
      .catch(error => {
        const texto = error instanceof Error ? error.message : 'No se pudo guardar'
        setAviso(prev => ({ ok: false, texto, key: (prev?.key ?? 0) + 1 }))
      })
  }

  const limpiarAviso = useCallback(() => setAviso(null), [])

  return (
    <section aria-labelledby="config-balizas" className="flex flex-col gap-3 short:gap-2">
      {/* Encabezado de la seccion con sus propias acciones: en la misma
          pagina estan los Guardar de cada semaforo, asi que este dice que
          guarda. */}
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col min-w-0">
          <h2 id="config-balizas" className="text-[15px] font-semibold text-white leading-tight">Configuración por producto</h2>
          <span className="text-[12px] text-white/45">Alarmas, fin de proceso y sensores fuera de rango</span>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setBorrador(guardada)} disabled={!hayCambios} className="btn btn-secondary">
            Descartar cambios
          </button>
          <button type="button" onClick={pedirGuardar} disabled={!hayCambios} className="btn btn-primary">
            Guardar configuración
          </button>
        </div>
      </header>

      {borrador && (
        <>
          {/* Un panel por fila salvo que entren dos de al menos 36rem: con
              lg:grid-cols-2 en 1024 px el rotulo quedaba en ~60 px y se
              cortaba ('T° mi...'). */}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(36rem,100%),1fr))] gap-4 short:gap-2">
            {borrador.productos.map(p => (
              <PanelProducto
                key={p.id}
                producto={p}
                porDefecto={p.id === idPorDefecto}
                gestionar={gestionar}
                sePuedeQuitar={borrador.productos.length > 1}
                onChange={cambiarProducto}
                onQuitar={quitarProducto}
                onPorDefecto={elegirPorDefecto}
              />
            ))}
          </div>

          {/* Agregar: queda en el borrador, con todos los sets en cero, hasta
              que se toque Guardar configuración. */}
          {gestionar && (
          <form
            className="hmi-material rounded-xl px-3 sm:px-5 py-3 short:px-3 short:py-2 flex flex-col gap-1.5"
            onSubmit={e => { e.preventDefault(); agregarProducto() }}
          >
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="producto-nuevo" className="text-sm font-medium text-white/80">Agregar producto</label>
              <input
                id="producto-nuevo"
                type="text"
                value={nombreNuevo}
                onChange={e => setNombreNuevo(e.target.value)}
                placeholder="Ej.: Uva, Granada, Arándano"
                maxLength={40}
                autoComplete="off"
                className="flex-1 min-w-[12rem] rounded-md bg-black/30 border border-white/[0.1] px-3 py-1.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/30"
              />
              <button type="submit" className="btn btn-secondary" disabled={!nombreNuevo.trim() || !!errorNuevo}>
                Agregar
              </button>
            </div>
            <span className={`text-[12px] ${errorNuevo ? 'text-red-400' : 'text-white/45'}`}>
              {errorNuevo ?? 'Con el mismo nombre que el producto en Mamut: así la máquina reconoce el producto de cada proceso. Los que no coinciden usan el producto por defecto.'}
            </span>
          </form>
          )}

          {/* De la planta y no de un producto: va aparte, abajo. */}
          <div className="hmi-material rounded-xl px-3 sm:px-5 py-3 short:px-3 short:py-2">
            <div className={COLUMNAS}>
              <div className={`${ROTULO} flex flex-col min-w-0`}>
                <label htmlFor="baliza-bateria" className="text-sm font-medium text-white/80 truncate">Alerta de batería de sensor inalámbrico</label>
                <span className="text-[12px] text-white/45 truncate">Se avisa cuando un sensor baja de este nivel</span>
              </div>
              <Campo ultimaColumna id="baliza-bateria" value={borrador.bateriaAlertaPct} unit="%" step={1} min={0} max={100}
                onChange={v => setBorrador(prev => prev && { ...prev, bateriaAlertaPct: v })} />
            </div>
          </div>
        </>
      )}

      {faltaCambio && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setFaltaCambio(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="falta-cambio-titulo"
            onClick={e => e.stopPropagation()}
            onKeyDown={e => { if (e.key === 'Escape') setFaltaCambio(null) }}
            className="flex flex-col gap-4 w-full max-w-sm p-5 rounded-[14px] border border-white/10 bg-[rgba(40,44,54,0.96)] shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
          >
            <h4 id="falta-cambio-titulo" className="text-[16px] font-semibold text-white">
              Falta el cambio de flujo{faltaCambio.length > 1 ? '' : ` de ${faltaCambio[0].toLowerCase()}`}
            </h4>
            <p className="text-[13px] text-white/70 leading-snug">
              {faltaCambio.length > 1 && <span className="block mb-1 text-white">{faltaCambio.join(', ')}</span>}
              Sin cambio de flujo, el aviso de invertir recién sale cuando la fruta llega al fin.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" autoFocus onClick={() => setFaltaCambio(null)} className="btn btn-secondary">Volver a configurar</button>
              <button type="button" onClick={guardar} className="btn btn-primary">Guardar igual</button>
            </div>
          </div>
        </div>
      )}

      {aviso !== null && (
        <Toast key={aviso.key} message={aviso.texto} variant={aviso.ok ? 'success' : 'error'} callback={limpiarAviso} />
      )}
    </section>
  )
}
