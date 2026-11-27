USE master;
GO

IF DB_ID('BloombergAnalytics') IS NULL
    CREATE DATABASE BloombergAnalytics;
GO

USE BloombergAnalytics;
GO

SELECT DB_NAME() AS BaseDatosActual;
GO