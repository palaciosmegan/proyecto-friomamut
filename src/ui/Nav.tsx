import { clsx } from "clsx";
import { useEffect, useRef } from "react";
import type { Ambiente } from "../config/ambientes.config";
import { useLocation, useNavigate } from "react-router-dom";
import { Dropdown } from "./Dropdown";
import { Chip, type ChipProps } from "./Chip";

const ROUTES = [
	{ value: '/', label: 'Túneles' },
	{ value: '/calibradores', label: 'Calibradores' },
	{ value: '/balizas', label: 'Balizas' },
]

interface NavProps {
	TABS: Ambiente[];
	activeId: number | null;
	onSelect: (id: number) => void;
	hideTabs?: boolean;
	chip?: ChipProps | null;
}

export const Nav = ({ TABS, activeId, onSelect, hideTabs, chip }: NavProps) => {
	const { pathname } = useLocation()
	const navigate = useNavigate()

	// La barra tiene doce tuneles y antes no entraba: el contenedor era un
	// flex sin scroll ni wrap, asi que en cuanto faltaba ancho los ultimos
	// quedaban cortados y no habia forma de llegar a ellos. Ahora la tira
	// scrollea en horizontal, y al cambiar de tunel se trae el activo a la
	// vista -- si no, al entrar con el 12 seleccionado la barra arranca
	// mostrando el 01 y parece que no esta.
	const tiraRef = useRef<HTMLDivElement>(null)

	// Con muchos ambientes "TUNEL 01" no entra doce veces en una pantalla
	// angosta. A partir de nueve se muestra solo el numero: el desplegable
	// de al lado ya dice de que seccion se trata, asi que la palabra
	// repetida doce veces no agrega nada y es lo que hacia que la barra no
	// entrara. El scroll queda igual como red de seguridad.
	const compacto = TABS.length > 8
	const etiqueta = (label: string) =>
		compacto ? (label.match(/\d+/)?.[0] ?? label) : label

	useEffect(() => {
		const tira = tiraRef.current
		if (!tira || activeId === null) return
		const activo = tira.querySelector<HTMLElement>(`[data-tab-id="${activeId}"]`)
		activo?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
	}, [activeId, TABS.length])

	return (
		<header className="w-full my-[20px]">
			{/*
				  Flex en vez de grid de tres columnas fijas. Con el grid, la
				  tira de tuneles vivia en una columna "auto" que podia crecer
				  mas que el espacio real y terminaba por debajo del
				  desplegable de la derecha: el ultimo tunel quedaba tapado.
				  Asi la tira ocupa lo que sobra (min-w-0 para que pueda
				  achicarse) y el desplegable nunca se pisa con ella.
				*/}
			<nav className="flex items-center gap-2 w-full max-w-full px-2 sm:px-4 lg:px-8">
				<div className="shrink-0">
					{chip !== null && chip !== undefined && (
						<Chip
							label={chip?.label}
							variant={chip?.variant}
						/>
					)}
				</div>
				{hideTabs ?
					null
					:
					(
						<div
							ref={tiraRef}
							className="
					flex items-center rounded-full px-1 py-1
					min-w-0 mx-auto overflow-x-auto overscroll-x-contain
					[scrollbar-width:none] [&::-webkit-scrollbar]:hidden
					bg-[linear-gradient(135deg,rgba(13,58,110,0.94)_0%,rgba(0,44,100,0.9)_100%)]
					border border-white/14
					shadow-[0_20px_60px_rgba(0,0,0,0.6),0_6px_20px_rgba(0,0,0,0.4),0_0_0_1px_rgba(94,231,223,0.2),inset_0_1px_0_rgba(255,255,255,0.28),0_0_40px_rgba(255,255,255,0.06),0_0_60px_rgba(94,231,223,0.12)]
					">
							{TABS.map(({ id, label }) => (
								<button
									key={id}
									data-tab-id={id}
									onClick={() => onSelect(id)}
									className={clsx(
										"relative shrink-0 py-2 rounded-full text-sm transition-all duration-200 z-10",
										compacto ? "px-3 sm:px-3.5 md:px-4 tabular-nums" : "px-3 sm:px-4 md:px-5"
									)}
								>
									<span
										className={clsx(
											"absolute inset-0 rounded-full transition-all duration-200",
											"border border-white/22 shadow-[0_2px_12px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.18)]",
											activeId === id
												? "opacity-100 scale-100 bg-white/14"
												: "opacity-0 scale-90 bg-transparent"
										)}
									/>
									<span
										className={clsx(
											"relative z-10 transition-all duration-200 font-semibold",
											activeId === id
												? "text-[var(--color-text-primary)]"
												: "text-[var(--color-text-muted)] font-medium",
										)}
									>
										{etiqueta(label)}
									</span>
								</button>
							))}
						</div>
					)}
				<div className="relative shrink-0 ml-auto">
					{/* Dropdown custom en vez de select para prevenir bug de overflow */}
					<Dropdown
						value={pathname}
						options={ROUTES}
						onChange={(value) => navigate(value)}
						className="max-w-[14rem]"
					/>
				</div>
			</nav>
		</header>
	);
};
