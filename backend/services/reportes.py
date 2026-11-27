from datetime import datetime, date
from decimal import Decimal
from io import BytesIO, StringIO
from xml.sax.saxutils import escape

import csv
import json
import math

from openpyxl import Workbook
from openpyxl.drawing.image import Image as ExcelImage
import numpy as np
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter
from openpyxl.chart import BarChart, LineChart, Reference

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    Image,
    PageBreak,
)

from matplotlib.figure import Figure
from matplotlib.backends.backend_agg import FigureCanvasAgg


AZUL = "2563EB"
OSCURO = "111827"

TITULOS = {
    "historial": "Cotizaciones históricas",
    "comparacion": "Comparación de acciones",
    "estadisticas": "Análisis estadístico",
    "calidad": "Calidad de datos",
    "database": "Estructura de base de datos",
}


# ==========================================
# UTILIDADES
# ==========================================

def normalizar(valor):

    if valor is None:
        return None

    if isinstance(valor, Decimal):
        return float(valor)

    if isinstance(valor, (datetime, date)):
        return valor.isoformat()

    if isinstance(valor, float):
        if not math.isfinite(valor):
            return None

    if isinstance(valor, (dict, list, tuple)):
        return json.dumps(
            valor,
            ensure_ascii=False,
            default=str
        )

    return valor


def valor_seguro(valor):

    valor = normalizar(valor)

    if isinstance(valor, str):
        if valor.startswith(("=", "+", "-", "@", "\t", "\r")):
            return "'" + valor

    return valor


def texto(valor):

    valor = normalizar(valor)

    if valor is None:
        return "N/D"

    if isinstance(valor, float):
        return f"{valor:,.6f}".rstrip("0").rstrip(".")

    return str(valor)


def obtener_columnas(registros):

    return list(dict.fromkeys(
        columna
        for fila in registros
        for columna in fila.keys()
    ))


def etiqueta(nombre):

    return nombre.replace("_", " ").capitalize()


# ==========================================
# GRÁFICOS DISPONIBLES
# ==========================================

def obtener_graficos(tipo, secciones):

    graficos = []

    if tipo == "historial":

        filas = secciones.get("Cotizaciones", [])

        if filas:
            graficos.append({
                "hoja": "Cotizaciones",
                "titulo": "Evolución del precio de cierre",
                "categoria": "fecha",
                "series": ["cierre"],
                "tipo": "linea"
            })

    elif tipo == "comparacion":

        graficos.extend([
            {
                "hoja": "Comparación",
                "titulo": "Precios de cierre comparados",
                "categoria": "ticker",
                "series": [
                    "precio_inicial",
                    "precio_final"
                ],
                "tipo": "barras"
            },
            {
                "hoja": "Comparación",
                "titulo": "Variación porcentual (%)",
                "categoria": "ticker",
                "series": ["variacion_porcentual"],
                "tipo": "barras"
            }
        ])

    elif tipo == "estadisticas":

        graficos.extend([
            {
                "hoja": "Estadísticas",
                "titulo": "Rendimiento acumulado (%)",
                "categoria": "ticker",
                "series": ["rendimiento_acumulado"],
                "tipo": "barras"
            },
            {
                "hoja": "Estadísticas",
                "titulo": "Volatilidad anualizada (%)",
                "categoria": "ticker",
                "series": ["volatilidad_anualizada"],
                "tipo": "barras"
            }
        ])

        graficos.extend([
            {"hoja": "Evolución", "titulo": "Evolución normalizada (base 100)", "categoria": "fecha", "series": ["AAPL", "MSFT", "INTC"], "tipo": "linea"},
            {"hoja": "Histogramas", "titulo": "Histograma de rendimientos diarios (%)", "categoria": "intervalo", "series": ["AAPL", "MSFT", "INTC"], "tipo": "barras"},
            {"hoja": "Boxplot", "titulo": "Diagrama de cajas y bigotes (%)", "categoria": "ticker", "series": ["q1", "mediana", "q3", "bigote_inferior", "bigote_superior", "valores_atipicos"], "tipo": "boxplot"},
            {"hoja": "Correlación", "titulo": "Matriz de correlación de Pearson", "categoria": "ticker", "series": ["AAPL", "MSFT", "INTC"], "tipo": "correlacion"},
        ])

    elif tipo == "calidad":

        graficos.append({
            "hoja": "Empresas",
            "titulo": "Registros aceptados y excluidos",
            "categoria": "ticker",
            "series": [
                "registros_aceptados",
                "registros_excluidos"
            ],
            "tipo": "barras"
        })

    elif tipo == "database":

        graficos.append({
            "hoja": "Tablas",
            "titulo": "Cantidad de columnas por tabla",
            "categoria": "tabla",
            "series": ["columnas"],
            "tipo": "barras"
        })

    return graficos


# ==========================================
# GENERAR EXCEL
# ==========================================

def generar_excel(tipo, secciones, parametros):

    archivo = BytesIO()

    libro = Workbook()

    resumen = libro.active
    resumen.title = "Información"

    resumen.append(["BLOOMBERG ANALYTICS"])
    resumen.append([TITULOS[tipo]])
    resumen.append([])
    resumen.append(["Parámetro", "Valor"])
    resumen.append(["Fuente", "Bloomberg"])
    resumen.append([
        "Fecha de generación",
        datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    ])

    for clave, valor in parametros.items():

        resumen.append([
            etiqueta(clave),
            valor_seguro(valor)
        ])

    if tipo == "estadisticas":
        resumen.append(["Metodología", "Análisis de precios históricos; no incorpora dividendos adicionales. Ajustes por eventos corporativos no verificados. Volatilidad anualizada con 252 sesiones; boxplot de Tukey (1.5 IQR)."])
        resumen.cell(resumen.max_row, 2).alignment = Alignment(wrap_text=True)
        resumen.row_dimensions[resumen.max_row].height = 65

    resumen["A1"].font = Font(
        bold=True,
        size=20,
        color=AZUL
    )

    resumen["A2"].font = Font(
        bold=True,
        size=14
    )

    resumen.column_dimensions["A"].width = 32
    resumen.column_dimensions["B"].width = 65

    for nombre, registros in secciones.items():

        hoja = libro.create_sheet(nombre[:31])

        if not registros:
            hoja.append(["Sin registros"])
            continue

        columnas = obtener_columnas(registros)

        hoja.append(columnas)

        for fila in registros:

            hoja.append([
                valor_seguro(fila.get(columna))
                for columna in columnas
            ])

        for celda in hoja[1]:

            celda.fill = PatternFill(
                "solid",
                fgColor=OSCURO
            )

            celda.font = Font(
                bold=True,
                color="FFFFFF"
            )

            celda.alignment = Alignment(
                horizontal="center"
            )

        hoja.row_dimensions[1].height = 26

        hoja.freeze_panes = "A2"
        hoja.auto_filter.ref = hoja.dimensions

        for indice, columna in enumerate(
            columnas,
            start=1
        ):

            letra = get_column_letter(indice)

            ancho = max(
                len(columna) + 4,
                18
            )

            hoja.column_dimensions[letra].width = min(
                ancho,
                42
            )

            for fila in range(2, hoja.max_row + 1):

                celda = hoja.cell(fila, indice)

                if isinstance(celda.value, float):

                    celda.number_format = "#,##0.000000"

                elif isinstance(celda.value, int):

                    celda.number_format = "#,##0"

    graficos = obtener_graficos(tipo, secciones)

    if graficos:

        hoja_graficos = libro.create_sheet("Gráficos")

        posicion = 2

        for config in graficos:

            hoja = libro[config["hoja"]]

            columnas = [
                celda.value
                for celda in hoja[1]
            ]

            if config["categoria"] not in columnas:
                continue

            if not all(
                serie in columnas
                for serie in config["series"]
            ):
                continue

            if hoja.max_row < 2:
                continue

            if config["tipo"] in {"boxplot", "correlacion"}:
                imagen = ExcelImage(generar_imagen_grafico(config, secciones[config["hoja"]]))
                imagen.width = 900
                imagen.height = 405
                hoja_graficos.add_image(imagen, f"B{posicion}")
                posicion += 25
                continue

            grafico = (
                LineChart()
                if config["tipo"] == "linea"
                else BarChart()
            )

            grafico.title = config["titulo"]
            grafico.width = 25
            grafico.height = 12

            categoria = columnas.index(
                config["categoria"]
            ) + 1

            categorias = Reference(
                hoja,
                min_col=categoria,
                min_row=2,
                max_row=hoja.max_row
            )

            for serie in config["series"]:

                indice = columnas.index(serie) + 1

                datos = Reference(
                    hoja,
                    min_col=indice,
                    min_row=1,
                    max_row=hoja.max_row
                )

                grafico.add_data(
                    datos,
                    titles_from_data=True
                )

            grafico.set_categories(categorias)

            hoja_graficos.add_chart(
                grafico,
                f"B{posicion}"
            )

            posicion += 25

    libro.save(archivo)
    archivo.seek(0)

    return archivo.getvalue()


# ==========================================
# GENERAR CSV
# ==========================================

def generar_csv(secciones):

    archivo = StringIO()

    registros = []

    for nombre, filas in secciones.items():

        for fila in filas:

            registros.append({
                "seccion": nombre,
                **fila
            })

    columnas = obtener_columnas(registros)

    if not columnas:
        columnas = ["seccion"]

    escritor = csv.DictWriter(
        archivo,
        fieldnames=columnas,
        delimiter=";"
    )

    escritor.writeheader()

    for fila in registros:

        escritor.writerow({
            clave: valor_seguro(valor)
            for clave, valor in fila.items()
        })

    return archivo.getvalue().encode("utf-8-sig")


# ==========================================
# GENERAR IMAGEN DE GRÁFICO
# ==========================================

def generar_imagen_grafico(config, registros):

    figura = Figure(
        figsize=(10, 4.5),
        dpi=150
    )

    FigureCanvasAgg(figura)

    eje = figura.add_subplot(111)

    if config["tipo"] == "boxplot":
        cajas = [{"label": f["ticker"], "q1": f["q1"], "med": f["mediana"],
                  "q3": f["q3"], "whislo": f["bigote_inferior"],
                  "whishi": f["bigote_superior"], "fliers": f["valores_atipicos"]}
                 for f in registros]
        eje.bxp(cajas, showfliers=True, patch_artist=True)
        eje.set_ylabel("Rendimiento diario (%)")
        eje.grid(axis="y", alpha=0.2)
    elif config["tipo"] == "correlacion":
        matriz = np.array([[f.get(t) for t in config["series"]] for f in registros], dtype=float)
        mapa = eje.imshow(np.ma.masked_invalid(matriz), vmin=-1, vmax=1, cmap="RdBu_r")
        eje.set_xticks(range(len(config["series"])), config["series"])
        eje.set_yticks(range(len(registros)), [f["ticker"] for f in registros])
        for i in range(matriz.shape[0]):
            for j in range(matriz.shape[1]):
                v = matriz[i, j]
                eje.text(j, i, f"{v:.3f}" if np.isfinite(v) else "N/D", ha="center", va="center", color="white" if abs(v) > .65 else "black")
        figura.colorbar(mapa, ax=eje)
    if config["tipo"] in {"boxplot", "correlacion"}:
        eje.set_title(config["titulo"], fontweight="bold")
        figura.tight_layout()
        imagen = BytesIO()
        figura.savefig(imagen, format="png")
        imagen.seek(0)
        return imagen

    categorias = [
        str(fila.get(config["categoria"], ""))
        for fila in registros
    ]

    posiciones = list(range(len(categorias)))

    colores = [
        "#2563EB",
        "#16A34A",
        "#F59E0B"
    ]

    cantidad_series = len(config["series"])

    for indice, serie in enumerate(config["series"]):

        valores = [
            float(fila[serie])
            if fila.get(serie) is not None
            else float("nan")
            for fila in registros
        ]

        if config["tipo"] == "linea":

            eje.plot(
                posiciones,
                valores,
                color=colores[indice % 3],
                linewidth=1.4,
                label=etiqueta(serie)
            )

        else:

            ancho = 0.8 / cantidad_series

            desplazamiento = (
                indice - (cantidad_series - 1) / 2
            ) * ancho

            eje.bar(
                [
                    x + desplazamiento
                    for x in posiciones
                ],
                valores,
                width=ancho,
                color=colores[indice % 3],
                label=etiqueta(serie)
            )

    salto = max(1, math.ceil(len(categorias) / 8))

    marcas = posiciones[::salto]

    eje.set_xticks(marcas)

    eje.set_xticklabels(
        [categorias[i] for i in marcas],
        rotation=25,
        ha="right"
    )

    eje.set_title(
        config["titulo"],
        fontsize=14,
        fontweight="bold"
    )

    eje.grid(
        axis="y",
        alpha=0.2
    )

    eje.axhline(
        0,
        color="#64748B",
        linewidth=0.7
    )

    eje.legend()

    figura.tight_layout()

    imagen = BytesIO()

    figura.savefig(
        imagen,
        format="png",
        bbox_inches="tight"
    )

    imagen.seek(0)

    return imagen


# ==========================================
# GENERAR PDF
# ==========================================

def generar_pdf(tipo, secciones, parametros):

    archivo = BytesIO()

    documento = SimpleDocTemplate(
        archivo,
        pagesize=landscape(A4),
        rightMargin=30,
        leftMargin=30,
        topMargin=45,
        bottomMargin=40,
        title=TITULOS[tipo],
        author="Bloomberg Analytics"
    )

    estilos = getSampleStyleSheet()

    estilos["Title"].textColor = colors.HexColor(
        "#111827"
    )

    estilos["Heading2"].textColor = colors.HexColor(
        "#2563EB"
    )

    contenido = []

    contenido.append(
        Paragraph(
            "BLOOMBERG ANALYTICS",
            estilos["Title"]
        )
    )

    contenido.append(
        Paragraph(
            TITULOS[tipo],
            estilos["Heading2"]
        )
    )

    contenido.append(
        Paragraph(
            "Fuente de datos: Bloomberg | "
            "Base de datos: SQL Server",
            estilos["Normal"]
        )
    )

    contenido.append(Spacer(1, 10))

    for clave, valor in parametros.items():

        contenido.append(
            Paragraph(
                f"<b>{escape(etiqueta(clave))}:</b> "
                f"{escape(texto(valor))}",
                estilos["Normal"]
            )
        )

    if tipo == "estadisticas":
        contenido.append(Paragraph("Análisis de precios históricos; no incorpora dividendos adicionales. Ajustes por eventos corporativos no verificados. Volatilidad anualizada con 252 sesiones; boxplot de Tukey (1.5 IQR).", estilos["Normal"]))

    contenido.append(Spacer(1, 15))

    for nombre, registros in secciones.items():

        if not registros:
            continue

        contenido.append(
            Paragraph(
                escape(nombre),
                estilos["Heading2"]
            )
        )

        columnas = obtener_columnas(registros)

        # Dividir tablas muy anchas en grupos.
        grupos = [
            columnas[i:i + 8]
            for i in range(0, len(columnas), 8)
        ]

        # Los PDF contienen un resumen de hasta 30 filas.
        muestra = registros[:30]

        for grupo in grupos:

            datos = [[
                Paragraph(
                    escape(etiqueta(columna)),
                    estilos["Normal"]
                )
                for columna in grupo
            ]]

            for fila in muestra:

                datos.append([
                    Paragraph(
                        escape("Consultar Excel o CSV para la lista completa" if columna == "valores_atipicos" else texto(fila.get(columna))),
                        estilos["BodyText"]
                    )
                    for columna in grupo
                ])

            tabla = Table(
                datos,
                colWidths=[
                    documento.width / len(grupo)
                ] * len(grupo),
                repeatRows=1
            )

            tabla.setStyle(TableStyle([
                (
                    "BACKGROUND",
                    (0, 0), (-1, 0),
                    colors.HexColor("#DBEAFE")
                ),
                (
                    "ROWBACKGROUNDS",
                    (0, 1), (-1, -1),
                    [
                        colors.white,
                        colors.HexColor("#F1F5F9")
                    ]
                ),
                (
                    "GRID",
                    (0, 0), (-1, -1),
                    0.25,
                    colors.HexColor("#CBD5E1")
                ),
                (
                    "VALIGN",
                    (0, 0), (-1, -1),
                    "TOP"
                ),
                (
                    "TOPPADDING",
                    (0, 0), (-1, -1),
                    5
                ),
                (
                    "BOTTOMPADDING",
                    (0, 0), (-1, -1),
                    5
                ),
            ]))

            contenido.append(tabla)
            contenido.append(Spacer(1, 12))

        if len(registros) > 30:

            contenido.append(
                Paragraph(
                    f"Se muestran 30 de "
                    f"{len(registros):,} registros. "
                    "El archivo Excel o CSV contiene "
                    "la totalidad de los datos.",
                    estilos["Normal"]
                )
            )

        contenido.append(Spacer(1, 15))

    graficos = obtener_graficos(tipo, secciones)

    for config in graficos:

        registros = secciones.get(
            config["hoja"],
            []
        )

        if not registros:
            continue

        columnas = obtener_columnas(registros)

        if not all(
            serie in columnas
            for serie in config["series"]
        ):
            continue

        imagen = generar_imagen_grafico(
            config,
            registros
        )

        contenido.append(PageBreak())

        contenido.append(
            Paragraph(
                escape(config["titulo"]),
                estilos["Heading2"]
            )
        )

        contenido.append(
            Image(
                imagen,
                width=680,
                height=306
            )
        )

    def pie_pagina(canvas, doc):

        canvas.setFont("Helvetica", 9)

        canvas.setFillColor(
            colors.HexColor("#64748B")
        )

        canvas.drawString(
            30,
            20,
            "Bloomberg Analytics | Reporte académico"
        )

        canvas.drawRightString(
            landscape(A4)[0] - 30,
            20,
            f"Página {doc.page}"
        )

    documento.build(
        contenido,
        onFirstPage=pie_pagina,
        onLaterPages=pie_pagina
    )

    archivo.seek(0)

    return archivo.getvalue()