import unittest
import tempfile
from pathlib import Path
import numpy as np
import rasterio
from rasterio.transform import from_origin
from gaez_v5 import dataset, summarize, compare

class AdapterTests(unittest.TestCase):
    def test_naming(self):
        d=dataset("RES05-SIX","FP2140","GFDL-ESM4","SSP126","CSV","LRLM")
        self.assertTrue(d["url"].endswith("/RES05-SIX/GAEZ-V5.RES05-SIX.FP2140.GFDL-ESM4.SSP126.CSV.LRLM.tif"))
        with self.assertRaises(ValueError):
            dataset("RES05-SIX","HP0120","GFDL-ESM4","SSP126","CSV","LRLM")
    def test_polygon_nodata(self):
        with tempfile.TemporaryDirectory() as d:
            f=Path(d)/"fixture.tif"
            with rasterio.open(f,"w",driver="GTiff",width=2,height=1,count=1,dtype="float32",
                crs="EPSG:4326",transform=from_origin(0,1,1,1),nodata=-9999) as ds:
                ds.write(np.array([[20,-9999]],dtype="float32"),1)
            g={"type":"Polygon","coordinates":[[[0,0],[2,0],[2,1],[0,1],[0,0]]]}
            s=summarize(f,g)
            self.assertEqual(s["mean"],20)
            self.assertAlmostEqual(s["coverage_fraction"],.5,places=3)
            self.assertEqual(s["cells"],1)
    def test_compare(self):
        a={"dataset":{"variable":"RES05-SIX","crop":"CSV","management":"LRLM"},"summary":{"mean":50,"band_unit":None}}
        b={"dataset":a["dataset"],"summary":{"mean":45,"band_unit":None}}
        self.assertEqual(compare(a,b)["difference"],-5)
        with self.assertRaises(ValueError):
            compare(a,{"dataset":dict(a["dataset"],crop="MAIZ"),"summary":b["summary"]})

if __name__=="__main__": unittest.main()
