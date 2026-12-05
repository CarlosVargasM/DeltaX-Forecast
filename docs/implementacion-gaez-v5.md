# DeltaX-Forecast: implementación inicial GAEZ v5

Única referencia científica seleccionada: FAO/IIASA GAEZ v5. Se utiliza la documentación oficial de acceso y sus capas originales; no se incorpora PyAEZ ni ningún otro motor. El repositorio público de GAEZ contiene documentación y herramientas de acceso, no se ha localizado el motor de cálculo completo.

## Ejecución
Python 3.12. Instalar: `pip install -r requirements-gaez.txt`. Pruebas: `python -m unittest -v test_gaez_v5`.
Ejecutar: `python gaez_v5.py parcela.geojson escenario.json --compare futuro.json`.

La parcela debe ser una geometría Polygon/MultiPolygon o Feature WGS84. Los JSON de escenario contienen variable, period, model, scenario, crop y management. Ejemplo de estructura (nombre de objeto no comprobado):
```json
{"variable":"RES05-SIX","period":"FP2140","model":"GFDL-ESM4","scenario":"SSP126","crop":"CSV","management":"LRLM"}
```
Los códigos y combinaciones deben confirmarse en el catálogo original. Opcional local_raster permite suministrar un GeoTIFF previamente descargado y verificado. No usar datos de otros motores como sustituto. La comparación solo admite el mismo cultivo, variable y manejo. El resultado informa área válida, cobertura, unidades disponibles, resolución y media ponderada por superficie geodésica. No convierte índices de aptitud en rendimiento. No se han verificado disponibilidad remota, catálogo completo, escala específica de cada variable ni ejecución de CI. Las pruebas usan datos sintéticos.

## Alcance y pendientes
La implementación no reproduce el motor GAEZ ni genera aún pronósticos de finca, biomasa, CO2, precios o producción. Las capas de ~1 km y períodos de 20 años no aportan por sí solas resolución de parcela ni de cosecha anual. Pendiente: adquirir catálogo original completo, comprobar acceso a objetos oficiales, ejecutar piloto y validar unidades y parámetros antes de extender cálculos. No modificar MRV ni EarthEngine.

Fuentes: https://github.com/un-fao/gaezv5 ; https://github.com/un-fao/gaezv5/wiki/21.-GAEZ-v5-Platform-User-Guide ; https://www.fao.org/gaez/en/
