export interface ResumenBD {
  base_datos: string
  version_sql: string
  edicion: string
  total_tablas: number
  total_vistas: number
  total_procedimientos: number
  total_claves_foraneas: number
  total_claves_primarias: number
  total_indices: number
  total_cotizaciones: number
}

export interface TablaBD {
  esquema: string
  tabla: string
  fecha_creacion: string
  fecha_modificacion: string
  total_columnas: number
  total_registros: number
}

export interface ColumnaBD {
  esquema: string
  tabla: string
  orden: number
  columna: string
  tipo_dato: string
  longitud: number
  precision: number
  escala: number
  permite_nulos: boolean
  identidad: boolean
  es_pk: boolean | number
  es_fk: boolean | number
  valor_predeterminado: string | null
}

export interface RelacionBD {
  restriccion: string
  esquema_origen: string
  tabla_origen: string
  esquema_destino: string
  tabla_destino: string
  accion_eliminacion: string
  accion_actualizacion: string
  deshabilitada: boolean
  no_verificada: boolean
  columnas: {
    origen: string
    destino: string
    orden: number
  }[]
}

export interface IndiceBD {
  esquema: string
  tabla: string
  indice: string
  tipo: string
  es_unico: boolean
  es_pk: boolean
  es_restriccion_unica: boolean
  deshabilitado: boolean
  columnas: {
    columna: string
    orden: number
    descendente: boolean
    incluida: boolean
  }[]
}

export interface RestriccionBD {
  esquema: string
  tabla: string
  restriccion: string
  definicion: string
  deshabilitada: boolean
  no_verificada: boolean
}

export interface ObjetoSQL {
  esquema: string
  vista?: string
  procedimiento?: string
  fecha_creacion: string
  fecha_modificacion: string
  definicion: string | null
}

export interface ArchivoBD {
  nombre_logico: string
  tipo: string
  tamano_mb: number
  espacio_utilizado_mb: number | null
  espacio_libre_mb: number | null
  crecimiento: number
  crecimiento_porcentual: boolean
  tamano_maximo_mb: number | null
  estado: string
}

export interface AdministracionResponse {
  resumen: ResumenBD
  tablas: TablaBD[]
  columnas: ColumnaBD[]
  relaciones: RelacionBD[]
  indices: IndiceBD[]
  restricciones: RestriccionBD[]
  vistas: ObjetoSQL[]
  procedimientos: ObjetoSQL[]
  almacenamiento: ArchivoBD[]
}

export function formatoTipo(c: ColumnaBD): string {
  if (['varchar', 'nvarchar', 'char', 'nchar',
       'binary', 'varbinary'].includes(c.tipo_dato)) {
    return `${c.tipo_dato}(${c.longitud === -1 ? 'MAX' : c.longitud})`
  }

  if (['decimal', 'numeric'].includes(c.tipo_dato)) {
    return `${c.tipo_dato}(${c.precision},${c.escala})`
  }

  if (['datetime2', 'datetimeoffset', 'time'].includes(c.tipo_dato)) {
    return `${c.tipo_dato}(${c.escala})`
  }

  return c.tipo_dato
}