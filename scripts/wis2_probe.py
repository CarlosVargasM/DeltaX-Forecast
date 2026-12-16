import json
from urllib.request import urlopen
from urllib.parse import quote

BASE = "https://sensored.imhpa.gob.pa/oapi"
IDS = ["urn:wmo:md:pa-imhpa:imhpa_synop", "urn:wmo:md:pa-imhpa:imhpa_mech_synop"]

def read(url):
    with urlopen(url, timeout=60) as response:
        return json.load(response)

if __name__ == "__main__":
    collections = read(BASE + "/collections?f=json")
    available = {c["id"] for c in collections["collections"]}
    for identifier in IDS:
        if identifier not in available:
            print(json.dumps({"collection": identifier, "status": "not advertised"}))
            continue
        payload = read(BASE + "/collections/" + quote(identifier, safe="") + "/items?f=json&sortby=-resultTime&limit=1")
        print(json.dumps({"collection": identifier, "numberReturned": payload.get("numberReturned"), "features": payload.get("features", [])}, ensure_ascii=False))
