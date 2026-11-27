
import { useEffect, useState } from 'react'

import {
  ChartNoAxesCombined,
  CalendarDays,
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  Minus,
  Trophy,
  Info,
  Search,
} from 'lucide-react'

import {
  compararFechas,
  obtenerFechas,
} from '../services/api'

import type { Comparacion } from '../types/finanzas'

import GraficosComparativos
  from '../components/GraficosComparativos'

import './CompararAcciones.css'

function moneda(valor: number) {
  return Number(valor).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })
}

function porcentaje(valor: number) {
  const numero = Number(valor)

  return `${numero > 0 ? '+' : ''}${numero.toFixed(4)}%`
}

function claseVariacion(valor: number) {
  return Number(valor) > 0
    ? 'comparacion-positivo'
    : Number(valor) < 0
      ? 'comparacion-negativo'
      : 'comparacion-neutral'
}

function fechaVisible(fecha: string) {
  return fecha.slice(0, 10).split('-').reverse().join('/')
}

export default function CompararAcciones() {
  const [fechas, setFechas] = useState<string[]>([])
  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')

  const [datos, setDatos] = useState<Comparacion[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const [periodoConsultado, setPeriodoConsultado] =
    useState<{ inicio: string; fin: string } | null>(null)

  useEffect(() => {
    let activo = true

    async function inicializar() {
      try {
        const respuesta = await obtenerFechas()

        const disponibles = [
          ...new Set(
            respuesta.map(
              (fecha: string) => fecha.slice(0, 10)
            )
          ),
        ].sort()

        if (!activo) return

        if (disponibles.length < 2) {
          throw new Error('Fechas insuficientes')
        }

        setFechas(disponibles)

        const inicio =
          disponibles[disponibles.length - 2]

        const fin =
          disponibles[disponibles.length - 1]

        setFechaInicio(inicio)
        setFechaFin(fin)

        const resultado = await compararFechas(
          inicio,
          fin
        )

        if (!activo) return

        setDatos(resultado)
        setPeriodoConsultado({ inicio, fin })
      } catch {
        if (activo) {
          setError(
            'No se pudo inicializar la comparación.'
          )
        }
      } finally {
        if (activo) setCargando(false)
      }
    }

    void inicializar()

    return () => {
      activo = false
    }
  }, [])

  async function consultar() {
    setError('')

    if (!fechaInicio || !fechaFin) {
      setError('Selecciona las dos fechas.')
      return
    }

    if (fechaInicio >= fechaFin) {
      setError(
        'La fecha inicial debe ser anterior a la final.'
      )
      return
    }

    if (
      !fechas.includes(fechaInicio) ||
      !fechas.includes(fechaFin)
    ) {
      setError(
        'Ambas fechas deben corresponder a sesiones bursátiles disponibles.'
      )
      return
    }

    setCargando(true)
    setDatos([])
    setPeriodoConsultado(null)

    try {
      const resultado = await compararFechas(
        fechaInicio,
        fechaFin
      )

      setDatos(resultado)

      setPeriodoConsultado({
        inicio: fechaInicio,
        fin: fechaFin,
      })
    } catch {
      setError(
        'No se pudo realizar la comparación en SQL Server.'
      )
    } finally {
      setCargando(false)
    }
  }

  const ordenados = [...datos].sort(
    (a, b) =>
      Number(b.variacion_porcentual) -
      Number(a.variacion_porcentual)
  )

  const mejor = ordenados[0]
  const menor = ordenados[ordenados.length - 1]

  const subieron = datos.filter(
    d => Number(d.variacion_porcentual) > 0
  ).length

  const bajaron = datos.filter(
    d => Number(d.variacion_porcentual) < 0
  ).length

  const iguales = datos.length - subieron - bajaron

  const promedio = datos.length
    ? datos.reduce(
        (suma, d) =>
          suma + Number(d.variacion_porcentual),
        0
      ) / datos.length
    : 0

  const fechaMinima = fechas[0] || ''
  const fechaMaxima = fechas[fechas.length - 1] || ''

  return (
    <div className="comparacion-pagina">

      <header className="comparacion-encabezado">
        <div>
          <div className="comparacion-etiqueta">
            <ChartNoAxesCombined size={17} />
            ANÁLISIS COMPARATIVO
          </div>

          <h1>Comparación de acciones</h1>

          <p>
            Compara el comportamiento histórico de Apple,
            Microsoft e Intel entre dos fechas bursátiles.
          </p>
        </div>
      </header>

      <section className="comparacion-filtros">

        <div className="comparacion-campo">
          <label>
            <CalendarDays size={17} />
            Día 1 — Fecha inicial
          </label>

          <input
            type="date"
            value={fechaInicio}
            min={fechaMinima}
            max={fechaMaxima}
            disabled={cargando}
            onChange={e => setFechaInicio(e.target.value)}
          />
        </div>

        <div className="comparacion-flecha">
          <ArrowLeftRight size={24} />
        </div>

        <div className="comparacion-campo">
          <label>
            <CalendarDays size={17} />
            Día 2 — Fecha final
          </label>

          <input
            type="date"
            value={fechaFin}
            min={fechaMinima}
            max={fechaMaxima}
            disabled={cargando}
            onChange={e => setFechaFin(e.target.value)}
          />
        </div>

        <button
          className="comparacion-boton"
          disabled={cargando || fechas.length < 2}
          onClick={consultar}
        >
          <Search size={18} />
          {cargando ? 'Consultando...' : 'Comparar acciones'}
        </button>

      </section>

      <div className="comparacion-ayuda">
        <Info size={16} />

        Solo se admiten fechas con cotizaciones
        disponibles para las tres empresas.
      </div>

      {error && (
        <div className="comparacion-error">
          {error}
        </div>
      )}

      {cargando ? (
        <div className="comparacion-cargando">
          Procesando comparación histórica...
        </div>
      ) : datos.length > 0 && periodoConsultado ? (
        <>
          <div className="comparacion-periodo">
            <CalendarDays size={17} />

            Periodo analizado:
            {' '}
            {fechaVisible(periodoConsultado.inicio)}
            {' — '}
            {fechaVisible(periodoConsultado.fin)}
          </div>

          <section className="comparacion-indicadores">
            <article>
              <TrendingUp color="#22c55e" />
              <span>Acciones que subieron</span>
              <strong>{subieron} de {datos.length}</strong>
            </article>

            <article>
              <TrendingDown color="#ef4444" />
              <span>Acciones que bajaron</span>
              <strong>{bajaron} de {datos.length}</strong>
            </article>

            <article>
              <Minus color="#94a3b8" />
              <span>Sin variación</span>
              <strong>{iguales} de {datos.length}</strong>
            </article>

            <article>
              <ChartNoAxesCombined color="#60a5fa" />
              <span>Variación promedio simple</span>
              <strong className={claseVariacion(promedio)}>
                {porcentaje(promedio)}
              </strong>
            </article>
          </section>

          <h2 className="comparacion-subtitulo">
            Ranking de rendimiento
          </h2>

          <section className="comparacion-ranking">
            {ordenados.map((dato, indice) => (
              <article key={dato.ticker}>
                <div className="comparacion-ranking-top">
                  <span className="comparacion-posicion">
                    #{indice + 1}
                  </span>

                  {indice === 0 && (
                    <Trophy color="#eab308" size={22} />
                  )}
                </div>

                <h3>{dato.ticker}</h3>
                <p>{dato.empresa}</p>

                <strong
                  className={
                    `comparacion-rendimiento ${
                      claseVariacion(
                        dato.variacion_porcentual
                      )
                    }`
                  }
                >
                  {porcentaje(dato.variacion_porcentual)}
                </strong>

                <div className="comparacion-precios">
                  <div>
                    <span>Día 1</span>
                    <b>{moneda(dato.precio_inicial)}</b>
                  </div>

                  <ArrowLeftRight size={16} />

                  <div>
                    <span>Día 2</span>
                    <b>{moneda(dato.precio_final)}</b>
                  </div>
                </div>

                <div className="comparacion-diferencia">
                  Diferencia:

                  <b className={
                    claseVariacion(dato.diferencia)
                  }>
                    {moneda(dato.diferencia)}
                  </b>
                </div>
              </article>
            ))}
          </section>

          <h2 className="comparacion-subtitulo">
            Visualización estadística
          </h2>

          <GraficosComparativos datos={ordenados} />

          <section className="comparacion-tabla">
            <div className="comparacion-tabla-titulo">
              <h2>Resultados detallados</h2>
              <p>
                Resultados obtenidos mediante SQL Server.
              </p>
            </div>

            <div className="comparacion-tabla-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Posición</th>
                    <th>Empresa</th>
                    <th>Ticker</th>
                    <th>Día 1</th>
                    <th>Día 2</th>
                    <th>Diferencia</th>
                    <th>Variación</th>
                    <th>Comportamiento</th>
                  </tr>
                </thead>

                <tbody>
                  {ordenados.map(dato => (
                    <tr key={dato.ticker}>
                      <td>{dato.posicion}</td>
                      <td>{dato.empresa}</td>
                      <td>{dato.ticker}</td>

                      <td>
                        {moneda(dato.precio_inicial)}
                      </td>

                      <td>
                        {moneda(dato.precio_final)}
                      </td>

                      <td className={
                        claseVariacion(dato.diferencia)
                      }>
                        {moneda(dato.diferencia)}
                      </td>

                      <td className={
                        claseVariacion(
                          dato.variacion_porcentual
                        )
                      }>
                        {porcentaje(
                          dato.variacion_porcentual
                        )}
                      </td>

                      <td className={
                        claseVariacion(
                          dato.variacion_porcentual
                        )
                      }>
                        {dato.comportamiento}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="comparacion-interpretacion">
            <h2>
              <Info size={21} />
              Interpretación de resultados
            </h2>

            <p>
              Entre el
              {' '}
              <b>{fechaVisible(periodoConsultado.inicio)}</b>
              {' '}
              y el
              {' '}
              <b>{fechaVisible(periodoConsultado.fin)}</b>,
              se analizaron {datos.length} acciones.
            </p>

            {Number(mejor.variacion_porcentual) ===
             Number(menor.variacion_porcentual) ? (
              <p>
                Todas las acciones registraron la misma
                variación porcentual:
                {' '}
                <b>
                  {porcentaje(mejor.variacion_porcentual)}
                </b>.
              </p>
            ) : (
              <>
                <p>
                  <b>{mejor.empresa}</b> presentó
                  la mayor variación porcentual del grupo,
                  con
                  {' '}
                  <b className={
                    claseVariacion(mejor.variacion_porcentual)
                  }>
                    {porcentaje(mejor.variacion_porcentual)}
                  </b>.
                </p>

                <p>
                  <b>{menor.empresa}</b> registró
                  la menor variación porcentual,
                  con
                  {' '}
                  <b className={
                    claseVariacion(menor.variacion_porcentual)
                  }>
                    {porcentaje(menor.variacion_porcentual)}
                  </b>.
                </p>
              </>
            )}

            <p>
              En total, {subieron} acciones aumentaron
              su precio, {bajaron} disminuyeron y
              {' '}{iguales} permanecieron sin cambios.
            </p>

            <p>
              La variación porcentual promedio simple
              de las empresas fue de
              {' '}
              <b className={claseVariacion(promedio)}>
                {porcentaje(promedio)}
              </b>.
            </p>

            <small>
              Análisis descriptivo de precios históricos.
              No constituye una predicción ni una
              recomendación de inversión.
            </small>
          </section>
        </>
      ) : (
        <div className="comparacion-cargando">
          Selecciona dos fechas válidas para comenzar.
        </div>
      )}

    </div>
  )
}
