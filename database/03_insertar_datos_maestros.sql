USE BloombergAnalytics;
GO

SET XACT_ABORT ON;

BEGIN TRANSACTION;

-- ==========================================
-- 1. EMPRESAS
-- ==========================================

INSERT INTO Empresa (
    nombre,
    sector,
    industria,
    pais,
    descripcion
)
VALUES
(
    N'Apple Inc.',
    N'Tecnología',
    N'Electrónica de consumo',
    N'Estados Unidos',
    N'Empresa de dispositivos electrónicos, software y servicios.'
),
(
    N'Microsoft Corporation',
    N'Tecnología',
    N'Software',
    N'Estados Unidos',
    N'Empresa de software, servicios en la nube y tecnología.'
),
(
    N'Intel Corporation',
    N'Tecnología',
    N'Semiconductores',
    N'Estados Unidos',
    N'Empresa dedicada al diseño y fabricación de semiconductores.'
);

-- ==========================================
-- 2. MERCADO BURSATIL
-- ==========================================

INSERT INTO MercadoBursatil (
    nombre,
    codigo,
    pais,
    zona_horaria
)
VALUES (
    N'NASDAQ',
    'XNAS',
    N'Estados Unidos',
    'America/New_York'
);

-- ==========================================
-- 3. MONEDA
-- ==========================================

INSERT INTO Moneda (
    codigo,
    nombre,
    simbolo
)
VALUES (
    'USD',
    N'Dólar estadounidense',
    N'$'
);

-- ==========================================
-- 4. IDENTIFICADORES
-- ==========================================

DECLARE @Apple INT = (
    SELECT id_empresa FROM Empresa
    WHERE nombre = N'Apple Inc.'
);

DECLARE @Microsoft INT = (
    SELECT id_empresa FROM Empresa
    WHERE nombre = N'Microsoft Corporation'
);

DECLARE @Intel INT = (
    SELECT id_empresa FROM Empresa
    WHERE nombre = N'Intel Corporation'
);

DECLARE @Nasdaq INT = (
    SELECT id_mercado FROM MercadoBursatil
    WHERE codigo = 'XNAS'
);

DECLARE @USD INT = (
    SELECT id_moneda FROM Moneda
    WHERE codigo = 'USD'
);

-- ==========================================
-- 5. INSTRUMENTOS FINANCIEROS
-- ==========================================

INSERT INTO InstrumentoFinanciero (
    id_empresa,
    id_mercado,
    id_moneda,
    ticker,
    simbolo_bloomberg,
    tipo_instrumento
)
VALUES
(
    @Apple,
    @Nasdaq,
    @USD,
    'AAPL',
    'AAPL US Equity',
    N'Acción ordinaria'
),
(
    @Microsoft,
    @Nasdaq,
    @USD,
    'MSFT',
    'MSFT US Equity',
    N'Acción ordinaria'
),
(
    @Intel,
    @Nasdaq,
    @USD,
    'INTC',
    'INTC US Equity',
    N'Acción ordinaria'
);

COMMIT TRANSACTION;
GO

-- ==========================================
-- 6. VERIFICACION DE DATOS MAESTROS
-- ==========================================

SELECT
    i.id_instrumento,
    e.nombre AS empresa,
    i.ticker,
    i.simbolo_bloomberg,
    m.nombre AS mercado,
    mo.codigo AS moneda,
    i.tipo_instrumento
FROM InstrumentoFinanciero i
INNER JOIN Empresa e
    ON i.id_empresa = e.id_empresa
INNER JOIN MercadoBursatil m
    ON i.id_mercado = m.id_mercado
INNER JOIN Moneda mo
    ON i.id_moneda = mo.id_moneda
ORDER BY i.id_instrumento;
GO