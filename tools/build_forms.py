"""Rebuilds src/forms.json from a copy of github.com/cdisc-org/cdisc-rules-engine.
Use: python3 tools/build_forms.py PATH_TO_THAT_REPO"""
import glob, json, pickle, re, sys
from pathlib import Path
class Safe(pickle.Unpickler):
    def find_class(self, m, n): raise pickle.UnpicklingError(f"blocked {m}.{n}")
load = lambda p: Safe(open(p, "rb")).load()
C = sys.argv[1].rstrip("/") + "/resources/cache/"
IG = load(C + "standards_details.pkl")["standards/cdashig/2-3"]
CT = {}
for f in sorted(glob.glob(C + "cdashct-*.pkl")): CT.update({c["conceptId"]: c for c in load(f)["codelists"]})
sd = {c["conceptId"]: c for c in load(C + "sdtmct-2025-09-26.pkl")["codelists"]}; CT.update(sd)
NAMES = {  # the guide's scenario names, in plainer words
 "PROTOCOL MILESTONE/OTHER EVENT": "protocol milestones", "STUDY PARTICIPATION DISPOSITION EVENT": "end of study or treatment", "SAE": "", "PE-Traditional": "",
 "Birth date collection using a single date field": "", "Birth date collection using three date fields": "birth date in three parts",
 "Central Processing": "central lab", "Central Processing with CS": "central lab, with clinical significance", "Local Processing": "local lab",
 "Central Reading": "read centrally", "Local Reading": "read at the site", "Central Reading with Investigator Assessment": "read centrally, with investigator assessment",
 "PK Sample Collection at Fixed Time Points": "samples at fixed times", "PK Sample Collection over a Time Interval": "samples over an interval"}
LABEL = {"DM": "Demographics", "LB": "Laboratory tests", "EG": "ECG", "PC": "PK samples", "SA": "Serious adverse event details", "DS": "Disposition", "DA": "Product accountability"}
used = set(); forms = []
def field(f):
    L = f["_links"]; cl = [l["href"].split("/")[-1] for l in L.get("codelist", [])]; cl = sorted([i for i in cl if i in CT], key=lambda i: i in sd); cl = cl[:1] + [i for i in cl[1:] if i in sd][:1] if cl and cl[0] not in sd else cl[:1]; used.update(cl)  # the short CDASH list wins over the full SDTM one
    to = [".".join(t["href"].split("/")[i] for i in (5, 7)) for t in L.get("sdtmigDatasetMappingTargets", []) if "/variables/" in t["href"]]
    fix = lambda s: re.sub(r"\s+", " ", s or "").strip()
    return [f["name"], fix(f.get("label")), fix(f.get("questionText")), fix(f.get("prompt")), {"HR": "H", "R/C": "R"}.get(f.get("core"), "O"), "N" if f.get("simpleDatatype") == "Num" else "C", cl[0] if cl else "", " ".join(to), fix(f.get("completionInstructions")), cl[1] if len(cl) > 1 else ""]
for c in IG["classes"]:
    dom = {d["name"]: d for d in c.get("domains", [])}
    for d in c.get("domains", []):
        if d.get("fields"): forms.append([d["name"], d["name"], LABEL.get(d["name"], d["label"]), c["name"], d["fields"]])
    for i, s in enumerate(c.get("scenarios", [])):
        if "Horizontal" in s["scenario"] or not s.get("fields"): continue
        code = s["_links"]["parentDomain"]["href"].split("/")[-1]; n = NAMES[s["scenario"]]
        forms.append([f"{code}-{i}", code, LABEL.get(code, dom[code]["label"]) + (f", {n}" if n else ""), c["name"], s["fields"]])
out = [[i, code, name, cls, [field(f) for f in sorted(fs, key=lambda f: int(f["ordinal"]))]] for i, code, name, cls, fs in forms]
def terms(i):
    r = []
    for t in CT[i]["terms"]:
        v, p = t["submissionValue"], t.get("preferredTerm") or ""
        r.append([v, "" if p.lower() == v.lower() else p, t["conceptId"]])
    return r
lists = {i: [CT[i]["submissionValue"], CT[i]["name"], 1 if CT[i]["extensible"] else 0, terms(i)] for i in sorted(used)}
def pairs(codes, names):
    nm = {t["conceptId"]: t["submissionValue"] for t in sd[names]["terms"]}
    return sorted([[t["submissionValue"], nm.get(t["conceptId"], t["submissionValue"])] for t in sd[codes]["terms"]], key=lambda x: x[1].lower())
by = {c["submissionValue"]: i for i, c in sd.items()}
tests = {d: pairs(by[d + "TESTCD"], by[d + "TEST"]) for d in ("VS", "EG", "LB")}
p = Path(__file__).parents[1] / "src/forms.json"
p.write_text(json.dumps({"forms": out, "lists": lists, "tests": tests}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(out), "forms,", len(lists), "lists,", {k: len(v) for k, v in tests.items()}, p.stat().st_size // 1024, "KB")
