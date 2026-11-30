// DATOS DE DEMOSTRACION DE BALIZAS, solo con `yarn dev` y ?demo en la URL
// (http://localhost:5199/?demo#/balizas). Responde /api/config-balizas y
// /api/balizas/maquina sin Node-RED, para ver las pantallas de Balizas y
// Config. Lo que se guarda queda en memoria hasta recargar. Nunca entra en
// el build de produccion: main.tsx lo importa detras de import.meta.env.DEV.
import type { ConfigBalizas, ConfigProducto } from '../api/api.configBalizas'
import type { EstadoMaquina, PruebaLuz, TunelBaliza } from '../api/api.balizasMaquina'

const producto = (id: string, nombre: string, flujo: number, fin: number): ConfigProducto => ({
  id,
  nombre,
  cambioFlujo: { minima: { ext: 0, int: 0 }, maxima: { ext: flujo, int: flujo + 0.5 } },
  finProceso: { minima: 0, maxima: fin },
  fueraDeRango: { pulpa: -1, ambiente: null },
  esperaCambioFlujoMin: 30,
  esperaFinProcesoMin: 30,
})

// Pruebas de luces, como balizas_prueba.js: QUITAR las vence ya.
const BIT = { APAGADA: 0, VERDE: 1, AMARILLO: 2, ROJO: 4 } as const
const pruebas: Record<string, PruebaLuz> = {}

// Saltos pedidos desde el HMI: se aplican en la siguiente consulta.
const saltos: Record<number, 'cambio_flujo' | 'fin'> = {}

let config: ConfigBalizas = {
  productoPorDefecto: 'uva',
  bateriaAlertaPct: 20,
  productos: [producto('uva', 'Uva', 3, 1.5), { ...producto('granada', 'Granada', 0, 5.9), cambioFlujo: { minima: { ext: 0, int: 0 }, maxima: { ext: 0, int: 0 } } }],
}

const hace = (min: number) => new Date(Date.now() - min * 60000).toISOString()

const tunel = (n: number, estado: TunelBaliza['estado'], extra: Partial<TunelBaliza> = {}, luz: { color: 'APAGADA' | 'VERDE' | 'AMARILLO' | 'ROJO'; parpadea: boolean } = { color: 'APAGADA', parpadea: false }, producto: string | null = 'Uva', origen = 'proceso'): TunelBaliza => ({
  tunel: n,
  nombre: `TUNEL ${String(n).padStart(2, '0')}`,
  estado,
  desde: hace(15 + n * 17),
  proceso: estado === 'DISPONIBLE' ? null : `#${30 + n}`,
  alarma: { pulpa: false, ambiente: false, sondas: [] },
  excedido: { cambio: null, fin: null },
  detalle: {
    producto,
    productoOrigen: origen,
    motor: { conocido: true, encendido: estado !== 'DISPONIBLE' && estado !== 'INVIRTIENDO' && estado !== 'ROJO' },
    luz,
    avisos: [],
  },
  ...extra,
})

const aplicarSaltos = (t: TunelBaliza): TunelBaliza => {
  const a = saltos[t.tunel]
  if (!a) return t
  return a === 'fin'
    ? { ...t, estado: 'ROJO', desde: hace(0), detalle: t.detalle && { ...t.detalle, luz: { color: 'ROJO', parpadea: false } } }
    : { ...t, estado: 'VERDE_PARPADEANTE', desde: hace(0), detalle: t.detalle && { ...t.detalle, luz: { color: 'VERDE', parpadea: true } } }
}

const estado = (): EstadoMaquina => ({
  modo: 'escribiendo',
  // ?demo&mp: como Pisco MP, que baja el set en vez de invertir.
  segundaEtapa: new URLSearchParams(window.location.search).has('mp') ? 'set' : 'inversion',
  generado: new Date().toISOString(),
  tuneles: [
    tunel(1, 'VERDE', {}, { color: 'VERDE', parpadea: false }),
    tunel(2, 'VERDE_PARPADEANTE', {}, { color: 'VERDE', parpadea: true }),
    tunel(3, 'NARANJA', {}, { color: 'AMARILLO', parpadea: false }, 'Granada'),
    tunel(4, 'ROJO', { excedido: { cambio: null, fin: hace(5) } }, { color: 'ROJO', parpadea: false }),
    tunel(5, 'VERDE', { alarma: { pulpa: true, ambiente: false, sondas: ['S03', 'S07'] } }, { color: 'ROJO', parpadea: true }),
    tunel(6, 'ESPERANDO_ARRANQUE', {}, { color: 'APAGADA', parpadea: false }, 'Uva', 'por defecto (no se encontro ARANDANO BILOXI)'),
    tunel(7, 'INVIRTIENDO', {}, { color: 'VERDE', parpadea: true }),
    tunel(8, 'DISPONIBLE', {}, undefined, null),
    tunel(9, 'DISPONIBLE', {}, undefined, null),
  ].map(aplicarSaltos),
  pruebas,
  plc: {
    leido: Array.from({ length: 12 }, (_, i) => { const p = pruebas[String(i + 1)]; return p && p.hastaMs > Date.now() ? p.valor : 0 }),
    escrito: Array(12).fill(0), enPrueba: [], error: null,
  },
})

const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } })

export function activarDemoBalizas() {
  const original = window.fetch.bind(window)
  window.fetch = async (entrada, init) => {
    const url = String(entrada instanceof Request ? entrada.url : entrada)
    if (url.includes('/api/config-balizas')) {
      if (init?.method === 'POST') {
        config = JSON.parse(String(init.body)) as ConfigBalizas
        return json({ status: 'completed', config })
      }
      return json(config)
    }
    if (url.includes('/api/balizas/prueba')) {
      const b = JSON.parse(String(init?.body)) as { tunel: number | 'todos'; color: keyof typeof BIT | 'QUITAR'; parpadea: boolean; minutos: number }
      const conProceso = new Set(estado().tuneles.filter(t => t.proceso).map(t => t.tunel))
      if (b.color !== 'QUITAR' && b.tunel !== 'todos' && conProceso.has(b.tunel)) {
        return json({ status: 'rejected', message: `El tunel ${b.tunel} tiene un proceso activo: no se puede probar su torre.` }, 409)
      }
      const tuneles = (b.tunel === 'todos' ? [1, 2, 3, 4, 5, 6, 7, 8] : [b.tunel]).filter(n => b.color === 'QUITAR' || !conProceso.has(n))
      for (const n of tuneles) {
        if (b.color === 'QUITAR') { if (pruebas[n]) pruebas[n].hastaMs = 0; continue }
        pruebas[n] = { color: b.color, valor: BIT[b.color], parpadea: b.parpadea && b.color !== 'APAGADA', desde: new Date().toISOString(), hastaMs: Date.now() + b.minutos * 60000 }
      }
      return json({ status: 'completed', pruebas })
    }
    if (url.includes('/api/balizas/saltar')) {
      const { tunel, a } = JSON.parse(String(init?.body)) as { tunel: number; a: 'cambio_flujo' | 'fin' }
      saltos[tunel] = a
      return json({ status: 'accepted', tunel, a }, 202)
    }
    if (url.includes('/api/balizas/maquina')) return json(estado())
    return original(entrada, init)
  }
  console.info('[demo] Balizas con datos de demostracion (?demo)')
}
