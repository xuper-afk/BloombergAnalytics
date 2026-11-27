export type TipoReporte =
  | 'historial'
  | 'comparacion'
  | 'estadisticas'
  | 'calidad'
  | 'database'

export type FormatoReporte =
  | 'xlsx'
  | 'pdf'
  | 'csv'

export type Ticker =
  | 'AAPL'
  | 'MSFT'
  | 'INTC'

export interface SolicitudReporte {
  tipo: TipoReporte
  formato: FormatoReporte
  fecha_inicio?: string
  fecha_fin?: string
  ticker?: Ticker
}