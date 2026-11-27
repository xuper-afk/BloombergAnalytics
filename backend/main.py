from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from backend.conexion import obtener_conexion

from backend.routers import finanzas
from backend.routers import estadisticas
from backend.routers import administracion
from backend.routers import reportes


app = FastAPI(
    title="Bloomberg Analytics API",
    description=(
        "Sistema de analisis comparativo "
        "de acciones historicas de Bloomberg."
    ),
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=[
        "Content-Disposition"
    ]
)


@app.get("/")
def inicio():

    return {
        "aplicacion": "Bloomberg Analytics API",
        "version": "1.0.0",
        "estado": "online"
    }


@app.get("/api/health")
def verificar_estado():

    conexion = None

    try:

        conexion = obtener_conexion()

        cursor = conexion.cursor()

        cursor.execute("SELECT DB_NAME()")

        base_datos = cursor.fetchone()[0]

        return {
            "api": "online",
            "sql_server": "online",
            "base_datos": base_datos
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail="Error de conexion con SQL Server."
        ) from error

    finally:

        if conexion is not None:
            conexion.close()


app.include_router(finanzas.router)

app.include_router(estadisticas.router)

app.include_router(administracion.router)

app.include_router(reportes.router)