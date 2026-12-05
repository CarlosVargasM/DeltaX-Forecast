# DeltaX-Forecast — evaluación de motores originales

Fecha: 2026-12-05. Estado: investigación documental; sin ejecución ni validación numérica. Alcance: todos los cultivos, sin extrapolar modelos fuera de su dominio validado.

## Registro de fuentes

| Motor | Fuente original | Función y límite |
|---|---|---|
| FAO AquaCrop 7.3 | https://github.com/un-fao/fao-AquaCrop | Simulación de cultivos herbáceos, biomasa y rendimiento; no universal para leñosos. Código en python_source_code/AquaCrop73_src. |
| FAO EX-ACT | https://github.com/un-fao/exact-django-webapp | Balance de GEI por intervención y escenario; factores IPCC. Separar reserva, flujo y emisiones netas. |
| FAO NEXT | https://www.fao.org/climate-change/resources/data-tools/next/en | Escenarios anuales de GEI; fuente del componente carbono de ABC-Map. Código independiente no localizado. |
| FAO/FIDA ABC-Map | https://abc-map.fao.org/ | Adaptación, biodiversidad y carbono con GEE; repositorio no localizado. |
| NASA/JPL VeRCYe | https://github.com/JPLMLIA/vercye_ops | Pipeline Sentinel-2, LAI, meteorología y APSIM. Evaluar resolución y cultivos soportados. |
| APSIM | https://github.com/APSIMInitiative/ApsimX | Modelos de sistemas agrícolas; verificar cada especie, cultivar y calibración. |
| NASA GEOCIF | https://ritviksahajpal.github.io/yield_forecasting/ | Pronóstico regional por cultivo; no asumir precisión de parcela. |
| WFP PRISM | https://github.com/WFP-VAM/prism-app | Visualización de amenazas y vulnerabilidad; no motor de rendimiento. |
| FIDA CARD | https://www.ifad.org/en/w/publications/climate-adaptation-in-rural-development-card-assessment-tool | Evaluar escenarios climáticos; código no verificado. |
| Verra | https://verra.org/methodologies-main/ | Referencia metodológica según actividad, no motor universal. |
| Gold Standard | https://globalgoals.goldstandard.org/400-sdg-impact-quantification/ | Referencia metodológica según actividad. |
| Prophet | https://github.com/facebook/prophet | Comparador estadístico; no motor agronómico. |

## Arquitectura propuesta, no implementada
Registro de capacidades por especie y sistema productivo; adaptadores independientes; seleccionar modelo por cultivo, objetivo y datos disponibles; si no hay modelo calibrado devolver no disponible. No inferir factores universales. Separar cultivos herbáceos, leñosos, frutales, sistemas mixtos/agroforestales y pastos. Evaluar modelos adicionales donde falte cobertura. Precios e ingresos separados de rendimiento: producción = rendimiento por superficie productiva; ingreso bruto = producción comercializable por precio de referencia, con unidad y moneda explícitas.

## Inventario y reproducibilidad
EX-ACT documenta djangoexact/api/calculators.py, djangoexact/math_model/, djangoexact/ipcc/ y pruebas pytest. VeRCYe documenta CLI, Snakemake, Sentinel-2, LAI y APSIM. AquaCrop dispone de código Python original y ejecutables. Registrar versión/commit, licencia y atribución aplicables, fórmulas originales, unidades, coeficientes, procedencia, parámetros de cultivo, dependencias, datos y métricas. No introducir constantes ni calibraciones no aprobadas.

## Pruebas pendientes
1. Fijar versiones y descargar fuentes. 2. Inventariar módulos y parámetros por cultivo. 3. Ejecutar ejemplos oficiales y comparar salidas. 4. Preparar clima, suelo, cultivo, superficie, manejo y observaciones reales. 5. Validar por parcela con separación temporal y comparar modelos contra referencia simple; MAE, RMSE, sesgo e incertidumbre. 6. Validar reservas y flujos de carbono por separado. 7. Verificar unidades y trazabilidad de precios e ingresos. 8. Documentar limitaciones, API, pruebas y revisión antes de integración.

No se modifican los motores MRV ni EarthEngine. No hay pronósticos reales ni código de terceros integrado en esta fase. La cobertura total es requisito de diseño, no capacidad ya demostrada.
