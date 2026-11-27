export interface Resumen {
  total_empresas: number
  total_instrumentos: number
  total_cotizaciones: number
  sesiones_bursatiles: number
  primera_fecha: string
  ultima_fecha: string
}

export interface Cotizacion {
  empresa: string
  ticker: string
  fecha: string
  moneda: string
  apertura: number
  maximo: number
  minimo: number
  cierre: number
  volumen: number
  variacion_diaria: number
  variacion_porcentual: number
  comportamiento: string
}

export interface Comparacion {
  posicion: number
  empresa: string
  ticker: string
  moneda: string
  fecha_inicio: string
  fecha_fin: string
  precio_inicial: number
  precio_final: number
  diferencia: number
  variacion_porcentual: number
  comportamiento: string
}

export interface EstadoServidor {
  api: string
  sql_server: string
  base_datos: string
}