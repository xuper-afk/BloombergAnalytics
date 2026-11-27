import pyodbc

SERVIDOR = "localhost"
BASE_DATOS = "BloombergAnalytics"


def obtener_conexion():

    cadena_conexion = (
        "DRIVER={ODBC Driver 18 for SQL Server};"
        f"SERVER={SERVIDOR};"
        f"DATABASE={BASE_DATOS};"
        "Trusted_Connection=yes;"
        "Encrypt=yes;"
        "TrustServerCertificate=yes;"
    )

    return pyodbc.connect(
        cadena_conexion,
        timeout=10
    )


if __name__ == "__main__":

    conexion = obtener_conexion()

    try:
        cursor = conexion.cursor()

        cursor.execute("""
            SELECT DB_NAME(), @@SERVERNAME, SYSTEM_USER
        """)

        resultado = cursor.fetchone()

        print("=" * 55)
        print("CONEXION EXITOSA - BLOOMBERG ANALYTICS")
        print("=" * 55)

        print("Base de datos:", resultado[0])
        print("Servidor:", resultado[1])
        print("Usuario:", resultado[2])

        cursor.execute("""
            SELECT ticker, simbolo_bloomberg
            FROM dbo.InstrumentoFinanciero
            ORDER BY ticker
        """)

        print("\nINSTRUMENTOS FINANCIEROS:")

        for fila in cursor.fetchall():
            print(fila[0], "-", fila[1])

        cursor.close()

    finally:
        conexion.close()