from pathlib import Path
from decimal import Decimal
import sys
import pandas as pd

# Directorio principal del proyecto
BASE_DIR = Path(__file__).resolve().parent.parent

sys.path.insert(0, str(BASE_DIR))

from backend.conexion import obtener_conexion

# ==========================================
# 1. ARCHIVOS DE ORIGEN
# ==========================================

RUTA_VALIDOS = (
    BASE_DIR / "data" / "processed" /
    "cotizaciones_limpias.csv"
)

RUTA_RECHAZADOS = (
    BASE_DIR / "data" / "rejected" /
    "cotizaciones_rechazadas.csv"
)

# ==========================================
# 2. LECTURA DE DATOS
# ==========================================

validos = pd.read_csv(RUTA_VALIDOS, dtype=str)
rechazados = pd.read_csv(RUTA_RECHAZADOS, dtype=str)

fechas_validas = sorted(
    set(validos["fecha"])
)

fechas_excluidas = sorted(
    set(
        rechazados.loc[
            rechazados["motivo_rechazo"].str.contains(
                "R03_DIA_NO_BURSATIL",
                na=False
            ),
            "fecha"
        ]
    )
)

if set(fechas_validas) & set(fechas_excluidas):
    raise ValueError(
        "Existen fechas con estados bursátiles contradictorios."
    )

print("=" * 60)
print("IMPORTACION DE DATOS - BLOOMBERG ANALYTICS")
print("=" * 60)

print("Cotizaciones disponibles:", len(validos))
print("Fechas bursátiles:", len(fechas_validas))
print("Fechas no bursátiles:", len(fechas_excluidas))

# ==========================================
# 3. CONEXION A SQL SERVER
# ==========================================

conexion = obtener_conexion()
conexion.autocommit = False

cursor = conexion.cursor()

try:

    # Evitar una carga accidental duplicada
    cursor.execute("""
        SELECT COUNT(*)
        FROM dbo.CotizacionHistorica
    """)

    if cursor.fetchone()[0] > 0:
        raise RuntimeError(
            "Ya existen cotizaciones en la base de datos."
        )

    # Obtener identificador del mercado
    cursor.execute("""
        SELECT id_mercado
        FROM dbo.MercadoBursatil
        WHERE codigo = 'XNAS'
    """)

    id_mercado = cursor.fetchone()[0]

    # Obtener identificadores de instrumentos
    cursor.execute("""
        SELECT ticker, id_instrumento
        FROM dbo.InstrumentoFinanciero
        WHERE id_mercado = ?
    """, id_mercado)

    instrumentos = {
        fila[0]: fila[1]
        for fila in cursor.fetchall()
    }

    # ==========================================
    # 4. CARGA DEL CALENDARIO BURSATIL
    # ==========================================

    calendario = []

    for fecha in fechas_validas:
        calendario.append((
            id_mercado,
            fecha,
            1,
            None
        ))

    for fecha in fechas_excluidas:
        calendario.append((
            id_mercado,
            fecha,
            0,
            "Día no bursátil"
        ))

    cursor.fast_executemany = True

    cursor.executemany("""
        INSERT INTO dbo.CalendarioBursatil (
            id_mercado,
            fecha,
            es_bursatil,
            motivo_cierre
        )
        VALUES (?, ?, ?, ?)
    """, calendario)

    print("\nCalendario insertado:", len(calendario))

    # ==========================================
    # 5. PREPARACION DE COTIZACIONES
    # ==========================================

    cotizaciones = []

    for fila in validos.itertuples(index=False):

        cotizaciones.append((
            instrumentos[fila.ticker],
            id_mercado,
            fila.fecha,
            1,
            Decimal(fila.apertura),
            Decimal(fila.maximo),
            Decimal(fila.minimo),
            Decimal(fila.cierre),
            int(fila.volumen),
            int(fila.fila_origen)
        ))

    # ==========================================
    # 6. INSERCION MASIVA
    # ==========================================

    consulta = """
        INSERT INTO dbo.CotizacionHistorica (
            id_instrumento,
            id_mercado,
            fecha,
            es_bursatil,
            apertura,
            maximo,
            minimo,
            cierre,
            volumen,
            fila_origen
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """

    cursor.executemany(
        consulta,
        cotizaciones
    )

    # ==========================================
    # 7. VERIFICACION
    # ==========================================

    cursor.execute("""
        SELECT COUNT(*)
        FROM dbo.CotizacionHistorica
    """)

    total_insertado = cursor.fetchone()[0]

    if total_insertado != len(validos):
        raise RuntimeError(
            "La cantidad insertada no coincide con el CSV."
        )

    cursor.execute("""
        SELECT
            i.ticker,
            COUNT(*) AS cantidad,
            MIN(c.fecha) AS primera_fecha,
            MAX(c.fecha) AS ultima_fecha
        FROM dbo.CotizacionHistorica c
        INNER JOIN dbo.InstrumentoFinanciero i
            ON c.id_instrumento = i.id_instrumento
        GROUP BY i.ticker
        ORDER BY i.ticker
    """)

    resultados = cursor.fetchall()

    # Confirmar la transacción
    conexion.commit()

    print("\nIMPORTACION COMPLETADA")
    print("Cotizaciones insertadas:", total_insertado)

    print("\nREGISTROS POR EMPRESA:")

    for fila in resultados:
        print(
            fila[0],
            "| Registros:", fila[1],
            "| Desde:", fila[2],
            "| Hasta:", fila[3]
        )

except Exception as error:

    conexion.rollback()

    print("\nERROR DURANTE LA IMPORTACION:")
    print(error)
    print("Los cambios fueron revertidos.")

    raise

finally:

    cursor.close()
    conexion.close()