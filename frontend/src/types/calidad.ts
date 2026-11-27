
export interface CalidadEmpresa {
  ticker: string
  registros_originales: number
  registros_aceptados: number
  registros_excluidos: number
  porcentaje_aceptacion: number
}

export interface CalidadResponse {
  proyecto: string
  fuente: string
  fecha_generacion: string

  periodo: {
    inicio: string
    fin: string
  }

  resumen: {
    registros_originales: number
    registros_aceptados: number
    registros_excluidos: number
    porcentaje_aceptacion: number
    porcentaje_exclusion: number
  }

  empresas: CalidadEmpresa[]

  motivos_exclusion: Record<string, number>
}
