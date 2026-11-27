import axios from 'axios'

import type {
  Resumen,
  Cotizacion,
  Comparacion,
  EstadoServidor,
} from '../types/finanzas'

const api = axios.create({
  baseURL: 'http://localhost:8000/api',
  timeout: 15000,
})

export const obtenerResumen = async () => {
  const respuesta = await api.get<Resumen>('/resumen')
  return respuesta.data
}

export const obtenerUltimas = async () => {
  const respuesta = await api.get<Cotizacion[]>(
    '/cotizaciones/ultimas'
  )
  return respuesta.data
}

export const obtenerEstado = async () => {
  const respuesta = await api.get<EstadoServidor>('/health')
  return respuesta.data
}

export const obtenerHistorial = async (
  ticker: string,
  fechaInicio: string,
  fechaFin: string
) => {
  const respuesta = await api.get<Cotizacion[]>(
    `/historial/${ticker}`,
    {
      params: {
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin,
      },
    }
  )

  return respuesta.data
}

export const compararFechas = async (
  fechaInicio: string,
  fechaFin: string
) => {
  const respuesta = await api.get<Comparacion[]>(
    '/comparacion',
    {
      params: {
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin,
      },
    }
  )

  return respuesta.data
}

export const obtenerFechas = async () => {
  const respuesta = await api.get<string[]>('/fechas')
  return respuesta.data
}

export const obtenerCalidad = async () => {
  const respuesta = await api.get('/calidad')
  return respuesta.data
}

export default api