import { useEffect, useState } from 'react'

import {
  Database,
  RefreshCw,
  Table2,
  KeyRound,
  Network,
  Layers,
  Code2,
  HardDrive,
  ShieldCheck,
  Search,
  Copy,
  Eye,
} from 'lucide-react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'

import api from '../services/api'

import {
  formatoTipo,
} from '../types/administracion'

import type {
  AdministracionResponse,
} from '../types/administracion'

import DiagramaER from '../components/DiagramaER'

import './BaseDatos.css'

const pestanas = [
  { id: 'resumen', nombre: 'Resumen', icono: Database },
  { id: 'tablas', nombre: 'Tablas', icono: Table2 },
  { id: 'diagrama', nombre: 'Diagrama ER', icono: Network },
  { id: 'indices', nombre: 'Índices', icono: Layers },
  { id: 'restricciones', nombre: 'Restricciones', icono: ShieldCheck },
  { id: 'objetos', nombre: 'Objetos SQL', icono: Code2 },
  { id: 'almacenamiento', nombre: 'Almacenamiento', icono: HardDrive },
]

function numero(n: number) {
  return Number(n).toLocaleString('en-US')
}

function decimal(n: number) {
  return Number(n).toFixed(2)
}

export default function BaseDatos() {
  const [datos, setDatos] =
    useState<AdministracionResponse | null>(null)

  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [pestana, setPestana] = useState('resumen')
  const [tabla, setTabla] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [objeto, setObjeto] = useState('')
  const [mensaje, setMensaje] = useState('')

  async function cargarDatos() {
    setCargando(true)
    setError('')

    try {
      const respuesta =
        await api.get<AdministracionResponse>(
          '/administracion'
        )

      setDatos(respuesta.data)

      setTabla(anterior => {
        const tablas = respuesta.data.tablas

        if (tablas.some(t =>
          `${t.esquema}.${t.tabla}` === anterior
        )) return anterior

        return tablas.length
          ? `${tablas[0].esquema}.${tablas[0].tabla}`
          : ''
      })
    } catch {
      setError(
        'No se pudieron consultar los metadatos de SQL Server.'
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
          await api.get<AdministracionResponse>(
            '/administracion',
            { signal: controlador.signal }
          )

        if (controlador.signal.aborted) return

        setDatos(respuesta.data)

        setTabla(anterior => {
          const tablas = respuesta.data.tablas

          if (tablas.some(t =>
            `${t.esquema}.${t.tabla}` === anterior
          )) return anterior

          return tablas.length
            ? `${tablas[0].esquema}.${tablas[0].tabla}`
            : ''
        })
      } catch {
        if (controlador.signal.aborted) return
        setError(
          'No se pudieron consultar los metadatos de SQL Server.'
        )
      } finally {
        if (!controlador.signal.aborted) setCargando(false)
      }
    }

    void cargaInicial()
    return () => controlador.abort()
  }, [])

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto)
      setMensaje('Código SQL copiado.')
    } catch {
      setMensaje('No se pudo copiar el código.')
    }
  }

  const columnas = datos?.columnas.filter(c =>
    `${c.esquema}.${c.tabla}` === tabla &&
    c.columna.toLowerCase().includes(busqueda.toLowerCase())
  ) ?? []

  const objetos = [
    ...(datos?.vistas ?? []).map(v => ({
      ...v,
      nombre: v.vista ?? '',
      tipo: 'Vista',
    })),
    ...(datos?.procedimientos ?? []).map(p => ({
      ...p,
      nombre: p.procedimiento ?? '',
      tipo: 'Procedimiento',
    })),
  ]

  const objetoSeleccionado = objetos.find(
    o => `${o.tipo}:${o.esquema}.${o.nombre}` === objeto
  )

  const indicadores = datos ? [
    {
      nombre: 'Tablas',
      valor: datos.resumen.total_tablas,
      icono: Table2,
    },
    {
      nombre: 'Cotizaciones',
      valor: datos.resumen.total_cotizaciones,
      icono: Database,
    },
    {
      nombre: 'Columnas',
      valor: datos.columnas.length,
      icono: Layers,
    },
    {
      nombre: 'Claves primarias',
      valor: datos.resumen.total_claves_primarias,
      icono: KeyRound,
    },
    {
      nombre: 'Claves foráneas',
      valor: datos.resumen.total_claves_foraneas,
      icono: Network,
    },
    {
      nombre: 'Índices',
      valor: datos.resumen.total_indices,
      icono: Layers,
    },
    {
      nombre: 'Vistas',
      valor: datos.resumen.total_vistas,
      icono: Eye,
    },
    {
      nombre: 'Procedimientos',
      valor: datos.resumen.total_procedimientos,
      icono: Code2,
    },
    {
      nombre: 'Restricciones CHECK',
      valor: datos.restricciones.length,
      icono: ShieldCheck,
    },
  ] : []

  return (
    <div className="bd-pagina">
      <header className="bd-encabezado">
        <div>
          <div className="bd-etiqueta">
            <Database size={17} />
            ADMINISTRACIÓN SQL SERVER
          </div>

          <h1>Base de datos</h1>

          <p>
            Estructura física, integridad referencial
            y almacenamiento.
          </p>
        </div>

        <button
          className="bd-boton"
          disabled={cargando}
          onClick={() => void cargarDatos()}
        >
          <RefreshCw size={17} />
          Actualizar
        </button>
      </header>

      {error && (
        <div className="bd-error">{error}</div>
      )}

      {cargando && (
        <div className="bd-panel">
          Consultando SQL Server...
        </div>
      )}

      {!cargando && datos && (
        <>
          <section className="bd-servidor">
            <Database size={36} color="#60a5fa" />

            <div>
              <h2>{datos.resumen.base_datos}</h2>
              <p>
                {datos.resumen.edicion}
                {' · Versión '}
                {datos.resumen.version_sql}
              </p>
            </div>

            <span className="bd-online">
              ● Metadatos disponibles
            </span>
          </section>

          <nav className="bd-pestanas">
            {pestanas.map(p => {
              const Icono = p.icono

              return (
                <button
                  key={p.id}
                  className={pestana === p.id ? 'bd-activa' : ''}
                  onClick={() => {
                    setPestana(p.id)
                    setBusqueda('')
                    setMensaje('')
                  }}
                >
                  <Icono size={17} />
                  {p.nombre}
                </button>
              )
            })}
          </nav>

          {pestana === 'resumen' && (
            <>
              <div className="bd-indicadores">
                {indicadores.map(i => {
                  const Icono = i.icono

                  return (
                    <article key={i.nombre}>
                      <Icono size={23} color="#60a5fa" />
                      <span>{i.nombre}</span>
                      <strong>{numero(i.valor)}</strong>
                    </article>
                  )
                })}
              </div>

              <section className="bd-panel">
                <h2>Distribución de registros</h2>

                <div className="bd-grafico">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={datos.tablas}
                      layout="vertical"
                      margin={{ left: 20, right: 25 }}
                    >
                      <CartesianGrid
                        stroke="#263244"
                        strokeDasharray="3 3"
                      />

                      <XAxis
                        type="number"
                        stroke="#94a3b8"
                        allowDecimals={false}
                      />

                      <YAxis
                        type="category"
                        dataKey="tabla"
                        width={160}
                        stroke="#94a3b8"
                        tick={{ fontSize: 11 }}
                      />

                      <Tooltip
                        contentStyle={{
                          background: '#111827',
                          border: '1px solid #334155',
                          color: '#f8fafc',
                        }}
                      />

                      <Bar
                        dataKey="total_registros"
                        name="Registros"
                        fill="#3b82f6"
                        radius={[0, 5, 5, 0]}
                        maxBarSize={30}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="bd-panel">
                <h2>Inventario de tablas</h2>

                <div className="bd-scroll">
                  <table className="bd-tabla">
                    <thead>
                      <tr>
                        <th>Tabla</th>
                        <th>Columnas</th>
                        <th>Registros</th>
                        <th>Acción</th>
                      </tr>
                    </thead>

                    <tbody>
                      {datos.tablas.map(t => (
                        <tr key={`${t.esquema}.${t.tabla}`}>
                          <td>{t.esquema}.{t.tabla}</td>
                          <td>{t.total_columnas}</td>
                          <td>{numero(t.total_registros)}</td>
                          <td>
                            <button
                              className="bd-enlace"
                              onClick={() => {
                                setTabla(`${t.esquema}.${t.tabla}`)
                                setBusqueda('')
                                setPestana('tablas')
                              }}
                            >
                              Ver estructura
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <small className="bd-nota">
                  Los conteos por tabla provienen de sys.partitions
                  y son aproximados.
                </small>
              </section>
            </>
          )}

          {pestana === 'tablas' && (
            <section className="bd-panel">
              <h2>Diccionario de datos</h2>

              <div className="bd-filtros">
                <select
                  value={tabla}
                  onChange={e => setTabla(e.target.value)}
                >
                  {datos.tablas.map(t => (
                    <option
                      key={`${t.esquema}.${t.tabla}`}
                      value={`${t.esquema}.${t.tabla}`}
                    >
                      {t.esquema}.{t.tabla}
                    </option>
                  ))}
                </select>

                <div className="bd-buscador">
                  <Search size={17} />

                  <input
                    value={busqueda}
                    onChange={e => setBusqueda(e.target.value)}
                    placeholder="Buscar columna..."
                  />
                </div>
              </div>

              <div className="bd-scroll">
                <table className="bd-tabla">
                  <thead>
                    <tr>
                      <th>Orden</th>
                      <th>Columna</th>
                      <th>Tipo SQL</th>
                      <th>Clave</th>
                      <th>Nulos</th>
                      <th>Identidad</th>
                      <th>Predeterminado</th>
                    </tr>
                  </thead>

                  <tbody>
                    {columnas.map(c => (
                      <tr key={c.orden}>
                        <td>{c.orden}</td>
                        <td>{c.columna}</td>
                        <td className="bd-tipo">
                          {formatoTipo(c)}
                        </td>

                        <td>
                          {!!c.es_pk && (
                            <span className="bd-pk">PK</span>
                          )}

                          {!!c.es_fk && (
                            <span className="bd-fk">FK</span>
                          )}

                          {!c.es_pk && !c.es_fk && '—'}
                        </td>

                        <td>{c.permite_nulos ? 'Sí' : 'No'}</td>
                        <td>{c.identidad ? 'Sí' : 'No'}</td>
                        <td>{c.valor_predeterminado ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {!columnas.length && (
                <p>No se encontraron columnas.</p>
              )}
            </section>
          )}

          {pestana === 'diagrama' && (
            <section className="bd-panel">
              <h2>Diagrama entidad-relación</h2>

              <p>
                Las relaciones y claves se obtienen
                directamente de SQL Server.
              </p>

              <DiagramaER datos={datos} />
            </section>
          )}

          {pestana === 'indices' && (
            <section className="bd-panel">
              <h2>Índices de la base de datos</h2>

              <div className="bd-scroll">
                <table className="bd-tabla">
                  <thead>
                    <tr>
                      <th>Índice</th>
                      <th>Tabla</th>
                      <th>Tipo</th>
                      <th>Columnas</th>
                      <th>Único</th>
                      <th>Estado</th>
                    </tr>
                  </thead>

                  <tbody>
                    {datos.indices.map(i => (
                      <tr key={`${i.esquema}.${i.tabla}.${i.indice}`}>
                        <td>
                          {i.indice}
                          {i.es_pk && (
                            <span className="bd-pk">PK</span>
                          )}
                        </td>

                        <td>{i.tabla}</td>
                        <td>{i.tipo}</td>

                        <td>
                          {i.columnas.map((c, j) => (
                            <div key={j}>
                              {c.columna}
                              {' '}
                              {c.incluida
                                ? '(INCLUDE)'
                                : c.descendente ? 'DESC' : 'ASC'}
                            </div>
                          ))}
                        </td>

                        <td>{i.es_unico ? 'Sí' : 'No'}</td>

                        <td className={
                          i.deshabilitado ? 'bd-rojo' : 'bd-verde'
                        }>
                          {i.deshabilitado
                            ? 'Deshabilitado'
                            : 'Habilitado'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {pestana === 'restricciones' && (
            <>
              <section className="bd-panel">
                <h2>Restricciones CHECK</h2>

                <div className="bd-objetos">
                  {datos.restricciones.map(r => (
                    <article key={`${r.tabla}.${r.restriccion}`}>
                      <strong>{r.restriccion}</strong>
                      <p>{r.tabla}</p>
                      <pre>{r.definicion}</pre>

                      <span className={
                        r.deshabilitada || r.no_verificada
                          ? 'bd-rojo'
                          : 'bd-verde'
                      }>
                        {r.deshabilitada
                          ? 'Deshabilitada'
                          : r.no_verificada
                            ? 'No verificada'
                            : 'Habilitada y verificada'}
                      </span>
                    </article>
                  ))}
                </div>
              </section>

              <section className="bd-panel">
                <h2>Integridad referencial</h2>

                <div className="bd-objetos">
                  {datos.relaciones.map(r => (
                    <article key={r.restriccion}>
                      <strong>{r.restriccion}</strong>

                      <p>
                        {r.tabla_origen} → {r.tabla_destino}
                      </p>

                      <pre>
                        {r.columnas.map(c =>
                          `${c.origen} → ${c.destino}`
                        ).join('\n')}
                      </pre>

                      <small>
                        ON DELETE: {r.accion_eliminacion}
                      </small>

                      <small>
                        ON UPDATE: {r.accion_actualizacion}
                      </small>

                      <span className={
                        r.deshabilitada || r.no_verificada
                          ? 'bd-rojo'
                          : 'bd-verde'
                      }>
                        {r.deshabilitada
                          ? 'Deshabilitada'
                          : r.no_verificada
                            ? 'No verificada'
                            : 'Habilitada y verificada'}
                      </span>
                    </article>
                  ))}
                </div>
              </section>
            </>
          )}

          {pestana === 'objetos' && (
            <section className="bd-panel">
              <h2>Vistas y procedimientos almacenados</h2>

              <div className="bd-explorador">
                <div className="bd-lista-objetos">
                  {objetos.map(o => {
                    const id =
                      `${o.tipo}:${o.esquema}.${o.nombre}`

                    return (
                      <button
                        key={id}
                        className={objeto === id ? 'bd-activa' : ''}
                        onClick={() => {
                          setObjeto(id)
                          setMensaje('')
                        }}
                      >
                        <Code2 size={18} />

                        <div>
                          <strong>{o.nombre}</strong>
                          <small>{o.tipo}</small>
                        </div>
                      </button>
                    )
                  })}
                </div>

                <div className="bd-editor">
                  {objetoSeleccionado ? (
                    <>
                      <div className="bd-editor-cabecera">
                        <strong>
                          {objetoSeleccionado.nombre}
                        </strong>

                        <button
                          className="bd-boton"
                          disabled={!objetoSeleccionado.definicion}
                          onClick={() => void copiar(
                            objetoSeleccionado.definicion ?? ''
                          )}
                        >
                          <Copy size={15} />
                          Copiar
                        </button>
                      </div>

                      <pre>
                        <code>
                          {objetoSeleccionado.definicion ??
                            'Definición no disponible.'}
                        </code>
                      </pre>

                      {mensaje && (
                        <small role="status">{mensaje}</small>
                      )}
                    </>
                  ) : (
                    <p>
                      Selecciona un objeto para visualizar
                      su definición SQL.
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {pestana === 'almacenamiento' && (
            <section className="bd-panel">
              <h2>Almacenamiento de SQL Server</h2>

              <div className="bd-total-almacenamiento">
                <HardDrive size={30} color="#60a5fa" />

                <div>
                  <span>Espacio total asignado</span>

                  <strong>
                    {decimal(
                      datos.almacenamiento.reduce(
                        (total, a) => total + Number(a.tamano_mb),
                        0
                      )
                    )} MB
                  </strong>
                </div>
              </div>

              <div className="bd-objetos">
                {datos.almacenamiento.map(a => {
                  const porcentaje =
                    a.espacio_utilizado_mb !== null &&
                    a.tamano_mb > 0
                      ? a.espacio_utilizado_mb / a.tamano_mb * 100
                      : null

                  return (
                    <article key={a.nombre_logico}>
                      <strong>{a.nombre_logico}</strong>
                      <p>Tipo: {a.tipo}</p>

                      <h2>{decimal(a.tamano_mb)} MB</h2>

                      {porcentaje !== null ? (
                        <>
                          <div className="bd-progreso">
                            <div style={{
                              width: `${Math.min(100, Math.max(0, porcentaje))}%`,
                            }} />
                          </div>

                          <small>
                            Utilizado: {
                              decimal(a.espacio_utilizado_mb ?? 0)
                            } MB
                          </small>

                          <small>
                            Libre: {
                              decimal(a.espacio_libre_mb ?? 0)
                            } MB
                          </small>

                          <small>
                            Ocupación: {decimal(porcentaje)}%
                          </small>
                        </>
                      ) : (
                        <small>
                          Uso interno del archivo no consultado.
                        </small>
                      )}

                      <small>
                        Crecimiento automático: {
                          a.crecimiento_porcentual
                            ? `${a.crecimiento}%`
                            : `${decimal(a.crecimiento * 8 / 1024)} MB`
                        }
                      </small>

                      <small>
                        Estado: {a.estado}
                      </small>
                    </article>
                  )
                })}
              </div>
            </section>
          )}

          <footer className="bd-footer">
            <ShieldCheck size={16} />
            Módulo de consulta de metadatos · Solo lectura
          </footer>
        </>
      )}
    </div>
  )
}
