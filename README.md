# DeltaX-Forecast
Proyección de rendimiento, producción e ingresos agrícolas por cultivo y cosecha. Compara escenarios de producción en quintales y precios de referencia para territorios y cultivos de El Salvador, República Dominicana y Perú.

## Aplicación

Ejecuta `python3 -m http.server 8150` en el repositorio y abre `http://localhost:8150`. Selecciona el país e importa un CSV UTF-8 con encabezados `territorio,cultivo,escenario,hectareas,quintales_ha,precio_quintal`. Mantén una definición de quintal consistente y usa moneda local. Cada escenario es una proyección. El procesamiento y la exportación son locales al navegador.

## Bandas de producción

La interfaz conserva los escenarios originales e incorpora una calculadora sin archivos obligatorios. Selecciona el país y registra territorio, cultivo, período, superficie cultivable y rendimientos mínimos, medios y máximos con su fuente. Puede usar kg por hectárea o kg por planta productiva. Si se informa espaciamiento entre plantas e hileras, la capacidad geométrica es floor(ha × 10.000 / (distancia entre hileras × distancia entre plantas)); no considera caminos, bordes ni fallas de establecimiento salvo que ya se hayan descontado de la superficie cultivable. El techo geométrico multiplica esa capacidad por rendimiento máximo. Si existe inventario declarado de plantas productivas, las bandas se calculan con ese inventario; si no, con la capacidad geométrica, identificada como teórica.

La producción observada se mantiene separada de las proyecciones; requiere fuente, y se compara con la banda y el escenario promedio. El precio opcional genera valores brutos en moneda declarada, no ventas efectivas ni utilidad. No se generan probabilidades de incumplimiento, intervalos de confianza ni predicciones calibradas a partir de tres valores. No hay parámetros agronómicos universales precargados. Pendiente integrar fuentes oficiales y modelos de rendimiento por cultivo, territorio y cosecha, y validar con observaciones reales. Pruebas controladas: `node --test tests/production-bands.test.mjs`.
