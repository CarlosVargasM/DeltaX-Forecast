"""Verify DSSAT on Linux with two upstream experiments.

Usage: python tools/check_dssat.py BIN MODEL_DATA EXPERIMENTS

Verified with the DSSAT 4.8.2 binary and Data folder shipped with
DSSATTools 3.0.2, and github.com/DSSAT/dssat-csm-data revision
99c95b340acb9515c2d0a8ab582f5fbbf076f345. Output is CSV.
These experiments test execution and output extraction.
"""

import argparse
import csv
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile


CASES = (
    ("Maize", "IBWA8301", "MZ", "MZCER048"),
    ("Drybean", "CCPA8629", "BN", "CRGRO048"),
)


def run_case(binary, model_data, experiments, case):
    crop, experiment, code, model = case
    inputs = experiments / crop
    observed_file = inputs / f"{experiment}.{code}A"
    observed = next(
        float(line.split()[1])
        for line in observed_file.read_text(encoding="latin-1").splitlines()
        if line.split()[:1] == ["1"]
    )

    with tempfile.TemporaryDirectory(prefix="dx-dssat-") as directory:
        work = Path(directory)
        for extension in ("X", "A", "T"):
            filename = f"{experiment}.{code}{extension}"
            shutil.copy2(inputs / filename, work / filename)
        paths = {
            "WED": experiments / "Weather",
            "SLD": experiments / "Soil",
            "CRD": model_data / "Genotype",
            "STD": model_data / "StandardData",
            "PSD": model_data / "Pest",
        }
        for key, target in paths.items():
            (work / key).symlink_to(target, target_is_directory=True)
        (work / "SIMULATION.CDE").symlink_to(model_data / "SIMULATION.CDE")
        profile = "".join(f"{key}    {work / key}\n" for key in paths)
        profile += f"M{code}    {work} dscsm048 {model}\n"
        (work / "DSSATPRO.L48").write_text(profile)
        result = subprocess.run(
            [binary, "C", f"{experiment}.{code}X", "1"],
            cwd=work,
            env={**os.environ, "DSSAT_HOME": f"{model_data}/"},
            stdin=subprocess.DEVNULL,
            capture_output=True,
            text=True,
            errors="replace",
            timeout=60,
        )
        summary = work / "Summary.OUT"
        if result.returncode or not summary.is_file():
            diagnostic = (result.stdout + result.stderr).replace("\x00", "").strip()
            raise RuntimeError(f"{experiment}: DSSAT falló ({result.returncode})\n{diagnostic}")
        lines = summary.read_text(encoding="latin-1").splitlines()
        header = next(line for line in lines if line.startswith("@") and "HWAM" in line)
        row = next(line for line in lines[lines.index(header) + 1:] if line.strip())
        start = header.index("HWAM") - 4
        simulated = int(row[start:start + 8])
        if simulated < 0 or observed <= 0:
            raise ValueError(f"{experiment}: rendimiento simulado u observado inválido")
        return crop, experiment, model, simulated, observed, round(100 * (simulated / observed - 1), 2)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("binary", type=Path)
    parser.add_argument("model_data", type=Path)
    parser.add_argument("experiments", type=Path)
    args = parser.parse_args()
    try:
        rows = [
            run_case(args.binary.resolve(), args.model_data.resolve(), args.experiments.resolve(), case)
            for case in CASES
        ]
    except (OSError, ValueError, StopIteration, RuntimeError, subprocess.TimeoutExpired) as error:
        parser.exit(1, f"Error: {error}\n")
    writer = csv.writer(sys.stdout)
    writer.writerow(("cultivo", "experimento", "modelo", "simulado_kg_ha", "observado_kg_ha", "diferencia_pct"))
    writer.writerows(rows)


if __name__ == "__main__":
    main()
