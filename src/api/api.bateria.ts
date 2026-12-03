import { getApiUrl } from './api.config'

/**
 * Bateria de cada sonda Aranet: GET /api/aranet/bateria (pestana APIS HMI de
 * Node-RED). Node-RED la lee de la base Aranet una vez por minuto, por los
 * mismos getters de la temperatura, y la deja en global.vgbateria.
 * Codigo en friomamut-vanguard/Data/NodeRed/aranet_bateria_*.js.
 *
 * La clave es 'ambiente|sensor' en registros, igual que la calibracion: un
 * sensor prestado va con el registro de SU tunel. T06/T07 (pulpa por el HMI
 * .112), T11/T12 y camaras (por cable) no tienen bateria.
 */
export type Bateria = {
  etiqueta: string
  // Ultimo porcentaje bueno; null si la base nunca lo dio.
  pct: number | null
  // Hora (ISO) de ese ultimo dato bueno.
  t: string | null
  // Lecturas seguidas sin dato desde el ultimo bueno.
  fallas: number
  // Senal de radio (RSSI, dBm) y su hora, si el sitio la lee (Ica y Prosembra).
  senal?: number
  tSenal?: string
}

export type BateriaMap = Record<string, Bateria>

export async function obtenerBaterias(): Promise<BateriaMap> {
  const url = getApiUrl('/api/aranet/bateria')
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) {
    throw new Error(`La API ${url} respondio HTTP ${response.status}`)
  }
  const data = (await response.json()) as { sondas?: BateriaMap }
  return data.sondas ?? {}
}

export const claveBateria = (registroAmbiente: number, registroSensor: number) => `${registroAmbiente}|${registroSensor}`
