
import { useEffect, useState } from 'react'
import { isAxiosError } from 'axios'

import {
  BarChart3,
  Database,
  CalendarDays,
  Building2,
  Activity,
  Search,
  Info,
} from 'lucide-react'

import api, { obtenerFechas } from '../services/api'

import type {
  AnalisisEstadisticoResponse,
  EstadisticaEmpresa,
} from '../types/estadisticas'

import GraficosEstadisticos
  from '../components/GraficosEstadisticos'

import './AnalisisEstadistico.css'

function formato(
  valor: number | null,
  decimales = 4,
  sufijo = ''
) {
  if (valor === null) return 'N/D'

  return Number(valor).toLocaleString('es-PE', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }) + sufijo
}

function numero(valor: number) {
  return Number(valor).toLocaleString('es-PE')
}

function inicioPeriodo(fecha: string, meses: number) {
  const d = new Date(`${fecha}T00:00:00Z`)
  const dia = d.getUTCDate()

  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() - meses)

  const ultimo = new Date(Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth() + 1,
    0
  )).getUTCDate()

  d.setUTCDate(Math.min(dia, ultimo))

  return d.toISOString().slice(0, 10)
}

function mensajeError(error: unknown) {
  if (isAxiosError(error)) {
    const detalle = error.response?.data?.detail

    if (typeof detalle === 'string') {
      return detalle
    }
  }

  return 'No se pudo generar el análisis estadístico.'
}

async function obtenerAnalisis(
  inicio: string,
  fin: string
) {
  const respuesta =
    await api.get<AnalisisEstadisticoResponse>(
      '/estadisticas',
      {
        params: {
          fecha_inicio: inicio,
          fecha_fin: fin,
        },
        timeout: 60000,
      }
    )

  return respuesta.data
}

const indicadores: {
  nombre: string
  campo: keyof EstadisticaEmpresa
  sufijo: string
  decimales: number
}[] = [
  {
    nombre: 'Sesiones bursátiles',
    campo: 'sesiones',
    sufijo: '',
    decimales: 0,
  },
  {
    nombre: 'Precio inicial (USD)',
    campo: 'precio_inicial',
    sufijo: '',
    decimales: 4,
  },
  {
    nombre: 'Precio final (USD)',
    campo: 'precio_final',
    sufijo: '',
    decimales: 4,
  },
  {
    nombre: 'Precio promedio (USD)',
    campo: 'precio_promedio',
    sufijo: '',
    decimales: 4,
  },
  {
    nombre: 'Mediana del precio (USD)',
    campo: 'precio_mediana',
    sufijo: '',
    decimales: 4,
  },
  {
    nombre: 'Precio máximo (USD)',
    campo: 'precio_maximo',
    sufijo: '',
    decimales: 4,
  },
  {
    nombre: 'Precio mínimo (USD)',
    campo: 'precio_minimo',
    sufijo: '',
    decimales: 4,
  },
  {
    nombre: 'Rendimiento acumulado',
    campo: 'rendimiento_acumulado',
    sufijo: '%',
    decimales: 4,
  },
  {
    nombre: 'Rendimiento diario promedio',
    campo: 'rendimiento_promedio',
    sufijo: '%',
    decimales: 4,
  },
  {
    nombre: 'Mediana del rendimiento',
    campo: 'rendimiento_mediana',
    sufijo: '%',
    decimales: 4,
  },
  {
    nombre: 'Varianza muestral (%²)',
    campo: 'varianza',
    sufijo: '',
    decimales: 4,
  },
  {
    nombre: 'Desviación estándar diaria',
    campo: 'desviacion_estandar',
    sufijo: '%',
    decimales: 4,
  },
  {
    nombre: 'Volatilidad anualizada',
    campo: 'volatilidad_anualizada',
    sufijo: '%',
    decimales: 4,
  },
  {
    nombre: 'Rendimiento diario máximo',
    campo: 'rendimiento_maximo',
    sufijo: '%',
    decimales: 4,
  },
  {
    nombre: 'Rendimiento diario mínimo',
    campo: 'rendimiento_minimo',
    sufijo: '%',
    decimales: 4,
  },
  {
    nombre: 'Volumen promedio diario',
    campo: 'volumen_promedio',
    sufijo: '',
    decimales: 0,
  },
]

export default function AnalisisEstadistico() {
  const [fechas, setFechas] = useState<string[]>([])
  const [inicio, setInicio] = useState('')
  const [fin, setFin] = useState('')
  const [periodo, setPeriodo] = useState('1A')

  const [datos, setDatos] =
    useState<AnalisisEstadisticoResponse | null>(null)

  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true

    async function inicializar() {
      try {
        const respuesta = await obtenerFechas()

        const disponibles = [
          ...new Set(
            respuesta.map(
              (f: string) => f.slice(0, 10)
            )
          ),
        ].sort()

        if (!activo) return

        if (disponibles.length < 3) {
          throw new Error('Fechas insuficientes')
        }

        setFechas(disponibles)

        const ultima =
          disponibles[disponibles.length - 1]

        const primera = [
          disponibles[0],
          inicioPeriodo(ultima, 12),
        ].sort()[1]

        setInicio(primera)
        setFin(ultima)

        const resultado = await obtenerAnalisis(
          primera,
          ultima
        )

        if (activo) setDatos(resultado)
      } catch (e) {
        if (activo) setError(mensajeError(e))
      } finally {
        if (activo) setCargando(false)
      }
    }

    void inicializar()

    return () => {
      activo = false
    }
  }, [])

  async function consultar(
    fechaInicio: string,
    fechaFin: string
  ) {
    setError('')

    if (
      !fechaInicio ||
      !fechaFin ||
      fechaInicio >= fechaFin
    ) {
      setError('Selecciona un periodo válido.')
      return
    }

    const sesiones = fechas.filter(
      f => f >= fechaInicio && f <= fechaFin
    ).length

    if (sesiones < 3) {
      setError(
        'El periodo debe contener al menos tres sesiones bursátiles.'
      )
      return
    }

    setCargando(true)
    setDatos(null)

    try {
      const resultado = await obtenerAnalisis(
        fechaInicio,
        fechaFin
      )

      setDatos(resultado)
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setCargando(false)
    }
  }

  function seleccionarPeriodo(
    nombre: string,
    meses: number
  ) {
    if (!fechas.length) return

    const ultima = fechas[fechas.length - 1]

    const primera = meses === 0
      ? fechas[0]
      : [
          fechas[0],
          inicioPeriodo(ultima, meses),
        ].sort()[1]

    setPeriodo(nombre)
    setInicio(primera)
    setFin(ultima)

    void consultar(primera, ultima)
  }

  const ordenRendimiento = datos
    ? [...datos.estadisticas].sort(
        (a, b) =>
          b.rendimiento_acumulado -
          a.rendimiento_acumulado
      )
    : []

  const ordenVolatilidad = datos
    ? datos.estadisticas
        .filter(d => d.volatilidad_anualizada !== null)
        .sort(
          (a, b) =>
            Number(b.volatilidad_anualizada) -
            Number(a.volatilidad_anualizada)
        )
    : []

  const mayorRendimiento = ordenRendimiento[0]
  const mayorVolatilidad = ordenVolatilidad[0]

  return (
    <div className="analisis-pagina">

      <header className="analisis-encabezado">
        <div className="analisis-etiqueta">
          <BarChart3 size={17} />
          INTELIGENCIA ESTADÍSTICA
        </div>

        <h1>Análisis estadístico</h1>

        <p>
          Estadística descriptiva y comparación histórica
          de Apple, Microsoft e Intel.
        </p>
      </header>

      <section className="analisis-filtros">

        <div className="analisis-periodos">
          {[
            { nombre: '1M', meses: 1 },
            { nombre: '3M', meses: 3 },
            { nombre: '6M', meses: 6 },
            { nombre: '1A', meses: 12 },
            { nombre: '5A', meses: 60 },
            { nombre: 'MAX', meses: 0 },
          ].map(p => (
            <button
              key={p.nombre}
              disabled={cargando || !fechas.length}
              className={
                periodo === p.nombre ? 'activo' : ''
              }
              onClick={() =>
                seleccionarPeriodo(p.nombre, p.meses)
              }
            >
              {p.nombre}
            </button>
          ))}
        </div>

        <div className="analisis-fechas">
          <label>
            Fecha inicial
            <input
              type="date"
              value={inicio}
              min={fechas[0]}
              max={fechas[fechas.length - 1]}
              disabled={cargando}
              onChange={e => setInicio(e.target.value)}
            />
          </label>

          <label>
            Fecha final
            <input
              type="date"
              value={fin}
              min={fechas[0]}
              max={fechas[fechas.length - 1]}
              disabled={cargando}
              onChange={e => setFin(e.target.value)}
            />
          </label>

          <button
            className="analisis-boton"
            disabled={cargando || !fechas.length}
            onClick={() => {
              setPeriodo('Personalizado')
              void consultar(inicio, fin)
            }}
          >
            <Search size={17} />
            Analizar periodo
          </button>
        </div>
      </section>

      {error && (
        <div className="analisis-error">{error}</div>
      )}

      {cargando && (
        <div className="analisis-cargando">
          Procesando datos mediante Pandas y NumPy...
        </div>
      )}

      {!cargando && datos && (
        <>
          <div className="analisis-periodo-real">
            <CalendarDays size={17} />

            Sesiones analizadas:
            {' '}
            {datos.periodo.primera_sesion}
            {' — '}
            {datos.periodo.ultima_sesion}
          </div>

          <section className="analisis-resumen">
            <article>
              <Building2 color="#60a5fa" />
              <span>Empresas</span>
              <strong>{datos.resumen.empresas}</strong>
            </article>

            <article>
              <Database color="#60a5fa" />
              <span>Cotizaciones procesadas</span>
              <strong>
                {numero(datos.resumen.cotizaciones)}
              </strong>
            </article>

            <article>
              <CalendarDays color="#60a5fa" />
              <span>Sesiones bursátiles</span>
              <strong>
                {numero(datos.resumen.sesiones)}
              </strong>
            </article>

            <article>
              <Activity color="#60a5fa" />
              <span>Rendimientos por empresa</span>
              <strong>
                {numero(
                  datos.resumen.observaciones_rendimiento
                )}
              </strong>
            </article>
          </section>

          <GraficosEstadisticos datos={datos} />

          <section className="analisis-tabla-card">
            <h2>Estadísticas descriptivas</h2>

            <p>
              Indicadores calculados sobre el periodo seleccionado.
            </p>

            <div className="estadistico-tabla-scroll">
              <table className="estadistico-tabla">
                <thead>
                  <tr>
                    <th>Indicador estadístico</th>

                    {datos.estadisticas.map(d => (
                      <th key={d.ticker}>{d.ticker}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {indicadores.map(indicador => (
                    <tr key={indicador.campo}>
                      <td>{indicador.nombre}</td>

                      {datos.estadisticas.map(d => {
                        const valor = d[indicador.campo]

                        return (
                          <td key={d.ticker}>
                            {typeof valor === 'number'
                              ? formato(
                                  valor,
                                  indicador.decimales,
                                  indicador.sufijo
                                )
                              : 'N/D'}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="analisis-interpretacion">
            <h2>
              <Info size={21} />
              Interpretación estadística
            </h2>

            {mayorRendimiento && (
              <p>
                <strong>{mayorRendimiento.empresa}</strong>
                {' '}registró el mayor rendimiento
                acumulado del grupo, con
                {' '}
                <b>
                  {formato(
                    mayorRendimiento.rendimiento_acumulado,
                    4,
                    '%'
                  )}
                </b>.
              </p>
            )}

            {mayorVolatilidad && (
              <p>
                <strong>{mayorVolatilidad.empresa}</strong>
                {' '}presentó la mayor volatilidad
                anualizada, con
                {' '}
                <b>
                  {formato(
                    mayorVolatilidad.volatilidad_anualizada,
                    4,
                    '%'
                  )}
                </b>.
              </p>
            )}

            <p>
              La volatilidad representa la dispersión
              histórica de los rendimientos. No predice
              el comportamiento futuro.
            </p>

            <p>
              La correlación de Pearson mide la relación
              lineal entre las acciones y no demuestra
              causalidad.
            </p>
          </section>

          <section className="analisis-metodologia">
            <h2>Metodología de cálculo</h2>

            {Object.entries(datos.metodologia).map(
              ([clave, valor]) => (
                <div key={clave}>
                  <strong>
                    {clave.replaceAll('_', ' ')}
                  </strong>

                  <span>{valor}</span>
                </div>
              )
            )}
          </section>
        </>
      )}
    </div>
  )
}
