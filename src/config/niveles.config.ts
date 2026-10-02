// Como se distingue el nivel de un sensor habilitado.
//
// NADA DE VERDE (ni rojo, ni amarillo): en esta pantalla esos colores ya
// dicen ESTADO -- punto verde = leyendo bien, rojo = fuera de rango, gris =
// deshabilitado -- y un fondo verde para el nivel 2 se leia como "esta
// bien" o como calidad del frio. El nivel se marca con dos cosas neutras:
// un azul marino un poco mas claro y una franja gris a la izquierda.

// Fondo del botón de sensor habilitado según su nivel
export const NIVEL_BG: Record<number, string> = {
  1: 'var(--color-deep)',
  2: 'var(--color-overlay)',
}

// Franja a la izquierda de la tarjeta (box-shadow inset, no ocupa lugar).
export const NIVEL_MARCA: Record<number, string | undefined> = {
  1: undefined,
  2: 'inset 3px 0 0 var(--color-text-secondary)',
}
