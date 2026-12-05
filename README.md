# DeltaX-Forecast
Proyección de rendimiento, producción e ingresos agrícolas por cultivo y cosecha. Compara escenarios de producción en quintales y precios de referencia para el piloto de San Carlos Dos.

## Comparar escenarios

El primer módulo calcula producción e ingreso bruto por cultivo y cosecha. Cada fila representa un escenario y conserva su fuente, moneda y unidad de quintal.

Guarde los supuestos en un CSV UTF-8. Use punto decimal y declare en `unidad_quintal` el peso y la presentación comercial, que deben coincidir con la base del precio y del rendimiento. Este ejemplo usa supuestos ficticios.

```csv
cultivo,cosecha,escenario,unidad_quintal,moneda,fuente,hectareas,quintales_por_hectarea,precio_por_quintal
café,2026-2027,base,100 lb café oro,USD,Ejemplo ficticio,2,12.5,180
café,2026-2027,conservador,100 lb café oro,USD,Ejemplo ficticio,2,10,160
```

```sh
python3 forecast.py escenarios.csv > resultados.csv
```

La producción se calcula multiplicando hectáreas por quintales por hectárea. El ingreso bruto resulta de multiplicar la producción por el precio por quintal. El escenario base del ejemplo da 25 quintales y USD 4.500 de ingreso bruto. Cada fila se calcula de forma independiente y se identifica como escenario.

## Desarrollo

| Etapa | Entregable |
| --- | --- |
| Escenarios de producción e ingresos | Comparar supuestos de café y cacao con cálculos reproducibles. |
| Datos del piloto San Carlos Dos | Vincular superficie cosechada por cultivo, históricos, calendario, precios y sus fuentes. Verificar unidad y presentación comercial por cultivo. |
| Selección del motor predictivo | Revisar AquaCrop-OSPy, recursos de FAO y NASA Harvest. Comprobar cobertura para café y cacao, licencias, datos exigidos y posibilidad de calibración. Comparar con el rendimiento de cosechas anteriores. |
| Validación del pronóstico | Reservar cosechas históricas para evaluar error y sesgo por cultivo y horizonte. Mostrar escenarios si los datos son insuficientes. |
| Interfaz territorial | Incorporar Producción e Ingresos con el diseño aprobado DeltaX FTW, revisión 07, y comparación entre cosechas o escenarios. |
| Condiciones futuras, biomasa y CO₂ | Evaluar métodos y fuentes específicos. Validar esos resultados por separado. |
