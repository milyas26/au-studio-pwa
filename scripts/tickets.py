"""Helper for Lite tickets in GitHub project milyas26/6: tk.py get N | status N Todo|In Progress|Done | body N FILE"""
import json, subprocess, sys
PROJECT="PVT_kwHOAzeY884BwFaT"; FIELD="PVTSSF_lAHOAzeY884BwFaTzhuDFkM"
OPT={"Todo":"f75ad846","In Progress":"47fc9ee4","Done":"98236657"}
def items():
    r=subprocess.run(["gh","project","item-list","6","--owner","milyas26","--format","json","-L","200"],capture_output=True,text=True,check=True)
    return json.loads(r.stdout)["items"]
def find(n):
    p=f"[Lite {int(n):02d}]"
    for it in items():
        if it["title"].startswith(p): return it
    sys.exit("not found "+p)
cmd=sys.argv[1]; it=find(sys.argv[2])
if cmd=="get": print(it["content"]["body"])
elif cmd=="status":
    subprocess.run(["gh","project","item-edit","--id",it["id"],"--project-id",PROJECT,"--field-id",FIELD,"--single-select-option-id",OPT[sys.argv[3]]],check=True,capture_output=True); print("status",sys.argv[3])
elif cmd=="body":
    body=open(sys.argv[3]).read()
    subprocess.run(["gh","project","item-edit","--id",it["content"]["id"],"--title",it["title"],"--body",body],check=True,capture_output=True); print("body updated")
