USE BloombergAnalytics;
GO

CREATE OR ALTER VIEW dbo.vw_CotizacionesHistoricas
AS
SELECT
    c.id_cotizacion,
    e.nombre AS empresa,
    i.ticker,
    i.simbolo_bloomberg,
    m.nombre AS mercado,
    mo.codigo AS moneda,
    c.fecha,
    c.apertura,
    c.maximo,
    c.minimo,
    c.cierre,
    c.volumen,

    CAST(
        c.cierre - c.apertura
        AS DECIMAL(19,6)
    ) AS variacion_diaria,

    CAST(
        (c.cierre - c.apertura)
        / NULLIF(c.apertura, 0) * 100
        AS DECIMAL(19,4)
    ) AS variacion_porcentual,

    CASE
        WHEN c.cierre > c.apertura THEN 'ALZA'
        WHEN c.cierre < c.apertura THEN 'BAJA'
        ELSE 'SIN CAMBIO'
    END AS comportamiento

FROM dbo.CotizacionHistorica c

INNER JOIN dbo.InstrumentoFinanciero i
    ON c.id_instrumento = i.id_instrumento

INNER JOIN dbo.Empresa e
    ON i.id_empresa = e.id_empresa

INNER JOIN dbo.MercadoBursatil m
    ON i.id_mercado = m.id_mercado

INNER JOIN dbo.Moneda mo
    ON i.id_moneda = mo.id_moneda;
GO

-- Verificar la vista
SELECT TOP 10 *
FROM dbo.vw_CotizacionesHistoricas
ORDER BY fecha, ticker;

SELECT COUNT(*) AS TotalCotizaciones
FROM dbo.vw_CotizacionesHistoricas;
GO