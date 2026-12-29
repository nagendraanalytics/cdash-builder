// Pure logic: no page access. `data` is forms.json.
export const MON = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
export const HEADER = ["STUDYID", "SITEID", "SUBJID"];
export const STARTER = ["IE", "DM-1", "MH", "CM", "VS", "PE-18", "EG-3", "LB-9", "EX", "AE", "DS-1"];
const toField = (a) => ({ name: a[0], label: a[1], q: a[2], prompt: a[3], core: a[4], num: a[5] === "N", cl: a[6], sdtm: a[7], help: a[8], wide: a[9] });

// Fields switched on when a common form is added. Other forms start with every
// field CDASH marks highly recommended or recommended/conditional.
const DEFAULTS = {
  "DM-1": "BRTHDAT SEX RACE RACEOTH ETHNIC DMDAT", "DM-0": "BRTHDD BRTHMO BRTHYY SEX RACE RACEOTH ETHNIC DMDAT",
  AE: "AEYN AETERM AESTDAT AEONGO AEENDAT AESEV AESER AESDTH DTHDAT AESLIFE AESHOSP AESDISAB AESCONG AESMIE AEREL AEACN AEOUT",
  CM: "CMYN CMTRT CMINDC CMDSTXT CMDOSU CMDOSFRQ CMROUTE CMSTDAT CMONGO CMENDAT",
  MH: "MHYN MHCAT MHTERM MHSTDAT MHONGO MHENDAT",
  VS: "VISIT VISDAT VSPERF VSDAT VSTIM VSPOS VSTEST VSORRES VSORRESU",
  "EG-3": "VISIT VISDAT EGPERF EGDAT EGTIM EGTEST EGORRES EGORRESU EGCLSIG",
  "LB-9": "VISIT VISDAT LBPERF LBDAT LBTIM LBSPEC LBFAST LBTEST LBORRES LBORRESU LBORNRLO LBORNRHI LBCLSIG LBNAM",
  "LB-8": "VISIT VISDAT LBPERF LBDAT LBTIM LBTEST LBORRES LBORRESU LBCLSIG LBREFID",
  "PE-18": "VISIT VISDAT PEPERF PEDAT PETEST PERES PEDESC PECLSIG",
  EX: "EPOCH EXTRT EXSTDAT EXENDAT EXDSTXT EXDOSU EXDOSFRQ EXROUTE EXDOSFRM",
  IE: "IEYN IEDAT IECAT IETESTCD IEORRES", "DS-1": "DSCAT EPOCH DSDECOD DSTERM DSSTDAT",
};
const T = (c, u, lo, hi) => ({ c, u, num: true, lo, hi });
export const GRID = {   // forms laid out as one row per test. Limits are starting points only.
  VS: [T("SYSBP","mmHg",80,200), T("DIABP","mmHg",40,120), T("PULSE","beats/min",40,140), T("RESP","breaths/min",8,30), T("TEMP","C",35,40), T("HEIGHT","cm",120,220), T("WEIGHT","kg",30,200)],
  "EG-3": [T("EGHRMN","beats/min",40,140), T("PRAG","ms",100,250), T("QRSAG","ms",60,140), T("QTAG","ms",300,500), T("QTCFAG","ms",350,480), { c: "INTP", u: "", num: false }],
  "LB-9": ["HGB","WBC","PLAT","ALT","AST","ALP","BILI","CREAT","UREAN","SODIUM","K","GLUC"].map((c) => ({ c, u: "", num: true })),
  "PE-18": ["General appearance","Skin","Head, eyes, ears, nose and throat","Cardiovascular","Respiratory","Abdomen","Musculoskeletal","Neurological"].map((n) => ({ c: "", n, u: "", num: false })),
};
GRID["LB-8"] = GRID["LB-9"];
const ROW = /(ORRES|ORRESU|CRESU|CLSIG|STAT|NRIND|ORNRLO|ORNRHI|TOXGR|TOX|PERES|PEDESC)$/;
const OWN = { AEREL: ["NOT RELATED","UNLIKELY RELATED","POSSIBLY RELATED","RELATED"], PERES: ["NORMAL","ABNORMAL","NOT DONE"], AETOXGR: ["1","2","3","4","5"] };
const SHORT = { C66742: ["Y","N"] };
const CRIT = ["AESDTH","AESLIFE","AESHOSP","AESDISAB","AESCONG","AESINTV","AESMIE","AESCAN","AESOD"];
const GATE = /^(AE|CM|MH|EX|EC|DV|PR|SU|CE|HO|ML|AG)YN$|^(?!\[).*PERF$/;
const COND = new Set(["RACEOTH","DTHDAT","PEDESC","IECAT","IETESTCD","IEORRES","IEDAT","AGEU","GESTAGE","GESTAGEU","CRACE","SAERCAT", ...CRIT]);

export const defs = (data, src) => { const f = data.forms.find((x) => x[0] === src); return f && { src: f[0], code: f[1], name: f[2], cls: f[3], fields: f[4].map(toField) }; };
export const isCoding = (d) => !d.q;                       // coding results and sponsor-set values have no site question
export const kindOf = (d, own) => own?.type || (/DAT$/.test(d.name) ? "date" : /TIM$/.test(d.name) ? "time" : d.cl || OWN[d.name] ? "list" : d.num || /ORNR(LO|HI)$/.test(d.name) ? "num" : "text");
const condName = (n) => COND.has(n) || /(ENDAT|TIM|CLSIG|ORRESU|CRESU|STAT|NRIND|ORNRLO|ORNRHI|TOX|TOXGR|REASND|SPID|REFID|GRPID)$/.test(n);
export const defaultReq = (d) => ["H", "R"].includes(d.core) && !isCoding(d) && !condName(d.name) || GATE.test(d.name) || /ONGO$/.test(d.name);

export function newForm(data, src) {
  const d = defs(data, src); if (!d) return null;
  const pick = DEFAULTS[src]?.split(" ");
  const names = pick ? d.fields.filter((f) => pick.includes(f.name)) : d.fields.filter((f) => f.core !== "O" && !isCoding(f) && !HEADER.includes(f.name));
  const form = { src, name: d.name, fields: names.map((f) => ({ v: f.name })), over: {}, custom: [] };
  if (GRID[src]) { const nm = Object.fromEntries(data.tests[d.code] || []); form.tests = GRID[src].map((t) => ({ ...t, n: t.n || nm[t.c] || t.c })); }
  return form;
}
export function starterStudy(data) { return { title: "", protocol: "", word: "participant", forms: STARTER.map((s) => newForm(data, s)) }; }

const WORDS = [[/\[?\[?medication\(s\)\/[^\]]*\]/g, "medications"], [/\[medication\/[^\]]*\]/g, "medication"], [/\[medical event or condition\/[^\]]*\]/g, "medical condition"], [/\[\(?study\)? treatment\/[^\]]*\]|\[ ?\(study\) treatment\/[^\]]*\]/g, "study treatment"],
  [/\(\[intended\/planned\/actual\]\)|\[intended\/planned\/actual\]/g, "actual"], [/\[per administration\]/g, "per administration"], [/\[subject\/participant\]/g, "subject"], [/\[(is|has)\/was\]|is\/was(?= the)/g, "was"], [/\[(Is|Has)\/Was\]|\[Was\/Were\]/g, "Was"], [/\[were\/(are|was)\]/g, "were"], [/\[Were\/Was\]|Were\/Was(?= any)/g, "Were"], [/\[(did\/do|do\/did|does\/did)\]/g, "did"]];
const unwrap = /\((study|concomitant|start|end|study treatment|for the dose of concomitant medication|of study treatment|of the study treatment ?)\)/g;
// CDASH wording with its alternatives settled. Anything study-specific stays in [brackets].
export function tidy(text, word) {
  let s = text.split(/\?;\s*/)[0]; if (s !== text) s += "?";
  s = s.replace(/([a-z])\[/g, "$1 [").replace(/\](?=[a-z])/gi, "] ").replace(/Whatwas/g, "What was").replace(/was the\[/g, "was the [");
  for (const [a, b] of WORDS) s = s.replace(a, b);
  s = s.replace(unwrap, "$1").replace(unwrap, "$1").replace(/ +([?).,])/g, "$1").replace(/ {2,}/g, " ").replace(/\bthe the\b/g, "the").replace(/\ba actual/g, "an actual").trim();
  return word === "participant" ? s.replace(/\bsubject(s?)\b/g, "participant$1").replace(/\bSubject(s?)\b/g, "Participant$1") : s;
}
export const tidyHelp = (t, w) => t.split(/(?<=\?);/).map((x) => tidy(x, w)).join("; ");
// Everything the page and the exports need to know about one field on one form.
export function field(data, study, form, f) {
  const d = f.own ? { name: f.v, label: f.q || f.v, q: f.q || "", prompt: "", core: "-", num: f.type === "num", cl: "", sdtm: "", help: "" } : defs(data, form.src).fields.find((x) => x.name === f.v);
  const L = d.cl && data.lists[d.cl], type = kindOf(d, f);
  const W = d.wide && data.lists[d.wide], all = L ? L[3].map((t) => t[0]) : [...(OWN[d.name] || [])];
  if (W && /ROUTE$/.test(d.name) && !all.includes("INTRAVENOUS")) all.push("INTRAVENOUS");
  const units = form.tests && /ORRESU$/.test(d.name) ? [...new Set(form.tests.map((t) => t.u).filter(Boolean))] : [];
  const short = units.length ? units : (SHORT[d.cl] || []).filter((t) => all.includes(t));
  const terms = type !== "list" ? [] : f.terms?.length ? f.terms : short.length ? short : all;
  return { ...d, type, L, W, terms, all, whole: type === "list" && !f.terms?.length && !short.length, row: !!form.tests && ROW.test(d.name), isTest: !!form.tests && /TEST$/.test(d.name),
    q: f.q ?? tidy(d.q || d.label, study.word), help: f.help ?? tidyHelp(d.help, study.word), sdtm: f.sdtm ?? d.sdtm,
    req: f.req ?? defaultReq(d), partial: f.partial ?? /^(BRTHDAT|(AE|CM|MH|PR|CE|SU|HO).*(ST|EN)DAT)$/.test(d.name), stdq: tidy(d.q || d.label, study.word), stdhelp: tidyHelp(d.help, study.word), own: !!f.own };
}
export const fieldsOf = (data, study, form) => form.fields.map((f) => field(data, study, form, f));
export const gaps = (fs) => fs.filter((f) => !f.isTest && /\[[^\]]+\]/.test(f.q));

// ---------- suggested checks ----------
const nice = (f) => f.own ? f.q.replace(/\?$/, "") : f.label;
export function checks(data, study, form) {
  const fs = fieldsOf(data, study, form), by = Object.fromEntries(fs.map((f) => [f.name, f])), code = form.src.split("-")[0], out = [];
  const has = (...n) => n.every((x) => by[x]);
  const add = (id, k, fld, msg, o = {}) => out.push({ id: `${code}-${id}`, k, f: fld, msg, on: true, sev: "Query", ...o });
  const gate = fs.find((f) => GATE.test(f.name));
  for (const f of fs) {
    if (f.isTest) continue;
    if (f.req) add(`REQ-${f.name}`, "req", f.name, `${nice(f)} is missing. Please provide it.`);
    if (f.type === "date") { add(`DATE-${f.name}`, "date", f.name, `${nice(f)} is not a valid ${f.partial ? "" : "complete "}date. Please correct it.`, { partial: f.partial }); add(`FUTURE-${f.name}`, "future", f.name, `${nice(f)} is in the future. Please correct it.`); }
    if (f.type === "time") add(`TIME-${f.name}`, "time", f.name, `${nice(f)} is not a valid 24-hour time. Please correct it.`);
    if (f.type === "num") add(`NUM-${f.name}`, "num", f.name, `${nice(f)} must be a number. Please correct it.`);
  }
  if (gate) { const rest = fs.filter((f) => f !== gate && !f.isTest && !/^VIS|REASND$/.test(f.name)).map((f) => f.name);
    if (rest.length) add(`BLANK-${gate.name}`, "when", gate.name, `The answer to "${gate.q}" is No, but other data were entered. Please clarify.`, { a: gate.name, av: ["N"], want: "blank", b: rest }); }
  for (const s of fs.filter((f) => /STDAT$/.test(f.name))) { const e = s.name.replace("STDAT", "ENDAT"); if (has(e)) add(`ORDER-${e}`, "order", e, `${nice(by[e])} is before ${nice(s)}. Please correct one of them.`, { a: s.name }); }
  if (has("PCDAT", "PCENDAT")) add("ORDER-PCENDAT", "order", "PCENDAT", "The end date is before the start date. Please correct one of them.", { a: "PCDAT" });
  for (const o of fs.filter((f) => /ONGO$/.test(f.name))) { const e = o.name.replace("ONGO", "ENDAT"); if (!has(e)) continue;
    add(`ONGO-${e}`, "when", e, "Marked as ongoing, but an end date was entered. Please clarify.", { a: o.name, av: ["Y"], want: "blank", b: [e] });
    add(`ENDED-${e}`, "when", e, "Not ongoing, but the end date is missing. Please provide it.", { a: o.name, av: ["N"], want: "filled", b: [e] }); }
  if (has("RACE", "RACEOTH")) add("OTHER-RACE", "when", "RACEOTH", "Race is Other, but no description was given. Please provide it.", { a: "RACE", av: ["OTHER"], want: "filled", b: ["RACEOTH"] });
  if (has("AGE", "AGEU")) add("UNIT-AGE", "when", "AGEU", "Age was entered without a unit. Please provide it.", { a: "AGE", av: ["*"], want: "filled", b: ["AGEU"] });
  for (const [v, u] of [["CMDSTXT","CMDOSU"],["CMDOSE","CMDOSU"],["EXDSTXT","EXDOSU"],["ECDSTXT","ECDOSU"]]) if (has(v, u) && !by[u].req) add(`UNIT-${v}`, "when", u, "A dose was entered without a unit. Please provide it.", { a: v, av: ["*"], want: "filled", b: [u] });
  const crit = CRIT.filter((c) => by[c]);
  if (has("AESER") && crit.length) {
    add("SERIOUS-CRITERIA", "when", "AESER", "The event is serious, but no seriousness criterion is marked Yes. Please clarify.", { a: "AESER", av: ["Y"], want: "any", b: crit, bv: ["Y"] });
    add("CRITERIA-SERIOUS", "any", "AESER", "A seriousness criterion is marked Yes, but the event is not marked as serious. Please clarify.", { a: crit, av: ["Y"], b: ["AESER"], bv: ["Y"] });
  }
  if (has("AESDTH", "AEOUT")) {
    add("DEATH-OUTCOME", "when", "AEOUT", "The event resulted in death, but the outcome is not Fatal. Please clarify.", { a: "AESDTH", av: ["Y"], want: "is", b: ["AEOUT"], bv: ["FATAL"] });
    add("FATAL-DEATH", "when", "AESDTH", "The outcome is Fatal, but the event is not marked as resulting in death. Please clarify.", { a: "AEOUT", av: ["FATAL"], want: "is", b: ["AESDTH"], bv: ["Y"] });
  }
  if (has("AESDTH", "DTHDAT")) add("DEATH-DATE", "when", "DTHDAT", "The event resulted in death, but the date of death is missing. Please provide it.", { a: "AESDTH", av: ["Y"], want: "filled", b: ["DTHDAT"] });
  if (has("AEOUT", "AEENDAT")) add("RECOVERED-END", "when", "AEENDAT", "The event has resolved, but the end date is missing. Please provide it.", { a: "AEOUT", av: ["RECOVERED/RESOLVED", "RECOVERED/RESOLVED WITH SEQUELAE"], want: "filled", b: ["AEENDAT"] });
  if (has("AEOUT", "AEONGO")) add("ONGO-OUTCOME", "when", "AEOUT", "The event is ongoing, but the outcome says it has resolved. Please clarify.", { a: "AEONGO", av: ["Y"], want: "not", b: ["AEOUT"], bv: ["RECOVERED/RESOLVED", "RECOVERED/RESOLVED WITH SEQUELAE"] });
  if (has("IEYN")) { const b = ["IECAT","IETESTCD","IEORRES"].filter((n) => by[n]); for (const n of b) add(`CRITERION-${n}`, "when", n, `${nice(by[n])} is missing, although eligibility was not met. Please provide it.`, { a: "IEYN", av: ["N"], want: "filled", b: [n] });
    if (b.length) add("BLANK-IEYN", "when", "IEYN", "All criteria were met, but a criterion was also entered. Please clarify.", { a: "IEYN", av: ["Y"], want: "blank", b }); }
  if (form.tests) {
    const res = fs.find((f) => f.row && /(ORRES|PERES)$/.test(f.name)), n = res?.name, unit = fs.find((f) => f.row && /ORRESU$/.test(f.name)), sig = fs.find((f) => f.row && /CLSIG$/.test(f.name));
    if (n && n !== "PERES") {
      if (form.tests.some((t) => t.num)) add(`NUM-${n}`, "num", n, "The result must be a number. Please correct it.");
      form.tests.forEach((t, i) => { if (t.num && (isNum(t.lo) || isNum(t.hi))) add(`RANGE-${t.c || "T" + (i + 1)}`, "range", n, `${t.n} is outside the expected range. Please confirm or correct it.`, { t: t.c || t.n, lo: t.lo, hi: t.hi }); });
      if (unit) add(`UNIT-${n}`, "when", unit.name, "A result was entered without a unit. Please provide it.", { a: n, av: ["*"], want: "filled", b: [unit.name], numOnly: true });
      const lo = `${code}ORNRLO`, hi = `${code}ORNRHI`; if (has(lo, hi)) { add(`ORDER-${hi}`, "less", hi, "The upper limit of the normal range is below the lower limit. Please correct it.", { a: lo }); if (sig) add(`NORMAL-${sig.name}`, "normal", sig.name, "The result is outside the normal range, but clinical significance was not answered. Please provide it.", { a: n, lo, hi }); }
      const c = form.tests.map((t) => t.c); if (c.includes("SYSBP") && c.includes("DIABP")) add("DIABP-SYSBP", "tests", n, "Diastolic pressure is not lower than systolic pressure. Please correct one of them.", { small: "DIABP", big: "SYSBP" });
    }
    if (has("PERES", "PEDESC")) add("ABNORMAL-PEDESC", "when", "PEDESC", "The result is abnormal, but no finding was described. Please provide it.", { a: "PERES", av: ["ABNORMAL"], want: "filled", b: ["PEDESC"] });
    if (has("PERES", "PECLSIG")) add("ABNORMAL-PECLSIG", "when", "PECLSIG", "The result is abnormal, but clinical significance was not answered. Please provide it.", { a: "PERES", av: ["ABNORMAL"], want: "filled", b: ["PECLSIG"] });
  }
  const cross = (id, need, f, msg) => { if (by[f] && need.every(([c, v]) => study.forms.some((x) => x.src.split("-")[0] === c && x.fields.some((y) => y.v === v)))) add(`CROSS-${id}`, "note", f, msg); };
  if (code === "AE") { cross("BIRTH", [["DM","BRTHDAT"]], "AESTDAT", "The adverse event starts before the date of birth on Demographics. Please correct one of them.");
    cross("DEATH", [["DS","DSDECOD"]], "AEOUT", "An adverse event was fatal, but Disposition does not record a death. Please clarify.");
    cross("WITHDRAWN", [["EX","EXENDAT"]], "AEACN", "Study drug was withdrawn because of this event, but Exposure has a later dose. Please clarify."); }
  if (code === "CM") cross("INDICATION", [["AE","AETERM"], ["MH","MHTERM"]], "CMINDC", "The reason for this medication matches no entry on Adverse Events or Medical History. Please clarify.");
  if (code === "MH") cross("BIRTH", [["DM","BRTHDAT"]], "MHSTDAT", "The condition starts before the date of birth on Demographics. Please correct one of them.");
  if (code === "EX") cross("ELIGIBLE", [["IE","IEYN"]], "EXSTDAT", "Study drug was given, but not all eligibility criteria were met. Please confirm.");
  if (code === "DS") cross("DEATH", [["AE","AEOUT"]], "DSDECOD", "Disposition records a death, but no adverse event was fatal. Please clarify.");
  form.custom.forEach((c) => { if (c.k === "note" || [c.f, ...(Array.isArray(c.a) ? c.a : c.a ? [c.a] : []), ...(c.b || [])].every((n) => by[n])) out.push({ on: true, sev: "Query", ...c, mine: true }); });
  return out.map((c) => ({ ...c, ...(c.mine ? {} : pickOver(form.over[c.id])) }));
}
const pickOver = (o) => { const r = {}; if (o) for (const k of ["on", "sev", "msg"]) if (o[k] !== undefined) r[k] = o[k]; return r; };
export const isNum = (v) => v !== "" && v !== null && v !== undefined && Number.isFinite(Number(v));

export function rule(c) {   // the check in plain words, for the list and the specification
  const v = (a) => a[0] === "*" ? "filled in" : a.join(" or "), L = (a) => a.length > 6 ? `${a.slice(0, 5).join(", ")} and ${a.length - 5} more` : a.join(", ");
  switch (c.k) {
    case "req": return `${c.f} must be filled in`;
    case "date": return `${c.f} must be a real date, DD-MON-YYYY${c.partial ? "; UN or UNK allowed for an unknown day or month" : ""}`;
    case "future": return `${c.f} must not be after today`;
    case "time": return `${c.f} must be a 24-hour time, HH:MM`;
    case "num": return `${c.f} must be a number`;
    case "order": return `${c.f} must be on or after ${c.a}`;
    case "range": return `${c.t ? `${c.t}: ` : ""}${c.f} must be ${isNum(c.lo) && isNum(c.hi) ? `from ${c.lo} to ${c.hi}` : isNum(c.lo) ? `at least ${c.lo}` : `at most ${c.hi}`}`;
    case "less": return `${c.f} must not be below ${c.a}`;
    case "normal": return `If ${c.a} is below ${c.lo} or above ${c.hi}, ${c.f} must be filled in`;
    case "tests": return `${c.small} must be lower than ${c.big}`;
    case "any": return `If any of ${L(c.a)} is ${v(c.av)}, ${c.b[0]} must be ${v(c.bv)}`;
    case "when": return `If ${c.a} is ${v(c.av)}, ` + ({ filled: `${L(c.b)} must be filled in`, blank: `${L(c.b)} must be blank`, any: `at least one of ${L(c.b)} must be ${v(c.bv || [])}`, is: `${c.b[0]} must be ${v(c.bv || [])}`, not: `${c.b[0]} must not be ${v(c.bv || [])}` })[c.want];
    default: return c.text || "Compares two forms; to be programmed in the EDC system";
  }
}

// ---------- running the checks on entered values ----------
// values: { AETERM: "…", "VSORRES|0": "120" } where |n is the test row
export function parseDate(s) {
  const m = /^(\d{1,2}|UN|UNK)[-\s/]([A-Z]{3}|UN)[-\s/](\d{4})$/.exec(String(s).trim().toUpperCase()); if (!m) return null;
  const mon = MON.indexOf(m[2]), y = +m[3], unkD = m[1].startsWith("UN"), unkM = m[2].startsWith("UN");
  if (!unkM && mon < 0 || y < 1800 || unkM && !unkD) return null;
  const last = (Y, M) => new Date(Date.UTC(Y, M + 1, 0)).getUTCDate();
  if (!unkD && (+m[1] < 1 || +m[1] > last(y, mon))) return null;
  const a = unkM ? 0 : mon, b = unkM ? 11 : mon;
  return { lo: Date.UTC(y, a, unkD ? 1 : +m[1]), hi: Date.UTC(y, b, unkD ? last(y, b) : +m[1]), partial: unkD };
}
export function evaluate(data, study, form, values, today = Date.now()) {
  const fs = fieldsOf(data, study, form), by = Object.fromEntries(fs.map((f) => [f.name, f])), hits = [], list = checks(data, study, form), rows = form.tests || [];
  const get = (n, r) => String(values[by[n]?.row ? `${n}|${r}` : n] ?? "").trim();
  const gate = fs.find((f) => GATE.test(f.name)), g = gate && get(gate.name);
  const anything = Object.entries(values).some(([k, v]) => String(v).trim() && k !== gate?.name);
  const now = new Date(today), end = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const is = (v, set) => set[0] === "*" ? v !== "" : set.includes(v);
  for (const c of list) {
    if (!c.on || c.k === "note") continue;
    const names = [c.f, ...(Array.isArray(c.a) ? c.a : c.a ? [c.a] : []), ...(c.b || [])], perRow = names.some((n) => by[n]?.row) && !(c.k === "when" && !by[c.a]?.row && c.want === "blank");
    if (c.k === "tests") { const i = rows.findIndex((t) => t.c === c.small), j = rows.findIndex((t) => t.c === c.big), a = get(c.f, i), b = get(c.f, j); if (isNum(a) && isNum(b) && +a >= +b) hits.push({ id: c.id, f: c.f, r: i, msg: c.msg, sev: c.sev }); continue; }
    for (let r = 0; r < (perRow ? rows.length : 1); r++) {
      const t = perRow ? rows[r] : null, v = get(c.f, r); let bad = false;
      if (c.t && (t?.c || t?.n) !== c.t) continue;
      if (c.k === "req") { bad = !v && (c.f === gate?.name || !gate || g === "Y" || !g && anything); if (bad && t && fs.some((f) => f.row && /STAT$/.test(f.name) && get(f.name, r))) bad = false; }
      else if (c.k === "date") { const d = parseDate(v); bad = v && (!d || d.partial && !c.partial); }
      else if (c.k === "future") { const d = parseDate(v); bad = d && d.lo > end; }
      else if (c.k === "time") bad = v && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(v);
      else if (c.k === "num") bad = v && (!t || t.num) && !isNum(v);
      else if (c.k === "order") { const a = parseDate(get(c.a, r)), b = parseDate(v); bad = a && b && b.hi < a.lo; }
      else if (c.k === "range") bad = isNum(v) && (isNum(c.lo) && +v < +c.lo || isNum(c.hi) && +v > +c.hi);
      else if (c.k === "less") bad = isNum(v) && isNum(get(c.a, r)) && +v < +get(c.a, r);
      else if (c.k === "normal") { const x = get(c.a, r), lo = get(c.lo, r), hi = get(c.hi, r); bad = isNum(x) && !v && (isNum(lo) && +x < +lo || isNum(hi) && +x > +hi); }
      else if (c.k === "any") bad = c.a.some((n) => is(get(n, r), c.av)) && !is(get(c.b[0], r), c.bv);
      else if (c.k === "when" && is(get(c.a, r), c.av) && !(c.numOnly && !t?.num)) {
        const vals = c.b.flatMap((n) => by[n].row && !perRow ? rows.map((_, i) => get(n, i)) : [get(n, r)]);
        bad = c.want === "filled" ? vals.some((x) => !x) : c.want === "blank" ? vals.some(Boolean) : c.want === "any" ? !vals.some((x) => is(x, c.bv)) : c.want === "is" ? !is(vals[0], c.bv) : is(vals[0], c.bv);
      }
      if (bad) hits.push({ id: c.id, f: c.f, r: by[c.f]?.row && perRow ? r : null, msg: c.msg, sev: c.sev });
    }
  }
  return hits;
}
// Made-up answers that pass every suggested check.
export function example(data, study, form) {
  const v = {}, fs = fieldsOf(data, study, form), ie = fs.some((f) => f.name === "IEYN");
  const one = (f, t) => {
    if (f.name === "BRTHDAT") return "14-JUN-1971"; if (f.name === "DTHDAT" || f.name === "RACEOTH") return "";
    if (/^BRTH(DD|MO|YY)$/.test(f.name)) return { DD: "14", MO: "JUN", YY: "1971" }[f.name.slice(4)];
    if (ie && /^IE(CAT|SCAT|TESTCD|TEST|ORRES)$/.test(f.name)) return ""; if (ie && f.name === "IEYN") return "Y";
    if (f.type === "date") return /ENDAT$/.test(f.name) ? "09-MAR-2026" : "05-MAR-2026"; if (f.type === "time") return "09:30";
    if (GATE.test(f.name)) return "Y";
    if (t) { if (/ORRES$/.test(f.name) && t.num) return String(isNum(t.lo) && isNum(t.hi) ? Math.round((+t.lo + +t.hi) / 2) : isNum(t.lo) ? +t.lo : isNum(t.hi) ? +t.hi : 50);
      if (/ORRESU$/.test(f.name)) return t.num ? t.u || f.terms[0] || "unit" : ""; if (/ORNRLO$/.test(f.name)) return "10"; if (/ORNRHI$/.test(f.name)) return "90"; if (/STAT$/.test(f.name)) return ""; if (f.name === "PEDESC") return ""; }
    if (f.name === "AEOUT") return f.terms.includes("RECOVERED/RESOLVED") ? "RECOVERED/RESOLVED" : f.terms[0];
    if (f.name === "AEACN") return f.terms.includes("DOSE NOT CHANGED") ? "DOSE NOT CHANGED" : f.terms[0];
    if (f.name === "DSDECOD" && f.terms.includes("COMPLETED")) return "COMPLETED";
    if (f.type === "list") return f.terms.includes("N") ? "N" : f.terms[0] || "";
    if (f.type === "num") return "10"; if (/DSTXT$/.test(f.name)) return "100";
    return ({ AETERM: "Headache", CMTRT: "Paracetamol", CMINDC: "Headache", MHTERM: "Hypertension", DSTERM: "Completed", EXTRT: "Study drug A", VISIT: "Visit 1" })[f.name] || "Example";
  };
  for (const f of fs) { if (f.isTest) continue; if (f.row) form.tests.forEach((t, i) => { v[`${f.name}|${i}`] = one(f, t); }); else v[f.name] = one(f); }
  return v;
}
// The same answers, changed just enough to set off one check.
export function violate(data, study, form, c) {
  const v = example(data, study, form), fs = Object.fromEntries(fieldsOf(data, study, form).map((f) => [f.name, f])); if (c.k === "note") return null;
  const r = c.t ? form.tests.findIndex((t) => (t.c || t.n) === c.t) : Math.max(0, (form.tests || []).findIndex((t) => t.num));
  const set = (n, x) => { v[fs[n]?.row ? `${n}|${r}` : n] = x; };
  const other = (n, not) => fs[n].terms.find((t) => !not.includes(t)) || "";
  if (c.k === "req") set(c.f, ""); if (c.k === "date") set(c.f, "31-FEB-2026"); if (c.k === "future") set(c.f, "01-JAN-2090"); if (c.k === "time") set(c.f, "25:10"); if (c.k === "num") set(c.f, "abc");
  if (c.k === "order") { set(c.a, "05-MAR-2026"); set(c.f, "01-MAR-2026"); } if (c.k === "range") set(c.f, String(isNum(c.hi) ? +c.hi + 1 : +c.lo - 1));
  if (c.k === "less") { set(c.a, "90"); set(c.f, "10"); } if (c.k === "normal") { set(c.a, "95"); set(c.f, ""); }
  if (c.k === "tests") { const i = form.tests.findIndex((t) => t.c === c.small), j = form.tests.findIndex((t) => t.c === c.big); v[`${c.f}|${i}`] = "110"; v[`${c.f}|${j}`] = "90"; }
  if (c.k === "any") { set(c.a[0], c.av[0]); set(c.b[0], other(c.b[0], c.bv)); }
  if (c.k === "when") { if (c.av[0] !== "*") set(c.a, c.av[0]);
    if (c.want === "filled") c.b.forEach((n) => set(n, "")); if (c.want === "blank") c.b.forEach((n) => set(n, v[fs[n].row ? `${n}|${r}` : n] || (fs[n].type === "date" ? "09-MAR-2026" : fs[n].terms[0] || "Example")));
    if (c.want === "any") c.b.forEach((n) => set(n, other(n, c.bv))); if (c.want === "is") set(c.b[0], other(c.b[0], c.bv)); if (c.want === "not") set(c.b[0], c.bv.find((x) => !fs[c.b[0]].terms.length || fs[c.b[0]].terms.includes(x)) || c.bv[0]); }
  return v;
}

// ---------- opening a saved file ----------
export function readStudy(data, raw) {
  const o = typeof raw === "string" ? JSON.parse(raw) : raw; if (!o || !Array.isArray(o.forms)) throw new Error("not a study");
  const s = (x, n = 2000) => typeof x === "string" ? x.slice(0, n) : undefined, names = (x) => Array.isArray(x) ? x.filter((y) => typeof y === "string").slice(0, 400) : [], opt = (r) => JSON.parse(JSON.stringify(r));
  const num = (x) => isNum(x) ? Number(x) : undefined, bool = (x) => typeof x === "boolean" ? x : undefined;
  const forms = o.forms.slice(0, 80).map((f) => { const d = defs(data, f?.src); if (!d) return null; const seen = new Set();
    const fields = (Array.isArray(f.fields) ? f.fields : []).slice(0, 200).filter((x) => { const n = s(x?.v, 40); if (!n || seen.has(n) || !(x.own ? /^[A-Z][A-Z0-9_]*$/.test(n) : d.fields.some((y) => y.name === n))) return false; seen.add(n); return true; })
      .map((x) => opt({ v: x.v, own: x.own ? true : undefined, type: x.own ? (["text","num","date","time","list"].includes(x.type) ? x.type : "text") : undefined, q: s(x.q), help: s(x.help, 6000), sdtm: s(x.sdtm, 200), req: bool(x.req), partial: bool(x.partial), terms: x.terms ? names(x.terms) : undefined }));
    const over = {}; for (const [k, w] of Object.entries(f.over && typeof f.over === "object" ? f.over : {}).slice(0, 500)) if (w && typeof w === "object") over[k.slice(0, 80)] = opt({ on: bool(w.on), sev: ["Query", "Warning"].includes(w.sev) ? w.sev : undefined, msg: s(w.msg) });
    const custom = (Array.isArray(f.custom) ? f.custom : []).slice(0, 200).filter((c) => c && ["when", "range", "order", "note"].includes(c.k) && s(c.id) && s(c.f) && (c.k === "note" || c.k === "range" || s(c.a)) && (c.k !== "when" || ["filled", "blank", "is", "not"].includes(c.want) && names(c.b).length && names(c.av).length && (!["is", "not"].includes(c.want) || names(c.bv).length)))
      .map((c) => opt({ id: s(c.id, 80), k: c.k, f: s(c.f, 40), msg: s(c.msg) || "", on: bool(c.on), sev: ["Query", "Warning"].includes(c.sev) ? c.sev : undefined, a: s(c.a, 40), av: c.av ? names(c.av) : undefined, want: s(c.want, 10), b: c.b ? names(c.b) : undefined, bv: c.bv ? names(c.bv) : undefined, lo: num(c.lo), hi: num(c.hi), text: s(c.text) }));
    const out = { src: f.src, name: s(f.name, 200) || d.name, fields, over, custom };
    if (GRID[f.src]) out.tests = (Array.isArray(f.tests) ? f.tests : []).slice(0, 200).filter((t) => t && s(t.n)).map((t) => opt({ c: s(t.c, 20) || "", n: s(t.n, 200), u: s(t.u, 40) || "", num: !!t.num, lo: num(t.lo), hi: num(t.hi) }));
    return out; }).filter(Boolean);
  const seen = new Set();
  return { title: s(o.title, 300) || "", protocol: s(o.protocol, 100) || "", word: o.word === "subject" ? "subject" : "participant", forms: forms.filter((f) => !seen.has(f.src) && seen.add(f.src)) };
}

// ---------- Excel workbook ----------
const TYPE = { text: "Text", num: "Number", date: "Date (DD-MON-YYYY)", time: "Time (HH:MM)", list: "List" }, CORE = { H: "Highly recommended", R: "Recommended/conditional", O: "Optional", "-": "Not in CDASH" };
export function tables(data, study) {
  const forms = [["Form", "CDASH form", "Fields", "Edit checks on", "Tests"]], fields = [["Form", "Order", "Field", "Question", "Type", "Required", "Code list", "Terms", "Unknown day or month allowed", "One per test", "CDASH core", "SDTM target", "Completion instructions"]];
  const tests = [["Form", "Order", "Test code", "Test", "Unit", "Low limit", "High limit"]], lists = [["Code list", "Name", "Term", "Meaning", "NCI code", "Can be extended"]], chk = [["Check ID", "Form", "Field", "Rule", "Message to site", "Type", "Status", "Source"]], used = new Map();
  for (const form of study.forms) {
    const fs = fieldsOf(data, study, form), cs = checks(data, study, form), code = form.src.split("-")[0];
    forms.push([form.name, code, String(fs.length + 3), String(cs.filter((c) => c.on).length), String(form.tests?.length || 0)]);
    fs.forEach((f, i) => { const big = f.whole && f.all.length > 40;
      if (f.L && f.type === "list") { const u = used.get(f.L[0]) || [f, new Set(), false]; if (big) u[2] = true; else f.terms.forEach((t) => u[1].add(t)); used.set(f.L[0], u); }
      fields.push([form.name, String(i + 1), f.name, f.q, f.isTest ? "Printed on the form" : TYPE[f.type], f.req && !f.isTest ? "Yes" : "No", f.L?.[0] || "", f.isTest ? "See Tests" : big ? `All ${f.all.length} terms in ${f.L[0]}` : f.terms.join("; "), f.type === "date" ? (f.partial ? "Yes" : "No") : "", f.row ? "Yes" : "", CORE[f.core], f.sdtm.replace(/ /g, "; ") || "No direct target", f.help]); });
    (form.tests || []).forEach((t, i) => tests.push([form.name, String(i + 1), t.c, t.n, t.u, isNum(t.lo) ? String(t.lo) : "", isNum(t.hi) ? String(t.hi) : ""]));
    cs.forEach((c) => chk.push([c.id, form.name, c.f, rule(c), c.msg, c.sev, c.on ? "On" : "Off", c.mine ? "Added by you" : c.k === "note" ? "Suggested, across forms" : "Suggested"]));
  }
  for (const [n, [f, set, big]] of [...used].sort((a, b) => a[0] < b[0] ? -1 : 1)) { const m = new Map([...(f.W?.[3] || []), ...f.L[3]].map((t) => [t[0], t])); if (big) lists.push([n, f.L[1], `All ${f.L[3].length} terms`, "See CDISC controlled terminology", "", f.L[2] ? "Yes" : "No"]); for (const t of set) lists.push([n, f.L[1], t, m.get(t)?.[1] || "", m.get(t)?.[2] || "Added by you", f.L[2] ? "Yes" : "No"]); }
  const about = [["Item", "Value"], ["Study title", study.title], ["Protocol number", study.protocol], ["Based on", "CDASHIG 2.3; SDTM controlled terminology 2025-09-26 and CDASH controlled terminology"], ["Status", "Draft from a proof of concept. Not validated. Review before use."], ["Import", "This is a readable specification, not an import file for any EDC system."]];
  return { About: about, Forms: forms, Fields: fields, Tests: tests, "Code lists": lists, "Edit checks": chk };
}
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function xlsx(sheets) {
  const X = (s) => String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").slice(0, 32000).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), col = (i) => String.fromCharCode(65 + i), H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', ns = "http://schemas.openxmlformats.org/", names = Object.keys(sheets), files = {};
  files["[Content_Types].xml"] = `${H}<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`;
  files["_rels/.rels"] = `${H}<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${ns}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  files["xl/workbook.xml"] = `${H}<workbook xmlns="${ns}spreadsheetml/2006/main" xmlns:r="${ns}officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${X(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`;
  files["xl/_rels/workbook.xml.rels"] = `${H}<Relationships xmlns="${ns}package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${ns}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${names.length + 1}" Type="${ns}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  files["xl/styles.xml"] = `${H}<styleSheet xmlns="${ns}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF6DDE2"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="1" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  names.forEach((n, i) => { const rows = sheets[n], w = rows[0].map((_, c) => Math.min(60, Math.max(...rows.slice(0, 400).map((r) => String(r[c] ?? "").length), 6) + 2)), last = `${col(rows[0].length - 1)}${rows.length}`;
    files[`xl/worksheets/sheet${i + 1}.xml`] = `${H}<worksheet xmlns="${ns}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${w.map((x, c) => `<col min="${c + 1}" max="${c + 1}" width="${x}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.map((r, y) => `<row r="${y + 1}">${r.map((v, c) => v === "" || v == null ? "" : /^-?\d+(\.\d+)?$/.test(v) && y && ["Order", "Fields", "Edit checks on", "Tests", "Low limit", "High limit"].includes(rows[0][c]) ? `<c r="${col(c)}${y + 1}" s="0"><v>${v}</v></c>` : `<c r="${col(c)}${y + 1}" s="${y ? 0 : 1}" t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is></c>`).join("")}</row>`).join("")}</sheetData><autoFilter ref="A1:${last}"/></worksheet>`; });
  const enc = new TextEncoder(), parts = [], cd = []; let off = 0;
  for (const [name, text] of Object.entries(files)) { const nb = enc.encode(name), b = enc.encode(text); let crc = ~0; for (const x of b) crc = CRC[(crc ^ x) & 255] ^ (crc >>> 8); crc = ~crc >>> 0;
    const h = (sig, extra) => { const d = new DataView(new ArrayBuffer(extra ? 46 : 30)); let p = 0; const u4 = (x) => { d.setUint32(p, x, true); p += 4; }, u2 = (x) => { d.setUint16(p, x, true); p += 2; }; u4(sig); if (extra) u2(20); u2(20); u2(0x800); u2(0); u2(0); u2(0x5a21); u4(crc); u4(b.length); u4(b.length); u2(nb.length); u2(0); if (extra) { u2(0); u2(0); u2(0); u4(0); u4(off); } return new Uint8Array(d.buffer); };
    const local = h(0x04034b50); cd.push(h(0x02014b50, true), nb); parts.push(local, nb, b); off += local.length + nb.length + b.length; }
  const size = cd.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22)), n = Object.keys(files).length; e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  const all = [...parts, ...cd, new Uint8Array(e.buffer)], out = new Uint8Array(off + size + 22); let p = 0; for (const x of all) { out.set(x, p); p += x.length; } return out;
}
