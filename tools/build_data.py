#!/usr/bin/env python3
"""Erzeugt js/srd-data.js aus den JSON-Extraktionen der deutschen SRD 5.2.1.

Aufruf: python3 -I build_data.py <Ordner mit spells.json, items.json, feats.json, class-features.json>
Quelle der JSON-Dateien: github.com/ElodinderBarde/WorldQuill (backend/src/main/resources/srd), Inhalt CC-BY-4.0.
"""
import json, re, sys, pathlib, unicodedata

src = pathlib.Path(sys.argv[1])
# Weiche Trennzeichen und typografische Bindestriche aus dem PDF vereinheitlichen.
load = lambda n: json.loads(unicodedata.normalize("NFC", (src / f"{n}.json").read_text(encoding="utf-8"))
                            .replace("\u00ad", "").replace("\u2010", "-").replace("\u2011", "-"))["entries"]
CLASS = {"BARBARIAN": "barbar", "BARD": "barde", "CLERIC": "kleriker", "DRUID": "druide",
         "FIGHTER": "kaempfer", "MONK": "moench", "PALADIN": "paladin", "RANGER": "waldlaeufer",
         "ROGUE": "schurke", "SORCERER": "zauberer", "WARLOCK": "hexenmeister", "WIZARD": "magier"}

spells = [dict(name=s["nameDe"], stufe=s["level"], klassen=[CLASS[c] for c in s["classes"]],
               kopf=s["header"], zeit=s["castingTime"], reichweite=s["range"], komponenten=s["components"],
               dauer=s["duration"], konz=s["concentration"], ritual=s["ritual"], text=s["text"])
          for s in load("spells")]

items = []
for i in load("items"):
    it = dict(name=i["nameDe"], typ=i["itemType"], preis=i["priceCopper"], gewicht=i["weightKg"],
              kopf=i["header"], info=i["details"], text=i["text"], magisch=i["magic"])
    d = i["details"]
    if i["itemType"] == "Waffe" and not i["magic"]:
        dmg = re.search(r"Schaden: ([^;]+?) (Wucht|Stich|Hieb)", d)
        prop = re.search(r"Eigenschaften: (.*?); Beherrschung", d)
        mast = re.search(r"Beherrschung: (\w+)", d)
        it["waffe"] = dict(
            schaden=dmg.group(1) if dmg else "1W10", art=dmg.group(2) if dmg else "Stich",
            eigenschaften=prop.group(1) if prop else "", beherrschung=mast.group(1) if mast else "",
            kriegs="Kriegs" in i["header"], fern="Fernkampf" in i["header"])
    if i["itemType"] == "Rüstung" and not i["magic"]:
        ac = re.search(r"Rüstungsklasse \(RK\): (\+?)(\d+)([^;]*)", d)
        if ac:
            kat = "schild" if ac.group(1) else "leicht" if i["header"].startswith("Leichte") else \
                  "mittel" if i["header"].startswith("Mittel") else "schwer"
            st = re.search(r"Stä\. (\d+)", d)
            it["ruestung"] = dict(rk=int(ac.group(2)), kat=kat, staerke=int(st.group(1)) if st else 0,
                                  nachteil="Heimlichkeit: Nachteil" in d)
    items.append(it)

feats = [dict(name=f["nameDe"], kat=f["category"], kopf=f["header"], text=f["text"]) for f in load("feats")]
features = [dict(klasse=CLASS[f["className"]], unterklasse=bool(f["subclassDe"]), stufe=f["level"],
                 name=f["nameDe"], text=f["text"]) for f in load("class-features")]

out = pathlib.Path(__file__).resolve().parent.parent / "js" / "srd-data.js"
data = dict(zauber=spells, gegenstaende=items, talente=feats, merkmale=features)
out.write_text("// Generiert von tools/build_data.py – nicht von Hand bearbeiten.\n"
               "// Material aus dem SRD 5.2.1 (deutsch), CC-BY-4.0, siehe README.\n"
               "window.SRD = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n",
               encoding="utf-8")
print(out, out.stat().st_size, {k: len(v) for k, v in data.items()})
