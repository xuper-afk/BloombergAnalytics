from datetime import date
from pathlib import Path
import json
import logging
import pyodbc

from fastapi import APIRouter, HTTPException
from backend.services.consultas import ejecutar_consulta


router = APIRouter(prefix="/api")

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parents[2]

TICKERS = {"AAPL", "MSFT", "INTC"}


def consultar(sql, parametros=()):

    try:
        return ejecutar_consulta(sql, parametros)

    except pyodbc.Error:
        logger.exception("Error de consulta SQL Server")

        raise HTTPException(
            status_code=500,
            detail="Error al consultar la base de datos."
        )


# ==========================================
# 1. RESUMEN GENERAL
# ==========================================

@router.get("/resumen", tags=["Dashboard"])
def obtener_resumen():

    resultado = consultar(
        "EXEC dbo.sp_ResumenGeneral"
    )

    return resultado[0]


# ==========================================
# 2. EMPRESAS DISPONIBLES
# ==========================================

@router.get("/empresas", tags=["Empresas"])
def obtener_empresas():

    return consultar("""
        SELECT
            e.id_empresa,
            e.nombre,
            e.sector,
            e.industria,
            e.pais,
            e.descripcion,
            i.ticker,
            i.simbolo_bloomberg
        FROM dbo.Empresa e
        INNER JOIN dbo.InstrumentoFinanciero i
            ON e.id_empresa = i.id_empresa
        WHERE e.activo = 1
          AND i.activo = 1
        ORDER BY e.nombre
    """)


# ==========================================
# 3. ULTIMAS COTIZACIONES
# ==========================================

@router.get(
    "/cotizaciones/ultimas",
    tags=["Cotizaciones"]
)
def obtener_ultimas():

    return consultar(
        "EXEC dbo.sp_UltimasCotizaciones"
    )


# ==========================================
# 4. HISTORIAL FINANCIERO
# ==========================================

@router.get(
    "/historial/{ticker}",
    tags=["Cotizaciones"]
)
def obtener_historial(
    ticker: str,
    fecha_inicio: date,
    fecha_fin: date
):

    ticker = ticker.upper()

    if ticker not in TICKERS:
        raise HTTPException(
            status_code=404,
            detail="Empresa no encontrada."
        )

    if fecha_inicio > fecha_fin:
        raise HTTPException(
            status_code=400,
            detail="Rango de fechas incorrecto."
        )

    return consultar(
        "EXEC dbo.sp_ObtenerHistorial ?, ?, ?",
        (ticker, fecha_inicio, fecha_fin)
    )


# ==========================================
# 5. COMPARACION ENTRE DOS FECHAS
# ==========================================

@router.get(
    "/comparacion",
    tags=["Comparaciones"]
)
def comparar_fechas(
    fecha_inicio: date,
    fecha_fin: date
):

    if fecha_inicio >= fecha_fin:
        raise HTTPException(
            status_code=400,
            detail=(
                "La fecha final debe ser mayor "
                "a la fecha inicial."
            )
        )

    fechas = consultar("""
        SELECT fecha
        FROM dbo.vw_CotizacionesHistoricas
        WHERE fecha IN (?, ?)
          AND ticker IN ('AAPL', 'MSFT', 'INTC')
        GROUP BY fecha
        HAVING COUNT(DISTINCT ticker) = 3
    """, (fecha_inicio, fecha_fin))

    if len(fechas) != 2:
        raise HTTPException(
            status_code=404,
            detail=(
                "Una de las fechas seleccionadas "
                "no tiene cotizaciones completas."
            )
        )

    return consultar(
        "EXEC dbo.sp_CompararFechas ?, ?",
        (fecha_inicio, fecha_fin)
    )


# ==========================================
# 6. FECHAS DISPONIBLES
# ==========================================

@router.get("/fechas", tags=["Cotizaciones"])
def obtener_fechas():

    resultado = consultar(
        "EXEC dbo.sp_FechasDisponibles"
    )

    return [
        fila["fecha"]
        for fila in resultado
    ]


# ==========================================
# 7. CALIDAD DE DATOS
# ==========================================

@router.get("/calidad", tags=["Auditoria"])
def obtener_calidad():

    ruta = (
        BASE_DIR / "data" / "processed" /
        "reporte_calidad.json"
    )

    if not ruta.exists():
        raise HTTPException(
            status_code=404,
            detail="Reporte de calidad no encontrado."
        )

    with open(ruta, encoding="utf-8") as archivo:
        return json.load(archivo)