import { clsx } from "clsx";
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

	// "TUNEL 01" doce veces no entra en una pantalla angosta, y repetir la
	// palabra no aporta: el desplegable de al lado ya dice que seccion es.
	// Se muestra T01 ... T12, que es como se los nombra en planta.
	//
	// Si la etiqueta no tiene numero se deja tal cual, para no romper otras
	// secciones que usen esta misma barra.
	const etiqueta = (label: string) => {
		const n = label.match(/\d+/)
		return n ? `T${n[0].padStart(2, '0')}` : label
	}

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
									onClick={() => onSelect(id)}
									className="relative shrink-0 px-2 sm:px-3 lg:px-4 py-2 rounded-full text-sm tabular-nums transition-all duration-200 z-10"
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
