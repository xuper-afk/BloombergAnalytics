
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'

import type { CalidadResponse } from '../types/calidad'

import './GraficosCalidad.css'

interface Props {
  datos: CalidadResponse
}

const colores = ['#22c55e', '#f59e0b']

const tooltip = {
  backgroundColor: '#111827',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#f8fafc',
}

export default function GraficosCalidad({ datos }: Props) {
  const distribucion = [
    {
      nombre: 'Aceptados',
      cantidad: datos.resumen.registros_aceptados,
    },
    {
      nombre: 'Excluidos',
      cantidad: datos.resumen.registros_excluidos,
    },
  ]

  const motivos = Object.entries(
    datos.motivos_exclusion
  ).map(([motivo, cantidad]) => ({
    motivo: motivo.replaceAll('_', ' '),
    cantidad,
  }))

  return (
    <div className="calidad-graficos">

      <section className="calidad-grafico">
        <h2>Distribución de registros</h2>

        <p>
          Proporción de registros aceptados y excluidos
          durante el procesamiento ETL.
        </p>

        <div className="calidad-chart">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={distribucion}
                dataKey="cantidad"
                nameKey="nombre"
                innerRadius={75}
                outerRadius={115}
                paddingAngle={3}
                stroke="none"
              >
                {distribucion.map((d, i) => (
                  <Cell
                    key={d.nombre}
                    fill={colores[i]}
                  />
                ))}
              </Pie>

              <Tooltip contentStyle={tooltip} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>

          <div className="calidad-donut-centro">
            <strong>
              {datos.resumen.porcentaje_aceptacion.toFixed(2)}%
            </strong>

            <span>Aceptación</span>
          </div>
        </div>
      </section>

      <section className="calidad-grafico">
        <h2>Calidad por empresa</h2>

        <p>
          Comparación de registros procesados
          para Apple, Microsoft e Intel.
        </p>

        <div className="calidad-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={datos.empresas}>
              <CartesianGrid
                stroke="#263244"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="ticker"
                stroke="#94a3b8"
              />

              <YAxis
                stroke="#94a3b8"
                allowDecimals={false}
              />

              <Tooltip contentStyle={tooltip} />

              <Legend />

              <Bar
                dataKey="registros_aceptados"
                name="Aceptados"
                stackId="registros"
                fill="#22c55e"
                maxBarSize={80}
              />

              <Bar
                dataKey="registros_excluidos"
                name="Excluidos"
                stackId="registros"
                fill="#f59e0b"
                maxBarSize={80}
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="calidad-grafico calidad-grafico-ancho">
        <h2>Motivos de exclusión</h2>

        <p>
          Frecuencia de registros excluidos según
          las reglas de validación.
        </p>

        {motivos.length > 0 ? (
          <div className="calidad-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={motivos}>
                <CartesianGrid
                  stroke="#263244"
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis
                  dataKey="motivo"
                  stroke="#94a3b8"
                  tick={{ fontSize: 11 }}
                />

                <YAxis
                  stroke="#94a3b8"
                  allowDecimals={false}
                />

                <Tooltip contentStyle={tooltip} />

                <Bar
                  dataKey="cantidad"
                  name="Registros excluidos"
                  fill="#f59e0b"
                  maxBarSize={130}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p>No se registraron exclusiones.</p>
        )}
      </section>

    </div>
  )
}
