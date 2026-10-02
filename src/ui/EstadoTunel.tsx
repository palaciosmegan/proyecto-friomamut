// Estado del tunel (sensor 51 ESTADO del PLC), con los codigos que tiene
// documentados la pestana TUNELES de Node-RED.
const ESTADOS: Record<number, string> = {
  0: 'Apagado',
  10: 'Pre-vacío',
  20: 'Pre-secado',
  30: 'Enfriando',
  40: 'Deshielo · vacío',
  50: 'Deshielo · pre-inyección',
  60: 'Deshielo · inyección',
  70: 'Deshielo · goteo',
  80: 'Apagando · vacío',
}

// Va arriba, al lado del estado del proceso, con la misma forma de pildora.
// Colores neutros a proposito: el verde y el rojo de esta pantalla ya dicen
// si un sensor esta bien o mal, y el estado del tunel no es ninguna de las
// dos cosas.
export const EstadoTunel = ({ valor }: { valor: number }) => (
  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 bg-[var(--color-surface)] shadow-md text-sm select-none">
    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">Túnel</span>
    <span className="font-bold text-white">{ESTADOS[Math.round(valor)] ?? `Estado ${valor}`}</span>
  </span>
)
