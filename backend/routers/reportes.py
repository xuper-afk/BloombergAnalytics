from datetime import date, datetime
from typing import Literal
import logging

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from backend.routers.finanzas import (
    obtener_historial,
    comparar_fechas,
    obtener_calidad,
    consultar,
)

from backend.services.estadisticas import generar_analisis

from backend.services.reportes import (
    generar_excel,
    generar_pdf,
    generar_csv,
)


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/reportes",
    tags=["Reportes"]
)

TICKERS = {"AAPL", "MSFT", "INTC"}


# ==========================================
# PREPARAR DATOS DEL REPORTE
# ==========================================

def preparar_datos(
    tipo,
    fecha_inicio,
    fecha_fin,
    ticker
):

    if tipo in {
        "historial",
        "comparacion",
        "estadisticas"
    }:

        if fecha_inicio is None or fecha_fin is None:

            raise HTTPException(
                status_code=400,
                detail="Debe seleccionar ambas fechas."
            )

        if fecha_inicio > fecha_fin:

            raise HTTPException(
                status_code=400,
                detail="Rango de fechas incorrecto."
            )

    # HISTORIAL FINANCIERO

    if tipo == "historial":

        ticker = ticker.upper()

        if ticker not in TICKERS:

            raise HTTPException(
                status_code=400,
                detail="Ticker no válido."
            )

        datos = obtener_historial(
            ticker,
            fecha_inicio,
            fecha_fin
        )

        return {
            "Cotizaciones": datos
        }

    # COMPARACIÓN

    if tipo == "comparacion":

        datos = comparar_fechas(
            fecha_inicio,
            fecha_fin
        )

        return {
            "Comparación": datos
        }

    # ESTADÍSTICAS

    if tipo == "estadisticas":

        if fecha_inicio >= fecha_fin:

            raise HTTPException(
                status_code=400,
                detail="Seleccione un periodo válido."
            )

        resultado = generar_analisis(
            fecha_inicio,
            fecha_fin
        )

        return {
            "Resumen": [
                resultado["resumen"]
            ],
            "Estadísticas": resultado["estadisticas"],
            "Evolución": resultado["evolucion"],
            "Correlación": resultado["correlacion"],
            "Histogramas": resultado["histogramas"],
            "Boxplot": resultado["boxplot"]
        }

    # CALIDAD DE DATOS

    if tipo == "calidad":

        resultado = obtener_calidad()

        motivos = [
            {
                "motivo": motivo,
                "registros": cantidad
            }
            for motivo, cantidad
            in resultado["motivos_exclusion"].items()
        ]

        return {
            "Resumen": [
                resultado["resumen"]
            ],
            "Periodo": [
                resultado["periodo"]
            ],
            "Empresas": resultado["empresas"],
            "Exclusiones": motivos
        }

    # ESTRUCTURA DE BASE DE DATOS

    if tipo == "database":

        tablas = consultar("""
            SELECT
                t.name AS tabla,
                COUNT(c.column_id) AS columnas
            FROM sys.tables t
            INNER JOIN sys.columns c
                ON t.object_id = c.object_id
            WHERE t.is_ms_shipped = 0
            GROUP BY t.name
            ORDER BY t.name
        """)

        columnas = consultar("""
            SELECT
                t.name AS tabla,
                c.column_id AS orden,
                c.name AS columna,
                ty.name AS tipo_dato,
                c.max_length AS longitud_bytes,
                c.precision AS precision,
                c.scale AS escala,
                c.is_nullable AS permite_nulos,
                c.is_identity AS identidad
            FROM sys.tables t
            INNER JOIN sys.columns c
                ON t.object_id = c.object_id
            INNER JOIN sys.types ty
                ON c.user_type_id = ty.user_type_id
            WHERE t.is_ms_shipped = 0
            ORDER BY t.name, c.column_id
        """)

        relaciones = consultar("""
            SELECT
                fk.name AS restriccion,
                OBJECT_NAME(
                    fkc.parent_object_id
                ) AS tabla_origen,
                cp.name AS columna_origen,
                OBJECT_NAME(
                    fkc.referenced_object_id
                ) AS tabla_destino,
                cr.name AS columna_destino
            FROM sys.foreign_keys fk
            INNER JOIN sys.foreign_key_columns fkc
                ON fk.object_id =
                   fkc.constraint_object_id
            INNER JOIN sys.columns cp
                ON cp.object_id =
                   fkc.parent_object_id
                AND cp.column_id =
                    fkc.parent_column_id
            INNER JOIN sys.columns cr
                ON cr.object_id =
                   fkc.referenced_object_id
                AND cr.column_id =
                    fkc.referenced_column_id
            ORDER BY
                fk.name,
                fkc.constraint_column_id
        """)

        return {
            "Tablas": tablas,
            "Columnas": columnas,
            "Relaciones": relaciones
        }

    raise HTTPException(
        status_code=400,
        detail="Tipo de reporte no válido."
    )


# ==========================================
# ENDPOINT DE DESCARGA
# ==========================================

@router.get("/descargar")
def descargar_reporte(

    tipo: Literal[
        "historial",
        "comparacion",
        "estadisticas",
        "calidad",
        "database"
    ],

    formato: Literal[
        "xlsx",
        "pdf",
        "csv"
    ] = "xlsx",

    fecha_inicio: date | None = None,

    fecha_fin: date | None = None,

    ticker: str = "AAPL"

):

    try:

        secciones = preparar_datos(
            tipo,
            fecha_inicio,
            fecha_fin,
            ticker
        )

        if not any(secciones.values()):

            raise HTTPException(
                status_code=404,
                detail="No existen datos para exportar."
            )

        parametros = {
            "tipo_reporte": tipo
        }

        if tipo in {
            "historial",
            "comparacion",
            "estadisticas"
        }:

            parametros["fecha_inicio"] = fecha_inicio
            parametros["fecha_fin"] = fecha_fin

        if tipo == "historial":

            parametros["empresa"] = ticker.upper()

        elif tipo in {
            "comparacion",
            "estadisticas"
        }:

            parametros["empresas"] = "AAPL, MSFT, INTC"

        fecha_archivo = datetime.now().strftime(
            "%Y%m%d_%H%M%S"
        )

        nombre = (
            f"Bloomberg_{tipo}_"
            f"{fecha_archivo}.{formato}"
        )

        if formato == "xlsx":

            contenido = generar_excel(
                tipo,
                secciones,
                parametros
            )

            media_type = (
                "application/vnd.openxmlformats-"
                "officedocument.spreadsheetml.sheet"
            )

        elif formato == "pdf":

            contenido = generar_pdf(
                tipo,
                secciones,
                parametros
            )

            media_type = "application/pdf"

        else:

            contenido = generar_csv(secciones)

            media_type = "text/csv; charset=utf-8"

        return Response(
            content=contenido,
            media_type=media_type,
            headers={
                "Content-Disposition": (
                    f'attachment; filename="{nombre}"'
                ),
                "Cache-Control": "no-store"
            }
        )

    except HTTPException:
        raise

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error

    except Exception as error:

        logger.exception(
            "Error al generar el reporte"
        )

        raise HTTPException(
            status_code=500,
            detail="No se pudo generar el reporte."
        ) from error