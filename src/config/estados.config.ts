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

export function textoEstadoTunel(valor: number) {
  return ESTADOS[Math.round(valor)] ?? `Código ${valor}`
}
