
from datetime import date
import logging

from fastapi import APIRouter, HTTPException, Query

from backend.services.estadisticas import generar_analisis


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/api",
    tags=["Estadisticas"]
)


@router.get("/estadisticas")
def obtener_estadisticas(
    fecha_inicio: date = Query(...),
    fecha_fin: date = Query(...)
):

    if fecha_inicio >= fecha_fin:

        raise HTTPException(
            status_code=400,
            detail=(
                "La fecha inicial debe ser "
                "anterior a la fecha final."
            )
        )

    try:

        return generar_analisis(
            fecha_inicio,
            fecha_fin
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error

    except Exception as error:

        logger.exception(
            "Error al generar el analisis estadistico"
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "No se pudo generar el "
                "analisis estadistico."
            )
        ) from error
