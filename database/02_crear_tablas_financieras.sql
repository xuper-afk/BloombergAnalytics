USE BloombergAnalytics;
GO

-- ==========================================
-- 1. TABLA EMPRESA
-- ==========================================

CREATE TABLE Empresa (
    id_empresa INT IDENTITY(1,1) PRIMARY KEY,
    nombre NVARCHAR(100) NOT NULL UNIQUE,
    sector NVARCHAR(100),
    industria NVARCHAR(100),
    pais NVARCHAR(80),
    descripcion NVARCHAR(1000),
    activo BIT NOT NULL DEFAULT 1
);
GO

-- ==========================================
-- 2. TABLA MERCADO BURSATIL
-- ==========================================

CREATE TABLE MercadoBursatil (
    id_mercado INT IDENTITY(1,1) PRIMARY KEY,
    nombre NVARCHAR(100) NOT NULL,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    pais NVARCHAR(80),
    zona_horaria VARCHAR(80)
);
GO

-- ==========================================
-- 3. TABLA MONEDA
-- ==========================================

CREATE TABLE Moneda (
    id_moneda INT IDENTITY(1,1) PRIMARY KEY,
    codigo CHAR(3) NOT NULL UNIQUE,
    nombre NVARCHAR(80) NOT NULL,
    simbolo NVARCHAR(10)
);
GO

-- ==========================================
-- 4. TABLA INSTRUMENTO FINANCIERO
-- ==========================================

CREATE TABLE InstrumentoFinanciero (
    id_instrumento INT IDENTITY(1,1) PRIMARY KEY,
    id_empresa INT NOT NULL,
    id_mercado INT NOT NULL,
    id_moneda INT NOT NULL,
    ticker VARCHAR(15) NOT NULL,
    simbolo_bloomberg VARCHAR(50) NOT NULL UNIQUE,
    tipo_instrumento NVARCHAR(50) NOT NULL,
    activo BIT NOT NULL DEFAULT 1,

    CONSTRAINT FK_Instrumento_Empresa
        FOREIGN KEY (id_empresa)
        REFERENCES Empresa(id_empresa),

    CONSTRAINT FK_Instrumento_Mercado
        FOREIGN KEY (id_mercado)
        REFERENCES MercadoBursatil(id_mercado),

    CONSTRAINT FK_Instrumento_Moneda
        FOREIGN KEY (id_moneda)
        REFERENCES Moneda(id_moneda),

    CONSTRAINT UQ_Instrumento_Mercado_Ticker
        UNIQUE (id_mercado, ticker),

    CONSTRAINT UQ_Instrumento_Mercado
        UNIQUE (id_instrumento, id_mercado)
);
GO

-- ==========================================
-- 5. TABLA CALENDARIO BURSATIL
-- ==========================================

CREATE TABLE CalendarioBursatil (
    id_mercado INT NOT NULL,
    fecha DATE NOT NULL,
    es_bursatil BIT NOT NULL,
    motivo_cierre NVARCHAR(150),

    CONSTRAINT PK_Calendario
        PRIMARY KEY (id_mercado, fecha),

    CONSTRAINT FK_Calendario_Mercado
        FOREIGN KEY (id_mercado)
        REFERENCES MercadoBursatil(id_mercado),

    CONSTRAINT UQ_Calendario_Sesion
        UNIQUE (id_mercado, fecha, es_bursatil)
);
GO

-- ==========================================
-- 6. TABLA COTIZACION HISTORICA
-- ==========================================

CREATE TABLE CotizacionHistorica (
    id_cotizacion BIGINT IDENTITY(1,1) PRIMARY KEY,
    id_instrumento INT NOT NULL,
    id_mercado INT NOT NULL,
    fecha DATE NOT NULL,
    es_bursatil BIT NOT NULL DEFAULT 1,

    apertura DECIMAL(19,6) NOT NULL,
    maximo DECIMAL(19,6) NOT NULL,
    minimo DECIMAL(19,6) NOT NULL,
    cierre DECIMAL(19,6) NOT NULL,
    volumen BIGINT NOT NULL,

    fila_origen INT NOT NULL,

    fecha_registro DATETIME2 NOT NULL
        DEFAULT SYSUTCDATETIME(),

    CONSTRAINT FK_Cotizacion_Instrumento
        FOREIGN KEY (id_instrumento, id_mercado)
        REFERENCES InstrumentoFinanciero
            (id_instrumento, id_mercado),

    CONSTRAINT FK_Cotizacion_Calendario
        FOREIGN KEY (id_mercado, fecha, es_bursatil)
        REFERENCES CalendarioBursatil
            (id_mercado, fecha, es_bursatil),

    CONSTRAINT UQ_Cotizacion_Instrumento_Fecha
        UNIQUE (id_instrumento, fecha),

    CONSTRAINT CK_Cotizacion_Sesion
        CHECK (es_bursatil = 1),

    CONSTRAINT CK_Cotizacion_Precios
        CHECK (
            apertura > 0 AND
            maximo > 0 AND
            minimo > 0 AND
            cierre > 0
        ),

    CONSTRAINT CK_Cotizacion_Volumen
        CHECK (volumen > 0),

    CONSTRAINT CK_Cotizacion_OHLC
        CHECK (
            maximo >= apertura AND
            maximo >= cierre AND
            maximo >= minimo AND
            minimo <= apertura AND
            minimo <= cierre
        ),

    CONSTRAINT CK_Cotizacion_FilaOrigen
        CHECK (fila_origen > 0)
);
GO

-- ==========================================
-- 7. INDICES PARA OPTIMIZAR CONSULTAS
-- ==========================================

CREATE INDEX IX_Cotizacion_Fecha
ON CotizacionHistorica(fecha)
INCLUDE (
    id_instrumento,
    apertura,
    maximo,
    minimo,
    cierre,
    volumen
);
GO

-- ==========================================
-- 8. VERIFICACION DE TABLAS
-- ==========================================

SELECT name AS TablaCreada
FROM sys.tables
ORDER BY name;
GO