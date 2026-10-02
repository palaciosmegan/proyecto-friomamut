import { useCallback, useEffect, useState } from 'react'
import { obtenerAmbientes } from './api/ambientes.api'
import { obtenerSensores } from './api/sensores.api'
import { obtenerOffsets, type CalibratorOffsetMap } from './api/calibrador.api'
import type { Ambiente } from './config/ambientes.config'
import { RootDataContext } from './RootDataContext'
import type { Sensor } from './types/sensor.types'
import { obtenerBalizas, type ApiBaliza, type Semaforo } from './api/api.balizas'
import { obtenerProcesosAmbiente, type ApiProcesoAmbiente } from './api/api.procesos'
import { MOCK_AMBIENTE } from './mocks/tunelA.mock'

const conMock = (data: Ambiente[]) => (import.meta.env.DEV ? [MOCK_AMBIENTE, ...data] : data)

export function RootDataProvider({ children }: { children: React.ReactNode }) {
  const [ambientes, setAmbientes] = useState<Ambiente[]>([])
  const [activeTab, setActiveTab] = useState<number | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [sensoresMap, setSensoresMap] = useState<Record<number, Sensor[]>>({})
  const [offsetsMap, setOffsetsMap] = useState<CalibratorOffsetMap>({})
  const [balizas, setBalizas] = useState<Record<number, ApiBaliza>>({})
  const [procesosAmbiente, setProcesosAmbiente] = useState<Record<number, ApiProcesoAmbiente>>({})

  useEffect(() => {
    obtenerAmbientes()
      .catch(error => {
        if (!import.meta.env.DEV) throw error
        console.error('[API tuneles] Fallo al cargar los tuneles, se muestra solo el mock:', error)
        return []
      })
      .then(conMock)
      .then(data => {
        setAmbientes(data)
        setActiveTab(current =>
          current !== null && data.some(a => a.id === current)
            ? current
            : (data[0]?.id ?? null)
        )
      })
      .catch(error => {
        console.error('[API tuneles] Fallo al cargar los tuneles:', error)
        if (error instanceof Error && error.cause) {
          console.error('[API tuneles] Causa original:', error.cause)
        }
      })
      .finally(() => setLoaded(true))
  }, [])

  useEffect(() => {
    if (ambientes.length === 0) return
    ambientes.forEach(a => {
      obtenerSensores(a.id)
        .then(data => setSensoresMap(prev => ({ ...prev, [a.id]: data })))
        .catch(error => console.error(`[API sensores] Fallo al cargar tunel ${a.id}:`, error))
    })
  }, [ambientes])

  useEffect(() => {
    if (activeTab === null) return
    const interval = setInterval(() => {
      obtenerSensores(activeTab)
        .then(data => setSensoresMap(prev => ({ ...prev, [activeTab]: data })))
        .catch(error => console.error(`[API sensores] Fallo al polling tunel ${activeTab}:`, error))
      // Los sensores van segundo a segundo: es la pantalla que se mira
      // para decidir, y cinco segundos de atraso se notan.
    }, 1_000)
    return () => clearInterval(interval)
  }, [activeTab])

  // Los offsets se piden al arrancar y despues de cada guardado, nunca por
  // polling: el calibrador rearma sus cambios pendientes cada vez que
  // cambia este mapa, y un refresco periodico le borraria al operador lo
  // que esta tipeando.
  const refreshOffsets = useCallback(() => {
    obtenerOffsets()
      .then(setOffsetsMap)
      .catch(error => console.error('[API offsets] Fallo al cargar offsets:', error))
  }, [])

  useEffect(() => {
    refreshOffsets()
  }, [refreshOffsets])

  useEffect(() => {
    const fetchBalizas = () => {
      obtenerBalizas()
        .then(data => setBalizas(Object.fromEntries(data.map(b => [b.id, b]))))
        .catch(error => console.error('[API balizas] Fallo al cargar balizas:', error))
    }
    fetchBalizas()
    const interval = setInterval(fetchBalizas, 5_000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const fetchProcesosAmbiente = () => {
      obtenerProcesosAmbiente()
        .then(data => setProcesosAmbiente(Object.fromEntries(data.map(p => [p.tunel, p]))))
        .catch(error => console.error('[API procesos-ambiente] Fallo al cargar procesos-ambiente:', error))
    }
    fetchProcesosAmbiente()
    const interval = setInterval(fetchProcesosAmbiente, 5_000)
    return () => clearInterval(interval)
  }, [])

  const updateSensorHabilitado = useCallback((ambienteId: number, sensorId: string, habilitado: boolean) => {
    setSensoresMap(prev => ({
      ...prev,
      [ambienteId]: (prev[ambienteId] ?? []).map(s =>
        s.id === sensorId ? { ...s, habilitado } : s
      ),
    }))
  }, [])

  const updateOffset = useCallback((ambienteId: number, sensorCodigo: string, nuevoOffset: number) => {
    setOffsetsMap(prev => ({
      ...prev,
      [ambienteId]: {
        ...(prev[ambienteId] ?? {}),
        [sensorCodigo]: nuevoOffset,
      },
    }))
  }, [])

  const updateBalizas = useCallback((id: number, int: number | null, ext: number | null, status: Semaforo | null) => {
    setBalizas(prev => {
      const existing = prev[id]
      if (!existing) return prev
      return {
        ...prev,
        [id]: {
          ...existing,
          int: int ?? existing.int,
          ext: ext ?? existing.ext,
          status: status ?? existing.status,
        }
      }
    })
  }, [])

  const refreshSensores = useCallback((ambienteId: number) => {
    obtenerSensores(ambienteId)
      .then(data => setSensoresMap(prev => ({ ...prev, [ambienteId]: data })))
      .catch(error => console.error(`[API sensores] Fallo al refrescar tunel ${ambienteId}:`, error))
  }, [])

  const refreshBalizas = useCallback(() => {
    obtenerBalizas()
      .then(data => setBalizas(Object.fromEntries(data.map(b => [b.id, b]))))
      .catch(error => console.error('[API balizas] Fallo al cargar balizas:', error))
  }, [])

  return (
    <RootDataContext.Provider value={{
      ambientes,
      activeTab,
      setActiveTab,
      loaded,
      sensoresMap,
      updateSensorHabilitado,
      offsetsMap,
      updateOffset,
      refreshOffsets,
      refreshSensores,
      balizas,
      updateBalizas,
      refreshBalizas,
      procesosAmbiente,
    }}>
      {children}
    </RootDataContext.Provider>
  )
}