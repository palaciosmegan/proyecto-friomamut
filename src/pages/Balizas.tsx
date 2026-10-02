import { useState, useCallback } from 'react'
import { useRootData } from '../RootDataContext'
import { Nav } from '../ui/Nav'
import { NumberInput } from '../ui/NumberInput'
import { actualizarBaliza } from '../api/api.balizas'
import type { Semaforo } from '../api/api.balizas'
import { useCalibradorResponse } from '../hooks/useCalibradorResponse'
import { Toast } from '../ui/Toast'
import { BarraSuperior } from '../ui/BarraSuperior'
import { Message } from '../ui/Message'

type SemaforoStatus = Semaforo | 'none'

type PendingBaliza = {
  int: number | null
  ext: number | null
  status: SemaforoStatus | null
}

const LIGHTS: { key: SemaforoStatus; color: string; shadow: string, instructivo: string }[] = [
  { key: 'rojo', color: '#ef4444', shadow: '0 0 10px 2px #ef444488', instructivo: 'Sensor INT llegó al objetivo' },
  { key: 'ambar', color: '#eab308', shadow: '0 0 10px 2px #eab30888', instructivo: 'Sensor EXT llegó al objetivo' },
  { key: 'verde', color: '#22c55e', shadow: '0 0 10px 2px #22c55e88', instructivo: 'Túnel tiene proceso activo' },
]

function Semaforo({ status, onChange }: { status: SemaforoStatus; onChange: (s: SemaforoStatus) => void }) {
  return (
    <div className="flex flex-col items-center justify-around h-full py-2 px-3 rounded-lg bg-black/40 border border-white/[0.06] gap-3">
      {LIGHTS.map(({ key, color, shadow }) => {
        const active = status === key
        return (
          <button
            key={key}
            type="button"
            className="w-6 h-6 rounded-full transition-all cursor-pointer active:scale-90"
            onClick={() => onChange(active ? 'none' : key)}
            style={{
              backgroundColor: active ? color : `${color}30`,
              boxShadow: active ? shadow : 'none',
            }}
          />
        )
      })}
    </div>
  )
}

export function Balizas() {
  const { ambientes, activeTab, setActiveTab, balizas, updateBalizas, refreshBalizas, procesosAmbiente } = useRootData()
  const [pending, setPending] = useState<Record<number, PendingBaliza>>({})
  const [instructivoOpen, setInstructivoOpen] = useState(false)

  const { response, toastKey, wrapFunction, clearMessage } = useCalibradorResponse()

  const getPending = (id: number): PendingBaliza =>
    pending[id] ?? { int: null, ext: null, status: null }

  const updatePending = useCallback((id: number, patch: Partial<PendingBaliza>) => {
    setPending(prev => ({
      ...prev,
      [id]: { ...(prev[id] ?? { int: null, ext: null, status: null }), ...patch }
    }))
  }, [])

  const handleSemaforoChange = useCallback(async (b: { id: number; int: number | null; ext: number | null }, s: SemaforoStatus) => {
    wrapFunction(async () => {
      updatePending(b.id, { status: s })
      await actualizarBaliza({ id: b.id, int: b.int, ext: b.ext, status: s === 'none' ? null : s })
      refreshBalizas()
    })
  }, [refreshBalizas, updatePending, wrapFunction])

  const handleGuardar = useCallback(async (id: number, int: number, ext: number, status: SemaforoStatus) => {
    const apiStatus = status === 'none' ? null : status

    wrapFunction(async () => {
      await actualizarBaliza({ id, int, ext, status: apiStatus })
      updateBalizas(id, int, ext, apiStatus)
      setPending(prev => { const next = { ...prev }; delete next[id]; return next })
      refreshBalizas()
    })
  }, [refreshBalizas, updateBalizas, wrapFunction])

  return (
    <>
      <div className="flex flex-col h-dvh overflow-hidden pt-4">
        <BarraSuperior
          titulo="Balizas"
          subtitulo="Semáforo y objetivo INT / EXT de cada túnel"
          derecha={
            <button type="button" onClick={() => setInstructivoOpen(o => !o)} className="btn btn-secondary">
              Instructivo
            </button>
          }
        />
        <main className="flex-1 overflow-y-auto relative">
          {Object.keys(balizas).length === 0 && <Message text="Esta planta no tiene balizas configuradas" />}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 px-2 sm:px-4 lg:px-8 pb-4">
            {Object.values(balizas).map(b => {
              const p = getPending(b.id)
              const status = (p.status ?? b.status ?? 'none') as SemaforoStatus
              const int = p.int ?? b.int ?? 0
              const ext = p.ext ?? b.ext ?? 0

              return (
                <div
                  key={b.id}
                  className="hmi-material flex flex-row gap-4 rounded-xl p-5"
                >
                  <Semaforo
                    status={status}
                    onChange={s => handleSemaforoChange({ id: b.id, int: b.int, ext: b.ext }, s)}
                  />

                  <div className="flex flex-col gap-4 flex-1">
                    <div className='flex justify-between items-center'>
                      <h3 className="text-[15px] font-semibold text-white">
                        {b.label}
                      </h3>
                      <p className='text-[12px] text-white/55'>{procesosAmbiente[b.id]?.tieneProceso ? 'Proceso activo' : 'Sin proceso activo'}</p>
                    </div>

                    <div className="grid grid-cols-[20%_auto_3fr_auto] items-center justify-between gap-2">
                      <span className="text-xs text-[var(--color-text-secondary)]">INT</span>
                      <NumberInput
                        id={`baliza-${b.id}-int`}
                        value={int}
                        unit="°C"
                        onChange={val => updatePending(b.id, { int: val })}
                      />
                    </div>

                    <div className="grid grid-cols-[20%_auto_3fr_auto] items-center justify-between gap-2">
                      <span className="text-xs text-[var(--color-text-secondary)]">EXT</span>
                      <NumberInput
                        id={`baliza-${b.id}-ext`}
                        value={ext}
                        unit="°C"
                        onChange={val => updatePending(b.id, { ext: val })}
                      />
                    </div>

                    <button
                      type="button"
                      disabled={(p.int === null || p.int === b.int) && (p.ext === null || p.ext === b.ext)}
                      className="btn btn-primary w-full mt-auto"
                      onClick={() => handleGuardar(b.id, int, ext, status)}
                    >
                      Guardar
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </main>
        {instructivoOpen && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div
              role="dialog" aria-modal="true"
              className="flex flex-col gap-4 w-80 p-5 rounded-[14px] border border-white/10 bg-[rgba(40,44,54,0.96)] shadow-[0_24px_60px_rgba(0,0,0,0.6)]">
              <div className="flex items-center justify-between">
                <h4 className="text-[15px] font-semibold text-white">Instructivo</h4>
                <button
                  type="button"
                  onClick={() => setInstructivoOpen(false)}
                  aria-label="Cerrar"
                  className="flex items-center justify-center w-7 h-7 rounded-full text-sm text-white/50 hover:text-white hover:bg-white/10"
                >
                  ✕
                </button>
              </div>
              {LIGHTS.map(({ key, color, shadow, instructivo }) => (
                <div key={key} className="flex items-center gap-3">
                  <div
                    className="w-6 h-6 shrink-0 rounded-full"
                    style={{ backgroundColor: color, boxShadow: shadow }}
                  />
                  <p className="text-[13px] text-white/70">{instructivo}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        <Nav TABS={ambientes} activeId={activeTab} onSelect={setActiveTab} hideTabs />
      </div>
      {response !== null && (
        <Toast
          key={toastKey}
          message={response.message}
          variant={response.ok ? 'success' : 'error'}
          callback={clearMessage}
        />
      )}
    </>
  )
}
