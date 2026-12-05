"""GAEZ v5 raster adapter. This is not the original GAEZ calculation engine."""
import argparse
import json
import math
import re
from urllib.parse import quote

PERIODS = {"HP8100", "HP0120", "FP2140", "FP4160", "FP6180", "FP8100"}
MANAGEMENT = {"HILM", "HRLM", "LILM", "LRLM"}
SOURCE = "https://github.com/un-fao/gaezv5/wiki/21.-GAEZ-v5-Platform-User-Guide"
BUCKET = "fao-gismgr-gaez-v5-data"

def dataset(variable, period, model, scenario, crop, management):
    if not re.fullmatch(r"RES0[25]-[A-Z0-9]+", variable):
        raise ValueError("Use a documented theme 3 or 4 variable code")
    if period not in PERIODS or management not in MANAGEMENT:
        raise ValueError("Invalid GAEZ period or management")
    if scenario not in {"HIST", "SSP126", "SSP370", "SSP585"}:
        raise ValueError("Invalid climate scenario")
    if period.startswith("HP") != (scenario == "HIST"):
        raise ValueError("Historical and future period/scenario mismatch")
    if not re.fullmatch(r"[A-Z0-9][A-Z0-9_-]*", crop):
        raise ValueError("Use the official crop code")
    if not re.fullmatch(r"[A-Za-z0-9_-]+", model):
        raise ValueError("Invalid climate model")
    name = ".".join(("GAEZ-V5", variable, period, model, scenario, crop, management)) + ".tif"
    key = f"DATA/GAEZ-V5/MAPSET/{variable}/{name}"
    return {"version":"GAEZ v5", "variable":variable, "period":period,
            "model":model, "scenario":scenario, "crop":crop, "management":management,
            "gs_uri":f"gs://{BUCKET}/{key}",
            "url":f"https://storage.googleapis.com/{BUCKET}/{quote(key, safe='/')}",
            "source":SOURCE, "catalog_validation":"filename convention only; object existence unverified"}

def summarize(path, geometry):
    import rasterio
    from rasterio.windows import from_bounds, Window
    from shapely.geometry import shape, box
    from shapely.ops import transform
    from pyproj import Geod, Transformer
    geo = shape(geometry)
    if geo.geom_type not in ("Polygon","MultiPolygon") or geo.is_empty or not geo.is_valid:
        raise ValueError("Valid WGS84 Polygon or MultiPolygon required")
    if not (-180 <= geo.bounds[0] < geo.bounds[2] <= 180 and -90 <= geo.bounds[1] < geo.bounds[3] <= 90):
        raise ValueError("Invalid longitude/latitude bounds")
    geod = Geod(ellps="WGS84")
    from shapely.geometry.polygon import orient
    def area(g):
        if g.is_empty: return 0.0
        if g.geom_type == "Polygon":
            return abs(geod.geometry_area_perimeter(orient(g, sign=1.0))[0])
        if hasattr(g, "geoms"): return sum(area(p) for p in g.geoms)
        return 0.0
    total = area(geo)
    if total <= 0: raise ValueError("Area must be positive")
    with rasterio.open(path) as src:
        if src.crs is None or src.crs.to_epsg() != 4326:
            raise ValueError("Only north-up WGS84 rasters supported in this version")
        t = src.transform
        if t.b != 0 or t.d != 0 or t.a <= 0 or t.e >= 0:
            raise ValueError("Unsupported raster transform")
        clipped = geo.intersection(box(*src.bounds))
        if clipped.is_empty or area(clipped)==0:
            raise ValueError("Polygon outside raster")
        w = from_bounds(*clipped.bounds, transform=t)
        c0=max(0,math.floor(w.col_off)); r0=max(0,math.floor(w.row_off))
        c1=min(src.width,math.ceil(w.col_off+w.width)); r1=min(src.height,math.ceil(w.row_off+w.height))
        if (c1-c0)*(r1-r0)>1000000: raise ValueError("Window too large")
        arr=src.read(1,window=Window(c0,r0,c1-c0,r1-r0),masked=True)
        scale=src.scales[0]; offset=src.offsets[0]
        valid=weighted=0.0; cells=0
        for row in range(r0,r1):
            for col in range(c0,c1):
                raw=arr[row-r0,col-c0]
                if bool(arr.mask[row-r0,col-c0]) if getattr(arr.mask,"ndim",0)>0 else bool(arr.mask):
                    continue
                value=float(raw)*scale+offset
                if not math.isfinite(value): continue
                x0,y0=t*(col,row); x1,y1=t*(col+1,row+1)
                a=area(geo.intersection(box(x0,y1,x1,y0)))
                if a<=0: continue
                weighted+=value*a; valid+=a; cells+=1
        if valid<=0: raise ValueError("No valid raster cells")
        return {"mean":weighted/valid,"area_ha":total/10000,
                "valid_area_ha":valid/10000,"coverage_fraction":min(1.0,valid/total),
                "cells":cells,"pixel_degrees":[t.a,abs(t.e)],"band_unit":src.units[0],
                "scale":scale,"offset":offset,"method":"geodesic area-weighted mean",
                "interpretation":"regional raster values intersecting the polygon; not a local field measurement"}

def compare(a,b):
    for k in ("variable","crop","management"):
        if a["dataset"][k]!=b["dataset"][k]: raise ValueError("Different "+k)
    if a["summary"]["band_unit"]!=b["summary"]["band_unit"]: raise ValueError("Different units")
    return {"baseline":a,"comparison":b,"difference":b["summary"]["mean"]-a["summary"]["mean"],
            "warning":"Compare coverage and source metadata; multi-year scenarios are not annual forecasts."}

def run(spec, geo):
    d=dataset(*(spec[k] for k in ("variable","period","model","scenario","crop","management")))
    return {"dataset":d,"summary":summarize(spec.get("local_raster",d["url"]),geo),
            "raster_override":spec.get("local_raster")}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("polygon",help="GeoJSON geometry or Feature, EPSG:4326")
    p.add_argument("baseline",help="JSON dataset spec")
    p.add_argument("--compare",help="JSON second dataset spec")
    a=p.parse_args()
    def read(path):
        with open(path,encoding="utf8") as f: return json.load(f)
    g=read(a.polygon)
    if g.get("type")=="Feature": g=g["geometry"]
    result=run(read(a.baseline),g)
    if a.compare: result=compare(result,run(read(a.compare),g))
    print(json.dumps(result,indent=2,ensure_ascii=False,allow_nan=False))

if __name__=="__main__": main()
