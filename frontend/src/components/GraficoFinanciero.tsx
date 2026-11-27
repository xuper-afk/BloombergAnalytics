
import { useEffect, useRef } from 'react'
import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  ColorType,
  CrosshairMode,
} from 'lightweight-charts'
import type { Time } from 'lightweight-charts'
import type { Cotizacion } from '../types/finanzas'
import './GraficoFinanciero.css'

interface Props {
  datos: Cotizacion[]
}

export default function GraficoFinanciero({ datos }: Props) {
  const contenedor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!contenedor.current || datos.length === 0) return

    const chart = createChart(contenedor.current, {
      autoSize: true,
      height: 480,

      layout: {
        background: {
          type: ColorType.Solid,
          color: '#111827',
        },
        textColor: '#94a3b8',
        fontSize: 12,
      },

      grid: {
        vertLines: { color: '#1e293b' },
        horzLines: { color: '#1e293b' },
      },

      crosshair: {
        mode: CrosshairMode.Normal,
      },

      rightPriceScale: {
        borderColor: '#334155',
        scaleMargins: {
          top: 0.08,
          bottom: 0.25,
        },
      },

      timeScale: {
        borderColor: '#334155',
        timeVisible: false,
        secondsVisible: false,
      },

      localization: {
        locale: 'es-PE',
      },
    })

    const velas = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
      priceFormat: {
        type: 'price',
        precision: 4,
        minMove: 0.0001,
      },
    })

    const volumen = chart.addSeries(HistogramSeries, {
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: '',
      priceLineVisible: false,
      lastValueVisible: false,
    })

    volumen.priceScale().applyOptions({
      scaleMargins: {
        top: 0.80,
        bottom: 0,
      },
    })

    const ordenados = [...datos].sort(
      (a, b) => a.fecha.localeCompare(b.fecha)
    )

    velas.setData(
      ordenados.map((dato) => ({
        time: dato.fecha.slice(0, 10) as Time,
        open: Number(dato.apertura),
        high: Number(dato.maximo),
        low: Number(dato.minimo),
        close: Number(dato.cierre),
      }))
    )

    volumen.setData(
      ordenados.map((dato) => ({
        time: dato.fecha.slice(0, 10) as Time,
        value: Number(dato.volumen),
        color:
          Number(dato.cierre) >= Number(dato.apertura)
            ? '#22c55e66'
            : '#ef444466',
      }))
    )

    chart.timeScale().fitContent()

    return () => {
      chart.remove()
    }
  }, [datos])

  return (
    <div className="grafico-financiero">
      <div
        className="grafico-leyenda"
      >
        <span>
          <i className="leyenda-verde" />
          Sesión alcista
        </span>

        <span>
          <i className="leyenda-roja" />
          Sesión bajista
        </span>

        <span>Volumen negociado</span>
      </div>

      {datos.length === 0 ? (
        <div className="grafico-vacio">
          No existen cotizaciones para este periodo.
        </div>
      ) : (
        <div
          ref={contenedor}
          className="grafico-contenedor"
        />
      )}

      <div className="grafico-nota">
        Fuente: datos históricos de Bloomberg almacenados
        en SQL Server. Precios expresados en USD.
      </div>
    </div>
  )
}
