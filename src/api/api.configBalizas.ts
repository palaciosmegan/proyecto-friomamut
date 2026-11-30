import { getApiUrl } from './api.config'

/**
 * Configuracion de las balizas por producto: cuando se avisa el cambio de
 * flujo, cuando se da por terminado el proceso y que sensor se considera
 * fuera de rango. Es la pantalla de configuracion del HMI anterior.
 *
 * La guarda Node-RED (pestana MAQUINA DE BALIZAS, en disco en
 * vg_config_balizas.json) y la usa su maquina de estados: GET y POST
 * /api/config-balizas. Codigo en friomamut-vanguard/Data/NodeRed/balizas_config.js.
 */
export type CaraInternoExterno = { ext: number; int: number }

export type ConfigProducto = {
  id: string
  nombre: string
  // Cambio de flujo: cada cara configurada tiene que llegar a su maxima (la
  // sonda mas caliente de esa cara). Una cara en 0 / 0 no se pide.
  cambioFlujo: { minima: CaraInternoExterno; maxima: CaraInternoExterno }
  // Fin: la sonda mas caliente de todas llega a la maxima.
  finProceso: { minima: number; maxima: number }
  // Por DEBAJO de estos valores el sensor esta fuera de rango (la fruta se
  // puede congelar) y la baliza parpadea en rojo. El 0 tambien es un set
  // (desde el 02/11/2026; antes 0 = sin alarma). null = sin alarma (PT).
  fueraDeRango: { pulpa: number | null; ambiente: number | null }
  // Minutos maximos de cada espera; si se pasan, queda anotado como
  // excedido. 0 = sin control.
  esperaCambioFlujoMin: number
  esperaFinProcesoMin: number
}

export type ConfigBalizas = {
  productos: ConfigProducto[]
  // Es de la planta, no de un producto: el HMI anterior la mostraba en el
  // primer panel solo porque ahi sobraba lugar.
  bateriaAlertaPct: number
  // El producto que usa la maquina si el proceso no dice cual es o si su
  // producto de Mamut no coincide con ninguno de la lista. Se elige en la
  // pantalla (30/11/2026); Node-RED rechaza un id que no este en la lista.
  productoPorDefecto?: string
}

type ErrorApi = { field?: string; message?: string }

async function leerError(response: Response, url: string): Promise<Error> {
  const texto = await response.text()
  try {
    const cuerpo = JSON.parse(texto) as { message?: string; errors?: ErrorApi[] }
    if (Array.isArray(cuerpo.errors) && cuerpo.errors.length) {
      return new Error(cuerpo.errors.map(e => (e.field ? e.field + ': ' : '') + (e.message ?? '')).join(' | '))
    }
    if (cuerpo.message) return new Error(cuerpo.message)
  } catch {
    // no era JSON: se informa el texto tal cual
  }
  return new Error(`La API ${url} respondio HTTP ${response.status}. ${texto.slice(0, 200)}`)
}

export async function obtenerConfigBalizas(): Promise<ConfigBalizas> {
  const url = getApiUrl('/api/config-balizas')
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw await leerError(response, url)
  return (await response.json()) as ConfigBalizas
}

export async function guardarConfigBalizas(config: ConfigBalizas): Promise<void> {
  const url = getApiUrl('/api/config-balizas')
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  })
  if (!response.ok) throw await leerError(response, url)
}

/**
 * El id de un producto nuevo, sacado del nombre: minusculas, sin acentos y
 * con guiones ('Uva Red Globe' -> 'uva-red-globe'). La maquina de balizas
 * busca el producto del proceso por id o por nombre, asi que los dos tienen
 * que parecerse a lo que dice Mamut (Productos.Descripcion del lanzamiento).
 */
export function idDeNombre(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Un producto con todos los sets en cero: la maquina no usa un rango 0 / 0. */
export function productoVacio(nombre: string): ConfigProducto {
  return {
    id: idDeNombre(nombre),
    nombre: nombre.trim(),
    cambioFlujo: { minima: { ext: 0, int: 0 }, maxima: { ext: 0, int: 0 } },
    finProceso: { minima: 0, maxima: 0 },
    fueraDeRango: { pulpa: null, ambiente: null },
    esperaCambioFlujoMin: 0,
    esperaFinProcesoMin: 0,
  }
}
