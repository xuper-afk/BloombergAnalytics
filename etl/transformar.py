from pathlib import Path
import pandas as pd
import numpy as np
import pandas_market_calendars as mcal

# ==========================================
# CONFIGURACIÓN
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent

ARCHIVO = BASE_DIR / "data" / "raw" / "BLOOMBERG_datos.xlsx"

PROCESADOS = BASE_DIR / "data" / "processed"
RECHAZADOS = BASE_DIR / "data" / "rejected"

PROCESADOS.mkdir(parents=True, exist_ok=True)
RECHAZADOS.mkdir(parents=True, exist_ok=True)

# ==========================================
# EXTRACCIÓN
# ==========================================

df = pd.read_excel(ARCHIVO, header=None, skiprows=6)

fechas = pd.to_datetime(
    df.iloc[:, 0], errors="coerce"
).dt.normalize()

empresas = {
    "AAPL": 1,
    "MSFT": 6,
    "INTC": 11
}

columnas = [
    "apertura",
    "maximo",
    "minimo",
    "cierre",
    "volumen"
]

# ==========================================
# CALENDARIO BURSÁTIL
# ==========================================

calendario = mcal.get_calendar("NASDAQ")

sesiones = calendario.schedule(
    start_date=fechas.min(),
    end_date=fechas.max()
)

# ==========================================
# TRANSFORMACIÓN
# ==========================================

bloques = []

for ticker, inicio in empresas.items():

    datos = df.iloc[:, inicio:inicio + 5].copy()
    datos.columns = columnas

    datos.insert(0, "ticker", ticker)
    datos.insert(0, "fecha", fechas)
    datos["fila_origen"] = df.index + 7

    bloques.append(datos)

originales = pd.concat(bloques, ignore_index=True)
datos = originales.copy()

# Conversión de variables financieras
datos[columnas] = datos[columnas].apply(
    pd.to_numeric, errors="coerce"
)

# ==========================================
# REGLAS DE VALIDACIÓN
# ==========================================

reglas = {
    "R01_FECHA_INVALIDA":
        datos["fecha"].isna(),

    "R02_FECHA_DUPLICADA":
        datos.duplicated(
            subset=["fecha", "ticker"],
            keep=False
        ),

    "R03_DIA_NO_BURSATIL":
        datos["fecha"].notna() &
        ~datos["fecha"].isin(sesiones.index),

    "R04_VALOR_NULO":
        originales[columnas].isna().any(axis=1),

    "R05_VALOR_NO_NUMERICO_O_NO_FINITO":
        (
            originales[columnas].notna() &
            datos[columnas].isna()
        ).any(axis=1) |
        (
            datos[columnas].notna() &
            ~np.isfinite(datos[columnas])
        ).any(axis=1),

    "R06_PRECIO_INVALIDO":
        (datos[columnas[:4]] <= 0).any(axis=1),

    "R07_VOLUMEN_INVALIDO":
        (datos["volumen"] <= 0) |
        (datos["volumen"] % 1 != 0),

    "R08_INCONSISTENCIA_OHLC":
        (datos["maximo"] < datos["minimo"]) |
        (datos["apertura"] > datos["maximo"]) |
        (datos["apertura"] < datos["minimo"]) |
        (datos["cierre"] > datos["maximo"]) |
        (datos["cierre"] < datos["minimo"])
}

datos["motivo_rechazo"] = ""

for codigo, condicion in reglas.items():
    datos.loc[condicion, "motivo_rechazo"] += codigo + ";"

# ==========================================
# SEPARACIÓN DE REGISTROS
# ==========================================

mascara = datos["motivo_rechazo"] == ""

validos = datos.loc[mascara].copy()
rechazados = originales.loc[~mascara].copy()

rechazados["motivo_rechazo"] = datos.loc[
    ~mascara, "motivo_rechazo"
]

validos = validos.drop(columns=["motivo_rechazo"])

validos["volumen"] = validos["volumen"].astype("int64")

validos = validos.sort_values(
    ["fecha", "ticker"]
)

rechazados = rechazados.sort_values(
    ["fecha", "ticker"]
)

# ==========================================
# EXPORTACIÓN
# ==========================================

validos.to_csv(
    PROCESADOS / "cotizaciones_limpias.csv",
    index=False,
    encoding="utf-8",
    date_format="%Y-%m-%d"
)

rechazados.to_csv(
    RECHAZADOS / "cotizaciones_rechazadas.csv",
    index=False,
    encoding="utf-8",
    date_format="%Y-%m-%d"
)

# ==========================================
# REPORTE
# ==========================================

print("=" * 55)
print("TRANSFORMACIÓN DE DATOS - BLOOMBERG ANALYTICS")
print("=" * 55)

print("Registros originales:", len(datos))
print("Registros aceptados:", len(validos))
print("Registros rechazados:", len(rechazados))

print(
    "Porcentaje aceptado:",
    f"{len(validos) / len(datos) * 100:.2f}%"
)

print("\nREGISTROS ACEPTADOS POR EMPRESA:")
print(validos.groupby("ticker").size())

print("\nMOTIVOS DE RECHAZO:")
print(rechazados["motivo_rechazo"].value_counts())

print("\nPRIMERAS 5 COTIZACIONES:")
print(validos.head().to_string(index=False))

print("\nArchivos CSV generados correctamente.")