import {
  Component,
  useEffect,
  useState,
  lazy,
  Suspense,
} from 'react'

import type {
  ComponentType,
  ReactNode,
  ErrorInfo,
} from 'react'

import {
  AlertTriangle,
  RefreshCw,
} from 'lucide-react'

import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'

import { obtenerEstado } from './services/api'

import './App.css'


// ==========================================
// CARGA DIFERIDA DE MODULOS
// ==========================================

const MercadoHistorico = lazy(
  () => import('./pages/MercadoHistorico')
)

const CompararAcciones = lazy(
  () => import('./pages/CompararAcciones')
)

const AnalisisEstadistico = lazy(
  () => import('./pages/AnalisisEstadistico')
)

const CalidadDatos = lazy(
  () => import('./pages/CalidadDatos')
)

const BaseDatos = lazy(
  () => import('./pages/BaseDatos')
)

const ExportarReportes = lazy(
  () => import('./pages/ExportarReportes')
)


// ==========================================
// CONTROL DE ERRORES
// ==========================================

interface ErrorProps {
  children: ReactNode
}

interface ErrorState {
  error: boolean
}

class LimiteErrores extends Component<
  ErrorProps,
  ErrorState
> {

  state: ErrorState = {
    error: false,
  }

  static getDerivedStateFromError(): ErrorState {

    return {
      error: true,
    }
  }

  componentDidCatch(
    error: Error,
    informacion: ErrorInfo
  ) {

    console.error(
      'Error en Bloomberg Analytics:',
      error,
      informacion
    )
  }

  render() {

    if (this.state.error) {

      return (

        <div
          role="alert"
          style={{
            padding: '60px 20px',
            textAlign: 'center',
          }}
        >

          <AlertTriangle
            size={48}
            color="#f59e0b"
            style={{
              margin: '0 auto 20px',
            }}
          />

          <h2
            style={{
              fontSize: '22px',
              color: '#f8fafc',
              marginBottom: '12px',
            }}
          >
            No se pudo cargar el módulo
          </h2>

          <p
            style={{
              color: '#94a3b8',
              marginBottom: '24px',
            }}
          >
            Ocurrió un error inesperado.
            Puedes seleccionar otro módulo
            o recargar la aplicación.
          </p>

          <button
            onClick={() => window.location.reload()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              background: '#2563eb',
              color: '#ffffff',
              padding: '12px 20px',
              borderRadius: '8px',
            }}
          >

            <RefreshCw size={17} />

            Recargar aplicación

          </button>

        </div>
      )
    }

    return this.props.children
  }
}


// ==========================================
// MODULOS DISPONIBLES
// ==========================================

const paginas: Record<string, {
  nombre: string
  componente: ComponentType
}> = {

  dashboard: {
    nombre: 'Dashboard',
    componente: Dashboard,
  },

  mercado: {
    nombre: 'Mercado histórico',
    componente: MercadoHistorico,
  },

  comparacion: {
    nombre: 'Comparar acciones',
    componente: CompararAcciones,
  },

  estadisticas: {
    nombre: 'Análisis estadístico',
    componente: AnalisisEstadistico,
  },

  calidad: {
    nombre: 'Calidad de datos',
    componente: CalidadDatos,
  },

  database: {
    nombre: 'Base de datos',
    componente: BaseDatos,
  },

  reportes: {
    nombre: 'Exportar reportes',
    componente: ExportarReportes,
  },
}


// ==========================================
// APLICACION PRINCIPAL
// ==========================================

function App() {

  const [pagina, setPagina] =
    useState('dashboard')

  const [servidorOnline, setServidorOnline] =
    useState<boolean | null>(null)

  useEffect(() => {

    let activo = true

    async function verificarServidor() {

      try {

        const estado = await obtenerEstado()

        if (activo) {

          setServidorOnline(
            estado.api === 'online' &&
            estado.sql_server === 'online'
          )
        }

      } catch {

        if (activo) {
          setServidorOnline(false)
        }
      }
    }

    void verificarServidor()

    const intervalo = window.setInterval(
      verificarServidor,
      30000
    )

    return () => {

      activo = false

      window.clearInterval(intervalo)
    }

  }, [])

  function cambiarPagina(nuevaPagina: string) {

    if (!paginas[nuevaPagina]) return

    setPagina(nuevaPagina)

    window.scrollTo(0, 0)
  }

  const paginaActual =
    paginas[pagina] ?? paginas.dashboard

  const ComponenteActual =
    paginaActual.componente

  return (

    <div className="app-layout">

      <Sidebar
        pagina={pagina}
        cambiarPagina={cambiarPagina}
      />

      <main className="main-content">

        <header className="topbar">

          <div className="breadcrumb">

            Plataforma / {paginaActual.nombre}

          </div>

          <div className="topbar-actions">

            <div
              role="status"
              className={
                servidorOnline === true
                  ? 'server-online'
                  : servidorOnline === false
                    ? 'server-offline'
                    : ''
              }
              style={
                servidorOnline === null
                  ? {
                      color: '#94a3b8',
                      fontSize: '12px',
                    }
                  : undefined
              }
            >

              {servidorOnline !== null && (
                <span className="status-dot" />
              )}

              {
                servidorOnline === null
                  ? 'Verificando conexión...'
                  : servidorOnline
                    ? 'SQL Server Online'
                    : 'SQL Server Offline'
              }

            </div>

          </div>

        </header>

        <LimiteErrores key={pagina}>

          <Suspense
            fallback={
              <div
                style={{
                  padding: '60px',
                  textAlign: 'center',
                  color: '#94a3b8',
                }}
              >
                Cargando módulo...
              </div>
            }
          >

            <ComponenteActual />

          </Suspense>

        </LimiteErrores>

      </main>

    </div>
  )
}

export default App