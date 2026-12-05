# Módulo II — implementación parcial verificable

Referencia FAO/IIASA: https://github.com/un-fao/gaezv5/wiki/04.-Module-II-(Biomass-and-yield-calculation)

Implementados: interpolación de restricción térmica, mínimo de restricciones y factor hídrico de ciclo completo fc2^T. Los coeficientes 0.75 y 0.25 proceden de la metodología oficial; los umbrales y Ky son entradas específicas del cultivo, no parámetros universales. Se prueban los dos casos numéricos de caña de azúcar publicados por FAO (6250 y 5800 grados acumulados); son pruebas de referencia, no limitación del alcance a caña.

No se ha implementado todavía la totalidad de la producción de biomasa, balance hídrico diario, restricciones por etapas ni calendario óptimo. No se utiliza este código para reportar resultados de fincas o CO2. No se integra con MRV.

Catálogo oficial: se incorpora descarga del archivo original enlazado en https://github.com/un-fao/gaezv5/wiki/14.-Appendix-4%E2%80%901-Crops, validación de estructura y huella SHA-256. El workflow conserva el Excel íntegro como artefacto sin seleccionar cultivos. La disponibilidad del archivo y resultado del workflow deben verificarse antes de afirmar cobertura confirmada.
