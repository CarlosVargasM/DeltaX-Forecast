"""Read published FAO GAEZ v5 rasters; no yield model substitution."""
import argparse,json,re,math
from datetime import datetime,timezone
from pathlib import Path
import rasterio
from rasterio.warp import transform
from urllib.parse import quote
COUNTRIES={"SLV","PER","DOM","PAN"}
ROOT="https://storage.googleapis.com/fao-gismgr-gaez-v5-data/DATA/GAEZ-V5/MAPSET/"
def url(variable,period,model,scenario,crop,water):
    if not all(re.fullmatch(r"[A-Z0-9-]+",x) for x in [variable,period,model,scenario,crop,water]) or water not in {"HILM","HRLM","LILM","LRLM"}:raise ValueError("Use codes from official GAEZ catalogue")
    return ROOT+variable+"/"+ ".".join(["GAEZ-V5",variable,period,model,scenario,crop,water])+".tif"
def sample(source,lon,lat):
    if not all(map(math.isfinite,(lon,lat))) or not (-180<=lon<=180 and -90<=lat<=90):raise ValueError("Invalid coordinates")
    if not source.startswith(ROOT) or not source.endswith(".tif"):raise ValueError("Official GAEZ bucket required")
    with rasterio.Env(GDAL_HTTP_TIMEOUT="45",GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"):
        with rasterio.open(source) as ds:
            if not ds.crs or ds.count!=1:raise ValueError("Expected georeferenced single-band raster")
            x,y=transform("EPSG:4326",ds.crs,[lon],[lat]);r,c=ds.index(x[0],y[0])
            value=None
            if 0<=r<ds.height and 0<=c<ds.width:
                v=next(ds.sample([(x[0],y[0])],masked=True))[0]
                if not getattr(v,"mask",False) and math.isfinite(float(v)):
                    value=float(v)*ds.scales[0]+ds.offsets[0]
            return {"value":value,"unit":ds.units[0],"source":source,"crs":str(ds.crs),"resolution_native":ds.res,"pixel":[r,c],"band_metadata":ds.tags(1),"retrieved_at":datetime.now(timezone.utc).isoformat()}
def main():
    p=argparse.ArgumentParser();p.add_argument("--country",choices=sorted(COUNTRIES),required=True);p.add_argument("--lon",type=float,required=True);p.add_argument("--lat",type=float,required=True);p.add_argument("--config",required=True);p.add_argument("--out",default="gaez-report.json")
    a=p.parse_args();layers=json.loads(Path(a.config).read_text());results=[]
    for l in layers:
        try:results.append({"selection":l,"result":sample(url(*(l[k] for k in ("variable","period","model","scenario","crop","water"))),a.lon,a.lat)})
        except Exception as e:results.append({"selection":l,"error":str(e)})
    Path(a.out).write_text(json.dumps({"country_reference":a.country,"longitude":a.lon,"latitude":a.lat,"source":"FAO/IIASA GAEZ v5","results":results,"warning":"Modelled potential, not observed production. No second harvest inferred."},indent=2,allow_nan=False))
    if not any(r.get("result",{}).get("value") is not None for r in results):raise SystemExit("No valid source values")
if __name__=="__main__":main()
