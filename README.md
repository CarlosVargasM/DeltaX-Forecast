# DeltaX-Forecast
Proyección de rendimiento, producción e ingresos agrícolas por cultivo y cosecha. Compara escenarios de producción en quintales y precios de referencia para el piloto de San Carlos Dos.

## Aplicación

Ejecuta `python3 -m http.server 8150` en el repositorio y abre `http://localhost:8150`. Selecciona el país e importa un CSV UTF-8 con encabezados `territorio,cultivo,escenario,hectareas,quintales_ha,precio_quintal`. Mantén una definición de quintal consistente y usa moneda local. Cada escenario es una proyección. El procesamiento y la exportación son locales al navegador.
