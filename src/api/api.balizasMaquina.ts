import { getApiUrl } from './api.config'

/**
 * Lo que calcula la maquina de estados de las balizas en Node-RED
 * (pestana MAQUINA DE BALIZAS de Ica): GET /api/balizas/maquina.
 * Codigo en friomamut-vanguard/Data/NodeRed/balizas_maquina.js.
 */
export type EstadoBaliza =
  | 'DISPONIBLE'
  | 'ESPERANDO_ARRANQUE'
  | 'VERDE'
  | 'VERDE_PARPADEANTE'
  | 'INVIRTIENDO'
  | 'NARANJA'
  | 'ROJO'

export type ColorBaliza = 'APAGADA' | 'VERDE' | 'AMARILLO' | 'ROJO'

export type TunelBaliza = {
  tunel: number
  nombre: string | null
  estado: EstadoBaliza
  desde: string | null
  proceso: string | null
  alarma: { pulpa: boolean; ambiente: boolean; sondas: string[] }
  excedido: { cambio: string | null; fin: string | null }
  detalle: null | {
    producto: string | null
    productoOrigen: string
    motor: { conocido: boolean; encendido: boolean; valor?: number; motivo?: string }
    luz: { color: ColorBaliza; parpadea: boolean }
    avisos: string[]
  }
}

export type EstadoMaquina = {
  // 'sombra': calcula pero no escribe en el PLC; 'escribiendo': manda las luces.
  modo: 'sombra' | 'escribiendo'
  // Que hace pasar de verde parpadeante a naranja: 'inversion' (Ica, PT) o
  // 'set' (Pisco MP, bajan el set). Sin el campo (Node-RED viejo), inversion.
  segundaEtapa?: 'inversion' | 'set'
  generado: string
  tuneles: TunelBaliza[]
  // Lo que se lee y se escribe en %MW600..611 (indice 0 = T01): bit0 verde,
  // bit1 amarillo, bit2 rojo.
  // Ica: %MW600..611 leido/escrito. Pisco: deseado[registro].luz (lo que su
  // salida manda a cada torre por coils).
  plc?: { leido?: number[]; escrito?: number[]; enPrueba?: number[]; error?: string | null; deseado?: Record<string, { luz: { color: ColorBaliza; parpadea: boolean }; origen?: string }> }
  // Pruebas de luces activas, por numero de tunel.
  pruebas?: Record<string, PruebaLuz>
}

export type PruebaLuz = {
  color: ColorBaliza
  valor: number
  parpadea: boolean
  desde: string
  hastaMs: number
}

export async function obtenerEstadoBalizas(): Promise<EstadoMaquina> {
  const url = getApiUrl('/api/balizas/maquina')
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) {
    throw new Error(`La API ${url} respondio HTTP ${response.status}`)
  }
  return (await response.json()) as EstadoMaquina
}

// POST /api/balizas/prueba (Data/NodeRed/balizas_prueba.js): prende un color
// en la torre de un tunel o de todos durante unos minutos. Escribe en el PLC
// AUNQUE la escritura de la maquina este apagada, y se apaga sola al vencer.
// QUITAR vence las pruebas ya.
export type PedidoPrueba = {
  tunel: number | 'todos'
  color: ColorBaliza | 'QUITAR'
  parpadea: boolean
  minutos: number
}

export async function probarLuces(pedido: PedidoPrueba): Promise<void> {
  const url = getApiUrl('/api/balizas/prueba')
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pedido),
  })
  if (!response.ok) {
    const cuerpo = await response.json().catch(() => null) as { message?: string } | null
    throw new Error(cuerpo?.message ?? `La API ${url} respondio HTTP ${response.status}`)
  }
}

// POST /api/balizas/saltar (Data/NodeRed/balizas_saltar.js): el operador
// adelanta la fase de un tunel. 'cambio_flujo' pasa de primera parte a
// listo para invertir; 'fin' pasa a fin de enfriamiento. La maquina lo toma
// en su vuelta siguiente (1 s) y avisa por Telegram con '(Manual)'.
export type Salto = 'cambio_flujo' | 'fin'

export async function saltarFase(tunel: number, a: Salto): Promise<void> {
  const url = getApiUrl('/api/balizas/saltar')
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tunel, a }),
  })
  if (!response.ok) {
    const cuerpo = await response.json().catch(() => null) as { message?: string } | null
    throw new Error(cuerpo?.message ?? `La API ${url} respondio HTTP ${response.status}`)
  }
}
