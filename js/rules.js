// Reine Regelberechnungen: aus dem gespeicherten Charakter werden alle abgeleiteten Werte.
(function () {
  const C = window.CORE;
  const DB = {};

  // ---------- Datenbank (SRD + importierte Inhaltspakete) ----------
  function buildDB(pakete) {
    const byName = arr => new Map(arr.map(x => [x.name, x]));
    const sammle = key => pakete.flatMap(p => (p[key] || []).map(x => Object.assign({ quelle: p.name }, x)));
    const merge = (basis, extra) => [...byName([...basis, ...extra]).values()].sort((a, b) => a.name.localeCompare(b.name, 'de'));

    // Pakete dürfen SRD-Zauber unter anderem Namen ersetzen („ersetzt“).
    const eigene = sammle('zauber');
    DB.alias = new Map(eigene.filter(z => z.ersetzt).map(z => [z.ersetzt, z.name]));
    DB.zauber = merge(window.SRD.zauber.filter(z => !DB.alias.has(z.name)), eigene);
    // Pakete mit neuen Klassen bringen deren Zauberliste als Namen mit („zauberlisten“).
    for (const p of pakete) {
      for (const [id, namen] of Object.entries(p.zauberlisten || {})) {
        const set = new Set(namen.map(n => DB.alias.get(n) || n));
        DB.zauber = DB.zauber.map(z => set.has(z.name) && !z.klassen.includes(id) ? Object.assign({}, z, { klassen: [...z.klassen, id] }) : z);
      }
    }
    // Bücher gehen dem SRD vor; „ersetzt“ nennt den abweichenden SRD-Namen desselben Gegenstands.
    const sachen = sammle('gegenstaende'), ersetzt = new Map(sachen.filter(g => g.ersetzt).map(g => [g.ersetzt, g.name]));
    DB.gegenstaende = merge([...window.SRD.gegenstaende, ...C.ZUSATZGEGENSTAENDE.map(g => Object.assign({ kopf: '', info: '', text: '' }, g))].filter(g => !ersetzt.has(g.name)), sachen);
    DB.talente = merge(window.SRD.talente, sammle('talente'));
    DB.spezies = merge(C.SPEZIES, sammle('spezies'));
    DB.hintergruende = merge(C.HINTERGRUENDE, sammle('hintergruende').map(h => Object.assign({ id: 'paket-' + h.name, paket: [], gm: 0 }, h)));
    DB.klassen = merge(C.KLASSEN, sammle('klassen'));
    // Gleichnamige Unterklassen werden zusammengeführt; spätere Pakete gewinnen.
    const uk = new Map();
    [...C.KLASSEN.map(k => ({ klasse: k.id, name: k.unterklasse, merkmale: window.SRD.merkmale.filter(m => m.klasse === k.id && m.unterklasse), zauber: C.UNTERKLASSENZAUBER[k.unterklasse] })),
      ...sammle('unterklassen')].forEach(u => uk.set(u.klasse + '|' + u.name, Object.assign({}, uk.get(u.klasse + '|' + u.name), u)));
    DB.unterklassen = [...uk.values()];
    // Ausführlichere Klassenmerkmale aus Paketen ersetzen die SRD-Fassung.
    for (const p of pakete) {
      DB.klassen = DB.klassen.map(k => p.klassenmerkmale?.[k.id] ? Object.assign({}, k, { merkmale: p.klassenmerkmale[k.id] }) : k);
    }
    DB.nachschlagen = pakete.flatMap(p => p.nachschlagen || []);
    DB.monster = pakete.flatMap(p => p.monster || []);
    // Fundstellen in den Büchern („SHB S. 101“), Schlüssel je nach Art des Eintrags.
    DB.seiten = Object.assign({}, ...pakete.map(p => p.seiten || {}));
    // „alle“ als Kurzform für die Fertigkeitsliste in Paketen.
    DB.spezies = DB.spezies.map(s => s.skillWahl === 'alle' ? Object.assign({}, s, { skillWahl: Object.keys(C.FERTIGKEITEN) }) : s);
    DB.gegenstandMap = byName(DB.gegenstaende);
    ersetzt.forEach((neu, alt) => DB.gegenstandMap.set(alt, DB.gegenstandMap.get(neu)));
    DB.zauberMap = byName(DB.zauber);
    DB.alias.forEach((neu, alt) => DB.zauberMap.set(alt, DB.zauberMap.get(neu)));
    DB.talentMap = byName(DB.talente);
    vereinheitlichen();
  }

  const kanon = name => DB.alias.get(name) || name;
  const klasse = id => DB.klassen.find(k => k.id === id);
  const spezies = c => DB.spezies.find(s => s.id === c.spezies.id || s.name === c.spezies.id);
  const gesamtstufe = c => c.klassen.reduce((s, k) => s + Number(k.stufe), 0);
  const uebungsbonus = stufe => 2 + Math.floor((Math.max(stufe, 1) - 1) / 4);
  const mod = v => Math.floor((v - 10) / 2);
  const vz = n => (n >= 0 ? '+' : '−') + Math.abs(n);
  const uniq = a => [...new Set(a.filter(Boolean))];

  // Überall, wo ein Herkunftstalent möglich ist, sind auch Dunkle Gaben wählbar (mit SL absprechen).
  // Drachenmale gibt es auf Stufe 1 nur durch passende Hintergründe, daher fehlen sie hier.
  // Schreibweisen aus den Büchern, die auf dem Bogen anders heißen.
  const vereinheitlichen = () => DB.unterklassen.forEach(u => { if (u.auswahl?.skills) u.auswahl.optionen.forEach(o => { if (o.name === 'Darbietung') o.name = 'Auftreten'; }); });
  const herkunftstalente = () => DB.talente.filter(t => t.kat === 'ORIGIN' || t.kat === 'DARK');
  const talentOptionen = h => (h.talentOptionen || []).flatMap(n => n === '@DARK' ? DB.talente.filter(t => t.kat === 'DARK').map(t => t.name) : n);
  const wiederholbar = name => /Kann wiederholt werden/i.test(DB.talentMap.get(name)?.text || '');
  // Talente, die schon aus anderen Quellen stammen und nicht noch einmal gewählt werden dürfen.
  const vergebeneTalente = (c, ohne) => talentListe(c).filter(t => t.key !== ohne && !wiederholbar(t.name)).map(t => t.name);
  // Talente, die trotzdem doppelt vorkommen (z. B. nach einem Wechsel des Hintergrunds).
  const doppelteTalente = c => { const l = talentListe(c).map(t => t.name).filter(n => !wiederholbar(n)); return uniq(l.filter((n, i) => l.indexOf(n) !== i)); };
  // Talente mit ihrer Definition und den dazu gespeicherten Wahlen.
  const talentDetails = c => talentListe(c).map(t => ({ t, def: DB.talentMap.get(t.name) || {}, w: c.talentWahl[t.key] || {} }));

  function hintergrund(c) {
    const h = c.hintergrund;
    if (h.id === 'eigen') {
      return { id: 'eigen', name: h.name || 'Eigener Hintergrund', attribute: h.attribute, talent: h.talent, talentListe: null, skills: h.skills, werkzeug: h.werkzeug };
    }
    const basis = DB.hintergruende.find(x => x.id === h.id);
    if (!basis) return null;
    const erlaubt = talentOptionen(basis);
    return Object.assign({}, basis, { werkzeug: basis.werkzeug || h.werkzeug, talent: erlaubt.includes(h.talentOption) ? h.talentOption : basis.talent });
  }

  // ---------- Attributsverbesserungen und Talente ----------
  const ASI_STUFEN = k => [4, 8, 12, 16, ...(klasse(k.id).asiExtra || []), 19].filter(s => s <= k.stufe).sort((a, b) => a - b);

  // Alle Talente des Charakters mit Herkunft. „key“ speichert die Unterauswahl in c.talentWahl.
  function talentListe(c) {
    const out = [];
    const add = (key, name, quelle, extra) => name && out.push(Object.assign({ key, name, quelle }, extra));
    const hg = hintergrund(c);
    if (hg) add('hg', hg.talent, 'Hintergrund', { liste: hg.talentListe });
    const sp = spezies(c);
    if (sp?.talentWahl) add('spezies', c.spezies.talent, sp.name);
    c.klassen.forEach(k => {
      const w = k.wahlen;
      ASI_STUFEN(k).forEach(s => add(`asi-${k.id}-${s}`, w.asi?.[s], `${klasse(k.id).name} ${s}`));
      stilPlaetze(k).forEach(p => {
        const n = w.kampfstil?.[p];
        if (n && n !== 'zauberkrieger') add(`stil-${k.id}-${p}`, n, klasse(k.id).name);
      });
      if (k.id === 'hexenmeister') {
        (w.anrufungen || []).forEach((n, i) => {
          if (n.startsWith('Lektionen der Ältesten')) add(`inv-${i}`, w.invTalent?.[i], 'Lektionen der Ältesten');
        });
      }
    });
    return out;
  }

  function stilPlaetze(k) {
    const def = klasse(k.id);
    const out = [];
    if (def.kampfstil && k.stufe >= def.kampfstil) out.push(0);
    if (k.id === 'kaempfer' && k.stufe >= 7 && k.unterklasse === 'Champion') out.push(1);
    return out;
  }

  // Der Hintergrundbonus darf auf die drei Attribute des Hintergrunds; bei eigenem Hintergrund oder freier Verteilung auf alle.
  function boostErlaubt(c, attr) {
    const hg = hintergrund(c);
    return !!hg && (c.boost.frei || hg.id === 'eigen' || (hg.attribute || []).includes(attr));
  }

  // Zur Wahl stehende Attribute eines Talents mit „+1“.
  function asiAttribute(c, def) {
    const a = def.asi.attrs;
    if (a === 'alle') return C.ATTR.map(x => x.id);
    if (a !== 'mal') return a;
    // „Das Attribut, das dein Drachenmal zum Zauberwirken nutzt.“
    const mal = talentListe(c).map(t => ({ def: DB.talentMap.get(t.name), w: c.talentWahl[t.key] || {} })).find(x => x.def?.kat === 'MARK');
    const id = mal?.def.attrFest || mal?.w.attr;
    return id ? [id] : ['int', 'wis', 'cha'];
  }
  const asiZiel = (c, def, w) => { const a = asiAttribute(c, def); return a.length === 1 ? a[0] : w.a1; };
  const unterklasseVon = k => k.stufe >= 3 ? DB.unterklassen.find(u => u.klasse === k.id && u.name === k.unterklasse) : null;
  // Gewählte Option einer Unterklassen-Wahl (z. B. Rüstungsmodell).
  const modellVon = k => { const u = unterklasseVon(k); return u?.wahl?.optionen.find(o => o.name === k.wahlen[u.wahl.key]); };
  const wahlAnzahl = (k, a) => typeof a.anzahl === 'string' ? klasse(k.id).werte[a.anzahl][k.stufe - 1]
    : Object.entries(a.anzahl).filter(([s]) => k.stufe >= +s).reduce((n, [, v]) => v, 0);
  // Zauberwirken kommt von der Klasse oder (Mystischer Ritter, Arkaner Betrüger) von der Unterklasse.
  const zauberDef = k => klasse(k.id).zauber || unterklasseVon(k)?.zaubern;
  const DRITTEL_PLAETZE = ['', '', '2', '3', '3', '3', '4 2', '4 2', '4 2', '4 3', '4 3', '4 3', '4 3 2', '4 3 2', '4 3 2', '4 3 3', '4 3 3', '4 3 3', '4 3 3 1', '4 3 3 1'].map(x => x ? x.split(' ').map(Number) : []);
  const plaetzeTabelle = (z, stufe) => (z.art === 'voll' ? C.PLAETZE_VOLL : z.art === 'halb' ? C.PLAETZE_HALB : DRITTEL_PLAETZE)[stufe - 1];

  function attribute(c) {
    const res = {};
    const hg = hintergrund(c);
    for (const a of C.ATTR) {
      let basis = c.werte.zuweisung[a.id];
      basis = basis === '' || basis == null ? 10 : Number(basis);
      const bonus = boostErlaubt(c, a.id) ? Number(c.boost.werte[a.id]) || 0 : 0;
      res[a.id] = Math.min(20, basis + bonus);
    }
    for (const t of talentListe(c)) {
      const w = c.talentWahl[t.key] || {};
      const def = DB.talentMap.get(t.name);
      const max = def?.kat === 'EPIC_BOON' ? 30 : 20;
      const inc = (id, n) => { if (res[id] != null) res[id] = Math.max(res[id], Math.min(max, res[id] + n)); };
      if (t.name === 'Attributswerterhöhung') { inc(w.a1, 1); inc(w.a2, 1); }
      else if (t.name === 'Ringer' || def?.kat === 'EPIC_BOON') inc(w.a1, 1);
      else if (def?.asi) inc(asiZiel(c, def, w), 1);
    }
    for (const k of c.klassen) {
      if (k.stufe >= 20 && k.id === 'barbar') ['str', 'con'].forEach(a => res[a] = Math.min(25, res[a] + 4));
      if (k.stufe >= 20 && k.id === 'moench') ['dex', 'wis'].forEach(a => res[a] = Math.min(25, res[a] + 4));
    }
    return res;
  }

  // ---------- Übungen ----------
  // Feste (nicht wählbare) Fertigkeiten und alle Wahlen, jeweils mit Quelle.
  function fertigkeitsquellen(c) {
    const q = [];
    const add = (arr, quelle) => (arr || []).forEach(s => s && q.push({ s, quelle }));
    const hg = hintergrund(c);
    if (hg) add(hg.skills, 'hg');
    const sp = spezies(c);
    if (sp?.skillWahl) add([c.spezies.skill, sp.skillN > 1 ? c.spezies.skill2 : ''].filter(s => s in C.FERTIGKEITEN), 'spezies');
    c.klassen.forEach((k, i) => {
      add(k.wahlen.skills, 'k' + i);
      if (k.id === 'barde' && k.stufe >= 3 && k.unterklasse === 'Schule des Wissens') add(k.wahlen.wissen, 'wissen' + i);
      if (k.id === 'barbar' && k.stufe >= 3) add([k.wahlen.urwissen], 'urwissen' + i);
      const a = unterklasseVon(k)?.auswahl;
      if (a?.skills) add(k.wahlen[a.key], 'uk' + i);
    });
    talentListe(c).filter(t => t.name === 'Begabt').forEach(t => add((c.talentWahl[t.key]?.uebungen || []).filter(x => x in C.FERTIGKEITEN), t.key));
    talentDetails(c).forEach(({ t, def, w }) => {
      add(def.skillsFest, t.key);
      if (def.skillWahl) add((w.uebungen || []).slice(0, def.skillWahl.n), t.key);
    });
    return q;
  }
  const geuebteFertigkeiten = c => uniq(fertigkeitsquellen(c).map(x => x.s));

  // ---------- Doppelungen ----------
  // Alles, was der Charakter bekommt: { art, name, pfad (Wahlfeld, sonst null), quelle }.
  function gaben(c) {
    const out = [];
    const add = (art, namen, pfad, quelle) => [].concat(namen || []).forEach(n => n && out.push({ art, name: art === 'zauber' ? kanon(n) : n, pfad, quelle }));
    const fertigOderWerkzeug = (namen, pfad, quelle) => [].concat(namen || []).forEach(n => n && add(n in C.FERTIGKEITEN ? 'skill' : 'werkzeug', n, pfad, quelle));
    const hg = hintergrund(c), sp = spezies(c);
    if (hg) {
      const eigen = hg.id === 'eigen', wahl = DB.hintergruende.find(x => x.id === c.hintergrund.id)?.werkzeugGruppe;
      add('skill', hg.skills, eigen ? 'hintergrund.skills' : null, 'Hintergrund');
      add('werkzeug', hg.werkzeug, eigen || wahl ? 'hintergrund.werkzeug' : null, 'Hintergrund');
    }
    add('sprache', 'Gemeinsprache', null, 'Grundsprache');
    add('sprache', c.sprachen, 'sprachen', 'Sprachen');
    if (sp) {
      if (sp.skillWahl) {
        fertigOderWerkzeug(c.spezies.skill, 'spezies.skill', sp.name);
        if (sp.skillN > 1) fertigOderWerkzeug(c.spezies.skill2, 'spezies.skill2', sp.name);
      }
      if (sp.werkzeugWahl) add('werkzeug', c.spezies.werkzeug, 'spezies.werkzeug', sp.name);
      if (sp.trickWahl) add('zauber', c.spezies.trick || sp.trickStandard, 'spezies.trick', sp.name);
      const opt = sp.optionen?.find(o => o.name === c.spezies.option), st = gesamtstufe(c);
      [sp.zauber, opt?.zauber].forEach(tab => Object.entries(tab || {}).forEach(([s, l]) => { if (st >= Number(s)) add('zauber', l, null, sp.name); }));
    }
    c.klassen.forEach((k, i) => {
      const def = klasse(k.id), p = i === 0 ? def : def.multi, w = k.wahlen, base = `klassen.${i}.wahlen.`, n = def.name;
      const uk = unterklasseVon(k);
      const feld = (art, key, quelle = n) => add(art, w[key], base + key, quelle);
      feld('skill', 'skills');
      if (k.id === 'barde' && k.stufe >= 3 && k.unterklasse === 'Schule des Wissens') feld('skill', 'wissen');
      if (k.id === 'barbar' && k.stufe >= 3) feld('skill', 'urwissen');
      if (uk?.auswahl?.skills) feld('skill', uk.auswahl.key, uk.name);
      add('werkzeug', p.werkzeug, null, n);
      add('werkzeug', uk?.werkzeug, null, uk?.name);
      if (p.werkzeugWahl) feld('werkzeug', 'werkzeuge');
      if (k.id === 'druide') add('sprache', 'Druidisch', null, n);
      if (k.id === 'schurke') { add('sprache', 'Diebessprache', null, n); feld('sprache', 'sprache'); }
      if (k.id === 'waldlaeufer' && k.stufe >= 2) feld('sprache', 'sprachen');
      if (expertisePlaetze(k)) feld('expertise', 'expertise');
      if (def.meisterschaft) feld('meisterschaft', 'meisterschaft');
      ['tricks', 'zauber', 'kriegerTricks', 'entdeckungen', 'buchTricks', 'buchRituale'].forEach(key => {
        if (key === 'kriegerTricks' && !stilPlaetze(k).some(pl => w.kampfstil?.[pl] === 'zauberkrieger')) return;
        if (key === 'entdeckungen' && !(k.id === 'barde' && k.stufe >= 6 && k.unterklasse === 'Schule des Wissens')) return;
        if (/^buch/.test(key) && !w.anrufungen?.includes('Pakt des Buches')) return;
        if (zauberDef(k) || /Tricks$|entdeckungen|buch/.test(key)) feld('zauber', key);
      });
      add('zauber', Object.values(w.arkanum || {}), base + 'arkanum', n);
      add('zauber', immerVorbereitet(k), null, n);
    });
    talentDetails(c).forEach(({ t, def, w }) => {
      const base = `talentWahl.${t.key}.`, stufe = gesamtstufe(c);
      add('skill', def.skillsFest, null, t.name);
      add('werkzeug', def.werkzeugFest, null, t.name);
      if (t.name === 'Begabt') fertigOderWerkzeug(w.uebungen, base + 'uebungen', t.name);
      else if (def.skillWahl) fertigOderWerkzeug((w.uebungen || []).slice(0, def.skillWahl.n), base + 'uebungen', t.name);
      if (def.werkzeugWahl) add('werkzeug', w.werkzeuge, base + 'werkzeuge', t.name);
      if (def.sprachWahl) add('sprache', w.sprache, base + 'sprache', t.name);
      if (def.expertiseWahl) add('expertise', w.expertise, base + 'expertise', t.name);
      if (t.name === 'Eingeweihter der Magie') { add('zauber', w.tricks, base + 'tricks', t.name); add('zauber', w.zauber, base + 'zauber', t.name); }
      add('zauber', def.zauber, null, t.name);
      if (stufe >= 3) add('zauber', def.zauberAb?.['3'], null, t.name);
      if (def.zauberAuswahl) add('zauber', w.auswahl, base + 'auswahl', t.name);
      if (def.zauberWahl) { add('zauber', w.trick, base + 'trick', t.name); add('zauber', w.zauber, base + 'zauber', t.name); }
      if (def.zauberFrei) add('zauber', w.zauber, base + 'zauber', t.name);
    });
    return out;
  }

  // Welche Arten von Gaben ein Wahlfeld vergibt.
  function artenVon(c, pfad) {
    const uk = pfad.match(/^klassen\.(\d+)\.wahlen\.(\w+)$/);
    if (uk && unterklasseVon(c.klassen[+uk[1]] || {})?.auswahl?.key === uk[2]) return unterklasseVon(c.klassen[+uk[1]]).auswahl.skills ? ['skill'] : [];
    if (/^spezies\.skill2?$|^talentWahl\..+\.uebungen$/.test(pfad)) return ['skill', 'werkzeug'];
    if (/\.(skills|wissen|urwissen)$/.test(pfad)) return ['skill'];
    if (/\.werkzeuge$|^(spezies|hintergrund)\.werkzeug$/.test(pfad)) return ['werkzeug'];
    if (/^sprachen$|\.sprachen$|\.sprache$/.test(pfad)) return ['sprache'];
    if (/\.expertise$/.test(pfad)) return ['expertise'];
    if (/\.meisterschaft$/.test(pfad)) return ['meisterschaft'];
    if (/\.(tricks|zauber|kriegerTricks|entdeckungen|buchTricks|buchRituale|trick|auswahl)$|\.arkanum\./.test(pfad)) return ['zauber'];
    return [];
  }

  // Was in diesem Wahlfeld nicht mehr zur Wahl steht, weil es der Charakter schon anderswoher hat.
  function belegt(c, pfad) {
    const arten = artenVon(c, pfad), eigen = pfad.replace(/\.arkanum\..*/, '.arkanum');
    return new Set(gaben(c).filter(g => arten.includes(g.art) && g.pfad !== eigen).map(g => g.name));
  }

  // Doppelt vorhandene Einträge, bei denen mindestens eine Seite wählbar ist (z. B. nach einem Hintergrundwechsel).
  function doppelte(c) {
    const m = new Map();
    for (const g of gaben(c)) { const k = g.art + '|' + g.name; if (!m.has(k)) m.set(k, []); m.get(k).push(g); }
    return [...m.values()].filter(l => new Set(l.map(g => g.pfad || g.quelle)).size > 1 && l.some(g => g.pfad))
      .map(l => ({ art: l[0].art, name: l[0].name, pfade: l.map(g => g.pfad).filter(Boolean), quellen: uniq(l.map(g => g.quelle)) }));
  }

  // ---------- Stufe gesenkt ----------
  // Wahlen, die zur Stufe nicht mehr passen, werden beiseitegelegt (k.ruhend) und kommen beim Aufsteigen zurück.
  // Unbekannte Namen bleiben unangetastet (z. B. solange ein Paket fehlt).
  function bereinigen(c) {
    let geaendert = false;
    c.klassen.forEach(k => {
      const def = klasse(k.id);
      if (!def) return;
      const w = k.wahlen, ruhend = k.ruhend || {}, steigt = k.stufe > (k.geprueft ?? k.stufe);
      const z = zauberDef(k) ? zauberInfo(c, k) : null, uk = unterklasseVon(k);
      const passt = (key, max, erlaubt = () => true) => {
        const ist = w[key] || [], zurueck = steigt ? (ruhend[key] || []).filter(x => !ist.includes(x)) : [];
        const neu = [], weg = [];
        [...ist, ...zurueck].forEach(x => (neu.length < max && erlaubt(x, neu) ? neu : weg).push(x));
        const rest = uniq([...weg, ...(steigt ? [] : ruhend[key] || [])]).filter(x => !neu.includes(x));
        if (neu.join('|') !== ist.join('|')) { w[key] = neu; geaendert = true; }
        if (rest.join('|') !== (ruhend[key] || []).join('|')) { if (rest.length) ruhend[key] = rest; else delete ruhend[key]; geaendert = true; }
      };
      const grad = n => { const s = DB.zauberMap.get(kanon(n)); return !s || (!!z && s.stufe <= z.maxGrad); };
      // Unterklassenwirker ohne gewählte bzw. geladene Unterklasse nicht anfassen.
      if (z || (!def.zauber && k.stufe < 3)) {
        passt('tricks', z ? z.tricks : 0);
        passt('buch', z?.buch || 0, grad);
        passt('zauber', z ? z.vorbereitet : 0, grad);
      }
      const krieger = stilPlaetze(k).some(p => w.kampfstil?.[p] === 'zauberkrieger');
      passt('kriegerTricks', krieger ? 2 : 0);
      if (expertisePlaetze(k) || ['barde', 'schurke', 'waldlaeufer', 'magier'].includes(k.id)) passt('expertise', expertisePlaetze(k));
      if (def.meisterschaft) passt('meisterschaft', def.meisterschaft[k.stufe - 1]);
      if (k.id === 'barde') { passt('wissen', k.stufe >= 3 ? 3 : 0); passt('entdeckungen', k.stufe >= 6 ? 2 : 0, grad); }
      if (k.id === 'waldlaeufer') passt('sprachen', k.stufe >= 2 ? 2 : 0);
      if (k.id === 'zauberer') passt('metamagie', k.stufe >= 17 ? 6 : k.stufe >= 10 ? 4 : k.stufe >= 2 ? 2 : 0);
      if (k.id === 'hexenmeister') {
        passt('anrufungen', def.werte['Schauerliche Anrufungen'][k.stufe - 1], (n, schon) => {
          const a = C.ANRUFUNGEN.find(x => x.name === n);
          return !a || (k.stufe >= a.ab && (!a.braucht || schon.includes(a.braucht) || (w.anrufungen || []).includes(a.braucht)));
        });
        Object.keys(w.arkanum || {}).forEach(g => { if (w.arkanum[g] && k.stufe < 11 + 2 * (g - 6)) { (ruhend.arkanum ||= {})[g] = w.arkanum[g]; delete w.arkanum[g]; geaendert = true; } });
        Object.keys(ruhend.arkanum || {}).forEach(g => { if (steigt && k.stufe >= 11 + 2 * (g - 6)) { (w.arkanum ||= {})[g] ||= ruhend.arkanum[g]; delete ruhend.arkanum[g]; geaendert = true; } });
      }
      (def.auswahlen || []).forEach(a => passt(a.key, wahlAnzahl(k, a), x => a.gruppen.some(g => k.stufe >= g.ab && g.werte.includes(x))));
      if (uk?.auswahl) passt(uk.auswahl.key, wahlAnzahl(k, uk.auswahl));
      if (ruhend.arkanum && !Object.keys(ruhend.arkanum).length) delete ruhend.arkanum;
      if (Object.keys(ruhend).length) k.ruhend = ruhend; else delete k.ruhend;
      if (k.geprueft !== k.stufe) { k.geprueft = k.stufe; geaendert = true; }
    });
    return geaendert;
  }

  function expertisePlaetze(k) {
    const s = k.stufe;
    if (k.id === 'barde') return (s >= 2 ? 2 : 0) + (s >= 9 ? 2 : 0);
    if (k.id === 'schurke') return 2 + (s >= 6 ? 2 : 0);
    if (k.id === 'waldlaeufer') return (s >= 2 ? 1 : 0) + (s >= 9 ? 2 : 0);
    if (k.id === 'magier') return s >= 2 ? 1 : 0;
    return 0;
  }

  function werkzeuge(c) {
    const out = [];
    const hg = hintergrund(c);
    if (hg?.werkzeug) out.push(hg.werkzeug);
    c.klassen.forEach((k, i) => {
      const def = klasse(k.id);
      const p = i === 0 ? def : def.multi;
      out.push(...(p.werkzeug || []));
      if (p.werkzeugWahl) out.push(...(k.wahlen.werkzeuge || []));
    });
    talentListe(c).filter(t => t.name === 'Begabt').forEach(t => out.push(...(c.talentWahl[t.key]?.uebungen || []).filter(x => !(x in C.FERTIGKEITEN))));
    c.klassen.forEach(k => out.push(...[].concat(unterklasseVon(k)?.werkzeug || [])));
    talentDetails(c).forEach(({ def, w }) => out.push(...(def.werkzeugFest || []), ...(def.werkzeugWahl ? w.werkzeuge || [] : [])));
    const sp = spezies(c);
    if (sp?.skillWahl && !(c.spezies.skill in C.FERTIGKEITEN)) out.push(c.spezies.skill);
    if (sp?.werkzeugWahl) out.push(c.spezies.werkzeug);
    return uniq(out);
  }

  function ruestungsuebungen(c) {
    const r = [], w = [];
    c.klassen.forEach((k, i) => {
      const def = klasse(k.id), p = i === 0 ? def : def.multi;
      r.push(...p.ruestung); w.push(...p.waffen);
      r.push(...(unterklasseVon(k)?.ruestung || [])); w.push(...(unterklasseVon(k)?.waffen || []));
      if (k.id === 'kleriker' && k.wahlen.ordnung === 'Beschützer') { r.push('schwer'); w.push('kriegs'); }
      if (k.id === 'druide' && k.wahlen.ordnung === 'Wächter') { r.push('mittel'); w.push('kriegs'); }
    });
    talentDetails(c).forEach(({ def }) => { r.push(...(def.ruestung || [])); w.push(...(def.waffen || [])); });
    return { ruestung: uniq(r), waffen: uniq(w) };
  }

  function sprachen(c) {
    const out = ['Gemeinsprache', ...c.sprachen];
    c.klassen.forEach(k => {
      if (k.id === 'druide') out.push('Druidisch');
      if (k.id === 'schurke') out.push('Diebessprache', k.wahlen.sprache);
      if (k.id === 'waldlaeufer' && k.stufe >= 2) out.push(...(k.wahlen.sprachen || []));
    });
    talentDetails(c).forEach(({ def, w }) => { if (def.sprachWahl) out.push(w.sprache); });
    return uniq(out);
  }

  // ---------- Geld und Inventar (Beträge in Kupfermünzen) ----------
  const preis = name => DB.gegenstandMap.get(name)?.preis || 0;

  function paketAufloesen(c, eintraege, werkzeug) {
    return (eintraege || []).map(([name, menge, notiz]) => {
      let n = name;
      if (n === '$instrument') n = c.klassen[0].wahlen.werkzeuge?.[0];
      if (n === '$werkzeug') n = c.klassen[0].wahlen.werkzeuge?.[0];
      if (n === '$hgwerkzeug') n = werkzeug;
      return n && { name: n, menge, notiz };
    }).filter(Boolean);
  }

  // Munition und Ähnliches gibt es nur gebündelt: Ein Kauf sind so viele Stück.
  const BUENDEL = { 'Pfeile': 20, 'Bolzen': 20, 'Pfeile (Blasrohr)': 50, 'Munition (Schleuder)': 20, 'Munition (Feuerwaffe)': 10, 'Stachel, Eisen': 10 };
  const bezeichnung = (name, menge = 1) => {
    const n = menge * (BUENDEL[name] || 1);
    if (n <= 1) return name;
    return /^(Pfeile|Bolzen)/.test(name) ? `${n} ${name}` : `${n} × ${name}`;
  };

  function startStufenGeld(c) {
    const s = gesamtstufe(c), w = Number(c.stufenGeld.w10) || 0;
    if (s >= 17) return { fix: 20000, faktor: 250, w, gm: 20000 + w * 250 };
    if (s >= 11) return { fix: 5000, faktor: 250, w, gm: 5000 + w * 250 };
    if (s >= 5) return { fix: 500, faktor: 25, w, gm: 500 + w * 25 };
    return null;
  }

  function inventar(c) {
    const items = [];
    let muenzen = 0;
    const pakete = [];
    // Gegenstände aus Startpaketen lassen sich entfernen; ihr Preis wird dann gutgeschrieben.
    const ausPaket = (liste, quelle) => liste.forEach(i => {
      const key = `${quelle}|${i.name}`;
      const weg = Math.min(i.menge, c.entfernt[key] || 0);
      const stueck = preis(i.name) || (i.name === 'Heiliges Symbol' ? 500 : 0);
      muenzen += weg * stueck;
      pakete.push({ key, quelle: quelle.split('|')[0], name: i.name, notiz: i.notiz, menge: i.menge, weg, stueck });
      if (i.menge > weg) items.push(Object.assign({}, i, { menge: i.menge - weg }));
    });
    const erste = c.klassen[0];
    if (erste) {
      const nr = klasse(erste.id).ausruestung[c.ausruestung.klasse] ? c.ausruestung.klasse : 0;
      const opt = klasse(erste.id).ausruestung[nr];
      ausPaket(paketAufloesen(c, opt.items), `klasse|${erste.id}|${nr}`);
      muenzen += opt.gm * 100;
    }
    const hg = hintergrund(c);
    let budget = null;
    if (hg) {
      if (c.ausruestung.hintergrund === 'gold') muenzen += 5000;
      else if (hg.id === 'eigen') {
        const paket = c.hintergrund.paket;
        const kosten = paket.reduce((s, p) => s + preis(p.name) * p.menge, 0);
        budget = { kosten, rest: 5000 - kosten };
        items.push(...paket.map(p => ({ name: p.name, menge: p.menge })));
        muenzen += Math.max(0, 5000 - kosten);
      } else {
        ausPaket(paketAufloesen(c, hg.paket, hg.werkzeug), `hg|${hg.id}`);
        muenzen += (hg.gm || 0) * 100;
      }
    }
    const hoch = c.stufenGeld.aktiv ? startStufenGeld(c) : null;
    if (hoch) muenzen += hoch.gm * 100;
    for (const p of c.kauf) {
      items.push({ name: p.name, menge: p.menge });
      if (!p.geschenkt) muenzen -= (p.km ?? preis(p.name)) * p.menge;
    }
    const zusammen = new Map();
    for (const i of items) {
      const key = i.name + '|' + (i.notiz || '');
      if (zusammen.has(key)) zusammen.get(key).menge += i.menge;
      else zusammen.set(key, Object.assign({}, i));
    }
    return { items: [...zusammen.values()], muenzen, budget, pakete };
  }

  const geld = km => {
    const neg = km < 0 ? '−' : ''; km = Math.abs(km);
    const gm = Math.floor(km / 100), sm = Math.floor((km % 100) / 10), k = km % 10;
    return neg + ([gm ? gm.toLocaleString('de-DE') + ' GM' : '', sm ? sm + ' SM' : '', k ? k + ' KM' : ''].filter(Boolean).join(' ') || '0 GM');
  };

  // ---------- Trefferpunkte ----------
  function trefferpunkte(c, att) {
    const km = mod(att.con);
    let tp = 0, nr = 0;
    const zeilen = [];
    c.klassen.forEach(k => {
      const tw = klasse(k.id).tw;
      for (let s = 1; s <= k.stufe; s++) {
        nr++;
        const wurf = Number(c.tp.wuerfe[`${k.id}-${s}`]) || 0;
        const basis = nr === 1 ? tw : c.tp.modus === 'wurf' && wurf ? wurf : tw / 2 + 1;
        const zuwachs = Math.max(1, basis + km);
        tp += zuwachs;
        zeilen.push({ key: `${k.id}-${s}`, nr, tw, klasse: klasse(k.id).name, stufe: s, wurf });
      }
    });
    const sp = spezies(c);
    if (sp?.tpProStufe) tp += sp.tpProStufe * nr;
    talentDetails(c).forEach(({ def }) => { tp += (def.tpProStufe || 0) * nr + (def.tp || 0); });
    const zau = c.klassen.find(k => k.id === 'zauberer' && k.stufe >= 3 && k.unterklasse === 'Drakonische Zauberei');
    if (zau) tp += Number(zau.stufe);
    return { tp, zeilen };
  }

  // ---------- Zauber ----------
  function maxGrad(k) {
    const z = zauberDef(k);
    if (!z) return 0;
    if (z.art === 'pakt') return C.PAKT.grad[k.stufe - 1];
    return plaetzeTabelle(z, k.stufe).length;
  }
  // „extra“: Zaubernamen, die ein Talent der Klassenliste hinzufügt.
  const zauberliste = (klassen, min, max, extra = []) => DB.zauber.filter(z => z.stufe >= min && z.stufe <= max && (z.klassen.some(k => klassen.includes(k)) || extra.includes(z.name)));
  const alleListen = () => DB.klassen.filter(k => k.zauber).map(k => k.id);

  function zauberInfo(c, k) {
    const z = zauberDef(k);
    if (!z) return null;
    let tricks = z.tricks[k.stufe - 1];
    if (k.id === 'kleriker' && k.wahlen.ordnung === 'Thaumaturg') tricks++;
    if (k.id === 'druide' && k.wahlen.ordnung === 'Magier') tricks++;
    const trickListe = z.liste || k.id;
    let listen = [trickListe];
    if (k.id === 'barde' && k.stufe >= 10) listen = ['barde', 'kleriker', 'druide', 'magier'];
    const extra = talentDetails(c).flatMap(({ def }) => (def.zusatzliste || []).map(kanon));
    return { extra, attr: z.attr, trickListe, tricks, vorbereitet: z.vorbereitet[k.stufe - 1], maxGrad: maxGrad(k), listen, buch: z.buch ? 6 + 2 * (k.stufe - 1) : 0, arkanum: k.id === 'hexenmeister' ? [6, 7, 8, 9].filter((g, i) => k.stufe >= 11 + 2 * i) : [] };
  }

  function immerVorbereitet(k) {
    const out = [];
    const add = tab => Object.entries(tab || {}).forEach(([s, l]) => { if (k.stufe >= Number(s)) out.push(...l); });
    add(C.KLASSENZAUBER[k.id] || klasse(k.id).zauberImmer);
    add(C.MERKMALZAUBER[k.id]);
    if (k.stufe >= 3) {
      add(DB.unterklassen.find(u => u.klasse === k.id && u.name === k.unterklasse)?.zauber);
      add(C.MERKMALZAUBER[k.unterklasse]);
      if (k.id === 'druide' && k.unterklasse === 'Zirkel des Landes') add(C.LAENDER[k.wahlen.land]);
    }
    return uniq(out.map(kanon));
  }

  // Zauber, die nur über ein Merkmal gewirkt werden: nicht vorbereitet, aber auf dem Bogen vermerkt.
  function merkmalZauber(k) {
    const out = [];
    const add = tab => Object.entries(tab || {}).forEach(([s, l]) => { if (k.stufe >= Number(s)) out.push(...l); });
    add(C.WIRKZAUBER[k.id]);
    if (k.stufe >= 3) add(C.WIRKZAUBER[k.unterklasse]);
    if (k.id === 'hexenmeister') (k.wahlen.anrufungen || []).forEach(n => { if (C.ANRUFUNGSZAUBER[n]) out.push(C.ANRUFUNGSZAUBER[n]); });
    return uniq(out.map(kanon));
  }

  function plaetze(c) {
    const wirker = c.klassen.filter(k => ['voll', 'halb', 'drittel'].includes(zauberDef(k)?.art));
    let normal = [];
    if (wirker.length === 1) {
      const k = wirker[0];
      normal = plaetzeTabelle(zauberDef(k), k.stufe);
    } else if (wirker.length > 1) {
      const st = wirker.reduce((s, k) => s + ({ voll: Number(k.stufe), halb: Math.ceil(k.stufe / 2), drittel: Math.floor(k.stufe / 3) })[zauberDef(k).art], 0);
      normal = C.PLAETZE_VOLL[st - 1];
    }
    const hm = c.klassen.find(k => k.id === 'hexenmeister');
    return { normal, pakt: hm ? { anzahl: C.PAKT.plaetze[hm.stufe - 1], grad: C.PAKT.grad[hm.stufe - 1] } : null };
  }

  // Alle Zauber des Charakters für Bogen: { name, quelle, immer }
  function alleZauber(c) {
    const out = [];
    const add = (namen, quelle, immer) => (namen || []).forEach(n => n && out.push({ name: kanon(n), quelle, immer: !!immer }));
    c.klassen.forEach(k => {
      const n = klasse(k.id).name, w = k.wahlen;
      add(w.tricks, n); add(w.zauber, n); add(Object.values(w.arkanum || {}), n + ' (Arkanum)');
      add(immerVorbereitet(k), n, true);
      if (stilPlaetze(k).some(p => w.kampfstil?.[p] === 'zauberkrieger')) add(w.kriegerTricks, n);
      if (k.id === 'hexenmeister' && w.anrufungen?.includes('Pakt des Buches')) add([...(w.buchTricks || []), ...(w.buchRituale || [])], 'Buch der Schatten');
      if (k.id === 'barde' && k.stufe >= 6 && k.unterklasse === 'Schule des Wissens') add(w.entdeckungen, 'Magische Entdeckungen', true);
    });
    const sp = spezies(c);
    if (sp) {
      const opt = sp.optionen?.find(o => o.name === c.spezies.option);
      const st = gesamtstufe(c);
      [sp.zauber, opt?.zauber].forEach(tab => Object.entries(tab || {}).forEach(([s, l]) => { if (st >= Number(s)) add(l, opt && sp.zauberAttr ? opt.name : sp.name, true); }));
    }
    talentListe(c).filter(t => t.name === 'Eingeweihter der Magie').forEach(t => {
      const w = c.talentWahl[t.key] || {};
      add(w.tricks, 'Talent'); add([w.zauber], 'Talent', true);
    });
    if (sp?.trickWahl) add([c.spezies.trick || sp.trickStandard], sp.name, true);
    const stufe = gesamtstufe(c);
    talentDetails(c).forEach(({ t, def, w }) => {
      const attr = def.attrFest || (def.zauberAttr && w.attr);
      const quelle = t.name + (attr ? `, ${C.ATTR.find(a => a.id === attr).kurz}` : '');
      add(def.zauber, quelle, true);
      if (def.zauberAuswahl) add(w.auswahl, quelle, true);
      if (stufe >= 3) add(def.zauberAb?.['3'], quelle, true);
      if (def.zauberWahl) add([w.trick, w.zauber], quelle, true);
      if (def.zauberFrei) add([w.zauber], quelle, true);
      // Machtvolles Drachenmal: die Liste des Mals ist stets vorbereitet (bis zum Grad des Zusatzplatzes).
      if (def.listeVorbereitet) {
        const grad = Math.min(5, Math.ceil(stufe / 2));
        add(talentDetails(c).flatMap(x => x.def.zusatzliste || []).filter(n => DB.zauberMap.get(kanon(n))?.stufe <= grad), t.name, true);
      }
    });
    const seen = new Map();
    for (const z of out) if (!seen.has(z.name) || z.immer) seen.set(z.name, z);
    // Was man ohnehin kennt oder vorbereitet hat, bleibt so vermerkt.
    c.klassen.forEach(k => merkmalZauber(k).forEach(n => { if (!seen.has(n)) seen.set(n, { name: n, quelle: klasse(k.id).name, immer: false, merkmal: true }); }));
    return [...seen.values()];
  }

  // ---------- Kampfwerte ----------
  function ausruestungsWerte(c, att, inv) {
    const ueb = ruestungsuebungen(c);
    const namen = inv.items.map(i => i.name);
    const ruestungen = uniq(namen).map(n => DB.gegenstandMap.get(n)).filter(g => g?.ruestung);
    const koerper = ruestungen.filter(g => g.ruestung.kat !== 'schild');
    const dex = mod(att.dex);
    const rkVon = g => g.ruestung.rk + (g.ruestung.kat === 'leicht' ? dex : g.ruestung.kat === 'mittel' ? Math.min(2, dex) : 0);
    // Getragen wird die beste Rüstung, mit der man geübt ist.
    let ruestung = koerper.filter(g => ueb.ruestung.includes(g.ruestung.kat)).sort((a, b) => rkVon(b) - rkVon(a))[0] || null;
    const hatSchild = ruestungen.some(g => g.ruestung.kat === 'schild');
    // Der Schild zählt erst, wenn er auf dem Bogen als ausgerüstet angehakt ist.
    const schild = hatSchild && ueb.ruestung.includes('schild') && !!c.bogen.schild;
    const stil = talentListe(c).map(t => t.name);
    const hat = (id, st = 1) => c.klassen.some(k => k.id === id && k.stufe >= st);

    let rk;
    {
      const opt = [10 + dex];
      if (hat('barbar')) opt.push(10 + dex + mod(att.con));
      if (hat('moench') && !schild) opt.push(10 + dex + mod(att.wis));
      if (c.klassen.some(k => k.id === 'zauberer' && k.stufe >= 3 && k.unterklasse === 'Drakonische Zauberei')) opt.push(10 + dex + mod(att.cha));
      if (!schild) c.klassen.forEach(k => { const a = unterklasseVon(k)?.rkUngeruestet; if (a) opt.push(10 + dex + mod(att[a])); });
      rk = Math.max(...opt);
      // Ist die ungerüstete Verteidigung besser, bleibt die Rüstung im Gepäck.
      const mitRuestung = ruestung ? rkVon(ruestung) + (stil.includes('Verteidigung') ? 1 : 0) : -1;
      if (mitRuestung >= rk) rk = mitRuestung; else ruestung = null;
    }
    if (schild) rk += 2;

    const sp = spezies(c);
    rk += sp?.rkBonus || 0;
    const sopt = sp?.optionen?.find(o => o.name === c.spezies.option);
    let tempo = sopt?.tempo || sp?.tempo || 9;
    const mo = c.klassen.find(k => k.id === 'moench');
    if (mo && mo.stufe >= 2 && !ruestung && !schild) tempo += [0, 3, 3, 3, 3, 4.5, 4.5, 4.5, 4.5, 6, 6, 6, 6, 7.5, 7.5, 7.5, 7.5, 9, 9, 9][mo.stufe - 1];
    if (hat('barbar', 5) && ruestung?.ruestung.kat !== 'schwer') tempo += 3;
    if (hat('waldlaeufer', 6) && ruestung?.ruestung.kat !== 'schwer') tempo += 3;
    tempo += talentListe(c).reduce((s, t) => s + (DB.talentMap.get(t.name)?.tempo || 0), 0);
    c.klassen.forEach(k => { tempo += unterklasseVon(k)?.tempoModell?.[modellVon(k)?.name] || 0; });
    const warnungen = [];
    if (ruestung && !ueb.ruestung.includes(ruestung.ruestung.kat)) warnungen.push(`Keine Übung mit ${ruestung.name}: Nachteil bei STÄ/GES-Würfen, kein Zaubern.`);
    if (ruestung?.ruestung.staerke && att.str < ruestung.ruestung.staerke) { warnungen.push(`${ruestung.name} verlangt Stärke ${ruestung.ruestung.staerke}: Bewegungsrate −3 m.`); tempo -= 3; }
    return { rk, ruestung, schild, hatSchild, koerper, tempo, warnungen };
  }

  // Kampfkünste gelten nur ohne getragene Rüstung und ohne ausgerüsteten Schild.
  const kampfkunstKlasse = (c, aus) => !aus.ruestung && !aus.schild && c.klassen.find(k => k.id === 'moench');

  function angriffe(c, att, inv, aus) {
    const pb = uebungsbonus(gesamtstufe(c));
    const stile = talentListe(c).map(t => t.name);
    const mo = kampfkunstKlasse(c, aus);
    const kampfkunst = mo ? klasse('moench').werte['Kampfkünste'][mo.stufe - 1] : null;
    const meister = c.klassen.flatMap(k => k.wahlen.meisterschaft || []);
    const zeilen = uniq(inv.items.map(i => i.name)).map(n => DB.gegenstandMap.get(n)).filter(g => g?.waffe).map(g => {
      const w = g.waffe, p = w.eigenschaften;
      const leicht = p.includes('Leicht'), finesse = p.includes('Finesse');
      const geuebt = waffeGeuebt(c, w);
      const moenchswaffe = mo && !w.fern && (!w.kriegs || leicht);
      let a = w.fern ? mod(att.dex) : mod(att.str);
      if (finesse || moenchswaffe) a = Math.max(mod(att.str), mod(att.dex));
      let angriff = a + (geuebt ? pb : 0);
      if (w.fern && stile.includes('Bogenschießen')) angriff += 2;
      let wuerfel = w.schaden;
      if (moenchswaffe && /^1W(\d+)$/.test(wuerfel) && +wuerfel.slice(2) < +kampfkunst.slice(2)) wuerfel = kampfkunst;
      const viel = p.match(/Vielseitig \((\w+)\)/);
      const schaden = `${wuerfel}${a ? ' ' + vz(a) : ''} ${w.art}` + (viel ? ` (zweih. ${viel[1]})` : '');
      const notiz = [meister.includes(g.name) ? 'Meisterschaft: ' + w.beherrschung : '', p === '−' ? '' : p].filter(Boolean).join(' · ');
      return { name: g.name, angriff: vz(angriff), schaden, notiz, meisterschaft: meister.includes(g.name) ? w.beherrschung : '' };
    });
    const unbewaffnet = kampfkunst ? Math.max(mod(att.str), mod(att.dex)) : mod(att.str);
    const sp = spezies(c), art = sp?.unbewaffnetArt || 'Wucht';
    zeilen.push({ name: 'Waffenloser Schlag', angriff: vz(unbewaffnet + pb), schaden: kampfkunst ? `${kampfkunst}${unbewaffnet ? ' ' + vz(unbewaffnet) : ''} ${art}` : `${Math.max(0, 1 + mod(att.str))} ${art}`,
      notiz: !mo && c.klassen.some(k => k.id === 'moench') ? 'ohne Kampfkünste (Rüstung/Schild)' : '' });
    if (sp?.angriff) {
      const a = sp.angriff, m = mod(att[a.attr]);
      zeilen.push({ name: a.name, angriff: vz(unbewaffnet + pb), schaden: `${a.wuerfel}${m ? ' ' + vz(m) : ''} ${a.art}`, notiz: a.notiz });
    }
    c.klassen.forEach(k => {
      const a = modellVon(k)?.angriff;
      if (!a) return;
      const m = Math.max(mod(att.int), mod(a.fern ? att.dex : att.str));
      const wuerfel = Object.entries(a.wuerfel).filter(([s]) => k.stufe >= +s).pop()?.[1];
      zeilen.push({ name: a.name, angriff: vz(m + pb), schaden: `${wuerfel}${m ? ' ' + vz(m) : ''} ${a.art}`, notiz: a.notiz });
    });
    return zeilen;
  }

  // Zielsicherer Schlag: Angriff mit einer geübten Waffe, aber mit dem Attribut zum Zauberwirken.
  // Liefert je Waffe die fertige Zeile; ohne den Zaubertrick nichts. Bei mehreren Quellen zählt das beste Attribut.
  function zielsichererSchlag(c, att, inv, aus) {
    const name = kanon('Zielsicherer Schlag');
    const hat = liste => [].concat(liste || []).some(n => n && kanon(n) === name);
    if (!hat(alleZauber(c).map(z => z.name))) return [];
    const attrs = [];
    c.klassen.forEach(k => {
      const w = k.wahlen;
      if (hat(w.tricks) || hat(w.kriegerTricks) || hat(w.entdeckungen)) attrs.push(zauberDef(k)?.attr);
      if (hat(w.buchTricks)) attrs.push('cha');
    });
    const sp = spezies(c);
    if (sp?.trickWahl && hat(c.spezies.trick || sp.trickStandard)) attrs.push(sp.zauberFest || c.spezies.zauberAttr);
    talentListe(c).filter(t => t.name === 'Eingeweihter der Magie').forEach(t => { const w = c.talentWahl[t.key] || {}; if (hat(w.tricks)) attrs.push(w.attr); });
    talentDetails(c).forEach(({ def, w }) => { if (hat(def.zauber) || hat(w.trick) || hat(w.auswahl)) attrs.push(def.attrFest || w.attr); });
    const attr = attrs.filter(Boolean).sort((a, b) => mod(att[b]) - mod(att[a]))[0];
    if (!attr) return [];
    const stufe = gesamtstufe(c), pb = uebungsbonus(stufe), m = mod(att[attr]);
    const extra = stufe >= 17 ? 3 : stufe >= 11 ? 2 : stufe >= 5 ? 1 : 0;
    const stile = talentListe(c).map(t => t.name);
    const meister = c.klassen.flatMap(k => k.wahlen.meisterschaft || []);
    const mo = kampfkunstKlasse(c, aus);
    return uniq(inv.items.map(i => i.name)).map(n => DB.gegenstandMap.get(n)).filter(g => g?.waffe && waffeGeuebt(c, g.waffe)).map(g => {
      const w = g.waffe;
      let wuerfel = w.schaden;
      const kk = mo && !w.fern && (!w.kriegs || w.eigenschaften.includes('Leicht')) ? klasse('moench').werte['Kampfkünste'][mo.stufe - 1] : null;
      if (kk && /^1W(\d+)$/.test(wuerfel) && +wuerfel.slice(2) < +kk.slice(2)) wuerfel = kk;
      return {
        waffe: g.name, name: `Zielsicherer Schlag (${g.name})`, angriff: vz(m + pb + (w.fern && stile.includes('Bogenschießen') ? 2 : 0)),
        schaden: `${wuerfel}${m ? ' ' + vz(m) : ''} ${w.art}${extra ? ` +${extra}W6 gleißend` : ''}`,
        notiz: [`${w.art} oder gleißend`, meister.includes(g.name) ? 'Meisterschaft: ' + w.beherrschung : ''].filter(Boolean).join(' · ')
      };
    });
  }

  function waffeGeuebt(c, w) {
    const ueb = ruestungsuebungen(c).waffen, p = w.eigenschaften;
    const leicht = p.includes('Leicht'), finesse = p.includes('Finesse');
    return (!w.kriegs && ueb.includes('einfach')) || (w.kriegs && (ueb.includes('kriegs') || (ueb.includes('kriegsFinesseLeicht') && (leicht || finesse)) || (ueb.includes('kriegsLeicht') && leicht) || (ueb.includes('kriegsFern') && w.fern)));
  }

  // Zauber, bei denen ein bestimmtes Würfelergebnis oder der Zustand des Ziels etwas Zusätzliches auslöst.
  const WUERFELHINWEISE = {
    'Explosion der Zauberei': ({ mod }) => `Bei einer 8: noch 1W8 dazu (bis ${Math.max(0, mod)}×)`,
    'Chromatische Kugel': () => 'Gleiche W8: springt weiter (9 m)',
    'Totenläuten': ({ anzahl }) => `Ziel verletzt: ${anzahl}W12 statt ${anzahl}W8`
  };
  const wuerfelHinweis = (name, werte) => Object.entries(WUERFELHINWEISE).find(([n]) => kanon(n) === name)?.[1](werte) || '';

  // Schadenszaubertricks für den Bogen: Würfel nach Charakterstufe und Schadensart; ohne Schaden null.
  function trickSchaden(z, stufe) {
    const treffer = /1W(\d+)/.exec(z.text);
    if (z.stufe !== 0 || !treffer || !/W\d+[^.]{0,60}schaden/i.test(z.text)) return null;
    const anzahl = stufe >= 17 ? 4 : stufe >= 11 ? 3 : stufe >= 5 ? 2 : 1;
    const strahlen = /mehr Strahlen/.test(z.text);
    const rest = z.text.slice(treffer.index);
    const art = /von einer Art deiner Wahl/.test(rest.slice(0, 80)) ? 'nach Wahl'
      : (/^1W\d+[\s-]+([A-Za-zÄÖÜäöüß]+?)-?\s?schaden/.exec(rest) || [])[1]
      || (/(psychisch|gleißend|nekrotisch)e[nr]? Schaden/i.exec(z.text) || [])[1]?.replace(/^./, x => x.toUpperCase()) || '';
    return { anzahl, strahlen: strahlen ? anzahl : 0, schaden: `${strahlen ? 1 : anzahl}W${treffer[1]} ${art}`.trim() };
  }

  function berechne(c) {
    const att = attribute(c);
    const stufe = gesamtstufe(c);
    const pb = uebungsbonus(stufe);
    const inv = inventar(c);
    const aus = ausruestungsWerte(c, att, inv);
    const geuebt = geuebteFertigkeiten(c);
    const expertise = uniq([...c.klassen.flatMap(k => (k.wahlen.expertise || []).slice(0, expertisePlaetze(k))),
      ...talentDetails(c).flatMap(({ def, w }) => [...(def.expertiseFest || []), def.expertiseWahl ? w.expertise : ''])]);
    const barde = c.klassen.some(k => k.id === 'barde' && k.stufe >= 2);
    const fertigkeiten = Object.entries(C.FERTIGKEITEN).map(([name, a]) => {
      const p = geuebt.includes(name), e = p && expertise.includes(name);
      let wert = mod(att[a]) + (e ? 2 * pb : p ? pb : barde ? Math.floor(pb / 2) : 0);
      if (c.klassen.some(k => (k.id === 'kleriker' && k.wahlen.ordnung === 'Thaumaturg' && (name === 'Arkane Kunde' || name === 'Religion')) || (k.id === 'druide' && k.wahlen.ordnung === 'Magier' && (name === 'Arkane Kunde' || name === 'Naturkunde')))) wert += Math.max(1, mod(att.wis));
      return { name, attr: a, geuebt: p, expertise: e, wert };
    });
    const rettGeuebt = new Set(c.klassen[0] ? klasse(c.klassen[0].id).rettung : []);
    if (c.klassen.some(k => k.id === 'schurke' && k.stufe >= 15)) { rettGeuebt.add('wis'); rettGeuebt.add('cha'); }
    if (c.klassen.some(k => k.id === 'moench' && k.stufe >= 14)) C.ATTR.forEach(a => rettGeuebt.add(a.id));
    talentDetails(c).forEach(({ def, w }) => { if (def.rettungWahl && w.a1) rettGeuebt.add(w.a1); });
    const aura = c.klassen.some(k => k.id === 'paladin' && k.stufe >= 6) ? Math.max(1, mod(att.cha)) : 0;
    const rettung = Object.fromEntries(C.ATTR.map(a => [a.id, { geuebt: rettGeuebt.has(a.id), wert: mod(att[a.id]) + (rettGeuebt.has(a.id) ? pb : 0) + aura }]));
    const talente = talentListe(c);
    const init = mod(att.dex) + (talente.some(t => t.name === 'Wachsam') ? pb : barde ? Math.floor(pb / 2) : 0);
    const tp = trefferpunkte(c, att);
    const zauberwerte = c.klassen.filter(k => zauberDef(k)).map(k => {
      const a = zauberDef(k).attr;
      return { klasse: klasse(k.id).name, attr: a, mod: mod(att[a]), sg: 8 + pb + mod(att[a]), angriff: pb + mod(att[a]) };
    });
    return {
      att, stufe, pb, inv, aus, fertigkeiten, rettung, talente, init, tp,
      passiv: 10 + fertigkeiten.find(f => f.name === 'Wahrnehmung').wert,
      angriffe: angriffe(c, att, inv, aus), zielsicher: zielsichererSchlag(c, att, inv, aus), zauberwerte, plaetze: plaetze(c), zauber: alleZauber(c),
      werkzeuge: werkzeuge(c), uebungen: ruestungsuebungen(c), sprachen: sprachen(c)
    };
  }

  // ---------- Merkmalstexte: saubere SRD-Fassung und Tabellen ----------
  const tabelle = (titel, kopf, zeilen) => `**${titel}**\n\n` + [kopf, ...zeilen].map(z => `| ${z.join(' | ')} |`).join('\n');
  const STUFENWORT = { druide: 'Druidenstufe', hexenmeister: 'Hexenmeisterstufe', kleriker: 'Klerikerstufe', paladin: 'Paladinstufe', waldlaeufer: 'Waldläuferstufe', zauberer: 'Zaubererstufe' };
  // SRD-Gegenstück: gleicher Name auf gleicher Stufe, sonst das einzige Merkmal dieser Stufe mit abweichender Schreibweise.
  const ALIAS = { 'Waffenmeisterung': 'Waffenbeherrschung' };
  const srdText = (klassenId, stufe, name) => window.SRD.merkmale.find(m => m.klasse === klassenId && m.stufe === stufe && m.name.toLowerCase() === (ALIAS[name] || name).toLowerCase())?.text;
  // Im SRD-Auszug stehen Zeilenumbrüche mitten im Satz.
  const glaetten = t => t.replace(/([^.!?:“\n])\n\n(?!\*\*)/g, '$1 ');

  function merkmalText(klassenId, stufe, m, unterklasse) {
    const srd = srdText(klassenId, stufe, m.name);
    let text = srd ? glaetten(srd) : m.text;
    if (m.name === 'Quelle der Magie') text += '\n\n' + tabelle('Zauberplätze erschaffen', ['Zauberplatzgrad', 'Zaubereipunktekosten', 'Min. Zaubererstufe'],
      [[1, 2, 2], [2, 3, 3], [3, 5, 5], [4, 6, 7], [5, 7, 9]]);
    else if (m.name === 'Zirkelzauber des Landes') text += '\n\n' + Object.entries(C.LAENDER).map(([land, z]) => tabelle(`${{ 'Gemäßigt': 'Gemäßigtes', 'Polar': 'Polares', 'Trocken': 'Trockenes', 'Tropisch': 'Tropisches' }[land]} Land`, ['Druidenstufe', 'Vorbereitete Zauber'], Object.entries(z).map(([st, l]) => [st, l.join(', ')]))).join('\n\n');
    else if (m.name === 'Schutz der Natur') text += '\n\n' + tabelle('Schutz der Natur', ['Land', 'Resistenz'], [['Gemäßigt', 'Blitz'], ['Polar', 'Kälte'], ['Trocken', 'Feuer'], ['Tropisch', 'Gift']]);
    else if (unterklasse?.zauber && /zauber$|^(Schwur|Domänen|Zirkel)zauber|^Zauber des/i.test(m.name) && /Tabelle „/.test(text)) {
      const titel = /Tabelle „([^“]+)“/.exec(text)[1];
      text += '\n\n' + tabelle(titel, [STUFENWORT[klassenId] || 'Stufe', 'Vorbereitete Zauber'], Object.entries(unterklasse.zauber).map(([st, l]) => [st, l.join(', ')]));
    }
    // Beim Zirkel des Meeres steht der Tabellenverweis mitten in „Grimm der See“.
    if (m.name === 'Grimm der See' && unterklasse?.zauber) text += '\n\n' + tabelle('Zirkelzauber des Meeres', ['Druidenstufe', 'Vorbereitete Zauber'], Object.entries(unterklasse.zauber).map(([st, l]) => [st, l.join(', ')]));
    return text;
  }

  function merkmale(c) {
    const out = [];
    c.klassen.forEach(k => {
      const n = klasse(k.id).name;
      (klasse(k.id).merkmale || window.SRD.merkmale.filter(m => m.klasse === k.id && !m.unterklasse)).filter(m => m.stufe <= k.stufe)
        .forEach(m => out.push({ quelle: `${n} ${m.stufe}`, name: m.name, text: merkmalText(k.id, m.stufe, m) }));
      if (k.stufe >= 3) {
        const u = DB.unterklassen.find(x => x.klasse === k.id && x.name === k.unterklasse);
        (u?.merkmale || []).filter(m => m.stufe <= k.stufe).forEach(m => out.push({ quelle: `${u.name} ${m.stufe}`, name: m.name, text: merkmalText(k.id, m.stufe, m, u) }));
      }
    });
    return out;
  }

  // Inhalt von Ausrüstungspaketen, aus dem Gegenstandstext gelesen.
  const ZAHLWORT = { zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10 };
  function paketInhalt(name) {
    const g = DB.gegenstandMap.get(name);
    const m = /(?:enthält folgende Gegenstände:|^Zur [^ ]+ gehören)\s+([^.]+)\./.exec((g?.text || g?.info || '').replace(/\s+/g, ' ').trim());
    return m ? m[1].replace(/ und (?=[^,]+$)/, ', ').replace(/(^|, )(zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn) /g, (_, a, z) => `${a}${ZAHLWORT[z]} `) : '';
  }

  // Die Gegenstände eines Pakets als Namen aus der Gegenstandsliste („10 Tagesrationen“ → „Rationen“).
  function paketGegenstaende(name) {
    const namen = new Map([...DB.gegenstandMap.keys()].map(n => [n.toLowerCase(), n]));
    return paketInhalt(name).split(', ').filter(Boolean).map(teil => {
      const wort = teil.replace(/^\d+ (Flaschen |Bögen )?/, '').replace('Tagesrationen', 'Rationen').replace('Karten- oder Schriftrollenbehälter', 'Behälter, Karten oder Schriftrollen').replace('feine Kleidung', 'Kleidung, fein').replace('Abdeckbare Laterne', 'Laterne, abdeckbar').toLowerCase();
      return [wort, wort.replace(/n$/, ''), wort.replace(/en$/, ''), wort.replace(/e$/, '')].map(w => namen.get(w)).find(Boolean) || teil.replace(/^\d+ /, '');
    });
  }

  // Einschränkungen, die eine Rüstung oder ein Schild mit sich bringt, für den Vermerk am Gegenstand.
  function ruestungsHinweis(c, name) {
    const r = DB.gegenstandMap.get(name)?.ruestung;
    if (!r) return '';
    const geuebt = ruestungsuebungen(c).ruestung.includes(r.kat);
    if (r.kat === 'schild') return geuebt ? '+2 RK nur, wenn ausgerüstet' : 'keine Übung: kein RK-Bonus';
    return [r.nachteil && 'angelegt Nachteil bei Heimlichkeit', r.staerke && `unter STÄ ${r.staerke} −3 m Bewegung`,
      !geuebt && 'keine Übung: Nachteil bei STÄ/GES-Würfen, kein Zaubern'].filter(Boolean).join('; ');
  }

  window.R = { trickSchaden, wuerfelHinweis, ruestungsHinweis, paketInhalt, paketGegenstaende, BUENDEL, bezeichnung,
    DB, buildDB, bereinigen, gaben, belegt, doppelte, wiederholbar, vergebeneTalente, doppelteTalente, herkunftstalente, talentOptionen, kanon, klasse, spezies, hintergrund, gesamtstufe, uebungsbonus, mod, vz, uniq, ASI_STUFEN, stilPlaetze, talentListe,
    attribute, boostErlaubt, fertigkeitsquellen, geuebteFertigkeiten, expertisePlaetze, werkzeuge, ruestungsuebungen, sprachen, inventar, geld, preis,
    startStufenGeld, trefferpunkte, zauberInfo, zauberliste, immerVorbereitet, merkmalZauber, plaetze, alleZauber, maxGrad, alleListen, merkmale, berechne,
    asiAttribute, asiZiel, unterklasseVon, wahlAnzahl, zauberDef
  };
})();
