import { useState } from 'react'

import {
  formatoTipo,
} from '../types/administracion'

import type {
  AdministracionResponse,
} from '../types/administracion'

import './DiagramaER.css'

interface Props {
  datos: AdministracionResponse
}

const posiciones: Record<string, { x: number; y: number }> = {
  Empresa: { x: 20, y: 20 },
  MercadoBursatil: { x: 390, y: 20 },
  Moneda: { x: 760, y: 20 },
  InstrumentoFinanciero: { x: 100, y: 340 },
  CalendarioBursatil: { x: 680, y: 340 },
  CotizacionHistorica: { x: 390, y: 710 },
}

const ancho = 340
const altoFila = 24

export default function DiagramaER({ datos }: Props) {
  const [seleccion, setSeleccion] = useState('')

  const tablas = datos.tablas.map((tabla, i) => {
    const columnas = datos.columnas.filter(
      c => c.tabla === tabla.tabla &&
           c.esquema === tabla.esquema
    )

    return {
      ...tabla,
      columnas,
      posicion: posiciones[tabla.tabla] ?? {
        x: 20 + (i % 3) * 370,
        y: 1100 + Math.floor(i / 3) * 400,
      },
      alto: 42 + columnas.length * altoFila,
    }
  })

  const altura = Math.max(
    1080,
    ...tablas.map(t => t.posicion.y + t.alto + 30)
  )

  const relaciones = datos.relaciones.filter(
    r => !seleccion ||
      r.tabla_origen === seleccion ||
      r.tabla_destino === seleccion
  )

  return (
    <div className="er-contenedor">
      <div className="er-leyenda">
        <span className="er-pk">PK — Clave primaria</span>
        <span className="er-fk">FK — Clave foránea</span>
        <span>Selecciona una tabla para resaltar relaciones</span>

        <button onClick={() => setSeleccion('')}>
          Mostrar todas
        </button>
      </div>

      <div className="er-scroll">
        <svg
          viewBox={`0 0 1120 ${altura}`}
          className="er-svg"
          role="img"
          aria-label="Diagrama de relaciones de SQL Server"
        >
          <defs>
            <marker
              id="er-flecha"
              markerWidth="9"
              markerHeight="9"
              refX="8"
              refY="4"
              orient="auto"
            >
              <path
                d="M0 0 L8 4 L0 8"
                fill="none"
                stroke="#60a5fa"
                strokeWidth="1.5"
              />
            </marker>
          </defs>

          {datos.relaciones.map((r, i) => {
            const origen = tablas.find(
              t => t.tabla === r.tabla_origen &&
                   t.esquema === r.esquema_origen
            )

            const destino = tablas.find(
              t => t.tabla === r.tabla_destino &&
                   t.esquema === r.esquema_destino
            )

            if (!origen || !destino) return null

            const x1 = origen.posicion.x + ancho / 2
            const y1 = origen.posicion.y

            const x2 = destino.posicion.x + ancho / 2
            const y2 = destino.posicion.y + destino.alto

            const medio = (y1 + y2) / 2 + i * 4

            const activa = !seleccion ||
              seleccion === r.tabla_origen ||
              seleccion === r.tabla_destino

            return (
              <g
                key={r.restriccion}
                opacity={activa ? 1 : 0.12}
              >
                <title>
                  {r.restriccion}: {
                    r.columnas.map(c =>
                      `${c.origen} → ${c.destino}`
                    ).join(', ')
                  }
                </title>

                <path
                  d={`M${x1} ${y1}
                      V${medio}
                      H${x2}
                      V${y2}`}
                  fill="none"
                  stroke={r.deshabilitada ? '#ef4444' : '#60a5fa'}
                  strokeWidth="2"
                  markerEnd="url(#er-flecha)"
                />
              </g>
            )
          })}

          {tablas.map(t => {
            const { x, y } = t.posicion

            return (
              <g
                key={`${t.esquema}.${t.tabla}`}
                transform={`translate(${x}, ${y})`}
                className="er-nodo"
                role="button"
                tabIndex={0}
                aria-label={`Seleccionar ${t.tabla}`}
                onClick={() =>
                  setSeleccion(
                    seleccion === t.tabla ? '' : t.tabla
                  )
                }
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setSeleccion(
                      seleccion === t.tabla ? '' : t.tabla
                    )
                  }
                }}
              >
                <rect
                  width={ancho}
                  height={t.alto}
                  rx="9"
                  fill="#111827"
                  stroke={
                    seleccion === t.tabla
                      ? '#22c55e'
                      : '#334155'
                  }
                  strokeWidth="2"
                />

                <rect
                  width={ancho}
                  height="36"
                  rx="8"
                  fill={
                    t.tabla === 'CotizacionHistorica'
                      ? '#14532d'
                      : '#1e3a5f'
                  }
                />

                <text
                  x="14"
                  y="23"
                  fill="#f8fafc"
                  fontSize="14"
                  fontWeight="bold"
                >
                  {t.tabla}
                </text>

                {t.columnas.map((c, i) => (
                  <g key={c.columna}>
                    <text
                      x="12"
                      y={54 + i * altoFila}
                      fontSize="11"
                      fill={c.es_pk ? '#fbbf24' : '#60a5fa'}
                    >
                      {c.es_pk ? 'PK' : ''}
                      {c.es_pk && c.es_fk ? '/' : ''}
                      {c.es_fk ? 'FK' : ''}
                    </text>

                    <text
                      x="57"
                      y={54 + i * altoFila}
                      fontSize="12"
                      fill="#e2e8f0"
                    >
                      {c.columna}
                    </text>

                    <text
                      x={ancho - 12}
                      y={54 + i * altoFila}
                      textAnchor="end"
                      fontSize="11"
                      fill="#94a3b8"
                    >
                      {formatoTipo(c)}
                    </text>
                  </g>
                ))}
              </g>
            )
          })}
        </svg>
      </div>

      <h3>Relaciones {seleccion && `de ${seleccion}`}</h3>

      <div className="er-relaciones">
        {relaciones.map(r => (
          <article key={r.restriccion}>
            <strong>{r.restriccion}</strong>

            <p>
              {r.tabla_origen} → {r.tabla_destino}
            </p>

            {r.columnas.map(c => (
              <small key={c.orden}>
                {c.origen} → {c.destino}
              </small>
            ))}

            <span className="er-estado">
              {r.deshabilitada
                ? 'Deshabilitada'
                : r.no_verificada
                  ? 'No verificada'
                  : 'Habilitada y verificada'}
            </span>
          </article>
        ))}
      </div>
    </div>
  )
}