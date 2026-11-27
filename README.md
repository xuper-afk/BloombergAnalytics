# Bloomberg Analytics

Sistema de base de datos para el análisis comparativo del precio histórico de las acciones con datos de Bloomberg.

![SQL Server](https://img.shields.io/badge/SQL_Server-2022-red)
![Python](https://img.shields.io/badge/Python-3.14-blue)
![React](https://img.shields.io/badge/React-Frontend-61DAFB)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6)

## Información académica

- **Universidad:** Universidad Andina del Cusco
- **Escuela profesional:** Ingeniería de Sistemas
- **Asignatura:** Administración y Organización de Base de Datos
- **Docente:** Ing. Lida León Núñez
- **Semestre:** 2026-II

## Integrantes

- Canal Sayago, Pabel Junior
- Quintanilla Ascarza, Gustavo Alejandro
- Sayhua Gonzalo, Edmundo Reys
- Yapura Hilares, Sebastian André

## Descripción

Bloomberg Analytics es una aplicación web desarrollada para gestionar, consultar, comparar y visualizar información financiera histórica de tres empresas:

- Apple Inc. (AAPL)
- Microsoft Corporation (MSFT)
- Intel Corporation (INTC)

El sistema utiliza información histórica de Bloomberg, procesada mediante ETL y almacenada en Microsoft SQL Server 2022.

## Resultados del proyecto

| Indicador | Resultado |
|---|---:|
| Empresas analizadas | 3 |
| Registros originales | 21,054 |
| Cotizaciones válidas | 20,298 |
| Registros excluidos | 756 |
| Sesiones bursátiles | 6,766 |
| Tasa de aceptación | 96.41 % |
| Tablas relacionales | 6 |
| Columnas | 40 |
| Claves foráneas | 6 |
| Módulos funcionales | 7 |
| Pruebas HTTP satisfactorias | 34 de 34 |

**Periodo histórico:** 03/01/2000 - 25/11/2026.

## Funcionalidades

- Dashboard financiero.
- Consulta de cotizaciones históricas.
- Gráficos de velas japonesas y volumen.
- Comparación de acciones entre dos fechas.
- Análisis estadístico descriptivo.
- Rendimiento acumulado y volatilidad.
- Correlación de Pearson.
- Histogramas y diagramas de cajas.
- Supervisión de calidad de datos.
- Administración de metadatos de SQL Server.
- Exportación de reportes Excel, PDF y CSV.

## Arquitectura

```mermaid
flowchart TD
    A[Usuario] --> B[React y TypeScript]
    B <-->|HTTP / JSON| C[FastAPI y Python]
    C <-->|PyODBC| D[SQL Server 2022]
    E[Datos Bloomberg] --> F[Proceso ETL]
    F --> D
    F --> G[Reporte de calidad JSON]
    G --> C
```

## Tecnologías utilizadas

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- Axios
- Recharts
- Lightweight Charts
- Lucide React

### Backend

- Python
- FastAPI
- Uvicorn
- PyODBC
- Pandas
- NumPy
- OpenPyXL
- ReportLab
- Matplotlib

### Base de datos

- Microsoft SQL Server 2022
- SQL Server Management Studio 22
- Microsoft ODBC Driver 18
- Transact-SQL

## Estructura del proyecto

```text
BloombergAnalytics/
├── backend/
│   ├── routers/
│   ├── services/
│   ├── conexion.py
│   └── main.py
├── database/
│   └── Scripts SQL
├── etl/
├── frontend/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── services/
│       └── types/
├── docs/
├── tests/
├── requirements.txt
├── .gitignore
└── README.md
```

## Requisitos de instalación

- Python 3.14
- Node.js 24
- Microsoft SQL Server 2022
- Microsoft ODBC Driver 18
- Git

## Instalación

### 1. Configurar el entorno Python

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

### 2. Configurar la base de datos

Ejecutar los scripts de la carpeta `database` en orden:

1. 01_crear_base_datos.sql
2. 02_crear_tablas_financieras.sql
3. 03_insertar_datos_maestros.sql
4. 04_crear_vistas.sql
5. 05_crear_procedimientos.sql
6. 06_procedimientos_historial.sql

Revisar la configuración de conexión en:

`backend/conexion.py`

### 3. Procesar los datos

Con una copia autorizada del archivo original de Bloomberg, crear las carpetas `data/raw`, `data/processed` y `data/rejected`.

Colocar el archivo en:

`data/raw/BLOOMBERG_datos.xlsx`

Ejecutar desde la raíz del proyecto:

```powershell
python etl/auditoria.py
python etl/validar_calendario.py
python etl/validar_calidad.py
python etl/transformar.py
python etl/cargar_sqlserver.py
python etl/reporte_calidad.py
```

### 4. Ejecutar el backend

```powershell
python -m uvicorn backend.main:app --reload
```

- API: http://localhost:8000
- Swagger UI: http://localhost:8000/docs

### 5. Ejecutar el frontend

En una segunda terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Aplicativo web:

http://localhost:5173

## Pruebas realizadas

| Tipo de prueba | Resultado |
|---|---:|
| Consultas válidas a la API | 12/12 |
| Validación de solicitudes incorrectas | 7/7 |
| Exportación de reportes | 15/15 |

Pruebas complementarias:

- Verificación de integridad mediante DBCC CHECKDB.
- Verificación de restricciones mediante DBCC CHECKCONSTRAINTS.
- Análisis estático mediante ESLint.
- Compilación mediante TypeScript y Vite.
- Verificación de copia de seguridad mediante RESTORE VERIFYONLY.

## Limitaciones

- El aplicativo funciona en un entorno local.
- No realiza predicciones financieras.
- No proporciona cotizaciones en tiempo real.
- No incorpora autenticación ni autorización por roles.
- El conjunto disponible contiene 20,298 cotizaciones válidas, por debajo del mínimo académico de 50,000 registros.
- El modelo conserva redundancia controlada para reforzar la integridad referencial.

## Disponibilidad de los datos

Los datos financieros originales pertenecen a su proveedor correspondiente. Por motivos de autorización y distribución, los archivos originales, los datos procesados y las copias de seguridad no se incluyen en este repositorio.

Para reproducir completamente el sistema se requiere acceso autorizado al conjunto de datos utilizado.

## Finalidad académica

Proyecto desarrollado con fines educativos para la asignatura de Administración y Organización de Base de Datos de la Universidad Andina del Cusco.

Cusco, Perú — 2026.
