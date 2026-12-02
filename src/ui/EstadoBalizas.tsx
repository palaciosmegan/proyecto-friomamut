import { useCallback, useEffect, useState } from 'react'
import {
  obtenerEstadoBalizas,
  probarLuces,
  saltarFase,
  type Salto,
  type ColorBaliza,
  type EstadoBaliza,
  type EstadoMaquina,
  type PedidoPrueba,
  type PruebaLuz,
  type TunelBaliza,
} from '../api/api.balizasMaquina'
import { MINUTOS_PRUEBA, PruebaLuces } from './PruebaLuces'

// El estado de la baliza de cada tunel, como lo calcula la maquina de
// Node-RED. "Probar luces" abre la prueba aca mismo (antes llevaba al panel
// de Node-RED en otra pestana, 22/10/2026): prende un color en la torre de un
// tunel o de todos, con POST /api/balizas/prueba, que escribe en el PLC.
const NOMBRE_INVERSION: Record<EstadoBaliza, string> = {
  DISPONIBLE: 'Disponible',
  ESPERANDO_ARRANQUE: 'Esperando arranque',
  VERDE: 'Primera parte',
  VERDE_PARPADEANTE: 'Listo para invertir',
  INVIRTIENDO: 'Invirtiendo el flujo',
  NARANJA: 'Segunda parte',
  ROJO: 'Fin de enfriamiento',
}

const COLOR: Record<ColorBaliza, string> = {
  APAGADA: 'rgba(255,255,255,0.12)',
  VERDE: '#22c55e',
  AMARILLO: '#eab308',
  ROJO: '#ef4444',
}

const REFRESCO_MS = 2000

// La luz que muestra la torre segun los bits leidos del PLC.
const colorDeBits = (v: number | undefined): ColorBaliza =>
  v == null ? 'APAGADA' : v & 4 ? 'ROJO' : v & 2 ? 'AMARILLO' : v & 1 ? 'VERDE' : 'APAGADA'

const restante = (p: PruebaLuz, ahora: number) => {
  const s = Math.max(0, Math.round((p.hastaMs - ahora) / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// LA TARJETA DE CADA TUNEL (rediseno 30/11/2026). Se lee como la torre de
// planta: a la izquierda las tres luces en su orden real (rojo arriba,
// verde abajo) y a la derecha en que parte del enfriamiento va, cuanto lleva
// y que tiene que pasar. Antes era una linea de texto con el codigo del estado.
type Fase = { estados: EstadoBaliza[]; corto: string }
const FASES_INVERSION: Fase[] = [
  { estados: ['ESPERANDO_ARRANQUE'], corto: 'Inicio' },
  { estados: ['VERDE'], corto: '1.ª parte' },
  { estados: ['VERDE_PARPADEANTE'], corto: 'Invertir' },
  { estados: ['INVIRTIENDO'], corto: 'Inversión' },
  { estados: ['NARANJA'], corto: '2.ª parte' },
  { estados: ['ROJO'], corto: 'Fin' },
]

// Lo que tiene que pasar para salir del estado: lo que mira el operador.
const SIGUE_INVERSION: Record<EstadoBaliza, string> = {
  DISPONIBLE: 'Listo para un proceso nuevo',
  ESPERANDO_ARRANQUE: 'Arranca al prender el ventilador',
  VERDE: 'Espera que las sondas lleguen al cambio de flujo',
  VERDE_PARPADEANTE: 'Invertir el flujo del ventilador',
  INVIRTIENDO: 'Sigue cuando el ventilador vuelve a arrancar',
  NARANJA: 'Espera que las sondas lleguen al fin de proceso',
  ROJO: 'Sacar la fruta y cerrar el proceso',
}

const LAMPARAS: ColorBaliza[] = ['ROJO', 'AMARILLO', 'VERDE']

// Con onTocar (modo prueba) cada luz es un boton: tocarla la prende y
// tocar la que esta prendida la apaga. Mas grandes para el dedo.
const Torre = ({ luz, onTocar, ocupado = false }: { luz: { color: ColorBaliza; parpadea: boolean }; onTocar?: (c: ColorBaliza) => void; ocupado?: boolean }) => (
  <div
    aria-hidden={onTocar ? undefined : true}
    className={`shrink-0 self-start flex flex-col items-center gap-1.5 px-1.5 py-2 rounded-lg bg-black/40 border ${onTocar ? 'border-white/25' : 'border-white/[0.06]'}`}
  >
    {LAMPARAS.map(c => {
      const prendida = luz.color === c
      const estilo = {
        backgroundColor: prendida ? COLOR[c] : `${COLOR[c]}${onTocar ? '40' : '26'}`,
        boxShadow: prendida ? `0 0 12px 3px ${COLOR[c]}88` : 'none',
      }
      const clase = `rounded-full ${prendida && luz.parpadea ? 'baliza-parpadeo' : ''}`
      return onTocar ? (
        <button
          key={c}
          type="button"
          disabled={ocupado}
          onClick={() => onTocar(c)}
          aria-pressed={prendida}
          aria-label={`${prendida ? 'Apagar' : 'Prender'} ${c.toLowerCase()}`}
          className={`${clase} w-8 h-8 cursor-pointer transition-transform active:scale-90 hover:ring-2 hover:ring-white/40 disabled:cursor-wait`}
          style={estilo}
        />
      ) : (
        <span key={c} className={`${clase} w-5 h-5`} style={estilo} />
      )
    })}
  </div>
)

const duracion = (desde: string | null, ahora: number) => {
  if (!desde || !ahora) return null
  const min = Math.floor((ahora - new Date(desde).getTime()) / 60000)
  if (!Number.isFinite(min) || min < 0) return null
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`
}

const Fases = ({ estado, tx }: { estado: EstadoBaliza; tx: Textos }) => {
  const FASES = tx.fases
  const actual = FASES.findIndex(f => f.estados.includes(estado))
  return (
    // Solo los segmentos, sin rotulo debajo de cada uno: seis rotulos no
    // entraban en la tarjeta y se cortaban. El nombre de la fase ya va en
    // grande arriba; aca se ve cuanto falta. El rotulo queda en el title.
    <div className="flex items-center gap-2">
      <ol className="flex-1 grid grid-cols-6 gap-1" aria-label="Avance del enfriamiento">
        {FASES.map((f, i) => {
          const hecho = actual >= 0 && i < actual
          const enCurso = i === actual
          return (
            <li key={f.corto} title={f.corto} aria-label={f.corto} aria-current={enCurso ? 'step' : undefined}
              className={`h-1.5 rounded-full ${enCurso ? 'bg-white' : hecho ? 'bg-white/45' : 'bg-white/[0.1]'}`} />
          )
        })}
      </ol>
      {actual >= 0 && <span className="text-[11px] text-white/45 tabular-nums shrink-0">{actual + 1} de {FASES.length}</span>}
    </div>
  )
}

// SALTAR A LA FASE SIGUIENTE (Pedro, 30/11/2026). Solo un paso y nunca
// salteando: el tunel tiene que pasar por todas las fases para que salgan
// todos los avisos de Telegram. Desde primera parte se pasa a listo para
// invertir; desde segunda parte, a fin. La inversion no se adelanta: la
// marca el ventilador. Son los mismos que acepta balizas_saltar.js.
type InfoSalto = { a: Salto; texto: string; destino: string; aviso: string }
const SALTO_INVERSION: Partial<Record<EstadoBaliza, InfoSalto>> = {
  VERDE: {
    a: 'cambio_flujo',
    texto: 'Pasar a listo para invertir',
    destino: 'Listo para invertir',
    aviso: 'La torre pasa a verde parpadeante y sale el aviso de cambio de flujo por Telegram, marcado como manual.',
  },
  NARANJA: {
    a: 'fin',
    texto: 'Pasar a fin',
    destino: 'Fin de enfriamiento',
    aviso: 'La torre pasa a rojo y sale el aviso de fin de proceso por Telegram, marcado como manual.',
  },
}

// MP (segunda etapa por SET, 30/11/2026): no invierte el flujo, baja el set
// del tunel en el PLC. Verde parpadeante es "listo para cambiar el set" y no
// existe el paso de inversion. La API dice cual usa el sitio (segundaEtapa).
type Textos = { nombre: Record<EstadoBaliza, string>; sigue: Record<EstadoBaliza, string>; fases: Fase[]; salto: Partial<Record<EstadoBaliza, InfoSalto>> }

const TEXTOS: Record<'inversion' | 'set', Textos> = {
  inversion: { nombre: NOMBRE_INVERSION, sigue: SIGUE_INVERSION, fases: FASES_INVERSION, salto: SALTO_INVERSION },
  set: {
    nombre: { ...NOMBRE_INVERSION, VERDE_PARPADEANTE: 'Listo para cambiar el set' },
    sigue: {
      ...SIGUE_INVERSION,
      VERDE: 'Espera que las sondas lleguen al cambio de set',
      VERDE_PARPADEANTE: 'Bajar el set del túnel',
    },
    fases: FASES_INVERSION.filter(f => !f.estados.includes('INVIRTIENDO')).map(f =>
      f.estados.includes('VERDE_PARPADEANTE') ? { ...f, corto: 'Cambio de set' } : f),
    salto: {
      ...SALTO_INVERSION,
      VERDE: {
        a: 'cambio_flujo',
        texto: 'Pasar a listo para cambiar el set',
        destino: 'Listo para cambiar el set',
        aviso: 'La torre pasa a verde parpadeante y sale el aviso de cambio de setpoint por Telegram, marcado como manual.',
      },
    },
  },
}

type PedidoSalto = { tunel: number; estado: EstadoBaliza; proceso: string | null }

// Dialogo de confirmacion: dice que tunel, de que fase a cual y que aviso
// sale. No tiene vuelta atras, asi que el boton de confirmar no es el que
// queda debajo del dedo al abrir (Cancelar va a la izquierda y es el foco).
const ConfirmarSalto = ({ pedido, tx, onCancelar, onConfirmar }: { pedido: PedidoSalto; tx: Textos; onCancelar: () => void; onConfirmar: () => void }) => {
  const salto = tx.salto[pedido.estado]
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancelar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCancelar])
  if (!salto) return null
  const tunel = `T${String(pedido.tunel).padStart(2, '0')}`
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onCancelar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="salto-titulo"
        onClick={e => e.stopPropagation()}
        className="flex flex-col gap-4 w-full max-w-sm p-5 rounded-[14px] border border-white/10 bg-[rgba(40,44,54,0.96)] shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
      >
        <h4 id="salto-titulo" className="text-[16px] font-semibold text-white">
          {tunel}: {salto.texto.toLowerCase()}
        </h4>
        <div className="flex items-center gap-2 text-[13px]">
          <span className="text-white/60">{tx.nombre[pedido.estado]}</span>
          <span aria-hidden="true" className="text-white/40">→</span>
          <span className="font-semibold text-white">{salto.destino}</span>
        </div>
        <p className="text-[13px] text-white/70 leading-snug">
          {salto.aviso} No se puede deshacer.
          {pedido.proceso && <span className="block mt-1 text-white/45">Proceso {pedido.proceso}</span>}
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" autoFocus onClick={onCancelar} className="btn btn-secondary">Cancelar</button>
          <button type="button" onClick={onConfirmar} className="btn btn-primary">{salto.texto}</button>
        </div>
      </div>
    </div>
  )
}

interface TarjetaProps {
  tx: Textos
  // Pisco no lee %MW: su salida publica la luz que manda a cada torre.
  luzPlc?: { color: ColorBaliza; parpadea: boolean }
  t: TunelBaliza
  onSaltar: (pedido: PedidoSalto) => void
  onLuz: (tunel: number, color: ColorBaliza, apagar: boolean) => void
  probando: boolean
  plc?: number
  prueba?: PruebaLuz
  ahora: number
  ocupado: boolean
}

const Tarjeta = ({ tx, luzPlc, t, onSaltar, onLuz, probando, plc, prueba, ahora, ocupado }: TarjetaProps) => {
  const pruebaVigente = prueba && prueba.hastaMs > ahora ? prueba : undefined
  const libre = t.estado === 'DISPONIBLE' || !t.proceso
  // En prueba la torre muestra la luz de la prueba, que es la que esta
  // prendida en planta, y no la que calcula la maquina.
  // En modo prueba, sin prueba en este tunel, la torre dibujada muestra lo
  // que lee el PLC (lo que esta prendido de verdad), no lo que calcula la
  // maquina: si no, una torre apagada se veia verde.
  const luz: { color: ColorBaliza; parpadea: boolean } = pruebaVigente
    ? { color: pruebaVigente.color, parpadea: pruebaVigente.parpadea }
    : probando && libre
      ? luzPlc ?? { color: colorDeBits(plc), parpadea: false }
      : t.detalle?.luz ?? { color: 'APAGADA', parpadea: false }
  const motor = t.detalle?.motor
  const alarma = t.alarma.pulpa || t.alarma.ambiente
  const avisos = t.detalle?.avisos ?? []
  const lleva = duracion(t.desde, ahora)
  const sinProducto = !!t.detalle?.productoOrigen?.startsWith('por defecto (')
  const excedido = t.excedido.cambio || t.excedido.fin

  return (
    <div className={`hmi-material rounded-xl p-3 flex flex-col gap-2.5 min-w-0 ${alarma ? 'ring-1 ring-[#ef4444]/70' : ''} ${(probando ? !libre : libre) ? 'opacity-60' : ''}`}>
      <div className="flex gap-3 min-w-0">
        <Torre
          luz={luz}
          ocupado={ocupado}
          onTocar={probando && libre ? c => onLuz(t.tunel, c, pruebaVigente?.color === c) : undefined}
        />
        <div className="flex flex-col gap-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
            <span className="text-[17px] font-semibold text-white tabular-nums">T{String(t.tunel).padStart(2, '0')}</span>
            {t.detalle?.producto && !libre && (
              <span className="text-[11px] font-medium uppercase tracking-wider text-white/70 bg-white/[0.08] rounded px-1.5 py-0.5 whitespace-nowrap">
                {t.detalle.producto}
              </span>
            )}
            {lleva && !libre && <span className="ml-auto text-[12px] text-white/55 tabular-nums shrink-0">{lleva}</span>}
          </div>
          <span className="text-[15px] font-semibold text-white leading-tight">{tx.nombre[t.estado] ?? t.estado}</span>
          <span className="text-[12px] text-white/55 leading-snug">{tx.sigue[t.estado]}</span>
        </div>
      </div>

      {!libre && <Fases estado={t.estado} tx={tx} />}

      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-white/45">
        <span>{t.proceso ? `Proceso ${t.proceso}` : 'Sin proceso'}</span>
        <span>Ventilador {motor?.conocido ? (motor.encendido ? 'encendido' : 'apagado') : 'sin dato'}</span>
      </div>

      {!libre && !probando && tx.salto[t.estado] && (
        <button
          type="button"
          disabled={ocupado}
          onClick={() => onSaltar({ tunel: t.tunel, estado: t.estado, proceso: t.proceso })}
          className="btn btn-secondary btn-sm self-start"
        >
          {tx.salto[t.estado]!.texto}
        </button>
      )}

      {(alarma || sinProducto || excedido || (!libre && avisos.length > 0)) && (
        <div className="flex flex-col gap-1 border-t border-white/[0.08] pt-2">
          {alarma && (
            <span className="text-[12px] text-[#fca5a5]">
              Fuera de rango: {[t.alarma.pulpa ? t.alarma.sondas.join(', ') : '', t.alarma.ambiente ? 'ambiente' : ''].filter(Boolean).join(' · ')}
            </span>
          )}
          {excedido && (
            <span className="text-[12px] text-[#fde68a]">
              Pasó el tiempo de espera {t.excedido.cambio ? 'del cambio de flujo' : 'del fin de proceso'}
            </span>
          )}
          {/* El producto del proceso en Mamut no esta entre las frutas: la
              maquina usa la por defecto ('por defecto (no se encontro X)'). */}
          {sinProducto && t.detalle && (
            <span className="text-[12px] text-[#fde68a]" title={t.detalle.productoOrigen}>
              {t.detalle.productoOrigen.replace(/^por defecto \(no se encontro (.*)\)$/, '$1')} no está en las frutas: usa {t.detalle.producto ?? 'la por defecto'}
            </span>
          )}
          {!libre && avisos.length > 0 && (
            <span className="text-[12px] text-[#fde68a] truncate" title={avisos.join(' | ')}>{avisos[0]}</span>
          )}
        </div>
      )}

      {probando && (
        <div className="flex flex-col gap-1.5 border-t border-white/[0.08] pt-2">
          <span className={`text-[12px] tabular-nums ${pruebaVigente ? 'text-white font-medium' : 'text-white/55'}`}>
            {pruebaVigente
              ? `En prueba: ${pruebaVigente.color === 'APAGADA' ? 'apagada' : pruebaVigente.color.toLowerCase()}, se apaga en ${restante(pruebaVigente, ahora)}`
              : libre ? 'Toca una luz para probarla' : 'Con proceso: su torre no se prueba'}
          </span>
        </div>
      )}
    </div>
  )
}

// Nombre de la etapa para otras pantallas (barra superior de Tuneles).
export const nombreEtapa = (estado: EstadoBaliza, segundaEtapa?: 'inversion' | 'set') =>
  TEXTOS[segundaEtapa === 'set' ? 'set' : 'inversion'].nombre[estado] ?? estado

export const EstadoBalizas = () => {
  const [datos, setDatos] = useState<EstadoMaquina | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [probando, setProbando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [errorPrueba, setErrorPrueba] = useState<string | null>(null)

  // Hora de la ultima carga (cada 2 s): con eso se cuenta lo que le queda a
  // cada prueba sin leer el reloj durante el render.
  const [ahora, setAhora] = useState(0)

  const tx = TEXTOS[datos?.segundaEtapa === 'set' ? 'set' : 'inversion']

  const cargar = useCallback(() => obtenerEstadoBalizas()
    // La hora es la del R5 (d.generado) y no la del navegador: los tiempos
    // que manda (hastaMs de las pruebas, desde de cada fase) son de su reloj,
    // y los R5 de Prosembra van atrasados unos minutos (30/11/2026: MP 3,5
    // min). Con el reloj del navegador una prueba de 2 min ya parecia vencida.
    .then(d => { setDatos(d); setAhora(Date.parse(d.generado) || Date.now()); setError(null) })
    .catch(e => { setError(e instanceof Error ? e.message : 'Sin conexión con Node-RED') }), [])

  useEffect(() => {
    let vivo = true
    const tick = () => { if (vivo) cargar() }
    tick()
    const id = setInterval(tick, REFRESCO_MS)
    return () => { vivo = false; clearInterval(id) }
  }, [cargar])

  const [pedidoSalto, setPedidoSalto] = useState<PedidoSalto | null>(null)
  const cancelarSalto = useCallback(() => setPedidoSalto(null), [])
  const confirmarSalto = () => {
    const pedido = pedidoSalto
    const salto = pedido && tx.salto[pedido.estado]
    setPedidoSalto(null)
    if (!pedido || !salto) return
    setOcupado(true)
    setErrorPrueba(null)
    saltarFase(pedido.tunel, salto.a)
      // La maquina lo aplica en su vuelta siguiente (1 s): se recarga un
      // poco despues para que la tarjeta ya muestre la fase nueva.
      .then(() => new Promise(r => setTimeout(r, 1500)))
      .then(cargar)
      .catch(e => setErrorPrueba(e instanceof Error ? e.message : 'No se pudo cambiar la fase'))
      .finally(() => setOcupado(false))
  }

  // Tocar una luz de la torre en modo prueba: la prende MINUTOS_PRUEBA o,
  // si ya era esa, la apaga.
  const onLuz = (tunel: number, color: ColorBaliza, apagar: boolean) =>
    onProbar(tunel, apagar ? 'QUITAR' : color, MINUTOS_PRUEBA)

  const onProbar = (tunel: PedidoPrueba['tunel'], color: PedidoPrueba['color'], minutos = 1) => {
    setOcupado(true)
    setErrorPrueba(null)
    probarLuces({ tunel, color, parpadea: false, minutos })
      .then(cargar)
      .catch(e => setErrorPrueba(e instanceof Error ? e.message : 'No se pudo probar'))
      .finally(() => setOcupado(false))
  }

  // Al cerrar la prueba se quitan las que sigan prendidas: si no, la torre
  // queda con el color de prueba hasta que venza.
  // Las pruebas que queden las apaga PruebaLuces al desmontarse.
  const cerrarPrueba = () => setProbando(false)

  return (
    <section aria-labelledby="estado-balizas" className="flex flex-col gap-3 short:gap-2">
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col min-w-0">
          <h2 id="estado-balizas" className="text-[15px] font-semibold text-white leading-tight">Estado de las balizas</h2>
          <span className="text-[12px] text-white/45">
            {error
              ? error
              : datos?.modo === 'escribiendo'
                ? 'La máquina está mandando las luces de las torres'
                : 'Modo sombra: la máquina calcula, pero todavía no manda las torres'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => (probando ? cerrarPrueba() : setProbando(true))}
          className={probando ? 'btn btn-primary' : 'btn btn-secondary'}
        >
          {probando ? 'Terminar prueba' : 'Probar luces'}
        </button>
      </header>

      {probando && datos && (
        <PruebaLuces
          libres={datos.tuneles.filter(t => t.estado === 'DISPONIBLE' || !t.proceso).length}
          pruebas={datos.pruebas ?? {}}
          ahora={ahora}
          onCambio={cargar}
        />
      )}

      {errorPrueba && <span className="text-[12px] text-[#fca5a5]">{errorPrueba}</span>}

      {datos && (
        // Por ancho minimo de tarjeta y no por breakpoint: con lg:3 columnas
        // en 1024 px cada tarjeta quedaba en ~300 px y todo se apretaba.
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(19rem,100%),1fr))] gap-3 short:gap-2">
          {datos.tuneles.map(t => (
            <Tarjeta
              tx={tx}
              key={t.tunel}
              t={t}
              probando={probando}
              plc={datos.plc?.leido?.[t.tunel - 1]}
              luzPlc={datos.plc?.deseado?.[String(t.tunel)]?.luz}
              prueba={datos.pruebas?.[String(t.tunel)]}
              ahora={ahora}
              onSaltar={setPedidoSalto}
              onLuz={onLuz}
              ocupado={ocupado}
            />
          ))}
        </div>
      )}
      {pedidoSalto && <ConfirmarSalto pedido={pedidoSalto} tx={tx} onCancelar={cancelarSalto} onConfirmar={confirmarSalto} />}
    </section>
  )
}
