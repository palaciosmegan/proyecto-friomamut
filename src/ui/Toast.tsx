import clsx from "clsx";
import { useCallback, useEffect, useState } from "react";

interface ToastProps {
	message: string;
	variant: "success" | "error" | "neutral";
	callback: () => void;
}

// Aviso flotante al estilo de las notificaciones de macOS: material oscuro
// y el color solo en el icono (verde = salio bien, rojo = fallo). Antes todo
// el aviso se pintaba de verde o de rojo, con resplandor.
const ICONO = {
	success: { fondo: '#30d158', signo: '✓' },
	error: { fondo: '#ff453a', signo: '!' },
	neutral: { fondo: 'rgba(255,255,255,0.3)', signo: 'i' },
}

export const Toast = ({ message, variant, callback }: ToastProps) => {
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const show = requestAnimationFrame(() => setVisible(true))
		return () => cancelAnimationFrame(show)
	}, [])

	const onClose = useCallback(() => {
		setVisible(false)
		setTimeout(callback, 300)
	}, [callback])

	useEffect(() => {
		const id = setTimeout(onClose, 3000)
		return () => clearTimeout(id)
	}, [onClose])

	return (
		<div
			role={variant === 'error' ? 'alert' : 'status'}
			className={clsx(
				"fixed top-6 right-6 z-50 flex items-center gap-3 pl-3 pr-2 py-2.5 max-w-[26rem] rounded-xl",
				"bg-[rgba(28,32,42,0.92)] backdrop-blur-xl border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.5)]",
				"transition-all duration-300",
				visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2",
			)}
		>
			<span
				aria-hidden
				className="flex items-center justify-center w-6 h-6 shrink-0 rounded-full text-[13px] font-bold text-white"
				style={{ backgroundColor: ICONO[variant].fondo }}
			>
				{ICONO[variant].signo}
			</span>
			<span className="text-[13px] font-medium leading-snug text-white/90">{message}</span>
			<button
				type="button"
				onClick={onClose}
				aria-label="Cerrar"
				className="flex items-center justify-center w-6 h-6 shrink-0 rounded-full text-xs text-white/40 hover:text-white hover:bg-white/10"
			>
				✕
			</button>
		</div>
	);
};
