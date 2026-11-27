USE BloombergAnalytics;
GO

CREATE OR ALTER PROCEDURE dbo.sp_CompararFechas
    @FechaInicio DATE,
    @FechaFin DATE
AS
BEGIN

    SET NOCOUNT ON;

    -- Validar las fechas
    IF @FechaInicio IS NULL OR @FechaFin IS NULL
        THROW 50001, 'Debe ingresar ambas fechas.', 1;

    IF @FechaInicio >= @FechaFin
        THROW 50002, 'La fecha final debe ser mayor a la inicial.', 1;

    IF NOT EXISTS (
        SELECT 1
        FROM dbo.vw_CotizacionesHistoricas
        WHERE fecha = @FechaInicio
    )
        THROW 50003, 'No existen cotizaciones para la fecha inicial.', 1;

    IF NOT EXISTS (
        SELECT 1
        FROM dbo.vw_CotizacionesHistoricas
        WHERE fecha = @FechaFin
    )
        THROW 50004, 'No existen cotizaciones para la fecha final.', 1;

    -- Comparacion de precios
    WITH Comparacion AS (
        SELECT
            a.empresa,
            a.ticker,
            a.moneda,

            a.fecha AS fecha_inicio,
            b.fecha AS fecha_fin,

            a.cierre AS precio_inicial,
            b.cierre AS precio_final,

            CAST(
                b.cierre - a.cierre
                AS DECIMAL(19,6)
            ) AS diferencia,

            CAST(
                (b.cierre - a.cierre)
                / NULLIF(a.cierre, 0) * 100
                AS DECIMAL(19,4)
            ) AS variacion_porcentual,

            CASE
                WHEN b.cierre > a.cierre THEN 'ALZA'
                WHEN b.cierre < a.cierre THEN 'BAJA'
                ELSE 'SIN CAMBIO'
            END AS comportamiento

        FROM dbo.vw_CotizacionesHistoricas a

        INNER JOIN dbo.vw_CotizacionesHistoricas b
            ON a.ticker = b.ticker

        WHERE a.fecha = @FechaInicio
          AND b.fecha = @FechaFin
    )

    SELECT
        DENSE_RANK() OVER (
            ORDER BY variacion_porcentual DESC
        ) AS posicion,

        empresa,
        ticker,
        moneda,
        fecha_inicio,
        fecha_fin,
        precio_inicial,
        precio_final,
        diferencia,
        variacion_porcentual,
        comportamiento

    FROM Comparacion

    ORDER BY posicion, ticker;

END;
GO