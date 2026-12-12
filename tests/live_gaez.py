"""Discover exact published object names before sampling GAEZ; never substitute a different variable."""
import json,urllib.request,urllib.parse
from gaez import ROOT,sample
prefix="DATA/GAEZ-V5/MAPSET/RES05-SIX/GAEZ-V5.RES05-SIX.HP0120."
endpoint="https://storage.googleapis.com/storage/v1/b/fao-gismgr-gaez-v5-data/o"
names=[];page=None
while True:
    params={"prefix":prefix,"maxResults":1000}
    if page:params["pageToken"]=page
    with urllib.request.urlopen(endpoint+"?"+urllib.parse.urlencode(params),timeout=40) as r:payload=json.load(r)
    names.extend(x["name"] for x in payload.get("items",[]))
    page=payload.get("nextPageToken")
    if not page:break
rows=[]
for water in ["HRLM","HILM"]:
    matches=[n for n in names if n.upper().endswith(".AGERA5.HIST.MAIZ."+water+".TIF")]
    if len(matches)!=1:
        raise ValueError("Exact historical maize object not found: "+water+"; catalog examples: "+str(names[:20]))
    source="https://storage.googleapis.com/fao-gismgr-gaez-v5-data/"+urllib.parse.quote(matches[0],safe="/")
    for country,lon,lat in [("SLV",-88.79,13.64),("PER",-79.84,-6.77),("DOM",-71.23,18.81),("PAN",-80.43,7.96)]:
        rows.append({"country":country,"water":water,"result":sample(source,lon,lat)})
with open("gaez-live.json","w") as f:json.dump(rows,f,indent=2,allow_nan=False)
print(json.dumps(rows,indent=2))
assert all(any(r["country"]==c and r["result"]["value"] is not None for r in rows) for c in ["SLV","PER","DOM","PAN"])
