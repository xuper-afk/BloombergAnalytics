
from backend.services.consultas import ejecutar_consulta


def obtener_resumen():

    consulta = """
        SELECT
            DB_NAME() AS base_datos,

            CAST(
                SERVERPROPERTY('ProductVersion')
                AS nvarchar(100)
            ) AS version_sql,

            CAST(
                SERVERPROPERTY('Edition')
                AS nvarchar(200)
            ) AS edicion,

            (
                SELECT COUNT(*)
                FROM sys.tables
                WHERE is_ms_shipped = 0
            ) AS total_tablas,

            (
                SELECT COUNT(*)
                FROM sys.views
                WHERE is_ms_shipped = 0
            ) AS total_vistas,

            (
                SELECT COUNT(*)
                FROM sys.procedures
                WHERE is_ms_shipped = 0
            ) AS total_procedimientos,

            (
                SELECT COUNT(*)
                FROM sys.foreign_keys
                WHERE is_ms_shipped = 0
            ) AS total_claves_foraneas,

            (
                SELECT COUNT(*)
                FROM sys.key_constraints
                WHERE type = 'PK'
                AND is_ms_shipped = 0
            ) AS total_claves_primarias,

            (
                SELECT COUNT(*)
                FROM sys.indexes i
                INNER JOIN sys.tables t
                    ON i.object_id = t.object_id
                WHERE i.index_id > 0
                AND i.is_hypothetical = 0
                AND t.is_ms_shipped = 0
            ) AS total_indices,

            (
                SELECT COUNT_BIG(*)
                FROM dbo.CotizacionHistorica
            ) AS total_cotizaciones;
    """

    return ejecutar_consulta(consulta)[0]


def obtener_tablas():

    consulta = """
        SELECT
            s.name AS esquema,
            t.name AS tabla,
            t.create_date AS fecha_creacion,
            t.modify_date AS fecha_modificacion,

            (
                SELECT COUNT(*)
                FROM sys.columns c
                WHERE c.object_id = t.object_id
            ) AS total_columnas,

            (
                SELECT COALESCE(SUM(p.rows), 0)
                FROM sys.partitions p
                WHERE p.object_id = t.object_id
                AND p.index_id IN (0, 1)
            ) AS total_registros

        FROM sys.tables t

        INNER JOIN sys.schemas s
            ON t.schema_id = s.schema_id

        WHERE t.is_ms_shipped = 0

        ORDER BY s.name, t.name;
    """

    return ejecutar_consulta(consulta)


def obtener_columnas():

    consulta = """
        SELECT
            s.name AS esquema,
            t.name AS tabla,
            c.column_id AS orden,
            c.name AS columna,
            ty.name AS tipo_dato,

            CASE
                WHEN c.max_length = -1
                    THEN -1
                WHEN ty.name IN ('nvarchar', 'nchar')
                    THEN c.max_length / 2
                ELSE c.max_length
            END AS longitud,

            c.precision AS precision,
            c.scale AS escala,
            c.is_nullable AS permite_nulos,
            c.is_identity AS identidad,

            CASE WHEN EXISTS (
                SELECT 1
                FROM sys.indexes i
                INNER JOIN sys.index_columns ic
                    ON i.object_id = ic.object_id
                    AND i.index_id = ic.index_id
                WHERE i.object_id = c.object_id
                AND ic.column_id = c.column_id
                AND ic.key_ordinal > 0
                AND i.is_primary_key = 1
            )
                THEN 1 ELSE 0
            END AS es_pk,

            CASE WHEN EXISTS (
                SELECT 1
                FROM sys.foreign_key_columns fkc
                WHERE fkc.parent_object_id = c.object_id
                AND fkc.parent_column_id = c.column_id
            )
                THEN 1 ELSE 0
            END AS es_fk,

            dc.definition AS valor_predeterminado

        FROM sys.tables t

        INNER JOIN sys.schemas s
            ON t.schema_id = s.schema_id

        INNER JOIN sys.columns c
            ON t.object_id = c.object_id

        INNER JOIN sys.types ty
            ON c.user_type_id = ty.user_type_id

        LEFT JOIN sys.default_constraints dc
            ON c.default_object_id = dc.object_id

        WHERE t.is_ms_shipped = 0

        ORDER BY s.name, t.name, c.column_id;
    """

    return ejecutar_consulta(consulta)


def obtener_relaciones():

    consulta = """
        SELECT
            fk.object_id AS id_restriccion,
            fk.name AS restriccion,

            OBJECT_SCHEMA_NAME(
                fkc.parent_object_id
            ) AS esquema_origen,

            OBJECT_NAME(
                fkc.parent_object_id
            ) AS tabla_origen,

            COL_NAME(
                fkc.parent_object_id,
                fkc.parent_column_id
            ) AS columna_origen,

            OBJECT_SCHEMA_NAME(
                fkc.referenced_object_id
            ) AS esquema_destino,

            OBJECT_NAME(
                fkc.referenced_object_id
            ) AS tabla_destino,

            COL_NAME(
                fkc.referenced_object_id,
                fkc.referenced_column_id
            ) AS columna_destino,

            fkc.constraint_column_id AS orden,

            fk.delete_referential_action_desc
                AS accion_eliminacion,

            fk.update_referential_action_desc
                AS accion_actualizacion,

            fk.is_disabled AS deshabilitada,

            fk.is_not_trusted AS no_verificada

        FROM sys.foreign_keys fk

        INNER JOIN sys.foreign_key_columns fkc
            ON fk.object_id = fkc.constraint_object_id

        WHERE fk.is_ms_shipped = 0

        ORDER BY
            fk.name,
            fkc.constraint_column_id;
    """

    registros = ejecutar_consulta(consulta)

    relaciones = {}

    for fila in registros:

        identificador = fila["id_restriccion"]

        if identificador not in relaciones:

            relaciones[identificador] = {
                "restriccion": fila["restriccion"],
                "esquema_origen": fila["esquema_origen"],
                "tabla_origen": fila["tabla_origen"],
                "esquema_destino": fila["esquema_destino"],
                "tabla_destino": fila["tabla_destino"],

                "accion_eliminacion":
                    fila["accion_eliminacion"],

                "accion_actualizacion":
                    fila["accion_actualizacion"],

                "deshabilitada":
                    bool(fila["deshabilitada"]),

                "no_verificada":
                    bool(fila["no_verificada"]),

                "columnas": []
            }

        relaciones[identificador]["columnas"].append({
            "origen": fila["columna_origen"],
            "destino": fila["columna_destino"],
            "orden": fila["orden"]
        })

    return list(relaciones.values())


def obtener_indices():

    consulta = """
        SELECT
            s.name AS esquema,
            t.name AS tabla,
            i.name AS indice,
            i.type_desc AS tipo,
            i.is_unique AS es_unico,
            i.is_primary_key AS es_pk,
            i.is_unique_constraint AS es_restriccion_unica,
            i.is_disabled AS deshabilitado,

            c.name AS columna,
            ic.key_ordinal AS orden,
            ic.is_descending_key AS descendente,
            ic.is_included_column AS incluida

        FROM sys.indexes i

        INNER JOIN sys.tables t
            ON i.object_id = t.object_id

        INNER JOIN sys.schemas s
            ON t.schema_id = s.schema_id

        INNER JOIN sys.index_columns ic
            ON i.object_id = ic.object_id
            AND i.index_id = ic.index_id

        INNER JOIN sys.columns c
            ON ic.object_id = c.object_id
            AND ic.column_id = c.column_id

        WHERE i.index_id > 0
        AND i.is_hypothetical = 0
        AND t.is_ms_shipped = 0

        ORDER BY
            s.name,
            t.name,
            i.name,
            ic.key_ordinal,
            ic.index_column_id;
    """

    registros = ejecutar_consulta(consulta)

    indices = {}

    for fila in registros:

        clave = (
            fila["esquema"],
            fila["tabla"],
            fila["indice"]
        )

        if clave not in indices:

            indices[clave] = {
                "esquema": fila["esquema"],
                "tabla": fila["tabla"],
                "indice": fila["indice"],
                "tipo": fila["tipo"],
                "es_unico": bool(fila["es_unico"]),
                "es_pk": bool(fila["es_pk"]),

                "es_restriccion_unica":
                    bool(fila["es_restriccion_unica"]),

                "deshabilitado":
                    bool(fila["deshabilitado"]),

                "columnas": []
            }

        indices[clave]["columnas"].append({
            "columna": fila["columna"],
            "orden": fila["orden"],
            "descendente": bool(fila["descendente"]),
            "incluida": bool(fila["incluida"])
        })

    return list(indices.values())


def obtener_restricciones():

    consulta = """
        SELECT
            OBJECT_SCHEMA_NAME(
                cc.parent_object_id
            ) AS esquema,

            OBJECT_NAME(
                cc.parent_object_id
            ) AS tabla,

            cc.name AS restriccion,
            cc.definition AS definicion,
            cc.is_disabled AS deshabilitada,
            cc.is_not_trusted AS no_verificada

        FROM sys.check_constraints cc

        WHERE cc.is_ms_shipped = 0

        ORDER BY tabla, restriccion;
    """

    return ejecutar_consulta(consulta)


def obtener_vistas():

    consulta = """
        SELECT
            s.name AS esquema,
            v.name AS vista,
            v.create_date AS fecha_creacion,
            v.modify_date AS fecha_modificacion,
            m.definition AS definicion

        FROM sys.views v

        INNER JOIN sys.schemas s
            ON v.schema_id = s.schema_id

        LEFT JOIN sys.sql_modules m
            ON v.object_id = m.object_id

        WHERE v.is_ms_shipped = 0

        ORDER BY s.name, v.name;
    """

    return ejecutar_consulta(consulta)


def obtener_procedimientos():

    consulta = """
        SELECT
            s.name AS esquema,
            p.name AS procedimiento,
            p.create_date AS fecha_creacion,
            p.modify_date AS fecha_modificacion,
            m.definition AS definicion

        FROM sys.procedures p

        INNER JOIN sys.schemas s
            ON p.schema_id = s.schema_id

        LEFT JOIN sys.sql_modules m
            ON p.object_id = m.object_id

        WHERE p.is_ms_shipped = 0

        ORDER BY s.name, p.name;
    """

    return ejecutar_consulta(consulta)


def obtener_almacenamiento():

    consulta = """
        SELECT
            name AS nombre_logico,
            type_desc AS tipo,

            CAST(
                size * 8.0 / 1024
                AS decimal(18, 2)
            ) AS tamano_mb,

            CASE
                WHEN type = 0 THEN CAST(
                    FILEPROPERTY(name, 'SpaceUsed')
                    * 8.0 / 1024
                    AS decimal(18, 2)
                )
                ELSE NULL
            END AS espacio_utilizado_mb,

            CASE
                WHEN type = 0 THEN CAST(
                    (
                        size -
                        FILEPROPERTY(name, 'SpaceUsed')
                    ) * 8.0 / 1024
                    AS decimal(18, 2)
                )
                ELSE NULL
            END AS espacio_libre_mb,

            growth AS crecimiento,
            is_percent_growth AS crecimiento_porcentual,

            CASE
                WHEN max_size = -1 THEN NULL
                ELSE CAST(
                    max_size * 8.0 / 1024
                    AS decimal(18, 2)
                )
            END AS tamano_maximo_mb,

            state_desc AS estado

        FROM sys.database_files

        ORDER BY file_id;
    """

    return ejecutar_consulta(consulta)


def generar_reporte_administracion():

    return {
        "resumen": obtener_resumen(),
        "tablas": obtener_tablas(),
        "columnas": obtener_columnas(),
        "relaciones": obtener_relaciones(),
        "indices": obtener_indices(),
        "restricciones": obtener_restricciones(),
        "vistas": obtener_vistas(),
        "procedimientos": obtener_procedimientos(),
        "almacenamiento": obtener_almacenamiento()
    }
