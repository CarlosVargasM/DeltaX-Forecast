"""Compara escenarios de cosecha a partir de supuestos declarados."""

import argparse
import csv
from decimal import Decimal, InvalidOperation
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("entrada", help="CSV UTF-8 con los supuestos por escenario")
    args = parser.parse_args()

    try:
        with open(args.entrada, encoding="utf-8-sig", newline="") as source:
            reader = csv.DictReader(source)
            missing = set(INPUT_FIELDS) - set(reader.fieldnames or ())
            if missing:
                raise ValueError(f"Faltan columnas: {', '.join(sorted(missing))}")
            results = []
            for row in reader:
                try:
                    results.append(calculate(row))
                except (ValueError, ArithmeticError) as error:
                    raise ValueError(f"Línea {reader.line_num}: {error}") from error
            if not results:
                raise ValueError("El archivo debe contener al menos un escenario")
    except (OSError, UnicodeError, ValueError, csv.Error) as error:
        parser.exit(2, f"Error: {error}\n")

    writer = csv.DictWriter(sys.stdout, fieldnames=list(results[0]))
    writer.writeheader()
    writer.writerows(results)


if __name__ == "__main__":
    main()
