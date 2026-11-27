
import numpy as np
import pandas as pd

from backend.services.consultas import ejecutar_consulta


TICKERS = ["AAPL", "MSFT", "INTC"]


def numero_seguro(valor):
    if pd.isna(valor) or not np.isfinite(valor):
        return None

    return round(float(valor), 6)


def obtener_datos(fecha_inicio, fecha_fin):

    consulta = """
        SELECT
            ticker,
            empresa,
            fecha,
            apertura,
            maximo,
            minimo,
            cierre,
            volumen
        FROM dbo.vw_CotizacionesHistoricas
        WHERE fecha BETWEEN ? AND ?
        AND ticker IN ('AAPL', 'MSFT', 'INTC')
        ORDER BY fecha, ticker;
    """

    registros = ejecutar_consulta(
        consulta,
        (fecha_inicio, fecha_fin)
    )

    if not registros:
        raise ValueError(
            "No existen cotizaciones para el periodo."
        )

    df = pd.DataFrame(registros)

    df["fecha"] = pd.to_datetime(df["fecha"])

    columnas = [
        "apertura",
        "maximo",
        "minimo",
        "cierre",
        "volumen"
    ]

    for columna in columnas:
        df[columna] = pd.to_numeric(
            df[columna],
            errors="raise"
        ).astype(float)

    return df


def calcular_estadisticas(df):

    resultados = []

    for ticker in TICKERS:

        empresa = df[
            df["ticker"] == ticker
        ].sort_values("fecha")

        if empresa.empty:
            continue

        cierres = empresa["cierre"]

        rendimientos = (
            cierres.pct_change().dropna() * 100
        )

        rendimiento_acumulado = (
            cierres.iloc[-1] / cierres.iloc[0] - 1
        ) * 100

        desviacion = rendimientos.std(ddof=1)

        volatilidad = desviacion * np.sqrt(252)

        resultados.append({
            "ticker": ticker,
            "empresa": str(empresa["empresa"].iloc[0]),
            "sesiones": int(len(empresa)),
            "observaciones_rendimiento": int(
                len(rendimientos)
            ),

            "precio_inicial": numero_seguro(
                cierres.iloc[0]
            ),

            "precio_final": numero_seguro(
                cierres.iloc[-1]
            ),

            "precio_promedio": numero_seguro(
                cierres.mean()
            ),

            "precio_mediana": numero_seguro(
                cierres.median()
            ),

            "precio_maximo": numero_seguro(
                empresa["maximo"].max()
            ),

            "precio_minimo": numero_seguro(
                empresa["minimo"].min()
            ),

            "rendimiento_acumulado": numero_seguro(
                rendimiento_acumulado
            ),

            "rendimiento_promedio": numero_seguro(
                rendimientos.mean()
            ),

            "rendimiento_mediana": numero_seguro(
                rendimientos.median()
            ),

            "varianza": numero_seguro(
                rendimientos.var(ddof=1)
            ),

            "desviacion_estandar": numero_seguro(
                desviacion
            ),

            "volatilidad_anualizada": numero_seguro(
                volatilidad
            ),

            "rendimiento_maximo": numero_seguro(
                rendimientos.max()
            ),

            "rendimiento_minimo": numero_seguro(
                rendimientos.min()
            ),

            "volumen_promedio": numero_seguro(
                empresa["volumen"].mean()
            ),

            "sesiones_positivas": int(
                (rendimientos > 0).sum()
            ),

            "sesiones_negativas": int(
                (rendimientos < 0).sum()
            ),

            "sesiones_neutrales": int(
                (rendimientos == 0).sum()
            )
        })

    return resultados


def calcular_evolucion(precios):

    normalizados = precios.div(
        precios.iloc[0]
    ) * 100

    resultados = []

    for fecha, fila in normalizados.iterrows():

        registro = {
            "fecha": fecha.strftime("%Y-%m-%d")
        }

        for ticker in TICKERS:
            registro[ticker] = numero_seguro(
                fila[ticker]
            )

        resultados.append(registro)

    return resultados


def calcular_histogramas(rendimientos):

    valores = rendimientos.to_numpy().flatten()

    valores = valores[np.isfinite(valores)]

    if len(valores) == 0:
        return []

    # Intervalos comunes para comparar las empresas.
    limites = np.histogram_bin_edges(
        valores,
        bins=30
    )

    frecuencias = {}

    for ticker in TICKERS:

        conteos, _ = np.histogram(
            rendimientos[ticker].dropna(),
            bins=limites
        )

        frecuencias[ticker] = conteos

    resultados = []

    for i in range(len(limites) - 1):

        registro = {
            "intervalo": (
                f"{limites[i]:.2f}% a "
                f"{limites[i + 1]:.2f}%"
            ),

            "limite_inferior": numero_seguro(
                limites[i]
            ),

            "limite_superior": numero_seguro(
                limites[i + 1]
            )
        }

        for ticker in TICKERS:

            registro[ticker] = int(
                frecuencias[ticker][i]
            )

        resultados.append(registro)

    return resultados


def calcular_boxplot(rendimientos):

    resultados = []

    for ticker in TICKERS:

        valores = rendimientos[ticker].dropna()

        if valores.empty:
            continue

        q1 = valores.quantile(0.25)
        mediana = valores.quantile(0.50)
        q3 = valores.quantile(0.75)

        iqr = q3 - q1

        limite_inferior = q1 - 1.5 * iqr
        limite_superior = q3 + 1.5 * iqr

        normales = valores[
            (valores >= limite_inferior) &
            (valores <= limite_superior)
        ]

        atipicos = valores[
            (valores < limite_inferior) |
            (valores > limite_superior)
        ]

        resultados.append({
            "ticker": ticker,

            "minimo": numero_seguro(
                valores.min()
            ),

            "bigote_inferior": numero_seguro(
                normales.min()
            ),

            "q1": numero_seguro(q1),

            "mediana": numero_seguro(mediana),

            "q3": numero_seguro(q3),

            "bigote_superior": numero_seguro(
                normales.max()
            ),

            "maximo": numero_seguro(
                valores.max()
            ),

            "rango_intercuartil": numero_seguro(
                iqr
            ),

            "cantidad_atipicos": int(
                len(atipicos)
            ),

            "valores_atipicos": [
                numero_seguro(valor)
                for valor in atipicos
            ]
        })

    return resultados


def calcular_correlacion(rendimientos):

    matriz = rendimientos.corr(
        method="pearson",
        min_periods=2
    )

    resultados = []

    for ticker_fila in TICKERS:

        registro = {
            "ticker": ticker_fila
        }

        for ticker_columna in TICKERS:

            registro[ticker_columna] = numero_seguro(
                matriz.loc[
                    ticker_fila,
                    ticker_columna
                ]
            )

        resultados.append(registro)

    return resultados


def generar_analisis(fecha_inicio, fecha_fin):

    df = obtener_datos(
        fecha_inicio,
        fecha_fin
    )

    precios = df.pivot(
        index="fecha",
        columns="ticker",
        values="cierre"
    )

    precios = precios.reindex(
        columns=TICKERS
    ).sort_index()

    if precios.isna().any().any():
        raise ValueError(
            "Existen sesiones sin cotizaciones "
            "completas para las tres empresas."
        )

    if len(precios) < 3:
        raise ValueError(
            "Se requieren al menos tres sesiones "
            "bursátiles para el análisis estadístico."
        )

    rendimientos = (
        precios.pct_change().dropna() * 100
    )

    return {
        "periodo": {
            "fecha_inicio": str(fecha_inicio),
            "fecha_fin": str(fecha_fin),

            "primera_sesion": (
                precios.index[0].strftime("%Y-%m-%d")
            ),

            "ultima_sesion": (
                precios.index[-1].strftime("%Y-%m-%d")
            )
        },

        "resumen": {
            "empresas": len(TICKERS),

            "cotizaciones": int(len(df)),

            "sesiones": int(len(precios)),

            "observaciones_rendimiento": int(
                len(rendimientos)
            ),

            "base_normalizacion": 100,

            "sesiones_anualizacion": 252
        },

        "estadisticas": calcular_estadisticas(df),

        "evolucion": calcular_evolucion(precios),

        "histogramas": calcular_histogramas(
            rendimientos
        ),

        "boxplot": calcular_boxplot(
            rendimientos
        ),

        "correlacion": calcular_correlacion(
            rendimientos
        ),

        "metodologia": {
            "rendimiento_diario": (
                "(Cierre actual / Cierre anterior - 1) * 100"
            ),

            "rendimiento_acumulado": (
                "(Cierre final / Cierre inicial - 1) * 100"
            ),

            "normalizacion": (
                "Cierre actual / Cierre inicial * 100"
            ),

            "volatilidad": (
                "Desviacion estandar diaria * raiz(252)"
            ),

            "varianza": "Varianza muestral (n-1)",

            "correlacion": "Pearson",

            "histograma": "30 intervalos comunes",

            "boxplot": "Metodo de Tukey: 1.5 * IQR",

            "limitacion": (
                "Analisis de precios historicos. "
                "No incorpora dividendos adicionales. "
                "Ajustes historicos por eventos "
                "corporativos no verificados."
            )
        }
    }
