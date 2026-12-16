# DeltaX – Meteorology

Proyecto independiente inspirado en la experiencia de Meteorología Argentina (https://meteoar.com.ar/), no afiliado a sus autores ni al SMN. No sustituye Earth Dynamics ni CFD.

## Alcance
Radar animado, precipitación volumétrica 3D, descargas eléctricas, distancia a fenómenos, realidad aumentada mediante cámara, relieve real y aplicación web/móvil. Panamá primero: Cerro Ancón, Parque Natural Metropolitano y Biomuseo/Parque. Extensible a El Salvador, Perú y República Dominicana.

## Fuentes
- IMHPA: https://www.imhpa.gob.pa/es/
- Radar: https://www.imhpa.gob.pa/es/radar-meteorologico-funcionamiento
- Observaciones superficiales WIS2: https://sensored.imhpa.gob.pa/
- Datos satelitales exclusivamente del archivo central DeltaX-EarthEngine/MRV.
- Verificar licencia, disponibilidad, cobertura y acceso a volúmenes de radar y rayos; no confundir pronóstico o lluvia satelital con radar medido.

## Componentes
- index.html y docs/index.html: terminal web bilingüe de inicio.
- meteorology.mjs y docs/meteorology.mjs: validación de datos y distancia geodésica.
- data/README.md: contrato de datos reales.
- Forecast anterior se conserva en legacy-forecast-20261216; sus funciones se integraron en ClimateIntelligence.

Estado: inicialización. Sin datos de radar volumétrico, relieve ni rayos validados en este repositorio. No se presentan simulaciones ficticias. No se activan descargas ni trabajos programados. La app nativa, RA geoespacial y 3D operacional completo requieren implementación y validación adicionales.
