# Contrato de publicación
data/meteorology.json: objeto con observations (array), radarVolumes (array), terrain (referencia al archivo validado), lightning (array).
Observaciones: country PA/SV/PE/DO, site, source, time ISO-8601 con zona, kind station/radar/lightning/forecast/satellite, lat, lon, variable, value, unit.
Radar: fecha de adquisición, fuente, licencia, ubicación, elevación de barridos, reflectividad dBZ, georreferencia y calidad. No deducir barridos verticales a partir de radar 2D sin distinguir estimación.
Rayos: posición, hora y fuente; preservar incertidumbre. Relieve: geometría canónica y DEM con resolución y datum. No publicar datos ficticios. No iniciar descargas desde el cliente. No hay archivo de observaciones publicado aún.
