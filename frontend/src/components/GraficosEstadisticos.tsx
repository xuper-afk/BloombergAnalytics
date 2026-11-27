
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell,
} from 'recharts'

import type {
  AnalisisEstadisticoResponse,
  Boxplot,
  Ticker,
} from '../types/estadisticas'

import './GraficosEstadisticos.css'

interface Props {
  datos: AnalisisEstadisticoResponse
}

const tickers: Ticker[] = ['AAPL', 'MSFT', 'INTC']

const colores: Record<Ticker, string> = {
  AAPL: '#60a5fa',
  MSFT: '#22c55e',
  INTC: '#a78bfa',
}

const tooltip = {
  backgroundColor: '#111827',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#f8fafc',
}

function DiagramaCajas({ datos }: { datos: Boxplot[] }) {
  if (!datos.length) return null

  const ancho = 700
  const alto = 340

  const minimo = Math.min(
    ...datos.map(d => d.minimo)
  )

  const maximo = Math.max(
    ...datos.map(d => d.maximo)
  )

  const rango = maximo - minimo || 1

  const inferior = minimo - rango * 0.08
  const superior = maximo + rango * 0.08

  function y(valor: number) {
    return 25 +
      ((superior - valor) /
        (superior - inferior)) * 260
  }

  const marcas = Array.from(
    { length: 6 },
    (_, i) =>
      inferior + ((superior - inferior) * i) / 5
  )

  return (
    <svg
      viewBox={`0 0 ${ancho} ${alto}`}
      className="estadistico-boxplot"
      role="img"
      aria-label="Diagrama de cajas y bigotes de rendimientos"
    >
      {marcas.map((valor, i) => (
        <g key={i}>
          <line
            x1={65}
            x2={680}
            y1={y(valor)}
            y2={y(valor)}
            stroke="#263244"
            strokeDasharray="4 4"
          />

          <text
            x={55}
            y={y(valor) + 4}
            textAnchor="end"
            fill="#94a3b8"
            fontSize="12"
          >
            {valor.toFixed(1)}%
          </text>
        </g>
      ))}

      {datos.map((dato, i) => {
        const x = 170 + i * 205
        const color = colores[dato.ticker]

        return (
          <g key={dato.ticker}>
            <line
              x1={x}
              x2={x}
              y1={y(dato.bigote_superior)}
              y2={y(dato.bigote_inferior)}
              stroke={color}
              strokeWidth={2}
            />

            <line
              x1={x - 25}
              x2={x + 25}
              y1={y(dato.bigote_superior)}
              y2={y(dato.bigote_superior)}
              stroke={color}
              strokeWidth={2}
            />

            <line
              x1={x - 25}
              x2={x + 25}
              y1={y(dato.bigote_inferior)}
              y2={y(dato.bigote_inferior)}
              stroke={color}
              strokeWidth={2}
            />

            <rect
              x={x - 42}
              y={y(dato.q3)}
              width={84}
              height={Math.max(
                1,
                y(dato.q1) - y(dato.q3)
              )}
              fill={color}
              fillOpacity={0.35}
              stroke={color}
              strokeWidth={2}
              rx={3}
            />

            <line
              x1={x - 42}
              x2={x + 42}
              y1={y(dato.mediana)}
              y2={y(dato.mediana)}
              stroke="#ffffff"
              strokeWidth={2}
            />

            {dato.valores_atipicos.map((valor, j) => (
              <circle
                key={j}
                cx={x}
                cy={y(valor)}
                r={3}
                fill={color}
                opacity={0.6}
              >
                <title>
                  {dato.ticker}: {valor.toFixed(4)}%
                </title>
              </circle>
            ))}

            <text
              x={x}
              y={310}
              textAnchor="middle"
              fill="#e2e8f0"
              fontSize="14"
            >
              {dato.ticker}
            </text>

            <text
              x={x}
              y={329}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="11"
            >
              {dato.cantidad_atipicos} atípicos
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function colorCorrelacion(valor: number | null) {
  if (valor === null) return '#334155'

  return valor >= 0
    ? `rgba(34, 197, 94, ${0.12 + Math.abs(valor) * 0.7})`
    : `rgba(239, 68, 68, ${0.12 + Math.abs(valor) * 0.7})`
}

export default function GraficosEstadisticos({
  datos,
}: Props) {
  return (
    <div className="estadisticos-grid">

      <section className="estadistico-card estadistico-completo">
        <h2>Evolución comparativa normalizada</h2>
        <p>
          Las tres empresas parten de una base común de 100.
        </p>

        <div className="estadistico-chart estadistico-grande">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={datos.evolucion}>
              <CartesianGrid
                stroke="#263244"
                strokeDasharray="3 3"
              />

              <XAxis
                dataKey="fecha"
                stroke="#94a3b8"
                minTickGap={45}
                tickFormatter={v => String(v).slice(0, 7)}
              />

              <YAxis stroke="#94a3b8" />

              <Tooltip
                contentStyle={tooltip}
                formatter={v => Number(v).toFixed(2)}
              />

              <Legend />

              <ReferenceLine
                y={100}
                stroke="#94a3b8"
                strokeDasharray="5 5"
              />

              {tickers.map(ticker => (
                <Line
                  key={ticker}
                  type="linear"
                  dataKey={ticker}
                  stroke={colores[ticker]}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="estadistico-card estadistico-completo">
        <h2>Distribución de rendimientos diarios</h2>

        <p>
          Histograma de frecuencias con 30 intervalos comunes.
        </p>

        <div className="estadistico-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={datos.histogramas}>
              <CartesianGrid
                stroke="#263244"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="intervalo"
                stroke="#94a3b8"
                interval={4}
                tick={{ fontSize: 10 }}
              />

              <YAxis
                stroke="#94a3b8"
                allowDecimals={false}
              />

              <Tooltip contentStyle={tooltip} />

              <Legend />

              {tickers.map(ticker => (
                <Bar
                  key={ticker}
                  dataKey={ticker}
                  fill={colores[ticker]}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="estadistico-card">
        <h2>Rendimiento acumulado</h2>
        <p>Variación porcentual entre el primer y último cierre.</p>

        <div className="estadistico-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={datos.estadisticas}>
              <CartesianGrid
                stroke="#263244"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis dataKey="ticker" stroke="#94a3b8" />

              <YAxis
                stroke="#94a3b8"
                tickFormatter={v => `${v}%`}
              />

              <Tooltip
                contentStyle={tooltip}
                formatter={v => `${Number(v).toFixed(4)}%`}
              />

              <ReferenceLine y={0} stroke="#94a3b8" />

              <Bar
                dataKey="rendimiento_acumulado"
                name="Rendimiento"
                maxBarSize={85}
              >
                {datos.estadisticas.map(d => (
                  <Cell
                    key={d.ticker}
                    fill={colores[d.ticker]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="estadistico-card">
        <h2>Volatilidad histórica anualizada</h2>
        <p>Desviación estándar diaria multiplicada por √252.</p>

        <div className="estadistico-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={datos.estadisticas}>
              <CartesianGrid
                stroke="#263244"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis dataKey="ticker" stroke="#94a3b8" />

              <YAxis
                stroke="#94a3b8"
                tickFormatter={v => `${v}%`}
              />

              <Tooltip
                contentStyle={tooltip}
                formatter={v => `${Number(v).toFixed(4)}%`}
              />

              <Bar
                dataKey="volatilidad_anualizada"
                name="Volatilidad"
                maxBarSize={85}
              >
                {datos.estadisticas.map(d => (
                  <Cell
                    key={d.ticker}
                    fill={colores[d.ticker]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="estadistico-card estadistico-completo">
        <h2>Diagrama de cajas y bigotes</h2>

        <p>
          Cuartiles, mediana, dispersión y valores atípicos.
          Método de Tukey: 1.5 × IQR.
        </p>

        <DiagramaCajas datos={datos.boxplot} />

        <div className="estadistico-tabla-scroll">
          <table className="estadistico-tabla">
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Q1</th>
                <th>Mediana</th>
                <th>Q3</th>
                <th>IQR</th>
                <th>Atípicos</th>
              </tr>
            </thead>

            <tbody>
              {datos.boxplot.map(d => (
                <tr key={d.ticker}>
                  <td>{d.ticker}</td>
                  <td>{d.q1.toFixed(4)}%</td>
                  <td>{d.mediana.toFixed(4)}%</td>
                  <td>{d.q3.toFixed(4)}%</td>
                  <td>{d.rango_intercuartil.toFixed(4)}</td>
                  <td>{d.cantidad_atipicos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="estadistico-card">
        <h2>Matriz de correlación de Pearson</h2>

        <p>
          Relación lineal entre los rendimientos diarios.
        </p>

        <div className="estadistico-matriz">
          <div />

          {tickers.map(ticker => (
            <strong key={ticker}>{ticker}</strong>
          ))}

          {datos.correlacion.map(fila => (
            <div
              key={fila.ticker}
              className="estadistico-matriz-fila"
            >
              <strong>{fila.ticker}</strong>

              {tickers.map(ticker => (
                <div
                  key={ticker}
                  className="estadistico-matriz-celda"
                  style={{
                    background: colorCorrelacion(
                      fila[ticker]
                    ),
                  }}
                >
                  {fila[ticker] === null
                    ? 'N/D'
                    : fila[ticker].toFixed(4)}
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="estadistico-correlacion-leyenda">
          <span>-1 Negativa</span>
          <span>0 Sin relación lineal</span>
          <span>+1 Positiva</span>
        </div>
      </section>

      <section className="estadistico-card">
        <h2>Comportamiento de las sesiones</h2>

        <p>
          Frecuencia de rendimientos positivos, negativos y neutros.
        </p>

        <div className="estadistico-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={datos.estadisticas}>
              <CartesianGrid
                stroke="#263244"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis dataKey="ticker" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" allowDecimals={false} />
              <Tooltip contentStyle={tooltip} />
              <Legend />

              <Bar
                dataKey="sesiones_positivas"
                name="Positivas"
                stackId="sesiones"
                fill="#22c55e"
              />

              <Bar
                dataKey="sesiones_negativas"
                name="Negativas"
                stackId="sesiones"
                fill="#ef4444"
              />

              <Bar
                dataKey="sesiones_neutrales"
                name="Neutras"
                stackId="sesiones"
                fill="#94a3b8"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

    </div>
  )
}
