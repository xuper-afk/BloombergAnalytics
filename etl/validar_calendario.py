from pathlib import Path
import pandas as pd
import pandas_market_calendars as mcal

BASE_DIR = Path(__file__).resolve().parent.parent
ARCHIVO = BASE_DIR / "data" / "raw" / "BLOOMBERG_datos.xlsx"

# Extraer los datos desde la fila 7 del Excel
df = pd.read_excel(ARCHIVO, header=None, skiprows=6)

# Obtener las fechas
fechas = pd.to_datetime(df.iloc[:, 0], errors="coerce")
fechas = fechas.dt.normalize()

# Obtener el calendario oficial de negociación
calendario = mcal.get_calendar("NASDAQ")

sesiones = calendario.schedule(
    start_date=fechas.min(),
    end_date=fechas.max()
)

# Identificar fechas válidas y no bursátiles
validas = fechas.isin(sesiones.index)
no_bursatiles = fechas[fechas.notna() & ~validas]

# Identificar sesiones ausentes en el Excel
faltantes = sesiones.index.difference(fechas.dropna())

print("=" * 55)
print("AUDITORÍA DEL CALENDARIO BURSÁTIL")
print("=" * 55)

print("Fecha inicial:", fechas.min())
print("Fecha final:", fechas.max())
print("Filas originales:", len(df))
print("Fechas inválidas:", fechas.isna().sum())
print("Fechas duplicadas:", fechas.dropna().duplicated().sum())
print("Filas en días bursátiles:", validas.sum())
print("Filas en días no bursátiles:", len(no_bursatiles))
print("Sesiones faltantes:", len(faltantes))
print("Cotizaciones en días bursátiles:", validas.sum() * 3)

print("\nPrimeras 20 fechas no bursátiles:")
print(no_bursatiles.head(20).to_string(index=False))

print("\nAuditoría completada.")