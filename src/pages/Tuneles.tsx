import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { obtenerResumen } from '../api/resumen.api'
import { obtenerEstadoBalizas, type EstadoMaquina } from '../api/api.balizasMaquina'
import { nombreEtapa } from '../ui/EstadoBalizas'
import { actualizarSensorActivo } from '../api/sensores.api'
import type { Ambiente } from '../config/ambientes.config'
import { useRootData } from '../RootDataContext'
import type { Sensor } from '../types/sensor.types'
import { DataButton } from '../ui/DataButton'
import { SelectorNivel, type VistaNivel } from '../ui/SelectorNivel'
import { BarraSuperior, DatoBarra } from '../ui/BarraSuperior'
import { textoEstadoTunel } from '../config/estados.config'
import { clsx } from 'clsx'
import { Message } from '../ui/Message'
import { Nav } from '../ui/Nav'
import { Toast } from '../ui/Toast'
import { useCalibradorResponse } from '../hooks/useCalibradorResponse'
import _imagenes from '../assets/imagenes_ambientes.json'

type ImagenAmbiente = { nombre: string; variante: string; imagen: string }
const imagenes = _imagenes as ImagenAmbiente[]

// const MIN_HEIGHT_VW = '43vw'

const DEFAULT_POSICIONES: Record<number, string> = {
  1: "5/9",
  2: "6/9",
  3: "5/8",
  4: "6/8",
  5: "5/7",
  6: "6/7",
  7: "5/6",
  8: "6/6",
  9: "5/5",
  10: "6/5",
  11: "5/4",
  12: "6/4",
  13: "5/3",
  14: "6/3",
  15: "5/2",
  16: "6/2",
  17: "3/9",
  18: "2/9",
  19: "3/8",
  20: "2/8",
  21: "3/7",
  22: "2/7",
  23: "3/6",
  24: "2/6",
  25: "3/5",
  26: "2/5",
  27: "3/4",
  28: "2/4",
  29: "3/3",
  30: "2/3",
  31: "3/2",
  32: "2/2",
  101: "4/10",
  102: "4/1",
  103: "2/10",
  104: "2/1",
  105: "6/1",
  106: "6/10"
};

const G_POSICIONES: Record<number, string> = {
  1: "5/2 / span 2",
  2: "6/2 / span 2",
  3: "5/4 / span 2",
  4: "6/4 / span 2",
  5: "5/6 / span 2",
  6: "6/6 / span 2",
  7: "5/8 / span 2",
  8: "6/8 / span 2",
  9: "3/2 / span 2",
  10: "2/2 / span 2",
  11: "3/4 / span 2",
  12: "2/4 / span 2",
  13: "3/6 / span 2",
  14: "2/6 / span 2",
  15: "3/8 / span 2",
  16: "2/8 / span 2",
  101: "4/9 / span 2",
  102: "4/1 / span 2",
  103: "4/4",
  104: "4/7 / span 2",
  105: "4/5 / span 2",
  106: "4/3",
};

// Pisco PT (variante 'P'): la imagen del tunel doble (G) con la grilla de
// conf_mapa_sensores de PT (Node-RED, pestana System): 8 pallets por lado y
// 4 filas de 8. Arriba el lado IZQ (EXT afuera = pares 2..16, INT adentro =
// impares 1..15), abajo el DER (INT adentro = impares 17..31, EXT afuera =
// pares 18..32), P1..P8 de izquierda a derecha, como el viewer viejo de PT.
// La G tiene 16 posiciones de a dos columnas: las sondas 17..32 de PT
// quedaban fuera de la imagen (18/11/2026).
const P_POSICIONES: Record<number, string> = (() => {
  const pos: Record<number, string> = {}
  for (let p = 1; p <= 32; p++) {
    const lado = p <= 16 ? 0 : 1
    const n = p - 16 * lado
    const col = 1 + Math.ceil(n / 2)
    const ext = n % 2 === 0
    const fila = lado === 0 ? (ext ? 2 : 3) : (ext ? 6 : 5)
    pos[p] = `${fila}/${col}`
  }
  for (const k of [101, 102, 103, 104, 105, 106]) pos[k] = G_POSICIONES[k]
  return pos
})()

// Variantes que usan la imagen de otra.
const IMAGEN_DE: Record<string, string> = { P: 'G' }

const H_POSICIONES: Record<number, string> = {
  1: "5/11",
  2: "6/11",
  3: "5/10",
  4: "6/10",
  5: "5/9",
  6: "6/9",
  7: "5/8",
  8: "6/8",
  9: "5/7",
  10: "6/7",
  11: "5/6",
  12: "6/6",
  13: "5/5",
  14: "6/5",
  15: "5/4",
  16: "6/4",
  17: "5/3",
  18: "6/3",
  19: "5/2",
  20: "6/2",
  21: "3/11",
  22: "2/11",
  23: "3/10",
  24: "2/10",
  25: "3/9",
  26: "2/9",
  27: "3/8",
  28: "2/8",
  29: "3/7",
  30: "2/7",
  31: "3/6",
  32: "2/6",
  33: "3/5",
  34: "2/5",
  35: "3/4",
  36: "2/4",
  37: "3/3",
  38: "2/3",
  39: "3/2",
  40: "2/2",
  // 100s mapeados en un flexbox
  // Las tarjetas de contexto (setpoint, retorno, humedad, ICAD) van
  // apiladas en la columna 1, que es la franja del evaporador. Las filas
  // 2, 3, 5 y 6 son las mismas que usan las sondas, asi que quedan
  // alineadas con ellas. La 4 es el separador de 10px y la 1 y la 7 son
  // los bordes del dibujo.
  101: "2/1",
  102: "3/1",
  103: "5/1",
  104: "6/1",
};

// Celdas del dibujo para SETPOINT (A07, solo si el tunel no lo trae como
// sonda) y PROM. PULPA (APP), 02/12/2026. A..F: en el recuadro izquierdo,
// entre P. VEN., RETORNO y CAUDAL. G y P: setpoint arriba y promedio abajo,
// sobre los pallets del medio sin sondas.
const CELDA_EXTRA: Record<string, Record<string, string>> = {
  A: { A07: '3 / 1', APP: '5 / 1' }, B: { A07: '3 / 1', APP: '5 / 1' }, C: { A07: '3 / 1', APP: '5 / 1' }, D: { A07: '3 / 1', APP: '5 / 1' }, E: { A07: '3 / 1', APP: '5 / 1' }, F: { A07: '3 / 1', APP: '5 / 1' },
  G: { A07: '2 / 5 / 4 / 7', APP: '5 / 5 / 7 / 7' },
  P: { A07: '2 / 5 / 4 / 7', APP: '5 / 5 / 7 / 7' },
}

// Ajustes de estilo puntuales por posición, aplicados sobre la celda
const H_AJUSTES: Record<number, React.CSSProperties> = {
  101: { justifyContent: 'flex-end' },
  106: { marginTop: '-25px' },
};

// Proporcion nativa de cada dibujo, medida sobre el archivo. Se usa para
// que el bloque se escale entero sin deformarse: sin esto la imagen se
// estira para llenar la ventana y el tunel sale achatado.
const IMAGEN_RATIO: Record<string, string> = {
  A: '1464 / 500',
  G: '800 / 500',
  P: '800 / 500',
  H: '2117 / 743',
}

const GRID_CONFIG: Record<string, { columns: string; rows: string; posiciones: Record<number, string>; ajustes?: Record<number, React.CSSProperties> }> = {
  A: { columns: '3.3fr repeat(8, 1fr) 2.7fr', rows: 'repeat(7, 1fr)', posiciones: DEFAULT_POSICIONES },
  B: { columns: '3.3fr repeat(8, 1fr) 2.7fr', rows: 'repeat(7, 1fr)', posiciones: DEFAULT_POSICIONES },
  C: { columns: '3.3fr repeat(8, 1fr) 2.7fr', rows: 'repeat(7, 1fr)', posiciones: DEFAULT_POSICIONES },
  D: { columns: '3.3fr repeat(8, 1fr) 2.7fr', rows: 'repeat(7, 1fr)', posiciones: DEFAULT_POSICIONES },
  E: { columns: '3.3fr repeat(8, 1fr) 2.7fr', rows: 'repeat(7, 1fr)', posiciones: DEFAULT_POSICIONES },
  F: { columns: '3.3fr repeat(8, 1fr) 2.7fr', rows: 'repeat(7, 1fr)', posiciones: DEFAULT_POSICIONES },
  G: { columns: '1.2fr repeat(8, 1fr) 1.35fr', rows: '1fr 1fr 1fr 2.2fr 1fr 1fr 1fr', posiciones: G_POSICIONES },
  P: { columns: '1.2fr repeat(8, minmax(0, 1fr)) 1.35fr', rows: '1fr 1fr 1fr 2.2fr 1fr 1fr 1fr', posiciones: P_POSICIONES },
  // minmax(0, ...) y no fr pelado: un fr solo no deja que la pista sea mas
  // chica que su contenido, asi que una tarjeta ancha agrandaba su columna
  // y corria todos los pallets respecto del dibujo. Con minmax(0, ...) las
  // pistas quedan atadas a la proporcion de la imagen y el contenido se
  // adapta a ellas.
  H: { columns: 'minmax(0, 1.3fr) repeat(10, minmax(0, 1fr)) minmax(0, 0.7fr)', rows: 'minmax(0, 0.45fr) repeat(2, minmax(0, 1fr)) 10px repeat(2, minmax(0, 1fr)) minmax(0, 0.4fr)', posiciones: H_POSICIONES, ajustes: H_AJUSTES },
}

// DOBLE ALTURA EN UNA SOLA VISTA ("Todos")
//
// Cada fila de sondas de la H se parte en dos y el carril pasa de 2 a 4
// filas. Asi los de un mismo nivel quedan alineados en su propia fila, en
// vez de apilarse dentro de la celda (apilados no entraban: se pisaban
// entre carriles y se salian del dibujo).
//
// El nivel 1 va en el MEDIO del carril y el nivel 2 hacia afuera, como lo
// pidio Pedro. Carril de abajo, de arriba hacia abajo:
//     INT N2 | INT N1 | EXT N1 | EXT N2
// y el de arriba en espejo:
//     EXT N2 | EXT N1 | INT N1 | INT N2
//
// Los bordes van al doble de fr que en la grilla simple (0.9 y 0.8 contra
// 0.45 y 0.4) porque cada fr ahora vale la mitad: asi los carriles ocupan
// exactamente la misma franja del dibujo que antes y cada tarjeta sigue
// sobre su pallet.
const H_FILAS_DOBLES = 'minmax(0, 0.9fr) repeat(4, minmax(0, 1fr)) 10px repeat(4, minmax(0, 1fr)) minmax(0, 0.8fr)'

// Fila de la H simple -> [fila del nivel 2, fila del nivel 1] en la doble.
const H_FILA_DOBLE: Record<number, [number, number]> = {
  2: [2, 3],   // EXT, carril de arriba
  3: [5, 4],   // INT, carril de arriba
  5: [7, 8],   // INT, carril de abajo
  6: [10, 9],  // EXT, carril de abajo
}

const getSensorSelfAlign = (variant: string, posicion: number) => {
  if (posicion > 100) return 'center'
  switch (variant) {
    case 'A':
      if ((posicion <= 16 && posicion % 2 === 0) || (posicion > 16 && posicion % 2 !== 0)) return 'end';
      else return 'start';
  
    case 'G':
      if ((posicion <= 8 && posicion % 2 === 0) || (posicion > 8 && posicion % 2 !== 0)) return 'end';
      else return 'start';

    default:
      return 'center';
  }
}

// Separación con el borde de la celda, del lado opuesto a la otra posición. Se encoge a 0 si no hay espacio.
const MARGEN_CELDA = '10px'

const getGridPos = (posicion: number, imageVariant: string): React.CSSProperties => {
  const posiciones = GRID_CONFIG[imageVariant]?.posiciones ?? DEFAULT_POSICIONES
  const area = posiciones[posicion]
  if (!area) return {}
  const slash = area.indexOf('/')
  const row = area.slice(0, slash)
  const col = area.slice(slash + 1)
  return {
    gridRow: row,
    gridColumn: col,
    justifySelf: imageVariant !== 'G' && imageVariant !== 'P' && (posicion === 103 || posicion === 106) ? 'center' : undefined,
  }
}

interface CeldaSensoresProps {
  posicion: number
  sensores: Sensor[]
  imageVariant: string
  onToggle: (id: string) => void
  // Con grillaDoble la celda es de UN nivel y va en su media fila.
  grillaDoble?: boolean
  // Tarjeta compacta (T06 / S01 y el valor al lado), con el ancho del pallet.
  compacto?: boolean
  nivel?: number
}

// Los sensores de una misma posición, juntos en la celda
const CeldaSensores = memo(({ posicion, sensores, imageVariant, onToggle, grillaDoble = false, compacto = false, nivel = 1 }: CeldaSensoresProps) => {
  const align = getSensorSelfAlign(imageVariant, posicion)
  const spacer = align !== 'center' && <div style={{ flex: `0 1 ${MARGEN_CELDA}`, minHeight: 0 }} />
  const pos = getGridPos(posicion, imageVariant)
  const filas = grillaDoble ? H_FILA_DOBLE[Number(pos.gridRow)] : undefined
  if (filas) pos.gridRow = nivel === 2 ? filas[0] : filas[1]
  return (
    <div
      className="flex flex-col gap-0.5 min-h-0"
      style={{
        ...pos,
        alignSelf: 'stretch',
        justifyContent: align === 'end' ? 'flex-end' : align === 'start' ? 'flex-start' : 'center',
        // En la grilla doble la tarjeta toma el ancho del pallet, con un
        // margen chico para que no se toque con la de al lado.
        ...(compacto ? { justifySelf: 'stretch', padding: '1px 2px', minWidth: 0 } : {}),
        ...GRID_CONFIG[imageVariant]?.ajustes?.[posicion],
      }}
    >
      {align === 'start' && spacer}
      {sensores.map(s => (
        <div key={s.id} className={compacto ? 'flex flex-1 min-h-0 min-w-0 items-center justify-center' : 'shrink-0'}>
          <SensorPin sensor={s} onToggle={onToggle} imageVariant={imageVariant} compacto={compacto} />
        </div>
      ))}
      {align === 'end' && spacer}
    </div>
  )
})
CeldaSensores.displayName = 'CeldaSensores'

function getUnidad(sensorId: string) {
  if (sensorId === 'A03' || sensorId === 'A04' || sensorId === 'A06') return 'mmca'
  if (sensorId === 'A05') return 'm³/h'
  return '°C'
}

interface SensorPinProps {
  sensor: Sensor
  onToggle: (id: string) => void
  imageVariant: string
  compacto?: boolean
  llenar?: boolean
}

const SensorPin = memo(({ sensor, onToggle, imageVariant, compacto = false, llenar = false }: SensorPinProps) => {
  const handleClick = useCallback(() => onToggle(sensor.id), [sensor.id, onToggle])
  return (
    <DataButton
      // sensorId tiene que llegar: DataButton decide con el si la tarjeta
      // se puede habilitar/deshabilitar. Sin el, cada sonda se veia como
      // "fuera de proceso" y el click no hacia nada -- ni siquiera llegaba
      // a pedirle nada al servidor.
      sensorId={sensor.sensorId}
      valor={sensor.valor}
      id={sensor.id}
      // La unidad que manda el servidor manda. getUnidad solo conoce los
      // rotulos de A03 a A06 y para todo lo demas devuelve grados: la
      // humedad y el ICAD salian en °C.
      unidad={sensor.unidad || getUnidad(sensor.id)}
      habilitado={sensor.habilitado === true}
      orientation={sensor.orientation}
      nivel={sensor.nivel}
      onToggle={handleClick}
      posicion={sensor.posicion}
      imageVariant={imageVariant}
      compacto={compacto}
      llenar={llenar}
    />
  )
})
SensorPin.displayName = 'SensorPin'

interface TunelesPanelProps {
  ambiente: Ambiente
  imageVariant: string
  vista: VistaNivel
}

const TunelesPanel = memo(({ ambiente, imageVariant, vista }: TunelesPanelProps) => {
  const { sensoresMap, updateSensorHabilitado } = useRootData()
  const sensores = useMemo(() => sensoresMap[ambiente.id] ?? [], [sensoresMap, ambiente.id])
  const { response, toastKey, wrapFunction, clearMessage } = useCalibradorResponse()

  const handleToggle = useCallback((sensorId: string) => {
    const sensor = sensores.find(s => s.id === sensorId)
    if (!sensor || sensor.registroAmbienteEstructura === undefined || sensor.registroSensor === undefined) return
    const nuevoEstado = !sensor.habilitado
    updateSensorHabilitado(ambiente.id, sensorId, nuevoEstado)
    wrapFunction(async () => {
      await actualizarSensorActivo(sensor.registroAmbienteEstructura!, sensor.registroSensor!, nuevoEstado, sensor.sensorId)
    }).catch(() => updateSensorHabilitado(ambiente.id, sensorId, !nuevoEstado))
  }, [sensores, ambiente.id, updateSensorHabilitado, wrapFunction])

  const sensoresLoaded = ambiente.id in sensoresMap
  const hayNivel2 = useMemo(() => sensores.some(s => s.nivel === 2), [sensores])

  // Doble altura: por defecto se ven los dos niveles juntos ("Todos"), en
  // la grilla doble. El selector -- arriba, junto al estado del proceso --
  // deja aislar uno, como el interruptor "Segundo nivel" del editor de
  // procesos de la aplicacion.
  const grillaDoble = hayNivel2 && vista === 'todos' && imageVariant === 'H'
  // En la H las sondas van SIEMPRE con la tarjeta compacta, haya uno o dos
  // niveles y se mire el que se mire: la misma tarjeta en todas las vistas.
  // Antes la compacta salia solo en "Todos" y en las demas aparecia la
  // grande, asi que el mismo tunel cambiaba de aspecto segun el selector.
  const tarjetaCompacta = imageVariant === 'H'

  const ambientSensorsAreColumnStyle = imageVariant === 'H'
  const sensoresPorPosicion = useMemo(() => {
    const grupos = new Map<string, { posicion: number; nivel: number; sensores: Sensor[] }>()
    for (const s of sensores) {
      const nivel = s.nivel ?? 1
      // Las tarjetas de contexto (101+) no tienen nivel: se ven siempre.
      if (hayNivel2 && vista !== 'todos' && s.posicion < 100 && nivel !== vista) continue
      // En la grilla doble cada nivel tiene su propia celda.
      const clave = `${s.posicion}|${grillaDoble ? nivel : 0}`
      const grupo = grupos.get(clave) ?? { posicion: s.posicion, nivel, sensores: [] }
      grupo.sensores.push(s)
      grupos.set(clave, grupo)
    }
    for (const g of grupos.values()) g.sensores.sort((a, b) => (b.nivel ?? 1) - (a.nivel ?? 1))
    return [...grupos]
  }, [sensores, hayNivel2, vista, grillaDoble])

  // Promedio de pulpa (pedido de Ica y Prosembra, 02/12/2026): sondas de
  // pallet (posicion < 100) habilitadas y con dato, de todos los niveles. Va
  // como una tarjeta de contexto mas (id A.., no se habilita ni deshabilita).
  const promedio = useMemo((): Sensor | null => {
    const vals = sensores.filter(s => s.posicion < 100 && s.habilitado && typeof s.valor === 'number' && Number.isFinite(s.valor)).map(s => s.valor as number)
    if (!vals.length) return null
    return { id: 'APP', codigoLectura: 'APP', registroAmbiente: ambiente.id, environmentAbbreviation: '', orientation: 'EXT',
      posicion: 109, habilitado: true, active: true, unidad: '°C', valor: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 }
  }, [sensores, ambiente.id])

  // Setpoint (02/12/2026): Ica lo manda como sensor A07; Prosembra no, pero su
  // /resumen lo trae (TxxN_SET del PLC). Si falta el A07 se pide el resumen.
  const tieneSetpoint = sensores.some(s => s.id === 'A07')
  const [setpointResumen, setSetpointResumen] = useState<number | null>(null)
  useEffect(() => {
    if (tieneSetpoint) return
    let vivo = true
    const cargar = () => obtenerResumen(ambiente.id).then(r => { if (vivo) setSetpointResumen(r.setpoint) }).catch(() => { if (vivo) setSetpointResumen(null) })
    cargar()
    const id = setInterval(cargar, 10000)
    return () => { vivo = false; clearInterval(id) }
  }, [ambiente.id, tieneSetpoint])
  const setpoint = useMemo((): Sensor | null => (tieneSetpoint || setpointResumen === null ? null : {
    id: 'A07', codigoLectura: 'A07', registroAmbiente: ambiente.id, environmentAbbreviation: '', orientation: 'EXT',
    posicion: 107, habilitado: true, active: true, unidad: '°C', valor: setpointResumen }), [tieneSetpoint, setpointResumen, ambiente.id])
  const extras = [setpoint, promedio].filter((s): s is Sensor => s !== null)

  const aire = sensoresPorPosicion.filter(([, g]) => g.posicion > 100 && g.posicion < 110)
  const equipo = sensoresPorPosicion.filter(([, g]) => g.posicion > 110 && g.posicion < 120)
  // H: el promedio va en la franja del evaporador, en la columna mas corta.
  if (ambientSensorsAreColumnStyle) {
    for (const s of extras) {
      const celda: (typeof aire)[number] = [s.id, { posicion: s.posicion, nivel: 1, sensores: [s] }]
      if (equipo.length > 0 && equipo.length < aire.length) equipo.push(celda); else aire.push(celda)
    }
  }
  const franjaDoble = aire.length > 0 && equipo.length > 0

  // Rotulos INT/EXT a la derecha del dibujo. En la grilla doble cada uno
  // abarca las dos medias filas (nivel 2 y nivel 1) de su cara.
  const intExtLabel = (variant: string, row: number) => {
    const fila = grillaDoble && H_FILA_DOBLE[row] ? `${Math.min(...H_FILA_DOBLE[row])} / span 2` : row
    const style = variant === 'H' ? { gridRow: fila, gridColumn: 12, alignSelf: 'center', justifySelf: 'start' } : { gridRow: fila, gridColumn: 10, alignSelf: 'center', justifySelf: 'start', marginLeft: '0.35rem' }
    return style
  }

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center">
      {response !== null && (
        <Toast key={toastKey} message={response.message} variant={response.ok ? 'success' : 'error'} callback={clearMessage} />
      )}
      {/*
        La proporcion del dibujo se respeta con aspect-ratio en vez de
        estirarlo. Antes el contenedor era w-full h-full y la imagen
        object-fill, asi que en cualquier ventana con otra relacion de
        aspecto el tunel salia achatado o estirado -- la H mide 2117x743,
        casi tres veces mas ancha que alta, y la ventana rara vez lo es.

        Con aspect-ratio y max-w/max-h el bloque se achica hasta entrar
        entero, sin deformarse, y queda centrado. La grilla de sondas
        sigue encima del dibujo porque comparte el mismo contenedor: al
        escalarse los dos juntos, cada sonda se queda sobre su pallet.
      */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center">
      <div
        className="grid max-w-full max-h-full place-items-center items-stretch"
        style={{
          aspectRatio: IMAGEN_RATIO[imageVariant] ?? '2117 / 743',
          width: '100%',
          gridTemplateRows: grillaDoble ? H_FILAS_DOBLES : GRID_CONFIG[imageVariant]?.rows,
          gridTemplateColumns: GRID_CONFIG[imageVariant]?.columns,
        }}
      >
        {!ambientSensorsAreColumnStyle && extras.filter(s => CELDA_EXTRA[imageVariant]?.[s.id]).map(s => (
          // Dentro del plano, en un lugar libre del dibujo (la H los lleva en la franja del evaporador).
          <div key={s.id} className="z-10 self-center justify-self-center" style={{ gridArea: CELDA_EXTRA[imageVariant][s.id] }}>
            <SensorPin sensor={s} onToggle={handleToggle} imageVariant={imageVariant} />
          </div>
        ))}
        <img
          src={imagenes.find((imagen) => imagen.variante === (IMAGEN_DE[imageVariant] ?? imageVariant))?.imagen}
          alt={imagenes.find((imagen) => imagen.variante === (IMAGEN_DE[imageVariant] ?? imageVariant))?.nombre}
          decoding='async'
          className='rotate-180 w-full h-full object-fill -z-1'
          style={{ gridRow: '1 / -1', gridColumn: '1 / -1' }}
        />

        {sensoresLoaded && sensores.length === 0 ? (
          <div className="place-self-center" style={{ gridRow: '1 / -1', gridColumn: '1 / -1' }}>
            <Message />
          </div>
        ) : (
          <>
            {sensoresPorPosicion.filter(([, g]) => !ambientSensorsAreColumnStyle || g.posicion < 100).map(([clave, g]) => (
              <CeldaSensores
                key={clave}
                posicion={g.posicion}
                sensores={g.sensores}
                imageVariant={imageVariant}
                onToggle={handleToggle}
                grillaDoble={grillaDoble}
                compacto={tarjetaCompacta}
                nivel={g.nivel}
              />
            ))}
            {ambientSensorsAreColumnStyle && (
              // Franja del evaporador: datos del aire a la izquierda
              // (101..109: ambiente, retorno, setpoint, humedad) y del equipo
              // a la derecha (111..119: presiones, caudal, ICAD). Si un tunel
              // solo tiene uno de los dos grupos, va una sola columna como
              // antes. El estado del tunel (120) no va aca: va arriba.
              <div
                className={clsx('flex min-h-0 px-[3px]', franjaDoble ? 'gap-[3px]' : 'justify-center')}
                style={{ gridColumn: 1, gridRow: '1 / -1', alignSelf: 'stretch' }}
              >
                {[aire, equipo].filter(lista => lista.length > 0).map((lista, i) => (
                  <div key={i} className="flex flex-1 min-w-0 flex-col justify-evenly items-center min-h-0">
                    {lista.map(([clave, g]) => (
                      <div key={clave} className={franjaDoble ? 'w-full' : 'shrink-0'}>
                        <SensorPin sensor={g.sensores[0]} onToggle={handleToggle} imageVariant={imageVariant} llenar={franjaDoble} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
            {[
              { label: 'EXT', row: 2 },
              { label: 'INT', row: 3 },
              { label: 'INT', row: 5 },
              { label: 'EXT', row: 6 },
            ].map(({ label, row }, i) => (
              <div
                key={`orientation-label-${i}`}
                className="2xl:hidden short:block text-xs font-semibold text-white bg-[var(--color-deep)] border border-white/10 rounded px-1.5 py-0.5"
                style={intExtLabel(imageVariant, row)}
              >
                {label}
              </div>
            ))}
          </>
        )}
      </div>
      </div>
    </div>
  )
})
TunelesPanel.displayName = 'TunelesPanel'

export function Tuneles() {
  const { ambientes, activeTab, setActiveTab, loaded, procesosAmbiente, sensoresMap } = useRootData()
  const processActive = activeTab !== null ? procesosAmbiente[activeTab]?.tieneProceso : undefined

  // El nivel elegido se mantiene al cambiar de tunel. El selector solo
  // aparece si el tunel que se mira tiene sensores en el nivel 2.
  const [vista, setVista] = useState<VistaNivel>('todos')
  const hayNivel2 = activeTab !== null && (sensoresMap[activeTab] ?? []).some(s => s.nivel === 2)
  const estadoTunel = activeTab !== null ? (sensoresMap[activeTab] ?? []).find(s => s.id === 'A12')?.valor : undefined
  const codigoProceso = activeTab !== null ? procesosAmbiente[activeTab]?.codigoProceso ?? null : null

  // Etapa del tunel segun la maquina de balizas de Node-RED (02/12/2026). El
  // id del ambiente es el numero de tunel de la maquina. Sin maquina, nada.
  const [maquina, setMaquina] = useState<EstadoMaquina | null>(null)
  useEffect(() => {
    let vivo = true
    const cargar = () => obtenerEstadoBalizas().then(d => { if (vivo) setMaquina(d) }).catch(() => { if (vivo) setMaquina(null) })
    cargar()
    const id = setInterval(cargar, 5000)
    return () => { vivo = false; clearInterval(id) }
  }, [])
  const tunelMaquina = activeTab !== null ? maquina?.tuneles.find(x => x.tunel === activeTab) : undefined
  const etapa = tunelMaquina ? nombreEtapa(tunelMaquina.estado, maquina?.segundaEtapa) : null

  // "TUNEL 06" -> "Túnel 06": es un titulo, no un rotulo.
  const etiqueta = ambientes.find(a => a.id === activeTab)?.label ?? ''
  const titulo = etiqueta.replace(/^t[uú]nel\s*/i, 'Túnel ')

  return (
    <div className="flex flex-col h-dvh overflow-hidden">
      {/*
        El estado del proceso va ARRIBA y no dentro de la barra de abajo.
        Ahi ocupaba el lugar del primer tunel y empujaba la tira, que es
        parte de por que los ultimos no entraban. Arriba ademas se lee
        primero, que es el orden en que uno mira la pantalla.
      */}
      {activeTab !== null && (
        <BarraSuperior
          titulo={titulo}
          subtitulo={
            <>
              {/* El unico color de la barra: verde si hay proceso. */}
              <span
                aria-hidden
                className="inline-block w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: processActive ? '#30d158' : 'rgba(255,255,255,0.28)' }}
              />
              {processActive ? (
                <>
                  <span className="text-white/80 shrink-0">Proceso activo</span>
                  {codigoProceso && <span className="font-mono text-xs text-white/50 truncate">{codigoProceso}</span>}
                </>
              ) : (
                'Sin proceso activo'
              )}
            </>
          }
          centro={hayNivel2 && <SelectorNivel value={vista} onChange={setVista} />}
          derecha={
            <>
              {/* Un solo bloque (02/12/2026): la etapa del proceso (maquina de balizas)
                  manda; el estado del equipo (registro 51 del PLC) va debajo, chico,
                  para que no compitan dos "estados" en la barra. */}
              {(etapa || estadoTunel != null) && (
                <DatoBarra
                  rotulo={etapa ? "Etapa del proceso" : "Equipo"}
                  valor={
                    <span className="flex flex-col items-end">
                      <span>{etapa ?? textoEstadoTunel(estadoTunel as number)}</span>
                      {etapa && estadoTunel != null && (
                        <span className="text-[11px] font-medium text-white/50">Equipo: {textoEstadoTunel(estadoTunel)}</span>
                      )}
                    </span>
                  }
                />
              )}
            </>
          }
        />
      )}
      <main className="flex-1 overflow-hidden relative">
        {loaded && ambientes.length === 0 ? (
          <Message text="Sin tuneles configurados" />
        ) : (
          ambientes.map(
            (ambiente) =>
              ambiente.id === activeTab && (
                // El dibujo con el mismo margen que las franjas: asi su borde
                // izquierdo cae debajo del titulo y el derecho debajo del menu.
                <div key={ambiente.id} className="absolute inset-0 h-full hmi-margen py-4">
                  <TunelesPanel
                    ambiente={ambiente}
                    imageVariant={ambiente.imageVariant ?? "A"}
                    vista={vista}
                  />
                </div>
              ),
          )
        )}
      </main>
      <Nav
        TABS={ambientes}
        activeId={activeTab}
        onSelect={setActiveTab}
      />
    </div>
  );
}
