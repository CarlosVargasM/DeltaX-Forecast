"""Download and validate the original FAO GAEZ v5 crop workbook; preserve all sheets."""
import hashlib,json,urllib.request,sys,io
from pathlib import Path
from openpyxl import load_workbook
URL="https://github.com/user-attachments/files/25523134/Appendix.4-1.List.of.Crops.xlsx"
def download(target):
    request=urllib.request.Request(URL,headers={"User-Agent":"DeltaX-Forecast/GAEZ-catalog"})
    with urllib.request.urlopen(request,timeout=90) as response:
        data=response.read(20_000_001)
    if len(data)>20_000_000: raise ValueError("Workbook exceeds size limit")
    book=load_workbook(io.BytesIO(data),read_only=True,data_only=True)
    sheets=[]
    for sheet in book:
        count=sum(1 for row in sheet.iter_rows(values_only=True) if any(v is not None for v in row))
        sheets.append({"name":sheet.title,"nonempty_rows":count})
    if not sheets or not any(s["nonempty_rows"]>1 for s in sheets): raise ValueError("Empty catalog")
    target=Path(target);target.mkdir(parents=True,exist_ok=True)
    (target/"gaez-v5-crops.xlsx").write_bytes(data)
    metadata={"source":URL,"sha256":hashlib.sha256(data).hexdigest(),"sheets":sheets}
    (target/"manifest.json").write_text(json.dumps(metadata,indent=2),encoding="utf8")
    print(json.dumps(metadata,indent=2))
if __name__=="__main__": download(sys.argv[1] if len(sys.argv)>1 else "catalog")
