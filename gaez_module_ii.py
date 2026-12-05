"""Selected GAEZ v5 Module II equations, not the full crop simulator.
Source: https://github.com/un-fao/gaezv5/wiki/04.-Module-II-(Biomass-and-yield-calculation)
"""
import math

def thermal_factor(value, unsuitable, suboptimal, optimum):
    """One-sided thresholds, ordered toward increasing OR decreasing suitability."""
    if not all(math.isfinite(x) for x in (value, unsuitable, suboptimal, optimum)):
        raise ValueError("Finite values required")
    if unsuitable > suboptimal > optimum:
        return thermal_factor(-value,-unsuitable,-suboptimal,-optimum)
    if not unsuitable < suboptimal < optimum:
        raise ValueError("Strictly ordered thresholds required")
    if value <= unsuitable: return 0.0
    if value >= optimum: return 1.0
    if value <= suboptimal: return 0.75*(value-unsuitable)/(suboptimal-unsuitable)
    return 0.75+0.25*(value-suboptimal)/(optimum-suboptimal)

def limiting_thermal_factor(factors):
    factors=tuple(factors)
    if not factors or any(not math.isfinite(x) or not 0<=x<=1 for x in factors):
        raise ValueError("At least one valid thermal constraint required")
    return min(factors)

def water_factor_total(eta, etm, ky_total):
    """Whole-cycle fc2^T only; stage-specific constraints not yet implemented."""
    eta,etm=tuple(eta),tuple(etm)
    if not eta or len(eta)!=len(etm) or not math.isfinite(ky_total) or ky_total<0:
        raise ValueError("Invalid daily series or crop-specific Ky")
    if any(not math.isfinite(a) or not math.isfinite(m) or not 0<=a<=m for a,m in zip(eta,etm)):
        raise ValueError("Expected 0 <= actual ET <= maximum ET")
    if sum(etm)<=0: raise ValueError("Positive maximum ET required")
    return 1-ky_total*(1-sum(eta)/sum(etm))
