import { useEffect, useState } from 'react'

import {
  FileDown,
  FileSpreadsheet,
  FileText,
  FileCode,
  ChartCandlestick,
  ChartNoAxesCombined,
  BarChart3,
  ShieldCheck,
  Database,
  Download,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Info,
} from 'lucide-react'

import api, { obtenerFechas } from '../services/api'

import type {
  TipoReporte,
  FormatoReporte,
  Ticker,
  SolicitudReporte,
} from '../types/reportes'

import './ExportarReportes.css'

const reportes = [
  {
    id: 'historial',
    nombre: 'Historial financiero',
    descripcion: 'Precios de apertura, máximo, mínimo, cierre y volumen.',
    icono: ChartCandlestick,
  },
  {
    id: 'comparacion',
    nombre: 'Comparación de acciones',
    descripcion: 'Comparación de Apple, Microsoft e Intel entre dos fechas.',
    icono: ChartNoAxesCombined,
  },
  {
    id: 'estadisticas',
    nombre: 'Análisis estadístico',
    descripcion: 'Rendimiento, volatilidad, correlación y distribución.',
    icono: BarChart3,
  },
  {
    id: 'calidad',
    nombre: 'Calidad de datos',
    descripcion: 'Auditoría, registros aceptados y exclusiones del ETL.',
    icono: ShieldCheck,
  },
  {
    id: 'database',
    nombre: 'Estructura de base de datos',
    descripcion: 'Tablas, columnas y relaciones de SQL Server.',
    icono: Database,
  },
] as const

const formatos = [
  {
    id: 'xlsx',
    nombre: 'Excel',
    extension: '.xlsx',
    descripcion: 'Tablas, hojas y gráficos',
    color: '#22c55e',
    icono: FileSpreadsheet,
  },
  {
    id: 'pdf',
    nombre: 'Documento PDF',
    extension: '.pdf',
    descripcion: 'Informe resumido con gráficos',
    color: '#f87171',
    icono: FileText,
  },
  {
    id: 'csv',
    nombre: 'Archivo CSV',
    extension: '.csv',
    descripcion: 'Datos para análisis externo',
    color: '#60a5fa',
    icono: FileCode,
  },
] as const

const empresas = [
  { ticker: 'AAPL', nombre: 'Apple Inc.' },
  { ticker: 'MSFT', nombre: 'Microsoft Corporation' },
  { ticker: 'INTC', nombre: 'Intel Corporation' },
] as const

export default function ExportarReportes() {

  const [tipo, setTipo] =
    useState<TipoReporte>('estadisticas')

  const [formato, setFormato] =
    useState<FormatoReporte>('xlsx')

  const [ticker, setTicker] =
    useState<Ticker>('AAPL')

  const [fechas, setFechas] =
    useState<string[]>([])

  const [inicio, setInicio] = useState('')
  const [fin, setFin] = useState('')

  const [cargandoFechas, setCargandoFechas] =
    useState(true)

  const [generando, setGenerando] =
    useState(false)

  const [error, setError] = useState('')
  const [exito, setExito] = useState('')

  const [errorFechas, setErrorFechas] =
    useState('')

  const requiereFechas = [
    'historial',
    'comparacion',
    'estadisticas',
  ].includes(tipo)

  const reporteActual = reportes.find(
    r => r.id === tipo
  )

  const formatoActual = formatos.find(
    f => f.id === formato
  )

  useEffect(() => {

    let activo = true

    async function cargarFechas() {

      try {

        const respuesta = await obtenerFechas()

        if (!activo) return

        const ordenadas = [...respuesta].sort()

        setFechas(ordenadas)

        if (ordenadas.length > 0) {

          const ultima =
            ordenadas[ordenadas.length - 1]

          const fecha = new Date(
            ultima + 'T00:00:00Z'
          )

          fecha.setUTCFullYear(
            fecha.getUTCFullYear() - 1
          )

          const anterior =
            fecha.toISOString().slice(0, 10)

          setInicio(
            ordenadas.find(f => f >= anterior)
            ?? ordenadas[0]
          )

          setFin(ultima)

        } else {

          setErrorFechas(
            'No existen fechas disponibles.'
          )
        }

      } catch {

        if (activo) {

          setErrorFechas(
            'No se pudieron consultar las fechas.'
          )
        }

      } finally {

        if (activo) setCargandoFechas(false)
      }
    }

    void cargarFechas()

    return () => {
      activo = false
    }

  }, [])

  function cambiarTipo(nuevo: TipoReporte) {

    setTipo(nuevo)
    setError('')
    setExito('')

    if (
      nuevo === 'comparacion' &&
      fechas.length >= 2
    ) {

      setInicio(fechas[fechas.length - 2])
      setFin(fechas[fechas.length - 1])
    }
  }

  async function descargar() {

    setError('')
    setExito('')

    if (requiereFechas) {

      if (!inicio || !fin) {

        setError('Selecciona ambas fechas.')
        return
      }

      if (inicio > fin) {

        setError('El rango de fechas es incorrecto.')
        return
      }

      if (
        tipo !== 'historial' &&
        inicio === fin
      ) {

        setError('Selecciona dos fechas diferentes.')
        return
      }

      if (
        tipo === 'comparacion' &&
        (
          !fechas.includes(inicio) ||
          !fechas.includes(fin)
        )
      ) {

        setError(
          'Ambas fechas deben ser sesiones bursátiles disponibles.'
        )

        return
      }
    }

    const parametros: SolicitudReporte = {
      tipo,
      formato,
    }

    if (requiereFechas) {

      parametros.fecha_inicio = inicio
      parametros.fecha_fin = fin
    }

    if (tipo === 'historial') {

      parametros.ticker = ticker
    }

    setGenerando(true)

    try {

      const respuesta = await api.get(
        '/reportes/descargar',
        {
          params: parametros,
          responseType: 'blob',
          timeout: 120000,
        }
      )

      const encabezado =
        respuesta.headers['content-disposition']

      const coincidencia =
        encabezado?.match(/filename="([^"]+)"/)

      const nombre =
        coincidencia?.[1] ??
        `Bloomberg_${tipo}.${formato}`

      const url = URL.createObjectURL(
        respuesta.data
      )

      const enlace = document.createElement('a')

      enlace.href = url
      enlace.download = nombre

      document.body.appendChild(enlace)

      enlace.click()
      enlace.remove()

      window.setTimeout(() => {
        URL.revokeObjectURL(url)
      }, 1000)

      setExito(
        `Reporte generado: ${nombre}`
      )

    } catch (err: unknown) {

      let mensaje =
        'No se pudo generar el reporte.'

      const fallo = err as {
        response?: {
          data?: unknown
        }
      }

      const datos = fallo.response?.data

      if (datos instanceof Blob) {

        try {

          const contenido = JSON.parse(
            await datos.text()
          )

          if (typeof contenido.detail === 'string') {

            mensaje = contenido.detail
          }

        } catch {
          // Mantener mensaje general.
        }
      }

      setError(mensaje)

    } finally {

      setGenerando(false)
    }
  }

  return (

    <div className="rp-pagina">

      <header className="rp-encabezado">

        <div className="rp-etiqueta">
          <FileDown size={17} />
          CENTRO DE REPORTES
        </div>

        <h1>Exportar reportes</h1>

        <p>
          Genera documentos financieros y estadísticos
          utilizando los datos de Bloomberg Analytics.
        </p>

      </header>

      <div className="rp-layout">

        <div className="rp-principal">

          <section className="rp-panel">

            <h2>
              <span className="rp-paso">1</span>
              Tipo de reporte
            </h2>

            <div className="rp-reportes">

              {reportes.map(r => {

                const Icono = r.icono

                return (

                  <button
                    key={r.id}
                    type="button"
                    disabled={generando}
                    className={
                      `rp-opcion ${
                        tipo === r.id
                          ? 'rp-seleccionado'
                          : ''
                      }`
                    }
                    onClick={() => cambiarTipo(r.id)}
                  >

                    <Icono size={25} />

                    <strong>{r.nombre}</strong>

                    <small>{r.descripcion}</small>

                    {tipo === r.id && (
                      <CheckCircle2
                        className="rp-check"
                        size={18}
                      />
                    )}

                  </button>
                )
              })}

            </div>

          </section>

          {requiereFechas && (

            <section className="rp-panel">

              <h2>
                <span className="rp-paso">2</span>
                Parámetros del reporte
              </h2>

              <label className="rp-label">
                Empresas
              </label>

              <div className="rp-empresas">

                {empresas.map(e => (

                  <button
                    key={e.ticker}
                    disabled={
                      tipo !== 'historial' ||
                      generando
                    }
                    className={
                      `rp-empresa ${
                        tipo !== 'historial' ||
                        ticker === e.ticker
                          ? 'rp-seleccionado'
                          : ''
                      }`
                    }
                    onClick={() => setTicker(e.ticker)}
                  >

                    <strong>{e.ticker}</strong>
                    <small>{e.nombre}</small>

                  </button>
                ))}

              </div>

              <div className="rp-fechas">

                <label>

                  <span>
                    <CalendarDays size={15} />
                    Fecha inicial
                  </span>

                  <input
                    type="date"
                    value={inicio}
                    min={fechas[0]}
                    max={fin || fechas.at(-1)}
                    disabled={generando || cargandoFechas}
                    onChange={e => setInicio(e.target.value)}
                  />

                </label>

                <label>

                  <span>
                    <CalendarDays size={15} />
                    Fecha final
                  </span>

                  <input
                    type="date"
                    value={fin}
                    min={inicio || fechas[0]}
                    max={fechas.at(-1)}
                    disabled={generando || cargandoFechas}
                    onChange={e => setFin(e.target.value)}
                  />

                </label>

              </div>

              <div className="rp-periodos">

                <button
                  disabled={
                    fechas.length < 2 || generando
                  }
                  onClick={() => {

                    setInicio(
                      fechas[fechas.length - 2]
                    )

                    setFin(
                      fechas[fechas.length - 1]
                    )
                  }}
                >
                  Últimas dos sesiones
                </button>

                <button
                  disabled={
                    fechas.length < 2 || generando
                  }
                  onClick={() => {

                    setInicio(fechas[0])
                    setFin(fechas[fechas.length - 1])
                  }}
                >
                  Periodo completo
                </button>

              </div>

              {errorFechas && (
                <div className="rp-error">
                  {errorFechas}
                </div>
              )}

              <div className="rp-nota">

                <Info size={17} />

                {tipo === 'historial'
                  ? 'El historial se exporta por empresa.'
                  : 'El reporte incluye las tres empresas.'}

              </div>

            </section>
          )}

          <section className="rp-panel">

            <h2>
              <span className="rp-paso">
                {requiereFechas ? 3 : 2}
              </span>
              Formato de exportación
            </h2>

            <div className="rp-formatos">

              {formatos.map(f => {

                const Icono = f.icono

                return (

                  <button
                    key={f.id}
                    disabled={generando}
                    className={
                      `rp-formato ${
                        formato === f.id
                          ? 'rp-seleccionado'
                          : ''
                      }`
                    }
                    onClick={() => setFormato(f.id)}
                  >

                    <Icono
                      size={34}
                      color={f.color}
                    />

                    <strong>{f.nombre}</strong>

                    <span>{f.extension}</span>

                    <small>{f.descripcion}</small>

                  </button>
                )
              })}

            </div>

          </section>

        </div>

        <aside className="rp-resumen">

          <section className="rp-panel">

            <h2>Resumen del reporte</h2>

            <div className="rp-preview">

              <FileDown size={48} />

              <strong>
                {reporteActual?.nombre}
              </strong>

              <span>
                {formatoActual?.nombre}
              </span>

            </div>

            <div className="rp-detalles">

              <div>
                <span>Fuente</span>
                <strong>Bloomberg</strong>
              </div>

              <div>
                <span>Base de datos</span>
                <strong>SQL Server</strong>
              </div>

              {requiereFechas && (

                <>
                  <div>
                    <span>Empresas</span>
                    <strong>
                      {tipo === 'historial'
                        ? ticker
                        : 'AAPL, MSFT, INTC'}
                    </strong>
                  </div>

                  <div>
                    <span>Desde</span>
                    <strong>{inicio || '—'}</strong>
                  </div>

                  <div>
                    <span>Hasta</span>
                    <strong>{fin || '—'}</strong>
                  </div>
                </>
              )}

              <div>
                <span>Formato</span>
                <strong>{formato.toUpperCase()}</strong>
              </div>

            </div>

            <button
              className="rp-descargar"
              disabled={
                generando ||
                (
                  requiereFechas &&
                  (cargandoFechas || !!errorFechas)
                )
              }
              onClick={() => void descargar()}
            >

              {generando ? (
                <LoaderCircle
                  size={19}
                  className="rp-girando"
                />
              ) : (
                <Download size={19} />
              )}

              {generando
                ? 'Generando reporte...'
                : 'Generar y descargar'}

            </button>

            {error && (

              <div className="rp-error" role="alert">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            {exito && (

              <div className="rp-exito" role="status">
                <CheckCircle2 size={18} />
                {exito}
              </div>
            )}

            <div className="rp-nota">

              <ShieldCheck size={19} />

              Los reportes no modifican los
              registros originales.

            </div>

          </section>

          <section className="rp-panel">

            <h2>Información de formatos</h2>

            <div className="rp-ayuda">

              <strong>Excel</strong>

              <p>
                Exporta todos los registros,
                hojas y gráficos disponibles.
              </p>

              <strong>PDF</strong>

              <p>
                Presenta hasta 30 registros por
                sección y gráficos disponibles.
              </p>

              <strong>CSV</strong>

              <p>
                Exporta los datos completos en
                UTF-8 separados por punto y coma.
              </p>

            </div>

          </section>

        </aside>

      </div>

      <footer className="rp-footer">
        Bloomberg Analytics · Centro de reportes
      </footer>

    </div>
  )
}