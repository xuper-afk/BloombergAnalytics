
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts'

import type { Comparacion } from '../types/finanzas'
import './GraficosComparativos.css'

interface Props {
  datos: Comparacion[]
}

const estiloTooltip = {
  backgroundColor: '#111827',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#f8fafc',
}

export default function GraficosComparativos({
  datos,
}: Props) {
  const registros = datos.map(dato => ({
    ticker: dato.ticker,
    inicial: Number(dato.precio_inicial),
    final: Number(dato.precio_final),
    variacion: Number(dato.variacion_porcentual),
    diferencia: Number(dato.diferencia),
  }))

  return (
    <div className="graficos-comparativos">

      <section className="comparativo-grafico">
        <h2>Comparación de precios de cierre</h2>

        <p>
          Precio de cada acción en las dos fechas seleccionadas.
        </p>

        <div className="comparativo-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={registros}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#263244"
                vertical={false}
              />

              <XAxis
                dataKey="ticker"
                stroke="#94a3b8"
              />

              <YAxis
                stroke="#94a3b8"
                tickFormatter={v => `$${v}`}
              />

              <Tooltip
                contentStyle={estiloTooltip}
                itemStyle={{ color: '#e2e8f0' }}
                formatter={v =>
                  `$${Number(v).toFixed(4)}`
                }
                cursor={{ fill: '#1e293b' }}
              />

              <Legend />

              <Bar
                dataKey="inicial"
                name="Día 1"
                fill="#3b82f6"
                radius={[5, 5, 0, 0]}
                maxBarSize={70}
              />

              <Bar
                dataKey="final"
                name="Día 2"
                fill="#a78bfa"
                radius={[5, 5, 0, 0]}
                maxBarSize={70}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="comparativo-grafico">
        <h2>Variación porcentual</h2>

        <p>
          Rendimiento del precio entre las fechas seleccionadas.
        </p>

        <div className="comparativo-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={registros}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#263244"
                vertical={false}
              />

              <XAxis
                dataKey="ticker"
                stroke="#94a3b8"
              />

              <YAxis
                stroke="#94a3b8"
                tickFormatter={v => `${v}%`}
              />

              <Tooltip
                contentStyle={estiloTooltip}
                itemStyle={{ color: '#e2e8f0' }}
                formatter={v =>
                  `${Number(v).toFixed(4)}%`
                }
                cursor={{ fill: '#1e293b' }}
              />

              <ReferenceLine
                y={0}
                stroke="#94a3b8"
              />

              <Bar
                dataKey="variacion"
                name="Variación porcentual"
                maxBarSize={90}
              >
                {registros.map(dato => (
                  <Cell
                    key={dato.ticker}
                    fill={
                      dato.variacion > 0
                        ? '#22c55e'
                        : dato.variacion < 0
                          ? '#ef4444'
                          : '#94a3b8'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="comparativo-grafico comparativo-ancho">
        <h2>Diferencia monetaria por acción</h2>

        <p>
          Aumento o disminución del precio de cierre en USD.
        </p>

        <div className="comparativo-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={registros}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#263244"
                vertical={false}
              />

              <XAxis
                dataKey="ticker"
                stroke="#94a3b8"
              />

              <YAxis
                stroke="#94a3b8"
                tickFormatter={v => `$${v}`}
              />

              <Tooltip
                contentStyle={estiloTooltip}
                itemStyle={{ color: '#e2e8f0' }}
                formatter={v =>
                  `$${Number(v).toFixed(4)}`
                }
                cursor={{ fill: '#1e293b' }}
              />

              <ReferenceLine
                y={0}
                stroke="#94a3b8"
              />

              <Bar
                dataKey="diferencia"
                name="Diferencia monetaria"
                maxBarSize={100}
              >
                {registros.map(dato => (
                  <Cell
                    key={dato.ticker}
                    fill={
                      dato.diferencia > 0
                        ? '#22c55e'
                        : dato.diferencia < 0
                          ? '#ef4444'
                          : '#94a3b8'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  )
}
