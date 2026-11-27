from pathlib import Path
from datetime import datetime, timezone
import pandas as pd
import json

BASE_DIR = Path(__file__).resolve().parent.parent

# Archivos generados por la transformación
RUTA_VALIDOS = (
    BASE_DIR / "data" / "processed" /
    "cotizaciones_limpias.csv"
)

RUTA_RECHAZADOS = (
    BASE_DIR / "data" / "rejected" /
    "cotizaciones_rechazadas.csv"
)

RUTA_REPORTE = (
    BASE_DIR / "data" / "processed" /
    "reporte_calidad.json"
)

# Lectura de datos
validos = pd.read_csv(RUTA_VALIDOS)
rechazados = pd.read_csv(RUTA_RECHAZADOS)

total = len(validos) + len(rechazados)

# Resumen por empresa
empresas = []

for ticker in ["AAPL", "MSFT", "INTC"]:

    aceptados = int(
        (validos["ticker"] == ticker).sum()
    )

    excluidos = int(
        (rechazados["ticker"] == ticker).sum()
    )

    cantidad = aceptados + excluidos

    empresas.append({
        "ticker": ticker,
        "registros_originales": cantidad,
        "registros_aceptados": aceptados,
        "registros_excluidos": excluidos,
        "porcentaje_aceptacion": round(
            aceptados / cantidad * 100, 2
        ) if cantidad else 0
    })

# Construcción del reporte
reporte = {
    "proyecto": "Bloomberg Analytics",
    "fuente": "Bloomberg",
    "fecha_generacion": datetime.now(
        timezone.utc
    ).isoformat(),

    "periodo": {
        "inicio": str(validos["fecha"].min()),
        "fin": str(validos["fecha"].max())
    },

    "resumen": {
        "registros_originales": total,
        "registros_aceptados": len(validos),
        "registros_excluidos": len(rechazados),
        "porcentaje_aceptacion": round(
            len(validos) / total * 100, 2
        ) if total else 0,
        "porcentaje_exclusion": round(
            len(rechazados) / total * 100, 2
        ) if total else 0
    },

    "empresas": empresas,

    "motivos_exclusion": {
        str(motivo): int(cantidad)
        for motivo, cantidad in
        rechazados["motivo_rechazo"]
        .str.rstrip(";")
        .value_counts()
        .items()
    }
}

# Exportación del reporte JSON
with open(RUTA_REPORTE, "w", encoding="utf-8") as archivo:
    json.dump(
        reporte,
        archivo,
        indent=4,
        ensure_ascii=False
    )

print("=" * 55)
print("REPORTE DE CALIDAD - BLOOMBERG ANALYTICS")
print("=" * 55)

print(json.dumps(
    reporte,
    indent=4,
    ensure_ascii=False
))

print("\nReporte generado correctamente.")
print("Ubicación:", RUTA_REPORTE)