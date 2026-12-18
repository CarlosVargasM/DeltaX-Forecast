"""UI cartography only, not a meteorological or satellite input. Preserve original source coordinates."""
import hashlib,json,tempfile,urllib.request,zipfile,io,pathlib
import shapefile
from shapely.geometry import box,shape,mapping
from shapely import make_valid
BASE='https://naciscdn.org/naturalearth/10m/cultural/'
OUT=pathlib.Path('docs/meteorology-new/panama-basemap.json')
BBOX=(-84.3,5.7,-75.7,11.3)
def load(name,tmp):
    url=BASE+name+'.zip'
    req=urllib.request.Request(url,headers={'User-Agent':'DeltaX cartographic reference/1.0'})
    with urllib.request.urlopen(req,timeout=90) as r: raw=r.read()
    target=pathlib.Path(tmp)/name;target.mkdir()
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        for f in z.namelist():
            if pathlib.Path(f).suffix.lower() in ('.shp','.shx','.dbf','.prj','.cpg'):
                (target/pathlib.Path(f).name).write_bytes(z.read(f))
    shp=next(target.glob('*.shp'))
    return shapefile.Reader(str(shp),encoding='utf-8'),{'url':url,'sha256':hashlib.sha256(raw).hexdigest()}
def main():
    if OUT.exists():print('Existing immutable reference retained');return
    area=box(*BBOX);land=[];lines=[];places=[]
    with tempfile.TemporaryDirectory() as tmp:
        countries,source1=load('ne_10m_admin_0_countries',tmp)
        for rec in countries.iterShapeRecords():
            b=rec.shape.bbox
            if b[2]<BBOX[0] or b[0]>BBOX[2] or b[3]<BBOX[1] or b[1]>BBOX[3]:continue
            g=make_valid(shape(rec.shape.__geo_interface__))
            if not g.intersects(area):continue
            p=g.intersection(area)
            if p.is_empty:continue
            props=rec.record.as_dict()
            land.append({'name':props.get('ADMIN'),'iso':props.get('ISO_A3'),'geometry':mapping(p)})
            coast=g.boundary.intersection(area)
            if not coast.is_empty:lines.append(mapping(coast))
        cities,source2=load('ne_10m_populated_places_simple',tmp)
        for rec in cities.iterShapeRecords():
            pos=rec.shape.points[0];lon,lat=pos[:2]
            if not (BBOX[0]<=lon<=BBOX[2] and BBOX[1]<=lat<=BBOX[3]):continue
            props={str(k).lower():v for k,v in rec.record.as_dict().items()}
            name=props.get('name') or props.get('nameascii')
            if not name:continue
            places.append({'name':name,'lat':lat,'lon':lon,'rank':props.get('scalerank',99),'country':props.get('adm0name')})
    assert len(land)>=3 and len(places)>5 and any(x['iso']=='PAN' or x['name']=='Panama' for x in land)
    OUT.write_text(json.dumps({'source':'Natural Earth 1:10m cartography; public domain; presentation only','license':'https://www.naturalearthdata.com/about/terms-of-use/','bbox':BBOX,'sources':[source1,source2],'land':land,'lines':lines,'places':places},separators=(',',':'),ensure_ascii=False))
    print(json.dumps({'countries':len(land),'boundary_geometries':len(lines),'places':len(places),'bytes':OUT.stat().st_size}))
if __name__=='__main__':main()
