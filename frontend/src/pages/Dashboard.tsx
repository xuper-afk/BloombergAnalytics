import { useEffect, useState } from 'react'
import {
  Building2, Database, CalendarDays, TrendingUp,
  TrendingDown, RefreshCw, Activity,
} from 'lucide-react'
import { obtenerResumen, obtenerUltimas } from '../services/api'
import type { Resumen, Cotizacion } from '../types/finanzas'

const formatoNumero = (valor: number) =>
  Number(valor).toLocaleString('en-US')
const formatoPrecio = (valor: number) =>
  Number(valor).toLocaleString('en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: 2,
  })

export default function Dashboard() {
  const [resumen, setResumen] = useState<Resumen | null>(null)
  const [cotizaciones, setCotizaciones] = useState<Cotizacion[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargarDatos = async () => {
    setCargando(true)
    setError('')
    try {
      const [datosResumen, datosCotizaciones] = await Promise.all([
        obtenerResumen(), obtenerUltimas(),
      ])
      setResumen(datosResumen)
      setCotizaciones(datosCotizaciones)
    } catch {
      setError('No se pudieron obtener los datos. Verifica FastAPI y SQL Server.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    let activo = true
    async function cargaInicial() {
      try {
        const [datosResumen, datosCotizaciones] = await Promise.all([
          obtenerResumen(), obtenerUltimas(),
        ])
        if (!activo) return
        setResumen(datosResumen)
        setCotizaciones(datosCotizaciones)
      } catch {
        if (activo) setError('No se pudieron obtener los datos. Verifica FastAPI y SQL Server.')
      } finally {
        if (activo) setCargando(false)
      }
    }
    void cargaInicial()
    return () => { activo = false }
  }, [])

  return (
    <div className="dashboard">
      <div className="page-heading">
        <div>
          <p className="eyebrow">INTELIGENCIA FINANCIERA</p>
          <h1>Dashboard financiero</h1>
          <p>Análisis histórico de acciones · NASDAQ · USD</p>
        </div>
        <button className="refresh-button" onClick={cargarDatos} disabled={cargando}>
          <RefreshCw size={17} />
          Actualizar
        </button>
      </div>
      {cargando && <div className="message">Cargando información de SQL Server...</div>}
      {error && <div className="error-message">{error}</div>}
      {resumen && (
        <div className="stats-grid">
          <div className="stat-card">
            <Building2 size={22} />
            <span>Empresas analizadas</span>
            <h2>{resumen.total_empresas}</h2>
          </div>
          <div className="stat-card">
            <Database size={22} />
            <span>Cotizaciones históricas</span>
            <h2>{formatoNumero(resumen.total_cotizaciones)}</h2>
          </div>
          <div className="stat-card">
            <CalendarDays size={22} />
            <span>Sesiones bursátiles</span>
            <h2>{formatoNumero(resumen.sesiones_bursatiles)}</h2>
          </div>
          <div className="stat-card">
            <Activity size={22} />
            <span>Última actualización de datos</span>
            <h2 className="date-value">{resumen.ultima_fecha}</h2>
          </div>
        </div>
      )}
      <div className="section-heading">
        <h2>Resumen del mercado</h2>
        <span>Últimas cotizaciones históricas</span>
      </div>
      <div className="stock-grid">
        {cotizaciones.map((accion) => {
          const positiva = accion.variacion_porcentual >= 0
          return (
            <article className="stock-card" key={accion.ticker}>
              <div className="stock-heading">
                <div className={`stock-symbol ${accion.ticker.toLowerCase()}`}>
                  {accion.ticker}
                </div>
                <span className={positiva ? 'positive' : 'negative'}>
                  {positiva ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
                </span>
              </div>
              <h3>{accion.empresa}</h3>
              <div className="stock-price">{formatoPrecio(accion.cierre)}</div>
              <div className={positiva ? 'positive' : 'negative'}>
                {positiva ? '+' : ''}
                {Number(accion.variacion_porcentual).toFixed(2)}%
                <small> Apertura a cierre</small>
              </div>
              <div className="stock-details">
                <div><span>Apertura</span><strong>{formatoPrecio(accion.apertura)}</strong></div>
                <div><span>Máximo</span><strong>{formatoPrecio(accion.maximo)}</strong></div>
                <div><span>Mínimo</span><strong>{formatoPrecio(accion.minimo)}</strong></div>
                <div><span>Volumen</span><strong>{formatoNumero(accion.volumen)}</strong></div>
              </div>
              <div className="stock-footer">Sesión: {accion.fecha}</div>
            </article>
          )
        })}
      </div>
      {resumen && (
        <div className="information-panel">
          <Database size={26} />
          <div>
            <h3>Información histórica de Bloomberg</h3>
            <p>Periodo disponible: {resumen.primera_fecha}{' — '}{resumen.ultima_fecha}</p>
            <p>Datos procesados, validados y almacenados en Microsoft SQL Server.</p>
          </div>
        </div>
      )}
    </div>
  )
}
