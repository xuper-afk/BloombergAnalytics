
export type Ticker = 'AAPL' | 'MSFT' | 'INTC'

export interface EstadisticaEmpresa {
  ticker: Ticker
  empresa: string
  sesiones: number
  observaciones_rendimiento: number
  precio_inicial: number
  precio_final: number
  precio_promedio: number
  precio_mediana: number
  precio_maximo: number
  precio_minimo: number
  rendimiento_acumulado: number
  rendimiento_promedio: number | null
  rendimiento_mediana: number | null
  varianza: number | null
  desviacion_estandar: number | null
  volatilidad_anualizada: number | null
  rendimiento_maximo: number | null
  rendimiento_minimo: number | null
  volumen_promedio: number
  sesiones_positivas: number
  sesiones_negativas: number
  sesiones_neutrales: number
}

export interface Evolucion {
  fecha: string
  AAPL: number
  MSFT: number
  INTC: number
}

export interface Histograma {
  intervalo: string
  limite_inferior: number
  limite_superior: number
  AAPL: number
  MSFT: number
  INTC: number
}

export interface Boxplot {
  ticker: Ticker
  minimo: number
  bigote_inferior: number
  q1: number
  mediana: number
  q3: number
  bigote_superior: number
  maximo: number
  rango_intercuartil: number
  cantidad_atipicos: number
  valores_atipicos: number[]
}

export interface Correlacion {
  ticker: Ticker
  AAPL: number | null
  MSFT: number | null
  INTC: number | null
}

export interface AnalisisEstadisticoResponse {
  periodo: {
    fecha_inicio: string
    fecha_fin: string
    primera_sesion: string
    ultima_sesion: string
  }

  resumen: {
    empresas: number
    cotizaciones: number
    sesiones: number
    observaciones_rendimiento: number
    base_normalizacion: number
    sesiones_anualizacion: number
  }

  estadisticas: EstadisticaEmpresa[]
  evolucion: Evolucion[]
  histogramas: Histograma[]
  boxplot: Boxplot[]
  correlacion: Correlacion[]
  metodologia: Record<string, string>
}
