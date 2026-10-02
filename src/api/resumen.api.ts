import { getApiUrl } from './api.config'

/**
 * Contexto del tunel: setpoint, ambiente, humedad, ICAD, estado y el
 * resumen de las sondas.
 *
 * Va aparte de obtenerSensores a proposito. Ese endpoint devuelve un
 * arreglo de sensores que se valida campo por campo; meter aca el
 * setpoint y la humedad obligaria a inventarles una orientacion INT/EXT
 * y una posicion en la grilla que no tienen.
 */
export interface SondaEnFalla {
  sonda: number
  valor: number
}

export interface ResumenTunel {
  tunel: number
  nombre: string
  ambiente: number | null
  humedad: number | null
  setpoint: number | null
  icad: number | null
  estado: number | null
  sondas: {
    total: number
    conDato: number
    enFalla: SondaEnFalla[]
    sinDato: number
    minimo: number | null
    maximo: number | null
    promedio: number | null
  }
  /** Segundos desde la lectura mas vieja del tunel. */
  edadSeg: number | null
  /** true cuando el dato pasa de cinco minutos: el mismo criterio que la vista de planta. */
  viejo: boolean
}

export async function obtenerResumen(ambienteId: number): Promise<ResumenTunel> {
  const url = getApiUrl(`/api/environments/${ambienteId}/resumen`)
  const response = await fetch(url)

  if (!response.ok) {
    const body = await response.text()
    throw new Error(
      `La API ${url} respondio HTTP ${response.status} ${response.statusText}. Respuesta: ${body || '(vacia)'}`,
    )
  }

  return (await response.json()) as ResumenTunel
}
