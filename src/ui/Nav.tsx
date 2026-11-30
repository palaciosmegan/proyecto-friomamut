import type { Ambiente } from "../config/ambientes.config";
import { useLocation, useNavigate } from "react-router-dom";
import { Dropdown } from "./Dropdown";
import { Chip, type ChipProps } from "./Chip";
import { RelojPeru } from "./RelojPeru";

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
		// Barra inferior: una franja pegada al borde de abajo, igual que la
		// superior (BarraSuperior), con el mismo margen lateral que el
		// contenido. La tira de tuneles es un control segmentado de macOS, como
		// el selector de nivel, y es la unica pieza con contorno: la franja no
		// es una tarjeta.
		<header className="hmi-franja hmi-zoom w-full shrink-0 border-t border-white/[0.08]">
			{/*
				  Flex y no grid de tres columnas fijas: con el grid, la tira de
				  tuneles vivia en una columna "auto" que podia crecer mas que el
				  espacio real y terminaba debajo del desplegable de la derecha. Asi
				  la tira ocupa lo que sobra (min-w-0 para que pueda achicarse) y el
				  desplegable nunca se pisa con ella.
				*/}
			<nav className="hmi-margen flex items-center gap-3 w-full max-w-full py-2.5">
				<RelojPeru />
				{chip !== null && chip !== undefined && (
					<div className="shrink-0">
						<Chip label={chip?.label} variant={chip?.variant} />
					</div>
				)}
				{hideTabs ? (
					<div className="flex-1" />
				) : (
					<div
						role="tablist"
						aria-label="Túneles"
						className="hmi-segmentado min-w-0 mx-auto overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
					>
						{TABS.map(({ id, label }) => (
							<button
								key={id}
								role="tab"
								aria-current={activeId === id}
								aria-selected={activeId === id}
								onClick={() => onSelect(id)}
								className="hmi-segmento shrink-0 px-2.5 sm:px-3"
							>
								{etiqueta(label)}
							</button>
						))}
					</div>
				)}
				<div className="relative shrink-0">
					{/* Dropdown propio en vez de select, para evitar un bug de overflow */}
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
