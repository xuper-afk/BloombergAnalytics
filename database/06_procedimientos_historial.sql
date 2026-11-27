USE BloombergAnalytics;
GO

-- ==========================================
-- 1. HISTORIAL DE COTIZACIONES
-- ==========================================

CREATE OR ALTER PROCEDURE dbo.sp_ObtenerHistorial
    @Ticker VARCHAR(15),
    @FechaInicio DATE,
    @FechaFin DATE
AS
BEGIN
    SET NOCOUNT ON;

    IF @FechaInicio IS NULL OR @FechaFin IS NULL
        THROW 50010, 'Debe ingresar ambas fechas.', 1;

    IF @FechaInicio > @FechaFin
        THROW 50011, 'Rango de fechas incorrecto.', 1;

    IF NOT EXISTS (
        SELECT 1
        FROM dbo.InstrumentoFinanciero
        WHERE ticker = @Ticker
    )
        THROW 50012, 'Instrumento no encontrado.', 1;

    SELECT
        ticker,
        empresa,
        fecha,
        apertura,
        maximo,
        minimo,
        cierre,
        volumen,
        variacion_diaria,
        variacion_porcentual,
        comportamiento
    FROM dbo.vw_CotizacionesHistoricas
    WHERE ticker = @Ticker
      AND fecha BETWEEN @FechaInicio AND @FechaFin
    ORDER BY fecha ASC;

END;
GO

-- ==========================================
-- 2. ULTIMAS COTIZACIONES
-- ==========================================

CREATE OR ALTER PROCEDURE dbo.sp_UltimasCotizaciones
AS
BEGIN
    SET NOCOUNT ON;

    WITH Ultimas AS (
        SELECT *,
            ROW_NUMBER() OVER (
                PARTITION BY ticker
                ORDER BY fecha DESC
            ) AS numero
        FROM dbo.vw_CotizacionesHistoricas
    )

    SELECT
        empresa,
        ticker,
        fecha,
        moneda,
        apertura,
        maximo,
        minimo,
        cierre,
        volumen,
        variacion_diaria,
        variacion_porcentual,
        comportamiento
    FROM Ultimas
    WHERE numero = 1
    ORDER BY ticker;

END;
GO

-- ==========================================
-- 3. FECHAS DISPONIBLES PARA COMPARACION
-- ==========================================

CREATE OR ALTER PROCEDURE dbo.sp_FechasDisponibles
AS
BEGIN
    SET NOCOUNT ON;

    SELECT fecha
    FROM dbo.vw_CotizacionesHistoricas
    WHERE ticker IN ('AAPL', 'MSFT', 'INTC')
    GROUP BY fecha
    HAVING COUNT(DISTINCT ticker) = 3
    ORDER BY fecha ASC;

END;
GO

-- ==========================================
-- 4. RESUMEN GENERAL DE LA BASE DE DATOS
-- ==========================================

CREATE OR ALTER PROCEDURE dbo.sp_ResumenGeneral
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        (
            SELECT COUNT(*)
            FROM dbo.Empresa
        ) AS total_empresas,

        (
            SELECT COUNT(*)
            FROM dbo.InstrumentoFinanciero
        ) AS total_instrumentos,

        COUNT(*) AS total_cotizaciones,

        COUNT(DISTINCT fecha) AS sesiones_bursatiles,

        MIN(fecha) AS primera_fecha,

        MAX(fecha) AS ultima_fecha

    FROM dbo.CotizacionHistorica;

END;
GO