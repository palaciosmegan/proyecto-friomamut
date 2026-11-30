import { memo, useMemo, useState, useEffect, useCallback } from 'react'
import { Message } from './Message'
import { useRootData } from '../RootDataContext'
import { SensorTable } from './SensorTable'
import { actualizarOffset } from '../api/calibrador.api'
import type { PendingChange } from '../types/ui-types'
import { useCalibradorResponse } from '../hooks/useCalibradorResponse'
import { Toast } from './Toast'
import { BarraSuperior } from './BarraSuperior'

interface CalibradorProps {
	ambienteId: number
	isActive: boolean
}

export const Calibrador = memo(({ ambienteId }: CalibradorProps) => {
	const { ambientes, sensoresMap, offsetsMap, updateOffset, refreshOffsets, refreshSensores, baterias } = useRootData()
	// "TUNEL 06" -> "Túnel 06": es el titulo de la barra.
	const titulo = (ambientes.find(a => a.id === ambienteId)?.label ?? '').replace(/^t[uú]nel\s*/i, 'Túnel ')
	const sensores = useMemo(() => sensoresMap[ambienteId] ?? [], [sensoresMap, ambienteId])

	const [pendingChanges, setPendingChanges] = useState<Record<string, PendingChange>>({})
	const [autoCalibrated, setAutoCalibrated] = useState<Set<string>>(new Set())
	const { response, toastKey, wrapFunction, clearMessage } = useCalibradorResponse()

	const [showModal, setShowModal] = useState(false)

	useEffect(() => {
		const ambienteOffsets = offsetsMap[ambienteId] ?? {}
		setPendingChanges(prev =>
			Object.fromEntries(
				Object.entries(ambienteOffsets).map(([codigo, offset]) => [
					codigo,
					{ offset, visibilidad: prev[codigo]?.visibilidad ?? true },
				])
			)
		)
	}, [ambienteId, offsetsMap])

	const handleReset = useCallback(() => {
		const ambienteOffsets = offsetsMap[ambienteId] ?? {}
		setPendingChanges(
			Object.fromEntries(
				Object.entries(ambienteOffsets).map(([codigo, offset]) => [
					codigo,
					{ offset, visibilidad: true },
				])
			)
		)
		setAutoCalibrated(new Set())
	}, [ambienteId, offsetsMap])

	const handleOffsetChange = useCallback((codigoLectura: string, value: number) => {
		setPendingChanges(prev => ({
			...prev,
			[codigoLectura]: {
				visibilidad: prev[codigoLectura]?.visibilidad ?? true,
				offset: value,
			},
		}))
		// A manual offset change re-enables that sensor's auto-calibrar button.
		setAutoCalibrated(prev => {
			if (!prev.has(codigoLectura)) return prev
			const next = new Set(prev)
			next.delete(codigoLectura)
			return next
		})
	}, [])

	const handleAutocalibrar = useCallback((codigoLectura: string, valor: number) => {
		// Zero out the corrected reading using the SAVED offset (the one `valor`
		// already reflects), not the pending one — so a pending number-input
		// edit doesn't pile onto the auto-calibration.
		const savedOffset = offsetsMap[ambienteId]?.[codigoLectura] ?? 0
		setPendingChanges(prev => ({
			...prev,
			[codigoLectura]: {
				visibilidad: prev[codigoLectura]?.visibilidad ?? true,
				offset: savedOffset - valor,
			},
		}))
		setAutoCalibrated(prev => new Set(prev).add(codigoLectura))
	}, [offsetsMap, ambienteId])

	// Las sondas de la tabla (posiciones 1-99). Las tarjetas de contexto
	// (101+) no se calibran.
	const calibrables = useMemo(
		() => sensores.filter(s => s.posicion < 100 && s.registroSensor !== undefined),
		[sensores],
	)

	// Reset: todas las correcciones del tunel a 0. Igual que el resto, solo
	// queda pendiente: se aplica recien con "Guardar registro".
	const handleResetCero = useCallback(() => {
		setPendingChanges(prev => {
			const next = { ...prev }
			calibrables.forEach(s => {
				next[s.codigoLectura] = { visibilidad: prev[s.codigoLectura]?.visibilidad ?? true, offset: 0 }
			})
			return next
		})
		setAutoCalibrated(new Set())
	}, [calibrables])

	// El "auto calibrar" de cada fila, para todas las sondas con lectura a la
	// vez. Las que no tienen lectura quedan como estaban.
	const handleAutocalibrarTodos = useCallback(() => {
		const conLectura = calibrables.filter(s => s.valor != null)
		const guardados = offsetsMap[ambienteId] ?? {}
		setPendingChanges(prev => {
			const next = { ...prev }
			conLectura.forEach(s => {
				next[s.codigoLectura] = {
					visibilidad: prev[s.codigoLectura]?.visibilidad ?? true,
					offset: (guardados[s.codigoLectura] ?? 0) - (s.valor as number),
				}
			})
			return next
		})
		setAutoCalibrated(new Set(conLectura.map(s => s.codigoLectura)))
	}, [calibrables, offsetsMap, ambienteId])

	const handleVisibilidadChange = useCallback((codigoLectura: string) => {
		setPendingChanges(prev => ({
			...prev,
			[codigoLectura]: { ...prev[codigoLectura], visibilidad: !prev[codigoLectura]?.visibilidad },
		}))
	}, [])

	const handleGuardar = useCallback(() => {
		// Solo las sondas de la tabla. Las tarjetas de contexto (SETPOINT,
		// RETORNO, HR, ICAD) van en las posiciones 101+ y no se calibran: un
		// offset ahi cambiaria, por ejemplo, el setpoint que se guarda.
		const changed = calibrables.filter(s =>
			(pendingChanges[s.codigoLectura]?.offset ?? 0) !== (offsetsMap[ambienteId]?.[s.codigoLectura] ?? 0)
		)

		wrapFunction(async () => {
			const aviso = await actualizarOffset(calibrables.map(sensor => ({
				// Un sensor prestado de otro tunel se calibra en SU tunel:
				// registroAmbiente es donde esta pinchado, no de donde es.
				ambiente: sensor.registroAmbienteLectura ?? sensor.registroAmbiente,
				sensor: sensor.registroSensor!,
				offset: pendingChanges[sensor.codigoLectura]?.offset ?? 0,
				visibilidad: pendingChanges[sensor.codigoLectura]?.visibilidad ?? true,
			})))

			changed.forEach(sensor =>
				updateOffset(sensor.registroAmbiente, sensor.codigoLectura, pendingChanges[sensor.codigoLectura]?.offset ?? 0)
			)

			// Un prestado figura tambien en la pestana de su tunel: se recargan
			// todos los offsets para que esa no quede con el valor viejo y lo
			// pise en el proximo guardado.
			refreshOffsets()
			refreshSensores(ambienteId)
			setAutoCalibrated(new Set())

			// Aplicado pero no registrado: se avisa como error para que se vea.
			if (aviso) throw new Error(aviso)
		})

		setShowModal(false)
	}, [calibrables, pendingChanges, offsetsMap, ambienteId, updateOffset, refreshOffsets, refreshSensores, wrapFunction])

	const left = sensores.filter(s => s.posicion % 2 !== 0 && s.posicion < 100)
	const right = sensores.filter(s => s.posicion % 2 === 0 && s.posicion < 100)

	const hasChanges = sensores.some(s => {
		const savedOffset = offsetsMap[ambienteId]?.[s.codigoLectura] ?? 0
		const pendingOffset = pendingChanges[s.codigoLectura]?.offset ?? 0
		const pendingVis = pendingChanges[s.codigoLectura]?.visibilidad ?? true
		return pendingOffset !== savedOffset || pendingVis !== true
	})

	const todoEnCero = calibrables.every(s => (pendingChanges[s.codigoLectura]?.offset ?? 0) === 0)
	const algunaConLectura = calibrables.some(s => s.valor != null)

	return (
		<>
			<div className="flex h-full flex-col">
				{/* Las acciones van en la barra, como en una ventana de macOS,
				    en dos grupos separados por una linea: primero las que preparan
				    cambios en todo el tunel (Reset, Autocalibrar), despues las que
				    resuelven esos cambios (Descartar, y Guardar en azul al final).
				    Palabras cortas (Pedro, 22/10/2026); el detalle va en el
				    tooltip. Cada grupo no se parte: en pantallas angostas baja el
				    grupo entero de linea. */}
				<BarraSuperior
					titulo={titulo}
					subtitulo={`Calibración de sondas · ${left.length + right.length} sondas`}
					derecha={
						<div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
							<div className="flex items-center gap-2">
								<button type="button" onClick={handleResetCero} disabled={todoEnCero} className="btn btn-secondary" title="Pone en 0 la corrección de todas las sondas del túnel">
									Reset
								</button>
								<button type="button" onClick={handleAutocalibrarTodos} disabled={!algunaConLectura} className="btn btn-secondary" title="Lleva a 0 °C la lectura de todas las sondas con dato">
									Autocalibrar
								</button>
							</div>
							{/* Solo en pantalla ancha: cuando los grupos bajan de linea, la
							    raya quedaba colgando al final del primero. */}
							<span aria-hidden="true" className="hidden lg:block w-px h-6 bg-white/[0.12]" />
							<div className="flex items-center gap-2">
								<button type="button" onClick={handleReset} disabled={!hasChanges} className="btn btn-secondary" title="Vuelve a lo que está guardado">
									Descartar
								</button>
								<button type="button" onClick={() => setShowModal(true)} className="btn btn-primary" title="Aplica y registra la calibración">
									Guardar
								</button>
							</div>
						</div>
					}
				/>
				<div className="hmi-margen flex flex-1 min-h-0 flex-col py-4">
				{sensores.length === 0 ? (
					<Message />
				) : (
					// Lado a lado desde 1024 px: sin "Interior/Exterior" en cada fila
					// las tablas son mas angostas y ya entran (antes recien desde 1180).
					<div className="flex flex-1 min-h-0 flex-col lg:flex-row gap-3 short:gap-1.5 items-stretch">
						<SensorTable
							sensores={left}
							pendingChanges={pendingChanges}
							baterias={baterias}
							onOffsetChange={handleOffsetChange}
							onVisibilidadChange={handleVisibilidadChange}
							autoCalibrated={autoCalibrated}
							onAutocalibrar={handleAutocalibrar}
							unidad="°C"
						/>
						<SensorTable
							sensores={right}
							pendingChanges={pendingChanges}
							baterias={baterias}
							onOffsetChange={handleOffsetChange}
							onVisibilidadChange={handleVisibilidadChange}
							autoCalibrated={autoCalibrated}
							onAutocalibrar={handleAutocalibrar}
							unidad="°C"
						/>
					</div>
				)}
				</div>
			</div>
			{response !== null && (
				<Toast
					key={toastKey}
					message={response.message}
					variant={response.ok ? 'success' : 'error'}
					callback={clearMessage}
				/>
			)}
			{showModal && (
				// Alerta de macOS: centrada, texto al medio y los dos botones del
				// mismo ancho, con la accion principal a la derecha.
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
					<div role="alertdialog" aria-modal="true" className="flex flex-col gap-4 w-[19rem] p-5 text-center rounded-[14px] border border-white/10 bg-[rgba(40,44,54,0.96)] shadow-[0_24px_60px_rgba(0,0,0,0.6)]">
						<div className="flex flex-col gap-1">
							<h4 className="text-[15px] font-semibold text-white">Guardar calibración</h4>
							<p className="text-[13px] leading-snug text-white/60">La corrección de cada sonda se aplica a las lecturas y queda registrada en el reporte de Calibraciones.</p>
						</div>
						<div className="grid grid-cols-2 gap-2">
							<button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
								Cancelar
							</button>
							<button type="button" onClick={handleGuardar} className="btn btn-primary">
								Guardar
							</button>
						</div>
					</div>
				</div>
			)}
		</>
	)
})

Calibrador.displayName = 'Calibrador'
