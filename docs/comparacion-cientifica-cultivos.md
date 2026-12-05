# Comparación científica y matriz inicial de cobertura

Fecha: 2026-12-05. Investigación documental, no validación experimental. Alcance: todos los cultivos; las ausencias del catálogo examinado no prueban inexistencia de adaptaciones científicas. No extrapolar entre especies. Desarrollo no comercial y autorización institucional informados por el responsable del proyecto; no se verificaron documentos de autorización en esta etapa.

## Origen y objetivos
- AquaCrop: FAO; Dirk Raes, Pasquale Steduto, Theodore Hsiao y Elias Fereres. Publicación científica inicial 2009. V7.3, enero 2026. Respuesta del crecimiento herbáceo y rendimiento al agua. 17 cultivos con tablas en anexo I; grado de calibración variable. https://ees.kuleuven.be/en/aquacrop/resources/reference-manual/annexesaquacropv73.pdf ; https://github.com/un-fao/fao-AquaCrop
- DSSAT: IBSNAT, financiado por USAID 1981–1993; Goro Uehara y Fred Beinroth, universidades y centros internacionales, primera versión 1989; coordinación Universidad de Florida. V4.8.6 de 2026-07-01. Simula crecimiento, fenología, rendimiento, suelo, clima, manejo y genotipo. https://dssat.net/development/history/ ; https://dssat.net/plant-growth-modules-in-dssat-csm/ ; https://dssat.net/release-notes/ ; https://github.com/DSSAT/dssat-csm-os
- GAEZ: FAO/IIASA, primeras bases AEZ de los años 1970, primer análisis global 2000, v5 2025. Aptitud de tierras y rendimiento potencial por clima, suelo y manejo, capas clave ~1 km, escenarios de clima hasta 2100. No equivale a pronóstico de cosecha de parcela de 10 ha. https://www.fao.org/gaez/en/ ; https://github.com/un-fao/gaezv5/wiki ; https://github.com/un-fao/gaezv5/wiki/14.-Appendix-4%E2%80%901-Crops . El XLSX completo del apéndice no pudo abrirse; comprobación parcial por módulo II. PyAEZ, implementación relacionada con datos locales por AIT/FAO: https://github.com/gicait/PyAEZ (no se presume identidad con GAEZ v5).

## Matriz inicial (agrupada por cobertura)
Sí: catálogo o notas de versión consultados. No identificado: no figura en catálogo revisado; no implica imposibilidad. Pendiente: no se comprobó. GAEZ: aptitud/rendimiento potencial, no equivalencia a simulación diaria.

| Cultivos | AquaCrop | DSSAT | GAEZ |
|---|---|---|---|
| Maíz, trigo, arroz, cebada, sorgo, frijol, soya, papa, yuca, tomate, caña de azúcar, remolacha azucarera, algodón, girasol, alfalfa | Sí | Sí | Sí |
| Quinua | Sí | No identificado | Pendiente |
| Teff | Sí | Sí | Pendiente |
| Mijo, centeno, garbanzo, maní, caupí, guandú, taro, repollo, canola, lino, pasto elefante | No identificado | Sí | Sí |
| Lenteja, haba, pimiento, cáñamo, amaranto, brachiaria, piña, frutilla | No identificado | Sí | Pendiente |
| Avena, arveja, camote, ñame, zanahoria, cebolla, tabaco, café arábica, café robusta, cacao, banano, cítricos, coco, palma aceitera, olivo, té, caucho | No identificado | No identificado | Sí |
| Mango, aguacate, papaya, uva, manzana, pera, cereza, durazno | No identificado | No identificado | Pendiente |

## Modelos especializados candidatos
- Café: DynACof (CIRAD, CATIE y colaboradores; datos de Costa Rica, 2020), productividad primaria neta, asignación de carbono, crecimiento y cosecha a escala de parcela. https://github.com/VEZY/DynACof ; https://www.cirad.fr/en/press-area/press-releases/2020/modelling-forecast-coffee-production-agroforestry . CAF2021: https://repositorio.catie.ac.cr/handle/11554/11873 . Confirmar especies/cultivares antes de asignar.
- Cacao: CASE2, Wageningen, modelo fisiológico de rendimiento y crecimiento con clima, suelo, edad, densidad y sombra. https://models.pps.wur.nl/node/968
- Banano: SIMBA, CIRAD, simulación de ciclos y cosecha; alternativa Banana-N y CAF2021 en orquestador CGIAR https://github.com/CGIAR-Climate-Data-Hub/ag-cube-cm . Confirmar disponibilidad, versión y validez por cultivo.
- Otros frutales: cobertura diaria todavía no confirmada; no reemplazar por datos de cultivos distintos.

## Límites y decisiones
No se ha ejecutado ningún motor ni se ha demostrado cobertura mundial completa. No se ha incorporado código ajeno ni factores, constantes o calibraciones al MRV. GAEZ y PyAEZ pueden servir para potencial territorial; AquaCrop y DSSAT para crecimiento de cultivos documentados; incorporar modelos especializados para vacíos, sujeto a validación. Reservas de carbono, flujos y créditos son conceptos diferentes y requieren metodologías independientes.
