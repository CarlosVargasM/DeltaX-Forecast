"""Validate a published GAEZ suitability raster, not a calibrated production forecast."""
import json
from gaez import url,sample
rows=[]
for water in ["HRLM","HILM"]:
    source=url("RES05-SIX","HP0120","AGERA5","HIST","MAIZ",water)
    for country,lon,lat in [("SLV",-88.79,13.64),("PER",-79.84,-6.77),("DOM",-71.23,18.81),("PAN",-80.43,7.96)]:
        result=sample(source,lon,lat)
        rows.append({"country":country,"water":water,"result":result})
with open("gaez-live.json","w") as f:json.dump(rows,f,indent=2,allow_nan=False)
print(json.dumps(rows,indent=2))
assert all(any(r["country"]==c and r["result"]["value"] is not None for r in rows) for c in ["SLV","PER","DOM","PAN"])
