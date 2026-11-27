import {
  LayoutDashboard,
  ChartCandlestick,
  ChartNoAxesCombined,
  Database,
  ShieldCheck,
  FileDown,
  Activity,
  BarChart3,
} from 'lucide-react'

interface Props {
  pagina: string
  cambiarPagina: (pagina: string) => void
}

const opciones = [
  {
    id: 'dashboard',
    nombre: 'Dashboard',
    icono: LayoutDashboard,
  },
  {
    id: 'mercado',
    nombre: 'Mercado histórico',
    icono: ChartCandlestick,
  },
  {
    id: 'comparacion',
    nombre: 'Comparar acciones',
    icono: ChartNoAxesCombined,
  },
  {
    id: 'estadisticas',
    nombre: 'Análisis estadístico',
    icono: BarChart3,
  },
  {
    id: 'calidad',
    nombre: 'Calidad de datos',
    icono: ShieldCheck,
  },
  {
    id: 'database',
    nombre: 'Base de datos',
    icono: Database,
  },
  {
    id: 'reportes',
    nombre: 'Exportar reportes',
    icono: FileDown,
  },
]

export default function Sidebar({
  pagina,
  cambiarPagina,
}: Props) {

  return (

    <aside className="sidebar">

      <div className="brand">

        <div className="brand-icon">
          <Activity size={28} />
        </div>

        <div>
          <h2>Bloomberg</h2>
          <span>ANALYTICS</span>
        </div>

      </div>

      <div className="menu-label">
        PLATAFORMA
      </div>

      <nav>

        {opciones.map(opcion => {

          const Icono = opcion.icono

          return (

            <button
              key={opcion.id}
              className={
                `nav-item ${
                  pagina === opcion.id
                    ? 'active'
                    : ''
                }`
              }
              title={opcion.nombre}
              aria-current={
                pagina === opcion.id
                  ? 'page'
                  : undefined
              }
              onClick={() =>
                cambiarPagina(opcion.id)
              }
            >

              <Icono size={20} />

              <span>{opcion.nombre}</span>

            </button>
          )
        })}

      </nav>

      <div className="sidebar-footer">

        <span className="status-dot" />

        <div>
          <strong>Bloomberg Analytics</strong>
          <small>Versión 1.0.0</small>
        </div>

      </div>

    </aside>
  )
}