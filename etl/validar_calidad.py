from pathlib import Path
import pandas as pd
import numpy as np
import pandas_market_calendars as mcal

BASE_DIR = Path(__file__).resolve().parent.parent
ARCHIVO = BASE_DIR / "data" / "raw" / "BLOOMBERG_datos.xlsx"

df = pd.read_excel(ARCHIVO, header=None, skiprows=6)

fechas = pd.to_datetime(df.iloc[:, 0], errors="coerce").dt.normalize()

calendario = mcal.get_calendar("NASDAQ")
sesiones = calendario.schedule(
    start_date=fechas.min(),
    end_date=fechas.max()
)

es_bursatil = fechas.isin(sesiones.index)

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

print("=" * 55)
print("AUDITORÍA DE CALIDAD FINANCIERA")
print("=" * 55)

for ticker, inicio in empresas.items():

    original = df.iloc[:, inicio:inicio + 5].copy()
    original.columns = columnas

    datos = original.apply(pd.to_numeric, errors="coerce")

    precios = datos[columnas[:4]]
    volumen = datos["volumen"]

    nulos = original.isna().sum().sum()

    no_numericos = (
        original.notna() & datos.isna()
    ).sum().sum()

    no_finitos = (
        datos.notna() & ~np.isfinite(datos)
    ).sum().sum()

    precios_invalidos = (precios <= 0).any(axis=1)

    volumen_invalido = (
        (volumen <= 0) | (volumen % 1 != 0)
    )

    ohlc_invalido = (
        (datos["maximo"] < datos["minimo"]) |
        (datos["apertura"] > datos["maximo"]) |
        (datos["apertura"] < datos["minimo"]) |
        (datos["cierre"] > datos["maximo"]) |
        (datos["cierre"] < datos["minimo"])
    )

    repetidos = datos.eq(datos.shift(1)).all(axis=1)

    repetidos_no_bursatiles = (
        repetidos & ~es_bursatil
    ).sum()

    print(f"\nEMPRESA: {ticker}")
    print("-" * 40)
    print("Registros:", len(datos))
    print("Valores nulos:", nulos)
    print("Valores no numéricos:", no_numericos)
    print("Valores no finitos:", no_finitos)
    print("Filas con precios inválidos:", precios_invalidos.sum())
    print("Filas con volumen inválido:", volumen_invalido.sum())
    print("Inconsistencias OHLC:", ohlc_invalido.sum())
    print("Filas no bursátiles:", (~es_bursatil).sum())
    print("Filas no bursátiles repetidas:", repetidos_no_bursatiles)

print("\nAuditoría financiera completada.")