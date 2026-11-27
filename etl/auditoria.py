from pathlib import Path
import pandas as pd

# Localizar el archivo original
BASE_DIR = Path(__file__).resolve().parent.parent
ARCHIVO = BASE_DIR / "data" / "raw" / "BLOOMBERG_datos.xlsx"

# Leer el Excel
excel = pd.ExcelFile(ARCHIVO)
df = pd.read_excel(ARCHIVO, header=None)

# Mostrar información inicial
print("=" * 50)
print("AUDITORÍA DE DATOS - BLOOMBERG ANALYTICS")
print("=" * 50)

print("Archivo:", ARCHIVO.name)
print("Hojas:", excel.sheet_names)
print("Filas:", df.shape[0])
print("Columnas:", df.shape[1])

print("\nPrimeras 10 filas:")
print(df.head(10).to_string(index=False))

print("\nLectura completada correctamente.")