#!/usr/bin/env python3
"""Baut aus einer Textfassung der Zauberbeschreibungen (zweispaltiges PDF) ein Inhaltspaket.

Aufruf: python3 -I phb_zauber.py <zauber.pdf> <ausgabe.json>
Die Ausgabe enthält urheberrechtlich geschützten Text: nicht ins Repository legen.
"""
import json, pathlib, re, sys, unicodedata, difflib
import pdfplumber

pdf_pfad, ziel = sys.argv[1], pathlib.Path(sys.argv[2])
KLASSEN = {"Barde": "barde", "Druide": "druide", "Hexenmeister": "hexenmeister", "Kleriker": "kleriker",
           "Magier": "magier", "Paladin": "paladin", "Waldläufer": "waldlaeufer", "Zauberer": "zauberer"}
META = {"Zeitaufwand": "zeit", "Reichweite": "reichweite", "Komponenten": "komponenten", "Wirkungsdauer": "dauer"}

def zeilen():
    with pdfplumber.open(pdf_pfad) as pdf:
        for nr, seite in enumerate(pdf.pages):
            mitte = seite.width / 2
            for spalte, (x0, x1) in enumerate(((0, mitte), (mitte, seite.width))):
                for z in seite.crop((x0, 0, x1, seite.height)).extract_text_lines(return_chars=True):
                    ch = z["chars"][0]
                    yield dict(text=unicodedata.normalize("NFC", z["text"]).strip(), font=ch["fontname"],
                               size=round(ch["size"], 1), top=z["top"], bottom=z["bottom"], x=z["x0"],
                               spalte=(nr, spalte))

alle = [z for z in zeilen() if not (z["text"].startswith(("Buchseite", "[Fortsetzung", "Abbildung:"))
        or (z["font"] == "Times-Italic" and z["size"] == 9.4))]

zauber, kaesten, akt, kasten, i = [], [], None, None, 0
def ist_name(k):
    """Überschrift eines Zaubers: fette Zeile(n), danach kursive Zeile mit Schule."""
    j = k
    while j < len(alle) and alle[j]["font"] == "Helvetica-Bold" and alle[j]["size"] >= 11.5:
        j += 1
    if j == k or j >= len(alle) or alle[j]["font"] != "Times-Italic":
        return None
    kopf = " ".join(a["text"] for a in alle[j:j + 2])
    return j if re.search(r"zauber|Zaubertrick", kopf) else None

while i < len(alle):
    z = alle[i]
    j = ist_name(i)
    if j:
        name = " ".join(a["text"] for a in alle[i:j]).replace("/ ", "/")
        kopf = []
        while not alle[j]["text"].startswith("Zeitaufwand"):
            kopf.append(alle[j]["text"]); j += 1
        akt = dict(name=name, kopf=" ".join(kopf), zeilen=[], meta={}, tabellen=[])
        zauber.append(akt)
        feld, kopfzeile = None, alle[j]
        while j < len(alle):
            t = alle[j]["text"]
            m = re.match(r"(Zeitaufwand|Reichweite|Komponenten|Wirkungsdauer):\s*(.*)", t)
            if m:
                feld, kopfzeile = META[m.group(1)], alle[j]; akt["meta"][feld] = m.group(2)
            elif feld and (feld != "dauer" or (alle[j]["spalte"] == kopfzeile["spalte"] and alle[j]["x"] > kopfzeile["x"] + 3)):
                akt["meta"][feld] += " " + t
            else:
                break
            j += 1
        i, kasten = j, None
        continue
    if akt is None:
        i += 1; continue
    if z["font"].startswith("Helvetica"):
        if z["font"] == "Helvetica-Bold" and z["size"] >= 11.5:       # Titel eines Wertekastens
            kasten = dict(titel=z["text"], zeilen=[z], bei=len(zauber) - 1)
            kaesten.append(kasten)
        elif kasten and kasten["zeilen"][-1]["spalte"] == z["spalte"]:
            kasten["zeilen"].append(z)
        else:
            akt["zeilen"].append(z)                                  # Tabelle im Zaubertext
    else:
        kasten = None
        akt["zeilen"].append(z)
    i += 1

def absaetze(zz):
    out, vor = [], None
    for z in zz:
        tab = z["font"].startswith("Helvetica")
        neu = (vor is None or "Bold" in z["font"] or tab or vor["font"].startswith("Helvetica")
               or (vor["spalte"] == z["spalte"] and z["top"] - vor["bottom"] > 0.3 * z["size"]))
        if neu:
            out.append(z["text"])
        elif out[-1].endswith("-") and z["text"][:1].islower() and not z["text"].startswith(("und ", "oder ")):
            out[-1] = out[-1][:-1] + z["text"]
        else:
            out[-1] += " " + z["text"]
        vor = z
    return "\n\n".join(out)

for s in zauber:
    s["text"] = absaetze(s.pop("zeilen"))
# Wertekästen dem Zauber zuordnen, der die Kreatur nennt (in der Nähe der Fundstelle).
for k in kaesten:
    stamm = k["titel"].split()[-1][:6].lower()
    nah = sorted(range(max(0, k["bei"] - 6), min(len(zauber), k["bei"] + 4)), key=lambda n: abs(n - k["bei"]))
    n = next((n for n in nah if stamm in zauber[n]["name"].lower()),
             next((n for n in nah if stamm in zauber[n]["text"].lower()), k["bei"]))
    zauber[n]["text"] += "\n\n**Wertekasten**\n\n" + absaetze(k["zeilen"])

fertig = []
for s in zauber:
    kopf, m = s["kopf"], s["meta"]
    grad = re.search(r"(\d)\. Grades", kopf)
    klassen = re.search(r"\((.*)\)", kopf)
    fertig.append(dict(name=s["name"], stufe=int(grad.group(1)) if grad else 0,
        klassen=[KLASSEN[x.strip()] for x in klassen.group(1).split(",") if x.strip() in KLASSEN] if klassen else [],
        kopf=kopf, zeit=m.get("zeit", ""), reichweite=m.get("reichweite", ""), komponenten=m.get("komponenten", ""),
        dauer=m.get("dauer", ""), konz=m.get("dauer", "").startswith("Konzentration"),
        ritual="Ritual" in m.get("zeit", ""), text=s["text"]))

# Umbenannte Zauber (z. B. Eigennamen, die in der SRD fehlen): SRD-Eintrag ersetzen statt doppeln.
srd_js = pathlib.Path(__file__).resolve().parent.parent / "js" / "srd-data.js"
srd = json.loads(srd_js.read_text(encoding="utf-8").split("window.SRD = ", 1)[1].rstrip().rstrip(";"))["zauber"]
namen = {f["name"] for f in fertig}
srd_namen = {s["name"] for s in srd}
frei = [f for f in fertig if f["name"] not in srd_namen]
ersetzt = []
for s in [s for s in srd if s["name"] not in namen]:
    kand = [f for f in frei if f["stufe"] == s["stufe"] and set(f["klassen"]) == set(s["klassen"])] or \
           [f for f in frei if f["stufe"] == s["stufe"]]
    def wert(f):
        return difflib.SequenceMatcher(None, f["text"][:500], s["text"][:500], autojunk=False).ratio() \
               + (0.3 if s["name"].split()[-1].lower() in f["name"].lower() else 0)
    best = max(kand, key=wert, default=None)
    if best and wert(best) > 0.35:
        best["ersetzt"] = s["name"]; frei.remove(best); ersetzt.append((s["name"], best["name"], round(wert(best), 2)))
    else:
        ersetzt.append((s["name"], None, round(wert(best), 2) if best else 0))

ziel.write_text(json.dumps(dict(name="Zauber aus dem Spielerhandbuch 2024", zauber=fertig), ensure_ascii=False, indent=1),
                encoding="utf-8")
print(len(fertig), "Zauber,", len(kaesten), "Wertekästen; nur im Buch:", len(frei))
print("Zuordnung SRD → Buch:", ersetzt)
print("ohne Klasse:", [f["name"] for f in fertig if not f["klassen"]])
print("unvollständig:", [f["name"] for f in fertig if not all((f["zeit"], f["reichweite"], f["komponenten"], f["dauer"], f["text"]))])
