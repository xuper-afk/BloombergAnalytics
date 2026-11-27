import { useEffect, useState } from 'react'

import {
  ShieldCheck,
  Database,
  FileSpreadsheet,
  CheckCircle2,
  Filter,
  RefreshCw,
  ArrowRight,
  Server,
  Info,
  FileJson,
} from 'lucide-react'

import api from '../services/api'

import type { CalidadResponse } from '../types/calidad'

import GraficosCalidad from '../components/GraficosCalidad'

import './CalidadDatos.css'

const reglas = [
  {
    codigo: 'R01',
    nombre: 'Fecha inválida',
    descripcion: 'Validación del formato y existencia de la fecha.',
  },
  {
    codigo: 'R02',
    nombre: 'Registro duplicado',
    descripcion: 'Validación de la combinación fecha y ticker.',
  },
  {
    codigo: 'R03',
    nombre: 'Día no bursátil',
    descripcion: 'Validación mediante el calendario bursátil NASDAQ.',
  },
  {
    codigo: 'R04',
    nombre: 'Valores nulos',
    descripcion: 'Verificación de campos financieros obligatorios.',
  },
  {
    codigo: 'R05',
    nombre: 'Valores numéricos inválidos',
    descripcion: 'Validación de datos numéricos y finitos.',
  },
  {
    codigo: 'R06',
    nombre: 'Precios inválidos',
    descripcion: 'Los precios deben ser mayores que cero.',
  },
  {
    codigo: 'R07',
    nombre: 'Volumen inválido',
    descripcion: 'El volumen debe ser un número entero positivo.',
  },
  {
    codigo: 'R08',
    nombre: 'Inconsistencia OHLC',
    descripcion: 'Validación de apertura, máximo, mínimo y cierre.',
  },
  {
    codigo: 'R09',
    nombre: 'Registro aceptado',
    descripcion: 'Registro que supera todas las validaciones anteriores.',
  },
]

function numero(valor: number) {
  return valor.toLocaleString('en-US')
}

function fechaVisible(fecha: string) {
  return fecha.slice(0, 10).split('-').reverse().join('/')
}

export default function CalidadDatos() {
  const [datos, setDatos] =
    useState<CalidadResponse | null>(null)

  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  async function cargarDatos() {
    setCargando(true)
    setError('')

    try {
      const respuesta =
        await api.get<CalidadResponse>('/calidad')

      setDatos(respuesta.data)
    } catch {
      setError(
        'No se pudo obtener el reporte de calidad.'
      )
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    const controlador = new AbortController()

    async function cargaInicial() {
      try {
        const respuesta =
          await api.get<CalidadResponse>('/calidad', { signal: controlador.signal })

        if (controlador.signal.aborted) return

        setDatos(respuesta.data)
      } catch {
        if (controlador.signal.aborted) return
        setError(
          'No se pudo obtener el reporte de calidad.'
        )
      } finally {
        if (!controlador.signal.aborted) setCargando(false)
      }
    }

    void cargaInicial()
    return () => controlador.abort()
  }, [])

  function cantidadRegla(codigo: string) {
    if (!datos) return 0

    if (codigo === 'R09') {
      return datos.resumen.registros_aceptados
    }

    return Object.entries(datos.motivos_exclusion)
      .filter(([clave]) =>
        clave.startsWith(`${codigo}_`)
      )
      .reduce((total, [, cantidad]) =>
        total + cantidad, 0
      )
  }

  const balanceCorrecto = datos
    ? datos.resumen.registros_originales ===
      datos.resumen.registros_aceptados +
      datos.resumen.registros_excluidos
    : false

  return (
    <div className="calidad-pagina">

      <header className="calidad-encabezado">
        <div>
          <div className="calidad-etiqueta">
            <ShieldCheck size={18} />
            GESTIÓN DE CALIDAD
          </div>

          <h1>Calidad de datos</h1>

          <p>
            Auditoría, validación y trazabilidad
            de las cotizaciones históricas.
          </p>
        </div>

        <button
          className="calidad-boton"
          disabled={cargando}
          onClick={() => void cargarDatos()}
        >
          <RefreshCw size={17} />
          Actualizar reporte
        </button>
      </header>

      {error && (
        <div className="calidad-error">{error}</div>
      )}

      {cargando && (
        <div className="calidad-cargando">
          Recuperando reporte de calidad...
        </div>
      )}

      {!cargando && datos && (
        <>
          <section className="calidad-indicadores">

            <article>
              <FileSpreadsheet color="#60a5fa" />
              <span>Registros originales</span>
              <strong>
                {numero(datos.resumen.registros_originales)}
              </strong>
              <small>Fuente original Bloomberg</small>
            </article>

            <article>
              <CheckCircle2 color="#22c55e" />
              <span>Registros aceptados</span>
              <strong className="calidad-verde">
                {numero(datos.resumen.registros_aceptados)}
              </strong>
              <small>Cotizaciones válidas</small>
            </article>

            <article>
              <Filter color="#f59e0b" />
              <span>Registros excluidos</span>
              <strong className="calidad-amarillo">
                {numero(datos.resumen.registros_excluidos)}
              </strong>
              <small>Excluidos durante el ETL</small>
            </article>

            <article>
              <ShieldCheck color="#22c55e" />
              <span>Tasa de aceptación</span>
              <strong className="calidad-verde">
                {datos.resumen.porcentaje_aceptacion.toFixed(2)}%
              </strong>
              <small>Registros que superaron las reglas</small>
            </article>

          </section>

          <section className="calidad-balance">
            <ShieldCheck
              size={25}
              color={balanceCorrecto ? '#22c55e' : '#ef4444'}
            />

            <div>
              <strong>
                {balanceCorrecto
                  ? 'Balance de registros consistente'
                  : 'Inconsistencia en el balance'}
              </strong>

              <p>
                {numero(datos.resumen.registros_originales)}
                {' = '}
                {numero(datos.resumen.registros_aceptados)}
                {' + '}
                {numero(datos.resumen.registros_excluidos)}
              </p>
            </div>
          </section>

          <GraficosCalidad datos={datos} />

          <section className="calidad-panel">
            <h2>Proceso ETL</h2>

            <p>
              Flujo de extracción, transformación y carga
              de los datos históricos.
            </p>

            <div className="calidad-etl">

              <article>
                <FileSpreadsheet size={32} color="#22c55e" />
                <h3>Extracción</h3>
                <strong>
                  {numero(datos.resumen.registros_originales)}
                </strong>
                <span>Archivo Excel de Bloomberg</span>
              </article>

              <ArrowRight className="calidad-etl-flecha" />

              <article>
                <Filter size={32} color="#f59e0b" />
                <h3>Transformación</h3>
                <strong>
                  {numero(datos.resumen.registros_excluidos)}
                </strong>
                <span>Registros excluidos</span>
              </article>

              <ArrowRight className="calidad-etl-flecha" />

              <article>
                <Database size={32} color="#60a5fa" />
                <h3>Carga</h3>
                <strong>
                  {numero(datos.resumen.registros_aceptados)}
                </strong>
                <span>Registros válidos para SQL Server</span>
              </article>

            </div>
          </section>

          <section className="calidad-panel">
            <h2>Calidad por empresa</h2>

            <p>
              Resultados individuales del procesamiento.
            </p>

            <div className="calidad-tabla-scroll">
              <table className="calidad-tabla">
                <thead>
                  <tr>
                    <th>Empresa</th>
                    <th>Originales</th>
                    <th>Aceptados</th>
                    <th>Excluidos</th>
                    <th>Aceptación</th>
                  </tr>
                </thead>

                <tbody>
                  {datos.empresas.map(empresa => (
                    <tr key={empresa.ticker}>
                      <td>{empresa.ticker}</td>

                      <td>
                        {numero(empresa.registros_originales)}
                      </td>

                      <td className="calidad-verde">
                        {numero(empresa.registros_aceptados)}
                      </td>

                      <td className="calidad-amarillo">
                        {numero(empresa.registros_excluidos)}
                      </td>

                      <td>
                        <div className="calidad-progreso">
                          <div
                            style={{
                              width: `${empresa.porcentaje_aceptacion}%`,
                            }}
                          />
                        </div>

                        <span>
                          {empresa.porcentaje_aceptacion.toFixed(2)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="calidad-panel">
            <h2>Reglas de validación</h2>

            <p>
              Reglas utilizadas durante la transformación
              y clasificación de registros.
            </p>

            <div className="calidad-tabla-scroll">
              <table className="calidad-tabla">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Regla</th>
                    <th>Descripción</th>
                    <th>Registros clasificados</th>
                  </tr>
                </thead>

                <tbody>
                  {reglas.map(regla => (
                    <tr key={regla.codigo}>
                      <td>
                        <span className="calidad-codigo">
                          {regla.codigo}
                        </span>
                      </td>

                      <td>{regla.nombre}</td>

                      <td>{regla.descripcion}</td>

                      <td
                        className={
                          regla.codigo === 'R09'
                            ? 'calidad-verde'
                            : cantidadRegla(regla.codigo) > 0
                              ? 'calidad-amarillo'
                              : ''
                        }
                      >
                        {numero(cantidadRegla(regla.codigo))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <small className="calidad-nota">
              Las cantidades representan la clasificación
              final del proceso ETL, no necesariamente
              todas las incidencias simultáneas.
            </small>
          </section>

          <section className="calidad-panel">
            <h2>Trazabilidad de datos</h2>

            <div className="calidad-trazabilidad">
              <article>
                <FileSpreadsheet color="#22c55e" />
                <div>
                  <span>Fuente original</span>
                  <strong>{datos.fuente}</strong>
                  <small>data/raw/BLOOMBERG_datos.xlsx</small>
                </div>
              </article>

              <article>
                <CheckCircle2 color="#22c55e" />
                <div>
                  <span>Datos procesados</span>
                  <strong>CSV de cotizaciones válidas</strong>
                  <small>
                    data/processed/cotizaciones_limpias.csv
                  </small>
                </div>
              </article>

              <article>
                <Filter color="#f59e0b" />
                <div>
                  <span>Datos excluidos</span>
                  <strong>CSV de registros rechazados</strong>
                  <small>
                    data/rejected/cotizaciones_rechazadas.csv
                  </small>
                </div>
              </article>

              <article>
                <FileJson color="#a78bfa" />
                <div>
                  <span>Reporte de auditoría</span>
                  <strong>Reporte JSON</strong>
                  <small>
                    data/processed/reporte_calidad.json
                  </small>
                </div>
              </article>

              <article>
                <Server color="#60a5fa" />
                <div>
                  <span>Destino de almacenamiento</span>
                  <strong>SQL Server</strong>
                  <small>BloombergAnalytics</small>
                </div>
              </article>
            </div>
          </section>

          <section className="calidad-panel calidad-interpretacion">
            <h2>
              <Info size={21} />
              Interpretación de calidad
            </h2>

            <p>
              Se procesaron
              {' '}
              <b>
                {numero(datos.resumen.registros_originales)}
              </b>
              {' '}
              registros originales correspondientes al
              periodo comprendido entre el
              {' '}
              {fechaVisible(datos.periodo.inicio)}
              {' '}
              y el
              {' '}
              {fechaVisible(datos.periodo.fin)}.
            </p>

            <p>
              El proceso de validación aceptó el
              {' '}
              <b className="calidad-verde">
                {datos.resumen.porcentaje_aceptacion.toFixed(2)}%
              </b>
              {' '}
              de los registros originales.
            </p>

            <p>
              Se clasificaron
              {' '}
              <b className="calidad-amarillo">
                {numero(cantidadRegla('R03'))}
              </b>
              {' '}
              registros como correspondientes a días
              no bursátiles.
            </p>

            <p>
              Los registros excluidos se conservan
              por separado para garantizar la trazabilidad
              del procesamiento.
            </p>

            <small>
              La tasa de aceptación mide el cumplimiento
              de las reglas implementadas. No garantiza
              por sí sola la exactitud financiera de la fuente.
            </small>
          </section>

          <footer className="calidad-footer">
            Reporte generado:
            {' '}
            {new Date(datos.fecha_generacion)
              .toLocaleString('es-PE', {
                timeZone: 'America/Lima',
              })}
            {' — Hora de Perú'}
          </footer>
        </>
      )}

    </div>
  )
}
