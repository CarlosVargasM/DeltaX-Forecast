# Contrato de publicación
data/meteorology.json: objeto con observations (array), radarVolumes (array), terrain (referencia al archivo validado), lightning (array).
Observaciones: country PA/SV/PE/DO, site, source, time ISO-8601 con zona, kind station/radar/lightning/forecast/satellite, lat, lon, variable, value, unit.
Radar: fecha de adquisición, fuente, licencia, ubicación, elevación de barridos, reflectividad dBZ, georreferencia y calidad. No deducir barridos verticales a partir de radar 2D sin distinguir estimación.
Rayos: posición, hora y fuente; preservar incertidumbre. Relieve: geometría canónica y DEM con resolución y datum. No publicar datos ficticios. No iniciar descargas desde el cliente. No hay archivo de observaciones publicado aún.

## Precipitación continua
Fuente central exclusivamente: DeltaX-EarthEngine, rama shared-satellite-archive, data/meteorology/precipitation.json.
Objeto con frames (array). Cada frame contiene country, source (incluye producto), time (ISO-8601 UTC de observación o validez del pronóstico), kind (observed_estimate o forecast), unit (mm/h), cells (array). Cada celda contiene west, east, south, north (límites geográficos WGS84 en grados) y rate (valor numérico original no negativo o null si falta dato). Conservar metadatos de procedencia y calidad; no redondear tasa ni reducirla a clases. Un valor cero válido no es un dato faltante. No inventar volumen, altitud ni gotas reales. Solo presentar pronóstico con fecha de validez diferenciada, sin interpolar ni convertir acumulado a tasa sin intervalo documentado. El cliente consulta el archivo central y no inicia descargas satelitales; el radar volumétrico es opcional para estudios de estructura vertical.
