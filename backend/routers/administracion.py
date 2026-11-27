
import logging

from fastapi import APIRouter, HTTPException

from backend.services.administracion import (
    generar_reporte_administracion,
    obtener_resumen,
    obtener_tablas,
    obtener_columnas,
    obtener_relaciones,
    obtener_indices,
    obtener_restricciones,
    obtener_vistas,
    obtener_procedimientos,
    obtener_almacenamiento
)


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/api/administracion",
    tags=["Administracion SQL Server"]
)


def consultar(funcion):

    try:

        return funcion()

    except Exception as error:

        logger.exception(
            "Error al consultar metadatos de SQL Server"
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "No se pudo consultar la estructura "
                "de la base de datos."
            )
        ) from error


@router.get("")
def administracion():

    return consultar(
        generar_reporte_administracion
    )


@router.get("/resumen")
def resumen():

    return consultar(obtener_resumen)


@router.get("/tablas")
def tablas():

    return consultar(obtener_tablas)


@router.get("/columnas")
def columnas():

    return consultar(obtener_columnas)


@router.get("/relaciones")
def relaciones():

    return consultar(obtener_relaciones)


@router.get("/indices")
def indices():

    return consultar(obtener_indices)


@router.get("/restricciones")
def restricciones():

    return consultar(obtener_restricciones)


@router.get("/vistas")
def vistas():

    return consultar(obtener_vistas)


@router.get("/procedimientos")
def procedimientos():

    return consultar(obtener_procedimientos)


@router.get("/almacenamiento")
def almacenamiento():

    return consultar(obtener_almacenamiento)
