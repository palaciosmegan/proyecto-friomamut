const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim()

// Sin VITE_API_BASE_URL (build para Node-RED): la API se pide al MISMO prefijo
// donde esta montado el HMI. /pt/hmi -> /pt/api/..., /mt/hmi -> /mt/api/...,
// /hmi -> /api/... Asi el nginx de Pisco lleva cada HMI a su R5 por la ruta,
// sin depender del Referer (20/11/2026).
function prefijoDeLaPagina() {
  if (typeof window === 'undefined') return ''
  return window.location.pathname.replace(/\/[^/]*$/, '')
}

export function getApiUrl(endpoint: string) {
  if (!API_BASE_URL) {
    return `${prefijoDeLaPagina()}/${endpoint.replace(/^\/+/, '')}`
  }

  return `${API_BASE_URL.replace(/\/+$/, '')}/${endpoint.replace(/^\/+/, '')}`
}
