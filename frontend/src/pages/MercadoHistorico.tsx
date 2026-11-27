
import { useEffect, useState } from 'react'
import {
  ChartCandlestick,
  CalendarDays,
  Search,
  TrendingUp,
  TrendingDown,
  Activity,
  BarChart3,
} from 'lucide-react'

import {
  obtenerHistorial,
  obtenerFechas,
} from '../services/api'

import type { Cotizacion } from '../types/finanzas'
import GraficoFinanciero from '../components/GraficoFinanciero'
import './MercadoHistorico.css'

const empresas = [
  { ticker: 'AAPL', nombre: 'Apple Inc.' },
  { ticker: 'MSFT', nombre: 'Microsoft Corporation' },
  { ticker: 'INTC', nombre: 'Intel Corporation' },
]

const periodos = [
  { nombre: '1M', meses: 1 },
  { nombre: '3M', meses: 3 },
  { nombre: '6M', meses: 6 },
  { nombre: '1A', meses: 12 },
  { nombre: '5A', meses: 60 },
  { nombre: 'MAX', meses: 0 },
]

function precio(valor: number) {
  return valor.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })
}

function numero(valor: number) {
  return valor.toLocaleString('en-US')
}

function calcularInicio(fecha: string, meses: number) {
  const resultado = new Date(`${fecha}T00:00:00Z`)
  const dia = resultado.getUTCDate()

  resultado.setUTCDate(1)
  resultado.setUTCMonth(resultado.getUTCMonth() - meses)

  const ultimoDia = new Date(Date.UTC(
    resultado.getUTCFullYear(),
    resultado.getUTCMonth() + 1,
    0
  )).getUTCDate()

  resultado.setUTCDate(Math.min(dia, ultimoDia))

  return resultado.toISOString().slice(0, 10)
}

export default function MercadoHistorico() {
  const [ticker, setTicker] = useState('AAPL')
  const [periodo, setPeriodo] = useState('1A')

  const [fechaMinima, setFechaMinima] = useState('')
  const [fechaMaxima, setFechaMaxima] = useState('')

  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')

  const [consulta, setConsulta] = useState<{
    ticker: string
    inicio: string
    fin: string
  } | null>(null)

  const [datos, setDatos] = useState<Cotizacion[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true

    async function inicializar() {
      try {
        const fechas = await obtenerFechas()

        if (!activo) return

        const ordenadas = fechas
          .map((fecha: string) => fecha.slice(0, 10))
          .sort()

        if (!ordenadas.length) {
          throw new Error('No existen fechas disponibles.')
        }

        const minima = ordenadas[0]
        const maxima = ordenadas[ordenadas.length - 1]

        const inicio = [
          minima,
          calcularInicio(maxima, 12),
        ].sort()[1]

        setFechaMinima(minima)
        setFechaMaxima(maxima)
        setFechaInicio(inicio)
        setFechaFin(maxima)

        setConsulta({
          ticker: 'AAPL',
          inicio,
          fin: maxima,
        })
      } catch {
        if (activo) {
          setError('No se pudieron obtener las fechas disponibles.')
          setCargando(false)
        }
      }
    }

    void inicializar()

    return () => {
      activo = false
    }
  }, [])

  useEffect(() => {
    if (!consulta) return

    const seleccion = consulta
    let activo = true

    async function cargar() {
      setCargando(true)
      setError('')
      setDatos([])

      try {
        const respuesta = await obtenerHistorial(
          seleccion.ticker,
          seleccion.inicio,
          seleccion.fin
        )

        if (activo) {
          setDatos(
            [...respuesta].sort(
              (a, b) => a.fecha.localeCompare(b.fecha)
            )
          )
        }
      } catch {
        if (activo) {
          setError('No se pudo consultar el historial bursátil.')
        }
      } finally {
        if (activo) setCargando(false)
      }
    }

    void cargar()

    return () => {
      activo = false
    }
  }, [consulta])

  function seleccionarEmpresa(nuevoTicker: string) {
    setTicker(nuevoTicker)

    if (consulta) {
      setConsulta({
        ...consulta,
        ticker: nuevoTicker,
      })
    }
  }

  function seleccionarPeriodo(nombre: string, meses: number) {
    if (!fechaMaxima) return

    const inicioCalculado =
      meses === 0
        ? fechaMinima
        : calcularInicio(fechaMaxima, meses)

    const inicio = [
      fechaMinima,
      inicioCalculado,
    ].sort()[1]

    setPeriodo(nombre)
    setFechaInicio(inicio)
    setFechaFin(fechaMaxima)

    setConsulta({
      ticker,
      inicio,
      fin: fechaMaxima,
    })
  }

  function consultarFechas() {
    if (!fechaInicio || !fechaFin) {
      setError('Selecciona ambas fechas.')
      return
    }

    if (fechaInicio > fechaFin) {
      setError('La fecha inicial no puede superar la final.')
      return
    }

    if (
      fechaInicio < fechaMinima ||
      fechaFin > fechaMaxima
    ) {
      setError('Las fechas están fuera del periodo disponible.')
      return
    }

    setPeriodo('Personalizado')

    setConsulta({
      ticker,
      inicio: fechaInicio,
      fin: fechaFin,
    })
  }

  const primero = datos[0]
  const ultimo = datos[datos.length - 1]

  const rendimiento =
    primero && ultimo
      ? (
          (Number(ultimo.cierre) /
            Number(primero.cierre)) - 1
        ) * 100
      : 0

  const maximo = datos.length
    ? Math.max(...datos.map(d => Number(d.maximo)))
    : 0

  const minimo = datos.length
    ? Math.min(...datos.map(d => Number(d.minimo)))
    : 0

  const promedio = datos.length
    ? datos.reduce(
        (suma, d) => suma + Number(d.cierre), 0
      ) / datos.length
    : 0

  const volumenPromedio = datos.length
    ? datos.reduce(
        (suma, d) => suma + Number(d.volumen), 0
      ) / datos.length
    : 0

  const empresaActual = empresas.find(
    e => e.ticker === ticker
  )

  return (
    <div className="mercado-historico">

      <header className="mercado-encabezado">
        <div>
          <div className="mercado-etiqueta">
            <ChartCandlestick size={16} />
            ANÁLISIS FINANCIERO
          </div>

          <h1>Mercado histórico</h1>

          <p>
            Evolución histórica de las acciones
            del mercado NASDAQ.
          </p>
        </div>

        <div className="mercado-fuente">
          <span className="mercado-punto" />
          Datos históricos · USD
        </div>
      </header>

      <div className="mercado-empresas">
        {empresas.map(empresa => (
          <button
            key={empresa.ticker}
            disabled={!consulta}
            className={
              `mercado-empresa ${
                ticker === empresa.ticker ? 'seleccionada' : ''
              }`
            }
            onClick={() =>
              seleccionarEmpresa(empresa.ticker)
            }
          >
            <strong>{empresa.ticker}</strong>
            <span>{empresa.nombre}</span>
          </button>
        ))}
      </div>

      <section className="mercado-filtros">
        <div className="mercado-periodos">
          {periodos.map(item => (
            <button
              key={item.nombre}
              disabled={!fechaMaxima}
              className={
                periodo === item.nombre ? 'activo' : ''
              }
              onClick={() =>
                seleccionarPeriodo(item.nombre, item.meses)
              }
            >
              {item.nombre}
            </button>
          ))}
        </div>

        <div className="mercado-fechas">
          <CalendarDays size={18} />

          <label>
            Desde
            <input
              type="date"
              value={fechaInicio}
              min={fechaMinima}
              max={fechaMaxima}
              onChange={e =>
                setFechaInicio(e.target.value)
              }
            />
          </label>

          <label>
            Hasta
            <input
              type="date"
              value={fechaFin}
              min={fechaMinima}
              max={fechaMaxima}
              onChange={e =>
                setFechaFin(e.target.value)
              }
            />
          </label>

          <button
            className="mercado-consultar"
            disabled={!fechaMaxima}
            onClick={consultarFechas}
          >
            <Search size={16} />
            Consultar
          </button>
        </div>
      </section>

      {error && (
        <div className="mercado-error">{error}</div>
      )}

      {cargando ? (
        <div className="mercado-cargando">
          Consultando datos históricos en SQL Server...
        </div>
      ) : datos.length > 0 ? (
        <>
          <section className="mercado-resumen">
            <div>
              <span>{empresaActual?.nombre}</span>
              <h2>{precio(Number(ultimo.cierre))}</h2>

              <span
                className={
                  rendimiento >= 0
                    ? 'mercado-positivo'
                    : 'mercado-negativo'
                }
              >
                {rendimiento >= 0 ? '+' : ''}
                {rendimiento.toFixed(2)}%
                {' '}en el periodo
              </span>
            </div>

            <div className="mercado-sesiones">
              <Activity size={18} />
              {numero(datos.length)} sesiones bursátiles
            </div>
          </section>

          <GraficoFinanciero datos={datos} />

          <h2 className="mercado-subtitulo">
            Estadísticas descriptivas del periodo
          </h2>

          <section className="mercado-estadisticas">
            <article>
              <TrendingUp color="#22c55e" />
              <span>Precio máximo</span>
              <strong>{precio(maximo)}</strong>
            </article>

            <article>
              <TrendingDown color="#ef4444" />
              <span>Precio mínimo</span>
              <strong>{precio(minimo)}</strong>
            </article>

            <article>
              <Activity color="#60a5fa" />
              <span>Cierre promedio</span>
              <strong>{precio(promedio)}</strong>
            </article>

            <article>
              <BarChart3 color="#a78bfa" />
              <span>Volumen promedio diario</span>
              <strong>
                {numero(Math.round(volumenPromedio))}
              </strong>
            </article>
          </section>

          <section className="mercado-tabla">
            <div className="mercado-tabla-titulo">
              <h2>Últimas sesiones del periodo</h2>
              <p>Registros históricos almacenados en SQL Server.</p>
            </div>

            <div className="mercado-tabla-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Apertura</th>
                    <th>Máximo</th>
                    <th>Mínimo</th>
                    <th>Cierre</th>
                    <th>Volumen</th>
                    <th>Variación intradía</th>
                  </tr>
                </thead>

                <tbody>
                  {datos.slice(-10).reverse().map(dato => (
                    <tr key={dato.fecha}>
                      <td>{dato.fecha}</td>
                      <td>{precio(Number(dato.apertura))}</td>
                      <td>{precio(Number(dato.maximo))}</td>
                      <td>{precio(Number(dato.minimo))}</td>
                      <td>{precio(Number(dato.cierre))}</td>
                      <td>{numero(Number(dato.volumen))}</td>
                      <td
                        className={
                          Number(dato.variacion_porcentual) >= 0
                            ? 'mercado-positivo'
                            : 'mercado-negativo'
                        }
                      >
                        {Number(
                          dato.variacion_porcentual
                        ).toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <div className="mercado-cargando">
          No hay cotizaciones para el periodo seleccionado.
        </div>
      )}
    </div>
  )
}
