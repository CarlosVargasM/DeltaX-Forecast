"""Compara escenarios de cosecha a partir de supuestos declarados."""

import argparse
import csv
from decimal import Decimal, InvalidOperation
from pathlib import Path
import sys


DECIMAL_FIELDS = ("hectareas", "quintales_por_hectarea", "precio_por_quintal")
TEXT_FIELDS = ("cultivo", "cosecha", "escenario", "unidad_quintal", "moneda", "fuente")
INPUT_FIELDS = TEXT_FIELDS + DECIMAL_FIELDS


def calculate(row):
    result = {field: (row.get(field) or "").strip() for field in INPUT_FIELDS}
    for field, value in result.items():
        if not value:
            raise ValueError(f"Falta {field}")
    for field in DECIMAL_FIELDS:
        try:
            value = Decimal(result[field])
        except InvalidOperation as error:
            raise ValueError(f"{field} debe ser numérico") from error
        if not value.is_finite() or value < 0:
            raise ValueError(f"{field} debe ser finito y no negativo")
        result[field] = value
    if result["hectareas"] == 0:
        raise ValueError("hectareas debe ser mayor que cero")

    production = result["hectareas"] * result["quintales_por_hectarea"]
    result["produccion_quintales"] = production
    result["ingreso_bruto"] = production * result["precio_por_quintal"]
    result["tipo_resultado"] = "escenario"
    return result


def dssat_yields(path):
    """Read HWAM (dry harvest weight, kg/ha) indexed by DSSAT run number."""
    fields = None
    yields = {}
    for line in path.read_text(encoding="latin-1").splitlines():
        if line.startswith("@") and "HWAM" in line.split():
            fields = {
                name: (line.index(name) + len(name))
                for name in ("RUNNO", "HWAM")
            }
        elif fields and line.split() and line.split()[0].isdigit():
            run_end = fields["RUNNO"]
            yield_end = fields["HWAM"]
            run = int(line[:run_end])
            harvest = Decimal(line[yield_end - 8:yield_end].strip())
            if run in yields:
                raise ValueError(f"Corrida DSSAT repetida: {run}")
            yields[run] = harvest
    if not yields:
        raise ValueError("Summary.OUT no contiene corridas con HWAM")
    return yields


def from_dssat(row, yields, summary):
    run = int(row.get("corrida_dssat") or "")
    if run not in yields:
        raise ValueError(f"Corrida DSSAT inexistente: {run}")
    harvest = yields[run]
    mass = Decimal(row.get("kg_por_quintal") or "")
    if not harvest.is_finite() or harvest < 0 or not mass.is_finite() or mass <= 0:
        raise ValueError("Se requiere HWAM válido y kg_por_quintal mayor que cero")

    scenario = dict(row)
    scenario["quintales_por_hectarea"] = str(harvest / mass)
    result = calculate(scenario)
    result.update(
        tipo_resultado="simulacion_dssat",
        corrida_dssat=run,
        rendimiento_seco_kg_ha=harvest,
        kg_por_quintal=mass,
        archivo_dssat=summary.name,
    )
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("entrada", help="CSV UTF-8 con los supuestos por escenario")
    parser.add_argument("--dssat-summary", type=Path, help="Archivo Summary.OUT de DSSAT; el precio debe corresponder al producto seco")
    args = parser.parse_args()
    required = set(INPUT_FIELDS)
    if args.dssat_summary:
        required.remove("quintales_por_hectarea")
        required.update(("corrida_dssat", "kg_por_quintal"))

    try:
        yields = dssat_yields(args.dssat_summary) if args.dssat_summary else None
        with open(args.entrada, encoding="utf-8-sig", newline="") as source:
            reader = csv.DictReader(source)
            missing = required - set(reader.fieldnames or ())
            if missing:
                raise ValueError(f"Faltan columnas: {', '.join(sorted(missing))}")
            results = []
            for row in reader:
                try:
                    if yields is None:
                        results.append(calculate(row))
                    else:
                        results.append(from_dssat(row, yields, args.dssat_summary))
                except (ValueError, ArithmeticError) as error:
                    raise ValueError(f"Línea {reader.line_num}: {error}") from error
            if not results:
                raise ValueError("El archivo debe contener al menos un escenario")
    except (OSError, UnicodeError, ValueError, ArithmeticError, csv.Error) as error:
        parser.exit(2, f"Error: {error}\n")

    writer = csv.DictWriter(sys.stdout, fieldnames=list(results[0]))
    writer.writeheader()
    writer.writerows(results)


if __name__ == "__main__":
    main()
