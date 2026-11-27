from backend.conexion import obtener_conexion


def ejecutar_consulta(consulta, parametros=()):

    conexion = obtener_conexion()

    try:
        cursor = conexion.cursor()

        cursor.execute(consulta, parametros)

        columnas = [
            columna[0]
            for columna in cursor.description
        ]

        resultados = [
            dict(zip(columnas, fila))
            for fila in cursor.fetchall()
        ]

        cursor.close()

        return resultados

    finally:
        conexion.close()