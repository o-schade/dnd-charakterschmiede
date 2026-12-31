// Oberfläche: Schritt-für-Schritt-Erstellung. Jede Änderung aktualisiert den Zustand und zeichnet neu.
(async function () {
  const C = window.CORE, R = window.R, DB = R.DB;
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const absatz = p => p.split('\n').every(z => /^\|.*\|$/.test(z)) ? `<table class="rtab">${p.split('\n').map((z, i) => `<tr>${z.split('|').slice(1, -1).map(x => i ? `<td>${x.trim()}</td>` : `<th>${x.trim()}</th>`).join('')}</tr>`).join('')}</table>` : `<p>${p.replace(/\n/g, ' ')}</p>`;
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').split(/\n{2,}/).map(absatz).join('');
  const attrName = id => C.ATTR.find(a => a.id === id)?.name || '';

  // ---------- Speicher ----------
  const laden = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  let speicherFehler = false;
  const sichern = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); speicherFehler = false; } catch { speicherFehler = true; } };
  // „fest“: mit dieser Ausgabe der Seite ausgelieferte Pakete; „pakete“: selbst importierte.
  // Ein importiertes Paket ist entweder ein einzelnes oder eine Sammeldatei mit „pakete“ und „bogenbilder“.
  const fest = window.VORGELADEN || [], festeBilder = window.BOGENBILDER;
  const einzeln = liste => liste.flatMap(p => p.pakete || [p]);
  const gespeichert = await window.Speicher.lade().catch(() => null);
  const pakete = (gespeichert || []).filter(p => !fest.some(f => f.name === p.name));
  // Aus welchem Buch ein Eintrag stammt; danach werden die Auswahllisten gegliedert.
  const buch = x => { const q = x?.quelle || ''; return /Ravenloft/i.test(q) ? 'Ravenloft' : /Eberron/i.test(q) ? 'Eberron' : !q || /Spielerhandbuch|Zauberkarten/i.test(q) ? 'Spielerhandbuch' : q; };
  const BUECHER = ['Spielerhandbuch', 'Ravenloft', 'Eberron'];
  // Auf der Startseite abgewählte Bücher. Was ein gespeicherter Charakter schon nutzt, bleibt trotzdem erhalten.
  const buecherAus = new Set(laden('dnd.buecheraus', []));
  const ohneAbgewaehlte = (p, benutzt) => {
    if (!buecherAus.has(buch({ quelle: p.name }))) return p;
    const rest = { ...p };
    for (const k of ['klassen', 'unterklassen', 'spezies', 'hintergruende', 'talente', 'zauber', 'gegenstaende', 'monster', 'nachschlagen']) {
      if (rest[k]) rest[k] = rest[k].filter(x => benutzt.has(x.id) || benutzt.has(x.name));
    }
    return rest;
  };
  // Alle Texte aus den gespeicherten Charakteren, darunter die Namen ihrer Klassen, Talente und Zauber.
  const benutzteNamen = (...stand) => {
    const namen = new Set();
    const sammle = x => {
      if (typeof x === 'string') namen.add(x.replace(/^paket-/, ''));
      else if (x && typeof x === 'object') Object.entries(x).forEach(([k, v]) => { namen.add(k); sammle(v); });
    };
    sammle([laden('dnd.chars', {}), laden('dnd.sl', []), ...stand]);
    return namen;
  };
  const baueDB = (liste, dazu) => {
    const benutzt = buecherAus.size ? benutzteNamen(dazu) : null;
    R.buildDB([...fest, ...einzeln(liste)].map(p => ohneAbgewaehlte(p, benutzt)));
    window.BOGENBILDER = liste.find(p => p.bogenbilder)?.bogenbilder || festeBilder;
  };
  try { baueDB(pakete); } catch { baueDB([]); }
  const sicherePakete = () => window.Speicher.sichere(pakete).catch(() => frage('Das Paket konnte nicht gespeichert werden. Es gilt nur bis zum Neuladen der Seite.'));
  const nachBuch = (liste, von) => {
    const g = new Map();
    liste.forEach(x => { const b = von(x); if (!g.has(b)) g.set(b, []); g.get(b).push(x); });
    const rang = b => (BUECHER.indexOf(b) + 1) || 9;
    return [...g].sort((a, b) => rang(a[0]) - rang(b[0]));
  };
  // Auswahlliste mit Überschrift je Buch; stammt alles aus einem Buch, entfällt die Gliederung.
  const optionen = (liste, von, zeile) => {
    const g = nachBuch(liste, von);
    return g.length < 2 ? liste.map(zeile).join('') : g.map(([b, l]) => `<optgroup label="${b}">${l.map(zeile).join('')}</optgroup>`).join('');
  };
  const knoepfe = (liste, knopf) => {
    const g = nachBuch(liste, buch);
    return g.length < 2 ? `<div class="chips">${liste.map(knopf).join('')}</div>` : g.map(([b, l]) => `<h5 class="buch">${b}</h5><div class="chips">${l.map(knopf).join('')}</div>`).join('');
  };
  // Einträge sind [Wert, Beschriftung, gesperrt, Buch].
  // Sperrt in einer Auswahl die Talente, die der Charakter schon hat.
  const talentFrei = (liste, key) => { const weg = R.vergebeneTalente(c, key); return liste.map(t => [t[0], t[1], weg.includes(t[0]), t[3]]); };
  const talentOption = t => [t.name, t.kat === 'DARK' ? `${t.name} (Dunkle Gabe)` : t.kat === 'MARK' ? `${t.name} (Drachenmal)` : t.name, false, buch(t)];

  const neu = () => ({
    id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), name: '', gesinnung: '', alter: '', groesseText: '', gewicht: '', aussehen: '', geschichte: '', ep: '',
    klassen: [{ id: 'kaempfer', stufe: 1, unterklasse: '', wahlen: {} }],
    hintergrund: { id: 'soldat', name: '', attribute: [], talent: '', skills: [], werkzeug: '', paket: [] },
    spezies: { id: 'mensch', option: '', groesse: '', zauberAttr: '', skill: '', skill2: '', werkzeug: '', trick: '', talent: '' },
    boost: { werte: {}, frei: false }, entfernt: {},
    werte: { methode: 'standard', pool: [15, 14, 13, 12, 10, 8], wurfDetails: [], zuweisung: {} },
    talentWahl: {}, sprachen: [], zielsicher: [], angriffUnten: [], tp: { modus: 'fix', wuerfe: {} },
    ausruestung: { klasse: 0, hintergrund: 'paket' }, kauf: [],
    stufenGeld: { aktiv: false, w10: '' }, bogen: {}
  });
  // Ergänzt fehlende Felder, damit importierte oder ältere Charaktere nicht abstürzen.
  const normalisiere = c => {
    const d = neu(), out = Object.assign(d, c);
    for (const k of ['hintergrund', 'spezies', 'boost', 'werte', 'tp', 'ausruestung', 'stufenGeld']) out[k] = Object.assign(neu()[k], c[k]);
    // Unterklassen, die in neueren Buchpaketen anders heißen.
    out.klassen?.forEach(k => { if (k.unterklasse === 'Abweichende Zauberei') k.unterklasse = 'Aberrante Zauberei';
      if (k.wahlen?.feenglanz) k.wahlen.feenglanz = k.wahlen.feenglanz.map(x => x === 'Darbietung' ? 'Auftreten' : x); });
    // Ältere Speicherstände: „+2/+1“ als zwei Felder bzw. „+1/+1/+1“ als Modus.
    if (out.boost.modus) {
      const b = out.boost, att = R.hintergrund(out)?.attribute || [];
      if (!Object.keys(b.werte).length) {
        if (b.modus === '111') att.forEach(a => b.werte[a] = 1);
        else { if (b.plus1) b.werte[b.plus1] = 1; if (b.plus2) b.werte[b.plus2] = 2; }
      }
      delete b.modus; delete b.plus1; delete b.plus2;
    }
    out.klassen = (c.klassen?.length ? c.klassen : neu().klassen).filter(k => R.klasse(k.id))
      .map(k => ({ id: k.id, stufe: Math.min(20, Math.max(1, Number(k.stufe) || 1)), unterklasse: k.unterklasse || '', wahlen: k.wahlen || {}, ...(k.ruhend && { ruhend: k.ruhend }), ...(k.geprueft && { geprueft: k.geprueft }) }));
    if (!out.klassen.length) out.klassen = neu().klassen;
    return out;
  };

  let chars = laden('dnd.chars', {});
  let aktiv = laden('dnd.aktiv', null);
  if (!chars[aktiv]) { const c = Object.values(chars)[0] || neu(); chars[c.id] = c; aktiv = c.id; }
  let c = chars[aktiv] = normalisiere(chars[aktiv]);
  let schritt = 'klasse';
  const filter = { shop: '', shopTyp: '', waffe: '', ruestung: '', paket: '', zauber: '' };

  const speichern = () => { chars[c.id] = c; sichern('dnd.chars', chars); sichern('dnd.aktiv', c.id); };

  // Nach dem Laden eines Pakets gespeicherte Zaubernamen auf die neuen Namen umstellen.
  const umbenennen = x => typeof x === 'string' ? R.kanon(x) : Array.isArray(x) ? x.map(umbenennen)
    : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, umbenennen(v)])) : x;
  const zauberUmbenennen = () => {
    c.klassen.forEach(k => k.wahlen = umbenennen(k.wahlen));
    c.talentWahl = umbenennen(c.talentWahl);
  };

  // ---------- Pfade ----------
  const get = (o, p) => p.split('.').reduce((x, k) => x?.[k], o);
  const set = (o, p, v) => {
    const keys = p.split('.'), last = keys.pop();
    let x = o;
    for (const k of keys) x = x[k] ?? (x[k] = {});
    x[last] = v;
  };

  // ---------- Bausteine ----------
  const option = (v, label, sel, dis) => `<option value="${esc(v)}"${String(v) === String(sel ?? '') ? ' selected' : ''}${dis ? ' disabled' : ''}>${esc(label)}</option>`;
  const select = (path, werte, leer = '– wählen –', extra = '') => {
    const sel = get(c, path) ?? '';
    const weg = R.belegt(c, path), frei = w => Array.isArray(w) ? [w[0], w[1], w[2] || weg.has(w[0]), w[3]] : [w, w, weg.has(w)];
    werte = werte.map(frei);
    return `<select data-bind="${path}" id="f-${path}" ${extra}>${leer === null ? '' : option('', leer, sel)}${optionen(werte, w => (Array.isArray(w) && w[3]) || 'Spielerhandbuch', w => Array.isArray(w) ? option(w[0], w[1], sel, w[2]) : option(w, w, sel))}</select>`;
  };
  const feld = (label, inhalt, klasse = '') => `<label class="feld ${klasse}"><span>${label}</span>${inhalt}</label>`;
  const eingabe = (path, typ = 'text', extra = '') => `<input type="${typ}" data-bind="${path}" id="f-${path}" value="${esc(get(c, path) ?? '')}" ${extra}>`;
  const INFO = '<button type="button" class="info" aria-label="Erklärung">ⓘ</button>';
  // Mehrfachauswahl mit Obergrenze. „belegt“ sind aus anderen Quellen bereits vorhandene Einträge.
  const auswahl = (path, werte, max, schon = [], info = {}) => {
    const belegt = new Set([...schon, ...R.belegt(c, path)]);
    const gew = get(c, path) || [];
    const n = gew.filter(x => werte.includes(x)).length;
    return `<div class="zaehler ${n === max ? 'ok' : 'offen'}">${n} / ${max} gewählt</div><div class="chips">${werte.map((w, i) => {
      const an = gew.includes(w), weg = !an && (n >= max || belegt.has(w));
      return `<label class="chip${an ? ' an' : ''}${weg ? ' aus' : ''}" title="${esc(info[w] || (belegt.has(w) ? 'bereits vorhanden' : ''))}"><input type="checkbox" id="c-${path}-${i}" data-list="${path}" value="${esc(w)}"${an ? ' checked' : ''}${weg ? ' disabled' : ''}>${esc(w)}${info[w] ? INFO : ''}</label>`;
    }).join('')}</div>`;
  };
  const karte = (titel, inhalt, klasse = '') => `<section class="karte ${klasse}">${titel ? `<h3>${titel}</h3>` : ''}${inhalt}</section>`;
  const details = (titel, inhalt) => `<details><summary>${titel}</summary>${inhalt}</details>`;
  const zauberDetail = name => {
    const z = DB.zauberMap.get(name);
    return z ? details(esc(z.name), `<p class="klein">${esc(z.kopf)} · ${esc(z.zeit)} · ${esc(z.reichweite)} · ${esc(z.komponenten)} · ${esc(z.dauer)}</p>${md(z.text)}`) : '';
  };
  // Alle Wahlen einer Klasse, die Zauber enthalten.
  const ZAUBERWAHL = ['tricks', 'zauber', 'buch', 'arkanum', 'kriegerTricks', 'entdeckungen', 'buchTricks', 'buchRituale'];

  // Beim Stufenaufstieg darf meist nur ein bisheriger Zauber(trick) weichen. null = beliebig viele.
  const tauschGrenze = (klasseId, art) => {
    if (art === 'buch') return 0; // Was im Zauberbuch steht, bleibt dort.
    if (art === 'tricks') return 1;
    return ['barde', 'hexenmeister', 'zauberer', 'kaempfer', 'schurke', 'paladin', 'waldlaeufer'].includes(klasseId) ? 1 : null;
  };
  function tausch(path, gew) {
    const m = c.aufstieg && /^klassen\.(\d+)\.wahlen\.(tricks|zauber|buch)$/.exec(path);
    if (!m || +m[1] !== c.aufstieg.i) return null;
    const k = c.klassen[+m[1]], alt = c.aufstieg.vorher.klassen[+m[1]]?.wahlen[m[2]] || [], grenze = tauschGrenze(k.id, m[2]);
    if (grenze == null || !alt.length) return null;
    const weg = alt.filter(x => !gew.includes(x)).length;
    // Magierhand gehört beim Arkanen Betrüger fest dazu.
    const fest = x => (k.id === 'schurke' && x === 'Magierhand') || (weg >= grenze && alt.includes(x));
    return { fest, weg, grenze, art: m[2], raus: alt.filter(x => !gew.includes(x)) };
  }
  const zauberWahl = (path, liste, max) => {
    const f = filter.zauber.toLowerCase();
    const namen = liste.map(z => z.name), gew = get(c, path) || [];
    const sicht = namen.filter(n => !f || n.toLowerCase().includes(f) || gew.includes(n));
    const info = Object.fromEntries(liste.map(z => [z.name, `${z.kopf}\n${z.zeit} · ${z.reichweite}\n\n${z.text}`]));
    const n = gew.filter(x => namen.includes(x)).length;
    const grade = [...new Set(liste.map(z => z.stufe))].sort((a, b) => a - b);
    const t = tausch(path, gew);
    // Das Zauberbuch darf enthalten, was man auch vorbereitet; dort zählen nur fest verliehene Zauber.
    const buch = /\.buch$/.test(path);
    const schon = buch ? new Set(R.gaben(c).filter(g => g.art === 'zauber' && !g.pfad).map(g => g.name)) : R.belegt(c, path);
    const doppelt = gew.filter(x => schon.has(x));
    const stetsInfo = doppelt.length ? `<p class="hinweis">${doppelt.map(esc).join(', ')}: hast du schon aus einer anderen Quelle. Wähle ${doppelt.length > 1 ? 'sie' : 'ihn'} ab, um einen anderen Zauber zu nehmen.</p>` : '';
    const tauschInfo = !t ? '' : t.art === 'buch' ? '<p class="klein tausch">🔒 Bisherige Einträge im Zauberbuch bleiben.</p>'
      : t.weg >= t.grenze ? `<p class="hinweis tausch">🔒 Du hast <strong>${t.raus.map(esc).join(', ')}</strong> abgewählt. Mehr als ${t.grenze} alten ${t.art === 'tricks' ? 'Zaubertrick' : 'Zauber'} darfst du nicht tauschen, darum sind die übrigen gesperrt. Mit „Zurücksetzen“ fängst du neu an.</p>`
      : `<p class="klein tausch">Du darfst ${t.grenze} alten ${t.art === 'tricks' ? 'Zaubertrick' : 'Zauber'} tauschen: erst den alten abwählen, dann den neuen wählen.</p>`;
    return `<div class="zaehler ${n === max ? 'ok' : 'offen'}">${n} / ${max} gewählt</div>` + stetsInfo + tauschInfo + grade.map(g => {
      const inGrad = sicht.filter(x => DB.zauberMap.get(x).stufe === g);
      if (!inGrad.length) return '';
      return `<h5>${g ? g + '. Grad' : 'Zaubertricks'}</h5><div class="chips">${inGrad.map(w => {
        const an = gew.includes(w), weg = an ? !!t?.fest(w) && !schon.has(w) : n >= max || schon.has(w);
        return `<label class="chip${an ? ' an' : ''}${weg ? ' aus' : ''}" title="${esc(weg && an ? 'Schon ausgetauscht: Dieser Zauber bleibt' : !an && schon.has(w) ? 'bereits vorhanden' : info[w])}"><input type="checkbox" id="z-${path}-${namen.indexOf(w)}" data-list="${path}" value="${esc(w)}"${an ? ' checked' : ''}${weg ? ' disabled' : ''}>${an && weg ? '🔒 ' : ''}${esc(w)}${INFO}</label>`;
      }).join('')}</div>`;
    }).join('') + gew.filter(x => namen.includes(x)).map(zauberDetail).join('');
  };

  // Zauber, die ein Talent zur freien Wahl stellt (nach Schule oder als Ritual).
  const auswahlZahl = (def, b) => def.zauberAuswahl.n === 'ub' ? b.pb : def.zauberAuswahl.n;
  const auswahlListe = def => DB.zauber.filter(z => z.stufe === 1 && (!def.zauberAuswahl.ritual || z.ritual) &&
    (!def.zauberAuswahl.schulen || def.zauberAuswahl.schulen.some(s => z.kopf.startsWith(s))));

  // ---------- Offene Entscheidungen ----------
  function offen() {
    const o = { klasse: [], hintergrund: [], spezies: [], attribute: [], wahlen: [], zauber: [], ausruestung: [], details: [] };
    const anz = a => (a || []).filter(Boolean).length;
    const fehlt = (s, ist, soll, text) => { if (ist < soll) o[s].push(`${text} (${ist}/${soll})`); };
    const hg = R.hintergrund(c), sp = R.spezies(c), b = R.berechne(c);
    if (R.gesamtstufe(c) > 20) o.klasse.push('Gesamtstufe über 20');
    if (c.klassen.length > 1) {
      for (const k of c.klassen) {
        const d = R.klasse(k.id);
        const ok = d.hauptOder ? d.haupt.some(a => b.att[a] >= 13) : d.haupt.every(a => b.att[a] >= 13);
        if (!ok) o.klasse.push(`Klassenkombination: ${d.name} braucht ${d.haupt.map(attrName).join(d.hauptOder ? ' oder ' : ' und ')} 13`);
      }
    }
    c.klassen.forEach((k, i) => {
      const d = R.klasse(k.id), w = k.wahlen, p = i === 0 ? d : d.multi, n = d.name;
      const nSkills = i === 0 ? d.skills.n : d.multi.skills || 0;
      fehlt('wahlen', anz(w.skills), nSkills, `${n}: Fertigkeiten`);
      if (p.werkzeugWahl) fehlt('wahlen', anz(w.werkzeuge), p.werkzeugWahl.n, `${n}: Werkzeug/Instrument`);
      if (k.stufe >= 3 && !k.unterklasse) o.klasse.push(`${n}: Unterklasse`);
      if (d.meisterschaft) fehlt('wahlen', anz(w.meisterschaft), d.meisterschaft[k.stufe - 1], `${n}: Waffenbeherrschung`);
      fehlt('wahlen', anz(w.expertise), R.expertisePlaetze(k), `${n}: Expertise`);
      (d.auswahlen || []).forEach(a => fehlt('wahlen', anz(w[a.key]), R.wahlAnzahl(k, a), `${n}: ${a.titel}`));
      const uk = R.unterklasseVon(k);
      if (uk?.wahl && !w[uk.wahl.key]) o.wahlen.push(`${uk.name}: ${uk.wahl.titel}`);
      if (uk?.auswahl) fehlt('wahlen', anz(w[uk.auswahl.key]), R.wahlAnzahl(k, uk.auswahl), `${uk.name}: ${uk.auswahl.titel}`);
      R.stilPlaetze(k).forEach(p2 => { if (!w.kampfstil?.[p2]) o.wahlen.push(`${n}: Kampfstil`); });
      if (R.stilPlaetze(k).some(p2 => w.kampfstil?.[p2] === 'zauberkrieger')) fehlt('wahlen', anz(w.kriegerTricks), 2, `${n}: Zaubertricks durch den Kampfstil`);
      R.ASI_STUFEN(k).forEach(s => { if (!w.asi?.[s]) o.wahlen.push(`${n} Stufe ${s}: Talent`); });
      if (k.id === 'kleriker' && !w.ordnung) o.wahlen.push('Göttliche Ordnung');
      if (k.id === 'druide' && !w.ordnung) o.wahlen.push('Urtümliche Ordnung');
      if (k.id === 'druide' && k.stufe >= 3 && !w.land) o.wahlen.push('Art des Landes');
      if (k.id === 'hexenmeister') fehlt('wahlen', anz(w.anrufungen), d.werte['Schauerliche Anrufungen'][k.stufe - 1], 'Anrufungen');
      if (k.id === 'zauberer' && k.stufe >= 2) fehlt('wahlen', anz(w.metamagie), k.stufe >= 17 ? 6 : k.stufe >= 10 ? 4 : 2, 'Metamagie');
      if (k.id === 'schurke' && !w.sprache) o.wahlen.push('Schurke: zusätzliche Sprache');
      if (k.id === 'waldlaeufer' && k.stufe >= 2) fehlt('wahlen', anz(w.sprachen), 2, 'Waldläufer: Sprachen');
      const z = R.zauberInfo(c, k);
      if (z) {
        fehlt('zauber', anz(w.tricks), z.tricks, `${n}: Zaubertricks`);
        if (z.buch) fehlt('zauber', anz(w.buch), z.buch, 'Zauberbuch');
        fehlt('zauber', anz(w.zauber), z.vorbereitet, `${n}: vorbereitete Zauber`);
        z.arkanum.forEach(g => { if (!w.arkanum?.[g]) o.zauber.push(`Arkanum ${g}. Grad`); });
      }
    });
    for (const t of b.talente) {
      const w = c.talentWahl[t.key] || {};
      if (t.name === 'Begabt') fehlt('wahlen', anz(w.uebungen), 3, `Begabt (${t.quelle})`);
      const def = DB.talentMap.get(t.name) || {};
      if (def.skillWahl) fehlt('wahlen', anz(w.uebungen), def.skillWahl.n, `${t.name}: Fertigkeiten`);
      if (def.expertiseWahl && !w.expertise) o.wahlen.push(`${t.name}: Expertise`);
      if (def.sprachWahl && !w.sprache) o.wahlen.push(`${t.name}: Sprache`);
      if (def.zauberAttr && !w.attr) o.wahlen.push(`${t.name}: Attribut zum Zauberwirken`);
      if (t.name === 'Attributswerterhöhung' && !(w.a1 && w.a2)) o.wahlen.push(`Attributswerterhöhung (${t.quelle})`);
      if ((t.name === 'Ringer' || DB.talentMap.get(t.name)?.kat === 'EPIC_BOON') && !w.a1) o.wahlen.push(`${t.name}: Attribut`);
      if (def.asi && R.asiAttribute(c, def).length > 1 && !w.a1) o.wahlen.push(`${t.name}: Attribut`);
      if (def.zauberWahl && !(w.trick && w.zauber)) o.zauber.push(`${t.name}: Zaubertrick und Zauber`);
      if (def.zauberFrei && !w.zauber) o.zauber.push(`${t.name}: Zauber`);
      if (def.werkzeugWahl) fehlt('wahlen', anz(w.werkzeuge), def.werkzeugWahl.n, `${t.name}: Werkzeuge`);
      if (def.zauberAuswahl) fehlt('zauber', anz(w.auswahl), auswahlZahl(def, b), `${t.name}: Zauber`);
      if (t.name === 'Eingeweihter der Magie') {
        if (!(t.liste || w.liste)) o.zauber.push(`Eingeweihter der Magie (${t.quelle}): Zauberliste`);
        fehlt('zauber', anz(w.tricks), 2, `Eingeweihter der Magie (${t.quelle}): Zaubertricks`);
        if (!w.attr) o.zauber.push(`Eingeweihter der Magie (${t.quelle}): Attribut`);
        if (!w.zauber) o.zauber.push(`Eingeweihter der Magie (${t.quelle}): Zauber 1. Grades`);
      }
    }
    if (!hg) o.hintergrund.push('Hintergrund wählen');
    if (c.hintergrund.id === 'eigen') {
      fehlt('hintergrund', anz(c.hintergrund.attribute), 3, 'Attribute');
      fehlt('hintergrund', anz(c.hintergrund.skills), 2, 'Fertigkeiten');
      if (!c.hintergrund.talent) o.hintergrund.push('Herkunftstalent');
    }
    if (hg && !hg.werkzeug) o.hintergrund.push('Werkzeug');
    if (!sp) o.spezies.push('Spezies wählen');
    else {
      if (sp.optionen && !c.spezies.option) o.spezies.push(sp.wahlName);
      if (sp.zauberAttr && !c.spezies.zauberAttr) o.spezies.push('Attribut zum Zauberwirken');
      if (sp.skillWahl && !c.spezies.skill) o.spezies.push('Fertigkeit');
      if (sp.skillWahl && sp.skillN > 1 && !c.spezies.skill2) o.spezies.push('Zweite Fertigkeit');
      if (sp.werkzeugWahl && !c.spezies.werkzeug) o.spezies.push('Werkzeug');
      if (sp.talentWahl && !c.spezies.talent) o.spezies.push('Herkunftstalent');
    }
    R.doppelteTalente(c).forEach(n => o[sp?.talentWahl && c.spezies.talent === n ? 'spezies' : 'wahlen'].push(`Talent „${n}“ ist doppelt gewählt`));
    fehlt('spezies', anz(c.sprachen), 2, 'Sprachen');
    R.doppelte(c).forEach(d => {
      const p = d.pfade[d.pfade.length - 1];
      const wo = d.art === 'zauber' ? 'zauber' : /^spezies|^sprachen/.test(p) ? 'spezies' : /^hintergrund/.test(p) ? 'hintergrund' : 'wahlen';
      o[wo].push(`„${d.name}“ ist doppelt (${d.quellen.join(' und ')})`);
    });
    fehlt('attribute', C.ATTR.filter(a => c.werte.zuweisung[a.id]).length, 6, 'Werte zuweisen');
    if (c.werte.methode === 'punkt' && punkte() > 27) o.attribute.push('Mehr als 27 Punkte verbraucht');
    if (hg) fehlt('attribute', C.ATTR.reduce((s, a) => s + (R.boostErlaubt(c, a.id) ? c.boost.werte[a.id] || 0 : 0), 0), 3, 'Hintergrundbonus verteilen');
    if (b.inv.muenzen < 0) o.ausruestung.push('Zu wenig Geld');
    if (b.inv.budget && b.inv.budget.rest < 0) o.ausruestung.push('Hintergrundpaket über 50 GM');
    if (!c.name.trim()) o.details.push('Name');
    if (!c.gesinnung) o.details.push('Gesinnung');
    return o;
  }

  // ---------- Zufälliger Charakter ----------
  const zufall = { stufe: null, klasse: '', spezies: '', unterklasse: '' };
  const eins = l => l[Math.floor(Math.random() * l.length)];
  // Bücher, aus denen gewürfelt wird. Abgewählte werden gemerkt, damit neue Pakete zunächst mitzählen.
  const ohneBuecher = new Set(laden('dnd.zufallohne', []));
  const zufallsBuecher = () => R.uniq([...DB.klassen, ...DB.unterklassen, ...DB.spezies, ...DB.hintergruende, ...DB.talente].map(buch))
    .sort((a, b) => ((BUECHER.indexOf(a) + 1) || 9) - ((BUECHER.indexOf(b) + 1) || 9));
  const erlaubtesBuch = x => !ohneBuecher.has(buch(x)) && !buecherAus.has(buch(x));
  // Gibt es in den gewählten Büchern nichts Passendes (z. B. Klassen), zählen alle.
  const ausBuechern = liste => { const l = liste.filter(erlaubtesBuch); return l.length ? l : liste; };
  const werteAusBuechern = werte => { const l = werte.filter(v => { const x = DB.talentMap.get(v) || DB.zauberMap.get(v); return !x || erlaubtesBuch(x); }); return l.length ? l : werte; };

  function zufallKarte() {
    const buecher = zufallsBuecher().filter(b => !buecherAus.has(b));
    const buchWahl = buecher.length < 2 ? '' : `<fieldset class="zufallbuecher"><legend>Aus diesen Büchern würfeln</legend>${buecher.map((b, i) => `<label><input type="checkbox" id="zufall-buch-${i}" data-zufallbuch="${esc(b)}"${ohneBuecher.has(b) ? '' : ' checked'}> ${esc(b)}</label>`).join('')}
      <small class="klein">Hat ein Buch zu etwas nichts zu bieten, etwa keine Klassen, wird dafür aus den anderen gewürfelt.</small></fieldset>`;
    const stufe = zufall.stufe || c.klassen[0].stufe;
    // Unterklassen gibt es erst ab Stufe 3 und nur zu einer fest gewählten Klasse.
    const unter = stufe >= 3 ? DB.unterklassen.filter(u => u.klasse === zufall.klasse).sort((a, b) => a.name.localeCompare(b.name, 'de')) : [];
    return karte('Zufälliger Charakter', `<div class="zeile">
      ${feld('Klasse', `<select id="zufall-klasse">${option('', 'Zufällig', zufall.klasse)}${optionen(DB.klassen, buch, k => option(k.id, k.name, zufall.klasse))}</select>`)}
      ${unter.length ? feld('Unterklasse', `<select id="zufall-unterklasse">${option('', 'Zufällig', zufall.unterklasse)}${optionen(unter, buch, u => option(u.name, u.name, zufall.unterklasse))}</select>`) : ''}
      ${feld('Spezies', `<select id="zufall-spezies">${option('', 'Zufällig', zufall.spezies)}${optionen(DB.spezies, buch, s => option(s.id || s.name, s.name, zufall.spezies))}</select>`)}
      ${feld('Stufe', `<select id="zufall-stufe">${Array.from({ length: 20 }, (_, n) => option(n + 1, String(n + 1), stufe)).join('')}</select>`)}
      <button class="primaer" data-act="zufall">Zufällig erstellen</button></div>
      ${buchWahl}
      <p class="klein">Legt einen neuen Charakter mit fertig getroffenen Entscheidungen und einem vorgefertigten Hintergrund an. Vorhandene Charaktere bleiben erhalten.</p>`);
  }

  // Füllt alle noch offenen Auswahlfelder der Schritte Spezies, Entscheidungen und Zauber. Jede Runde trifft eine
  // Entscheidung und liest die Felder neu ein, damit Abhängigkeiten und Sperren wie beim Klicken gelten.
  function zufallsEntscheidungen(haupt) {
    const fertig = new Set();
    for (let runde = 0; runde < 500; runde++) {
      const t = document.createElement('template');
      t.innerHTML = sSpezies() + sWahlen() + sZauber();
      const wahl = [...t.content.querySelectorAll('select[data-bind]')].find(s => {
        const pfad = s.dataset.bind;
        return !fertig.has(pfad) && (get(c, pfad) ?? '') === '' && [...s.options].some(o => o.value && !o.disabled);
      });
      if (wahl) {
        const pfad = wahl.dataset.bind, werte = werteAusBuechern([...wahl.options].filter(o => o.value && !o.disabled).map(o => o.value));
        // Attributsboni gehen möglichst auf die Hauptattribute der Klasse.
        const lieber = /\.a[12]$/.test(pfad) ? haupt.find(a => werte.includes(a) && R.berechne(c).att[a] < 19) : null;
        set(c, pfad, lieber || (/\.asi\./.test(pfad) && werte.includes('Attributswerterhöhung') && Math.random() < .5 ? 'Attributswerterhöhung' : eins(werte)));
        fertig.add(pfad);
        continue;
      }
      let gefuellt = false;
      for (const z of t.content.querySelectorAll('.zaehler')) {
        const max = Number(/\/\s*(\d+)/.exec(z.textContent)?.[1]);
        let n = z.nextElementSibling;
        while (n && !n.querySelector?.('input[data-list]')) n = n.nextElementSibling;
        const pfad = n?.querySelector('input[data-list]').dataset.list;
        if (!pfad) continue;
        const alle = [...t.content.querySelectorAll('input[data-list]')].filter(x => x.dataset.list === pfad);
        const gew = get(c, pfad) || [];
        let frei = werteAusBuechern(alle.filter(x => !x.disabled && !gew.includes(x.value)).map(x => x.value));
        // Beherrscht werden nur Waffen, die man sich zum Start leisten kann (keine Feuerwaffen für 250+ GM).
        if (/\.meisterschaft$/.test(pfad)) frei = frei.filter(n => R.preis(n) <= 7500);
        if (alle.filter(x => gew.includes(x.value)).length < max && frei.length) {
          set(c, pfad, [...gew, eins(frei)]); gefuellt = true; break;
        }
      }
      if (!gefuellt) return;
    }
  }

  function zufallsCharakter() {
    const stufe = zufall.stufe || c.klassen[0].stufe;
    const d = R.klasse(zufall.klasse) || eins(ausBuechern(DB.klassen));
    c = neu(); chars[c.id] = c;
    const alleUnter = DB.unterklassen.filter(u => u.klasse === d.id), unter = alleUnter.map(u => u.name);
    c.klassen = [{ id: d.id, stufe, unterklasse: stufe >= 3 && unter.length ? (unter.includes(zufall.unterklasse) ? zufall.unterklasse : eins(ausBuechern(alleUnter)).name) : '', wahlen: {} }];

    const basis = eins(ausBuechern(DB.hintergruende));
    c.hintergrund.id = basis.id;
    if (basis.werkzeugGruppe) {
      const weg = R.belegt(c, 'hintergrund.werkzeug');
      c.hintergrund.werkzeug = eins(C.WERKZEUGGRUPPEN[basis.werkzeugGruppe].filter(x => !weg.has(x)));
    }
    const talente = R.talentOptionen(basis);
    if (talente.length) c.hintergrund.talentOption = eins(werteAusBuechern(talente));

    const art = DB.spezies.find(s => (s.id || s.name) === zufall.spezies) || eins(ausBuechern(DB.spezies));
    c.spezies.id = art.id || art.name;
    if (art.optionen) c.spezies.option = eins(art.optionen).name;
    c.spezies.groesse = art.groessen.length > 1 ? eins(art.groessen) : '';

    // Standardsatz in der für die Klasse empfohlenen Verteilung, Hintergrundbonus auf die stärksten Attribute.
    C.ATTR.forEach((a, i) => c.werte.zuweisung[a.id] = d.standard[i]);
    const wert = a => (d.haupt.includes(a) ? 100 : 0) + c.werte.zuweisung[a];
    const [erstes, zweites] = [...R.hintergrund(c).attribute].sort((a, b) => wert(b) - wert(a));
    c.boost.werte = { [erstes]: 2, [zweites]: 1 };

    c.name = window.NAMEN.wuerfle({ spezies: R.spezies(c)?.name });
    c.gesinnung = eins(C.GESINNUNGEN.filter(g => !/böse/i.test(g)));
    filter.zauber = '';
    zufallsEntscheidungen(d.haupt);
    // Spätere feste Gaben (z. B. durch ein Talent) können eine frühere Wahl verdoppeln: diese neu treffen.
    for (let i = 0; i < 3 && R.doppelte(c).length; i++) {
      R.doppelte(c).forEach(x => {
        const pfad = x.pfade[0], ist = get(c, pfad);
        if (Array.isArray(ist)) set(c, pfad, ist.filter(n => n !== x.name)); else if (ist) set(c, pfad, '');
      });
      zufallsEntscheidungen(d.haupt);
    }
    zufallsAusruestung(d);
    Object.assign(c, window.Beschreibung.wuerfle(c));
    schritt = 'bogen';
  }

  // Startausrüstung passend zur Waffenbeherrschung: Enthält keine Option alle beherrschten Waffen, wird statt
  // dessen das Gold genommen und Option A mit diesen Waffen nachgekauft.
  function zufallsAusruestung(d) {
    const waffen = R.uniq(c.klassen.flatMap(k => k.wahlen.meisterschaft || []));
    const mitSachen = d.ausruestung.map((o, i) => o.items.length ? i : -1).filter(i => i >= 0);
    const passend = mitSachen.filter(i => waffen.every(w => d.ausruestung[i].items.some(([n]) => n === w)));
    const gold = d.ausruestung.findIndex(o => !o.items.length);
    if (passend.length || gold < 0 || !mitSachen.length) { const l = passend.length ? passend : mitSachen; c.ausruestung.klasse = l.length ? eins(l) : 0; return; }
    c.ausruestung.klasse = gold;
    const g = n => DB.gegenstandMap.get(n);
    const vorbild = d.ausruestung[mitSachen[0]].items.map(([n, m]) => [/^\$(instrument|werkzeug)$/.test(n) ? c.klassen[0].wahlen.werkzeuge?.[0] : n, m]).filter(([n]) => n);
    const munition = R.uniq(waffen.map(w => {
      const art = /Geschosse \([^)]*, (Pfeil|Bolzen|Kugel|Blasrohrpfeil)\)/.exec(g(w)?.waffe?.eigenschaften || '')?.[1];
      return art === 'Pfeil' ? 'Pfeile' : art === 'Bolzen' ? 'Bolzen' : art === 'Blasrohrpfeil' ? 'Pfeile (Blasrohr)' : art ? (/Schleuder/.test(w) ? 'Munition (Schleuder)' : 'Munition (Feuerwaffe)') : null;
    }).filter(Boolean));
    const behaelter = [munition.includes('Pfeile') && 'Köcher', munition.includes('Bolzen') && 'Behälter, Armbrustbolzen'].filter(Boolean);
    const rest = vorbild.filter(([n]) => !g(n)?.waffe && g(n)?.typ !== 'Munition' && n !== 'Köcher');
    // Reihenfolge = Vorrang, falls das Gold nicht für alles reicht.
    const liste = [...waffen.map(w => [w, vorbild.find(([n]) => n === w)?.[1] || 1]), ...munition.map(n => [n, 1]),
      ...rest.filter(([n]) => g(n)?.ruestung), ...behaelter.map(n => [n, 1]), ...rest.filter(([n]) => !g(n)?.ruestung)];
    for (const [name, menge] of liste) {
      c.kauf.push({ name, menge, ...(name === 'Heiliges Symbol' && { km: 500 }) });
      if (R.berechne(c).inv.muenzen < 0) c.kauf.pop();
    }
  }

  // ---------- Schritt: Klasse ----------
  function sKlasse() {
    const gesamt = R.gesamtstufe(c);
    // Die Inhalte stehen gleich beim Öffnen oben, damit man die Buchdatei nicht suchen muss.
    return sInhalte() + zufallKarte() + c.klassen.map((k, i) => {
      const d = R.klasse(k.id);
      const andere = c.klassen.filter((_, j) => j !== i).map(x => x.id);
      const unter = DB.unterklassen.filter(u => u.klasse === k.id).sort((a, b) => a.name.localeCompare(b.name, 'de')).map(u => [u.name, u.name, false, buch(u)]);
      return karte(c.klassen.length > 1 ? (i === 0 ? 'Startklasse' : 'Zusatzklasse') : 'Klasse', `
        <div class="zeile">
          ${feld('Klasse', `<select data-klasse="${i}" id="f-klasse-${i}">${optionen(DB.klassen, buch, x => option(x.id, x.name, k.id, andere.includes(x.id)))}</select>`)}
          ${feld('Stufe', select(`klassen.${i}.stufe`, Array.from({ length: 20 }, (_, n) => [n + 1, String(n + 1), gesamt - k.stufe + n + 1 > 20]), null, 'data-num'))}
          ${k.stufe >= 3 ? feld('Unterklasse', select(`klassen.${i}.unterklasse`, unter)) : ''}
          ${i > 0 ? `<button data-act="klasse-weg" data-i="${i}">Entfernen</button>` : ''}
        </div>
        <p class="klein">Trefferpunktewürfel W${d.tw} · Hauptattribut ${d.haupt.map(attrName).join(d.hauptOder ? ' oder ' : ' und ')} · Rettungswürfe ${d.rettung.map(attrName).join(', ')}</p>
        ${details('Klassenmerkmale bis Stufe ' + k.stufe, R.merkmale({ klassen: [k] }).map(m => details(`${esc(m.quelle)}: ${esc(m.name)}`, md(m.text))).join(''))}`);
    }).join('') + (c.klassen.length < DB.klassen.length && gesamt < 20 ? `<button data-act="klasse-neu">+ Klassenkombination (weitere Klasse)</button>` : '') +
      (gesamt > 1 ? karte('Trefferpunkte ab Stufe 2', tpBlock()) : '');
  }

  function tpBlock() {
    const b = R.berechne(c);
    return `<div class="zeile">${feld('Methode', select('tp.modus', [['fix', 'Fester Wert'], ['wurf', 'Würfeln']], null))}<strong>TP-Maximum: ${b.tp.tp}</strong>
      ${c.tp.modus === 'wurf' ? `<button data-act="tp-wuerfeln">Fehlende würfeln</button>` : ''}</div>` +
      (c.tp.modus === 'wurf' ? `<p class="klein">Trage deine Würfelergebnisse ein oder würfle hier (ohne KON-Modifikator). Leere Felder zählen mit dem festen Wert.</p><div class="zeile">${b.tp.zeilen.slice(1).map(z =>
        feld(`${esc(z.klasse)} ${z.stufe} (W${z.tw})`, eingabe(`tp.wuerfe.${z.key}`, 'number', `min="1" max="${z.tw}" data-max="${z.tw}"`), 'schmal')).join('')}</div>` : '');
  }

  // ---------- Schritt: Hintergrund ----------
  function sHintergrund() {
    const h = c.hintergrund, hg = R.hintergrund(c);
    const hgKnopf = x => `<button class="chip${h.id === x.id ? ' an' : ''}" data-act="hg" data-id="${esc(x.id)}">${esc(x.name)}</button>`;
    const wahl = karte('Hintergrund', knoepfe(DB.hintergruende, hgKnopf) + `<div class="chips eigen">${hgKnopf({ id: 'eigen', name: 'Eigener Hintergrund' })}</div>`);
    const herkunftstalente = R.herkunftstalente().map(talentOption);
    if (h.id === 'eigen') {
      return wahl + karte('Eigener Hintergrund (Spielleiterhandbuch 2024)', `
        ${feld('Name des Hintergrunds', eingabe('hintergrund.name', 'text', 'placeholder="z. B. Leuchtturmwärter"'))}
        <h4>1. Drei Attribute</h4>${attrAuswahl()}
        <h4>2. Ein Herkunftstalent</h4>${select('hintergrund.talent', talentFrei(herkunftstalente, 'hg'))}
        ${h.talent ? md(DB.talentMap.get(h.talent)?.text || '') : ''}
        <h4>3. Zwei Fertigkeiten</h4>${auswahl('hintergrund.skills', Object.keys(C.FERTIGKEITEN), 2)}
        <h4>4. Ein Werkzeug</h4>${select('hintergrund.werkzeug', C.WERKZEUGE)}
        <p class="klein">5. Die Ausrüstung im Wert von 50 GM stellst du im Schritt „Ausrüstung“ zusammen.</p>`);
    }
    if (!hg) return wahl;
    const basis = DB.hintergruende.find(x => x.id === h.id), wahlTalente = R.talentOptionen(basis);
    return wahl + karte(esc(hg.name), `
      <dl><dt>Attribute</dt><dd>${hg.attribute.map(attrName).join(', ')}</dd>
      <dt>Talent</dt><dd>${esc(hg.talent)}${hg.talentListe ? ` (${esc(R.klasse(hg.talentListe)?.name)})` : ''}</dd>
      <dt>Fertigkeiten</dt><dd>${hg.skills.map(esc).join(', ')}</dd></dl>
      ${wahlTalente.length ? feld('Talent wählen', `<select data-bind="hintergrund.talentOption" id="f-hintergrund.talentOption">${optionen(talentFrei(wahlTalente.map(n => talentOption(DB.talentMap.get(n))), 'hg'), t => t[3], t => option(t[0], t[1], hg.talent, t[2]))}</select>`) : ''}
      ${basis.werkzeugGruppe ? feld('Werkzeug', select('hintergrund.werkzeug', C.WERKZEUGGRUPPEN[basis.werkzeugGruppe])) : `<p>Werkzeug: ${esc(hg.werkzeug)}</p>`}
      ${details('Talent: ' + esc(hg.talent), md(DB.talentMap.get(hg.talent)?.text || ''))}`);
  }
  const attrAuswahl = () => {
    const gew = c.hintergrund.attribute || [];
    return `<div class="zaehler ${gew.length === 3 ? 'ok' : 'offen'}">${gew.length} / 3 gewählt</div><div class="chips">${C.ATTR.map((a, i) => {
      const an = gew.includes(a.id), weg = !an && gew.length >= 3;
      return `<label class="chip${an ? ' an' : ''}${weg ? ' aus' : ''}"><input type="checkbox" id="a-${i}" data-list="hintergrund.attribute" value="${a.id}"${an ? ' checked' : ''}${weg ? ' disabled' : ''}>${a.name}</label>`;
    }).join('')}</div>`;
  };

  // ---------- Schritt: Spezies ----------
  function sSpezies() {
    const sp = R.spezies(c);
    let out = karte('Spezies', knoepfe(DB.spezies, s => `<button class="chip${sp?.name === s.name ? ' an' : ''}" data-act="spezies" data-id="${esc(s.id || s.name)}">${esc(s.name)}</button>`));
    if (sp) {
      const herkunft = R.herkunftstalente().map(talentOption);
      out += karte(esc(sp.name), `
        <div class="zeile">${sp.groessen.length > 1 ? feld('Größenkategorie', select('spezies.groesse', sp.groessen, null)) : `<p>Größe: ${esc(sp.groessen[0])}</p>`}
        <p>Bewegungsrate: ${String(sp.tempo).replace('.', ',')} m</p>${sp.dunkelsicht ? `<p>Dunkelsicht: ${sp.dunkelsicht} m</p>` : ''}</div>
        ${sp.optionen ? `<h4>${esc(sp.wahlName)}</h4><div class="optionen">${sp.optionen.map(o => `<button class="option${c.spezies.option === o.name ? ' an' : ''}" data-act="sp-option" data-id="${esc(o.name)}"><strong>${esc(o.name)}</strong><span>${esc(o.text)}</span></button>`).join('')}</div>` : ''}
        ${sp.zauberAttr ? feld('Attribut zum Zauberwirken', select('spezies.zauberAttr', [['int', 'Intelligenz'], ['wis', 'Weisheit'], ['cha', 'Charisma']])) : ''}
        ${sp.skillWahl === 'alles' ? feld('Fertigkeit oder Werkzeug', select('spezies.skill', [...Object.keys(C.FERTIGKEITEN), ...C.WERKZEUGE]))
          : sp.skillWahl ? feld('Fertigkeit', select('spezies.skill', sp.skillWahl.filter(x => x !== c.spezies.skill2))) : ''}
        ${sp.skillN > 1 ? feld('Zweite Fertigkeit', select('spezies.skill2', sp.skillWahl.filter(x => x !== c.spezies.skill))) : ''}
        ${sp.werkzeugWahl ? feld('Werkzeug', select('spezies.werkzeug', C.WERKZEUGE)) : ''}
        ${sp.trickWahl ? feld('Zaubertrick (Feengabe)', select('spezies.trick', R.uniq([sp.trickStandard, ...R.zauberliste(sp.trickWahl, 0, 0).map(x => x.name)]), null)) : ''}
        ${sp.talentWahl ? feld('Herkunftstalent', select('spezies.talent', talentFrei(herkunft, 'spezies'))) : ''}
        <h4>Merkmale</h4>${(sp.merkmale || []).map(m => `<p><strong>${esc(m.name)}${m.ab > 1 ? ` (ab Stufe ${m.ab})` : ''}:</strong> ${esc(m.text)}</p>`).join('')}`);
    }
    return out + karte('Sprachen', `<p class="klein">Gemeinsprache plus zwei Standardsprachen.</p>${auswahl('sprachen', C.SPRACHEN_STANDARD, 2)}`);
  }

  // ---------- Schritt: Attributswerte ----------
  const KOSTEN = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
  const punkte = () => C.ATTR.reduce((s, a) => s + (KOSTEN[c.werte.zuweisung[a.id]] || 0), 0);
  const w = n => 1 + Math.floor(Math.random() * n);

  function sAttribute() {
    const m = c.werte.methode, b = R.berechne(c), hg = R.hintergrund(c);
    const methoden = [['standard', 'Standardsatz'], ['wurf', 'Website würfeln lassen'], ['eigen', 'Eigene Würfe eintragen'], ['punkt', 'Punktkosten'], ['frei', 'Freie Eingabe']];
    let kopf = `<div class="chips">${methoden.map(([v, l]) => `<button class="chip${m === v ? ' an' : ''}" data-act="methode" data-id="${v}">${l}</button>`).join('')}</div>`;
    if (m === 'wurf') kopf += `<p><button data-act="attr-wuerfeln">${c.werte.wurfDetails.length ? 'Neu würfeln' : '6 × 4W6 würfeln'}</button></p>
      <div class="zeile">${c.werte.wurfDetails.map(d => `<div class="wurf"><strong>${d.summe}</strong><span>${d.w.map((x, i) => i === 3 ? `<s>${x}</s>` : x).join(' · ')}</span></div>`).join('')}</div>`;
    if (m === 'eigen') kopf += `<p class="klein">Trage deine sechs gewürfelten Ergebnisse (3–18) ein und weise sie unten zu.</p><div class="zeile">${[0, 1, 2, 3, 4, 5].map(i => feld('Wurf ' + (i + 1), eingabe(`werte.pool.${i}`, 'number', 'min="3" max="18" data-max="18"'), 'schmal')).join('')}</div>`;
    if (m === 'punkt') kopf += `<div class="zaehler ${punkte() <= 27 ? 'ok' : 'offen'}">${punkte()} / 27 Punkte verbraucht</div>`;
    if (m === 'standard' && c.klassen[0]) kopf += `<p><button data-act="vorschlag">Vorschlag für ${esc(R.klasse(c.klassen[0].id).name)} übernehmen</button></p>`;

    const pool = c.werte.pool.map(Number).filter(Boolean);
    const zuweisung = a => {
      const v = c.werte.zuweisung[a.id];
      if (m === 'frei') return eingabe(`werte.zuweisung.${a.id}`, 'number', 'min="1" max="20" data-max="20"');
      if (m === 'punkt') return select(`werte.zuweisung.${a.id}`, Object.keys(KOSTEN).map(Number).map(x => [x, `${x} (${KOSTEN[x]} P.)`]), '–', 'data-num');
      const andere = C.ATTR.filter(x => x.id !== a.id).map(x => Number(c.werte.zuweisung[x.id])).filter(Boolean);
      const rest = [...pool];
      andere.forEach(x => { const i = rest.indexOf(x); if (i >= 0) rest.splice(i, 1); });
      return select(`werte.zuweisung.${a.id}`, R.uniq(rest).sort((x, y) => y - x).map(x => [x, x]), v ? `– (${v} zurücklegen)` : '–', 'data-num');
    };
    const summe = C.ATTR.reduce((s, a) => s + (R.boostErlaubt(c, a.id) ? c.boost.werte[a.id] || 0 : 0), 0);
    const bonusKnoepfe = a => {
      if (!hg) return '';
      const erlaubt = R.boostErlaubt(c, a.id), ist = erlaubt ? c.boost.werte[a.id] || 0 : 0;
      return `<div class="bonus" role="group" aria-label="Hintergrundbonus ${a.name}">${[0, 1, 2].map(n =>
        `<button class="chip${ist === n ? ' an' : ''}" id="b-${a.id}-${n}" data-act="bonus" data-id="${a.id}" data-n="${n}" aria-pressed="${ist === n}"${erlaubt ? '' : ' disabled'}>${n ? '+' + n : '–'}</button>`).join('')}</div>`;
    };
    const bonusInfo = hg ? `<div class="zaehler ${summe === 3 ? 'ok' : 'offen'}">Hintergrundbonus (${esc(hg.name)}): ${summe} / 3 Punkte verteilt</div>
      <p class="klein">Direkt am Attribut wählen und jederzeit ändern: einmal +2 und einmal +1, oder dreimal +1.</p>
      ${hg.id === 'eigen' ? '' : `<label class="klein"><input type="checkbox" data-frei id="f-frei"${c.boost.frei ? ' checked' : ''}> Bonus frei auf alle Attribute verteilen (Hausregel; sonst nur ${hg.attribute.map(attrName).join(', ')})</label>`}`
      : '<p class="hinweis">Wähle einen Hintergrund, um den Bonus zu verteilen.</p>';
    return karte('Attributswerte', kopf) + karte('Zuweisen', `${bonusInfo}<div class="attribute">${C.ATTR.map(a => `<div class="attr"><h4>${a.name}</h4>${zuweisung(a)}
      ${bonusKnoepfe(a)}<div class="gross">${b.att[a.id]}</div><div>${R.vz(R.mod(b.att[a.id]))}</div></div>`).join('')}</div>
      <p class="klein">Große Zahl: Endwert inklusive Hintergrund, Talenten und Klassenmerkmalen.</p>`) + attributErklaerung();
  }

  // Wortlaut aus der SRD 5.2.1, Tabellen „Attributsbeschreibungen“ und „Beispiele für Attributswürfe“.
  const ATTR_INFO = {
    str: ['Körperliche Kraft', 'etwas zu heben, zu schieben, zu ziehen oder zu zerstören'],
    dex: ['Beweglichkeit, Reflexe und Gleichgewichtssinn', 'sich geschickt, rasch oder leise zu bewegen'],
    con: ['Gesundheit und Ausdauer', 'die normalen körperlichen Grenzen zu überwinden'],
    int: ['Logisches Denken und Erinnerungsvermögen', 'zu überlegen oder sich zu erinnern'],
    wis: ['Wahrnehmungsvermögen und Geisteskraft', 'Dinge in der Umgebung oder am Verhalten von Kreaturen zu bemerken'],
    cha: ['Selbstvertrauen, Selbstsicherheit, Charme', 'Kreaturen zu beeinflussen, zu unterhalten oder zu täuschen']
  };
  const ATTR_RETTUNG = { str: 'direkter Gewalt physisch zu widerstehen', dex: 'einer Gefahr auszuweichen', con: 'eine giftige Gefahr zu überstehen',
    int: 'eine Illusion als solche zu erkennen', wis: 'einem mentalen Angriff zu widerstehen', cha: 'die eigene Identität zu behaupten' };
  function attributErklaerung() {
    const klassen = (test, stern) => DB.klassen.filter(test).map(k => k.name + (stern && k.hauptOder ? '*' : '')).sort((a, b) => a.localeCompare(b, 'de')).join(', ') || '–';
    return karte('Was die Attribute beeinflussen', `<div class="attrinfo">${C.ATTR.map(a => {
      const f = Object.keys(C.FERTIGKEITEN).filter(n => C.FERTIGKEITEN[n] === a.id);
      return `<div><strong>${a.name}</strong><br>${ATTR_INFO[a.id][0]}.<br><em>Attributswurf:</em> um ${ATTR_INFO[a.id][1]}.<br><em>Rettungswurf:</em> um ${ATTR_RETTUNG[a.id]}.<br>${a.id === 'con' ? 'Auch nötig, um die <strong>Konzentration</strong> auf einen Zauber aufrechtzuerhalten, wenn du Schaden erleidest (SG 10 oder der halbe Schaden, falls höher, höchstens SG 30).<br>' : ''}<span class="klein">Fertigkeiten: ${f.join(', ') || 'keine'}</span><br><em>Hauptattribut:</em> ${klassen(k => k.haupt.includes(a.id), true)}</div>`;
    }).join('')}</div>
      <p class="klein">* Kämpfer wählen Stärke oder Geschicklichkeit. Würfelbeispiele: Systemreferenzdokument 5.2.1.</p>`);
  }

  // ---------- Schritt: Entscheidungen ----------
  function sWahlen() {
    const b = R.berechne(c);
    const quellen = R.fertigkeitsquellen(c);
    let out = '';
    c.klassen.forEach((k, i) => {
      const t = klassenBloecke(k, i, b, quellen, true).map(x => x.html).join('');
      if (t) out += karte(`${esc(R.klasse(k.id).name)} (Stufe ${k.stufe})`, t);
    });
    out += b.talente.map(t => talentKarte(t, quellen)).join('');
    return out || karte('', '<p>Hier gibt es für diesen Charakter nichts zu wählen.</p>');
  }

  function klassenBloecke(k, i, b, quellen, mitTricks) {
    const ohne = q => quellen.filter(x => x.quelle !== q).map(x => x.s);
      const d = R.klasse(k.id), p = i === 0 ? d : d.multi, base = `klassen.${i}.wahlen`, wk = k.wahlen;
      const bloecke = [];
      // n = Anzahl der Wahlplätze; wächst sie beim Stufenaufstieg, ist etwas Neues zu wählen.
      const block = (key, n, html) => bloecke.push({ key, n, html });
      const nSkills = i === 0 ? d.skills.n : d.multi.skills || 0;
      if (nSkills) block('skills', nSkills, `<h4>Fertigkeiten</h4>${auswahl(base + '.skills', d.skills.liste, nSkills, ohne('k' + i))}`);
      if (p.werkzeugWahl) block('werkzeug', p.werkzeugWahl.n, `<h4>Werkzeug / Instrument</h4>${auswahl(base + '.werkzeuge', C.WERKZEUGGRUPPEN[p.werkzeugWahl.gruppe], p.werkzeugWahl.n)}`);
      if (k.id === 'barbar' && k.stufe >= 3) block('urwissen', 1, feld('Urwissen: weitere Fertigkeit', select(base + '.urwissen', d.skills.liste.filter(x => !ohne('urwissen' + i).includes(x)))));
      if (k.id === 'barde' && k.stufe >= 3 && k.unterklasse === 'Schule des Wissens') block('wissen', 3, `<h4>Zusätzliches Wissen</h4>${auswahl(base + '.wissen', Object.keys(C.FERTIGKEITEN), 3, ohne('wissen' + i))}`);
      if (R.expertisePlaetze(k)) {
        let liste = R.geuebteFertigkeiten(c);
        if (k.id === 'magier') liste = liste.filter(x => ['Arkane Kunde', 'Geschichte', 'Heilkunde', 'Nachforschungen', 'Naturkunde', 'Religion'].includes(x));
        block('expertise', R.expertisePlaetze(k), `<h4>Expertise</h4>${liste.length ? auswahl(base + '.expertise', liste, R.expertisePlaetze(k)) : '<p>Wähle zuerst Fertigkeiten.</p>'}`);
      }
      if (k.id === 'kleriker') block('ordnung', 1, feld('Göttliche Ordnung', select(base + '.ordnung', [['Beschützer', 'Beschützer (Kriegswaffen, schwere Rüstung)'], ['Thaumaturg', 'Thaumaturg (+1 Zaubertrick, Wissensbonus)']])));
      if (k.id === 'druide') block('ordnung', 1, feld('Urtümliche Ordnung', select(base + '.ordnung', [['Magier', 'Magier (+1 Zaubertrick, Wissensbonus)'], ['Wächter', 'Wächter (Kriegswaffen, mittelschwere Rüstung)']])));
      if (k.id === 'druide' && k.stufe >= 3) block('land', 1, feld('Zirkel des Landes: Art des Landes', select(base + '.land', Object.keys(C.LAENDER))));
      R.stilPlaetze(k).forEach(pl => {
        const andere = b.talente.filter(x => x.key !== `stil-${k.id}-${pl}`).map(x => x.name);
        const stile = DB.talente.filter(x => x.kat === 'FIGHTING_STYLE').map(x => [x.name, x.name, andere.includes(x.name), buch(x)]);
        if (k.id === 'paladin') stile.push(['zauberkrieger', 'Gesegneter Krieger (2 Klerikerzaubertricks)']);
        if (k.id === 'waldlaeufer') stile.push(['zauberkrieger', 'Druidischer Krieger (2 Druidenzaubertricks)']);
        const s = wk.kampfstil?.[pl];
        block('stil' + pl, 1, feld('Kampfstil', select(`${base}.kampfstil.${pl}`, stile)) + (s && s !== 'zauberkrieger' ? md(DB.talentMap.get(s)?.text || '') : '')
          // Die beiden Zaubertricks gleich beim Kampfstil wählen (im Reiter „Zauber“ stehen sie auch).
          + (mitTricks && s === 'zauberkrieger' ? kriegerTrickWahl(k, base) : ''));
      });
      if (d.meisterschaft) {
        const ueb = R.ruestungsuebungen(c).waffen;
        const waffen = DB.gegenstaende.filter(g => g.waffe && (!d.meisterschaftNah || !g.waffe.fern) && (!g.waffe.kriegs || ueb.includes('kriegs') || /Finesse|Leicht/.test(g.waffe.eigenschaften)));
        block('meisterschaft', d.meisterschaft[k.stufe - 1], `<h4>Waffenbeherrschung</h4>${auswahl(base + '.meisterschaft', waffen.map(g => g.name), d.meisterschaft[k.stufe - 1], [], Object.fromEntries(waffen.map(g => [g.name, `${g.waffe.beherrschung} · ${g.waffe.schaden} ${g.waffe.art}`])))}`);
      }
      if (k.id === 'hexenmeister') {
        const max = d.werte['Schauerliche Anrufungen'][k.stufe - 1];
        const gew = wk.anrufungen || [];
        let t = `<h4>Schauerliche Anrufungen</h4><div class="zaehler ${gew.length === max ? 'ok' : 'offen'}">${gew.length} / ${max} gewählt</div><div class="optionen">` + C.ANRUFUNGEN.map((a, n) => {
          const erlaubt = k.stufe >= a.ab && (!a.braucht || gew.includes(a.braucht));
          const an = gew.includes(a.name);
          if (!erlaubt && !an) return '';
          return `<label class="option${an ? ' an' : ''}"><input type="checkbox" id="inv-${n}" data-list="${base}.anrufungen" value="${esc(a.name)}"${an ? ' checked' : ''}${!an && gew.length >= max ? ' disabled' : ''}><strong>${esc(a.name)}</strong><span>${esc(a.text)}</span></label>`;
        }).join('') + '</div>';
        gew.forEach((n, j) => {
          if (n === 'Lektionen der Ältesten') t += feld('Lektionen der Ältesten: Herkunftstalent', select(`${base}.invTalent.${j}`, talentFrei(R.herkunftstalente().map(talentOption), `inv-${j}`)));
        });
        block('anrufungen', max, t);
      }
      if (k.id === 'zauberer' && k.stufe >= 2) {
        const max = k.stufe >= 17 ? 6 : k.stufe >= 10 ? 4 : 2;
        block('metamagie', max, `<h4>Metamagie</h4>${auswahl(base + '.metamagie', C.METAMAGIE.map(x => x.name), max, [], Object.fromEntries(C.METAMAGIE.map(x => [x.name, `${x.kosten} Zaubereipunkte: ${x.text}`])))}`);
      }
      if (k.id === 'schurke') block('sprache', 1, feld('Zusätzliche Sprache', select(base + '.sprache', [...C.SPRACHEN_STANDARD, ...C.SPRACHEN_SELTEN.filter(x => x !== 'Diebessprache')])));
      if (k.id === 'waldlaeufer' && k.stufe >= 2) block('sprachen', 2, `<h4>Zwei Sprachen</h4>${auswahl(base + '.sprachen', [...C.SPRACHEN_STANDARD, ...C.SPRACHEN_SELTEN], 2, c.sprachen)}`);
      (d.auswahlen || []).forEach(a => {
        const max = R.wahlAnzahl(k, a);
        if (max) block(a.key, max, `<h4>${esc(a.titel)}</h4>${auswahl(`${base}.${a.key}`, a.gruppen.filter(g => k.stufe >= g.ab).flatMap(g => g.werte), max)}`);
      });
      const uk = R.unterklasseVon(k);
      if (uk?.wahl) block(uk.wahl.key, 1, feld(uk.wahl.titel, select(`${base}.${uk.wahl.key}`, uk.wahl.optionen.map(x => x.name))));
      if (uk?.auswahl) {
        const a = uk.auswahl, max = R.wahlAnzahl(k, a);
        if (max) block(a.key, max, `<h4>${esc(a.titel)}</h4>${auswahl(`${base}.${a.key}`, a.optionen.map(x => x.name), max, a.skills ? quellen.filter(x => x.quelle !== 'uk' + i).map(x => x.s) : [], Object.fromEntries(a.optionen.map(x => [x.name, x.text || ''])))}`
          + (wk[a.key] || []).map(n => { const x = a.optionen.find(y => y.name === n); return x?.text ? details(esc(n), md(x.text)) : ''; }).join(''));
      }
      R.ASI_STUFEN(k).forEach(s => {
        const epic = s === 19;
        const genommen = R.vergebeneTalente(c, `asi-${k.id}-${s}`);
        // Voraussetzungen: Folgetalente nur mit dem Grundtalent, höchstens ein Drachenmal.
        const andere = b.talente.filter(x => x.key !== `asi-${k.id}-${s}`).map(x => DB.talentMap.get(x.name)).filter(Boolean);
        const erfuellt = x => (!x.braucht || andere.some(y => y.name === x.braucht)) && (!x.brauchtKat || andere.some(y => y.kat === x.brauchtKat)) && (x.kat !== 'MARK' || !andere.some(y => y.kat === 'MARK'));
        const gew = wk.asi?.[s];
        const liste = DB.talente.filter(x => x.name === gew || (erfuellt(x) && (epic ? x.kat !== 'FIGHTING_STYLE' || d.kampfstil : ['GENERAL', 'ORIGIN', 'DARK', 'MARK'].includes(x.kat) || (x.kat === 'FIGHTING_STYLE' && d.kampfstil))));
        block('asi-' + s, 1, feld(`Stufe ${s}: ${epic ? 'Epische Gabe / Talent' : 'Talent'}`, select(`${base}.asi.${s}`, liste.map(x => { const t = talentOption(x); t[2] = genommen.includes(x.name); return t; }))));
      });
      return bloecke;
  }

  function talentKarte(t, quellen, ohneAttr = false) {
    const def = DB.talentMap.get(t.name), base = `talentWahl.${t.key}`, w = c.talentWahl[t.key] || {};
    let inner = '';
    const attrs = (ids) => ids.map(x => [x, attrName(x)]);
    if (ohneAttr && (t.name === 'Attributswerterhöhung' || t.name === 'Ringer' || def?.kat === 'EPIC_BOON')) return '';
    if (t.name === 'Attributswerterhöhung') inner = `<div class="zeile">${feld('+1 auf', select(base + '.a1', attrs(C.ATTR.map(a => a.id))))}${feld('+1 auf', select(base + '.a2', attrs(C.ATTR.map(a => a.id))))}</div><p class="klein">Zweimal dasselbe Attribut = +2.</p>`;
    else if (t.name === 'Ringer') inner = feld('+1 auf', select(base + '.a1', attrs(['str', 'dex'])));
    else if (def?.kat === 'EPIC_BOON') inner = feld('+1 auf', select(base + '.a1', attrs(C.ATTR.map(a => a.id))));
    else if (t.name === 'Begabt') {
      const belegt = quellen.filter(x => x.quelle !== t.key).map(x => x.s);
      inner = auswahl(base + '.uebungen', [...Object.keys(C.FERTIGKEITEN), ...C.WERKZEUGE], 3, belegt);
    } else if (t.name === 'Eingeweihter der Magie') return '';
    else {
      const belegt = quellen.filter(x => x.quelle !== t.key).map(x => x.s);
      const alle = Object.keys(C.FERTIGKEITEN);
      if (def?.skillWahl) inner += `<h4>Fertigkeiten</h4>${auswahl(base + '.uebungen', def.skillWahl.liste || alle, def.skillWahl.n, belegt)}`;
      if (def?.expertiseWahl) inner += feld('Expertise in', select(base + '.expertise', R.geuebteFertigkeiten(c)));
      if (def?.werkzeugWahl) inner += `<h4>Werkzeuge</h4>${auswahl(base + '.werkzeuge', C.WERKZEUGGRUPPEN[def.werkzeugWahl.gruppe], def.werkzeugWahl.n)}`;
      if (def?.sprachWahl) inner += feld('Zusätzliche Sprache', select(base + '.sprache', [...C.SPRACHEN_STANDARD, ...C.SPRACHEN_SELTEN].filter(x => !c.sprachen.includes(x))));
      if (def?.zauberAttr) inner += feld('Attribut zum Zauberwirken', select(base + '.attr', attrs(['int', 'wis', 'cha'])));
      if (def?.asi && !ohneAttr) { const a = R.asiAttribute(c, def); inner += a.length > 1 ? feld('+1 auf', select(base + '.a1', attrs(a))) : `<p>+1 ${attrName(a[0])}</p>`; }
      if (!inner) return '';
    }
    return karte(`${esc(t.name)} <small>(${esc(t.quelle)})</small>`, inner);
  }

  // ---------- Schritt: Zauber ----------
  const kriegerTrickWahl = (k, base) => `<h4>Kampfstil: 2 ${k.id === 'paladin' ? 'Klerikerzaubertricks' : 'Druidenzaubertricks'}</h4>${zauberWahl(base + '.kriegerTricks', R.zauberliste([k.id === 'paladin' ? 'kleriker' : 'druide'], 0, 0), 2)}`;

  function klassenZauber(k, i) {
      const d = R.klasse(k.id), z = R.zauberInfo(c, k), base = `klassen.${i}.wahlen`, wk = k.wahlen;
      let t = '';
      if (z) {
        const pl = z.maxGrad;
        if (z.tricks) t += `<h4>Zaubertricks</h4>${zauberWahl(base + '.tricks', R.zauberliste([z.trickListe], 0, 0, z.extra), z.tricks)}`;
        if (z.buch) {
          t += `<h4>Zauberbuch</h4>${zauberWahl(base + '.buch', R.zauberliste(['magier'], 1, pl, z.extra), z.buch)}
            <h4>Vorbereitete Zauber (aus dem Zauberbuch)</h4>${zauberWahl(base + '.zauber', (wk.buch || []).map(n => DB.zauberMap.get(n)).filter(x => x && x.stufe <= pl), z.vorbereitet)}`;
        } else t += `<h4>Vorbereitete Zauber (bis ${pl}. Grad)</h4>${zauberWahl(base + '.zauber', R.zauberliste(z.listen, 1, pl, z.extra), z.vorbereitet)}`;
        z.arkanum.forEach(g => { t += feld(`Mystisches Arkanum (${g}. Grad)`, select(`${base}.arkanum.${g}`, R.zauberliste(['hexenmeister'], g, g).map(x => x.name))); });
      }
      const ueber = R.merkmalZauber(k);
      if (ueber.length) t += `<h4>Über Merkmal wirkbar (nicht vorbereitet)</h4>${ueber.map(zauberDetail).join('')}`;
      const immer = R.immerVorbereitet(k);
      if (immer.length) t += `<h4>Stets vorbereitet (zählen nicht mit)</h4>${immer.map(zauberDetail).join('')}`;
      if (R.stilPlaetze(k).some(p => wk.kampfstil?.[p] === 'zauberkrieger')) t += kriegerTrickWahl(k, base);
      if (k.id === 'barde' && k.stufe >= 6 && k.unterklasse === 'Schule des Wissens') t += `<h4>Magische Entdeckungen</h4>${zauberWahl(base + '.entdeckungen', R.zauberliste(['kleriker', 'druide', 'magier'], 0, z.maxGrad), 2)}`;
      if (k.id === 'hexenmeister' && wk.anrufungen?.includes('Pakt des Buches')) {
        t += `<h4>Buch der Schatten: 3 Zaubertricks</h4>${zauberWahl(base + '.buchTricks', R.zauberliste(R.alleListen(), 0, 0), 3)}
          <h4>Buch der Schatten: 2 Rituale 1. Grades</h4>${zauberWahl(base + '.buchRituale', R.zauberliste(R.alleListen(), 1, 1).filter(x => x.ritual), 2)}`;
      }
      return t;
  }

  function sZauber() {
    const b = R.berechne(c);
    let out = '';
    c.klassen.forEach((k, i) => {
      const t = klassenZauber(k, i);
      if (t) out += karte(esc(R.klasse(k.id).name), t);
    });
    b.talente.filter(t => t.name === 'Eingeweihter der Magie').forEach(t => {
      const base = `talentWahl.${t.key}`, w = c.talentWahl[t.key] || {};
      const liste = t.liste || w.liste;
      const andereListen = b.talente.filter(x => x.name === t.name && x.key !== t.key).map(x => x.liste || c.talentWahl[x.key]?.liste);
      out += karte(`Eingeweihter der Magie <small>(${esc(t.quelle)})</small>`, `<div class="zeile">
        ${t.liste ? `<p>Zauberliste: ${esc(R.klasse(t.liste).name)}</p>` : feld('Zauberliste', select(base + '.liste', [['kleriker', 'Kleriker'], ['druide', 'Druide'], ['magier', 'Magier']].map(x => [...x, andereListen.includes(x[0])])))}
        ${feld('Attribut', select(base + '.attr', [['int', 'Intelligenz'], ['wis', 'Weisheit'], ['cha', 'Charisma']]))}</div>
        ${liste ? `<h4>2 Zaubertricks</h4>${zauberWahl(base + '.tricks', R.zauberliste([liste], 0, 0), 2)}
        ${feld('Zauber 1. Grades', select(base + '.zauber', R.zauberliste([liste], 1, 1).map(x => x.name)))}${zauberDetail(w.zauber)}` : ''}`);
    });
    b.talente.forEach(t => {
      const def = DB.talentMap.get(t.name) || {}, base = `talentWahl.${t.key}`, w = c.talentWahl[t.key] || {};
      const namen = l => l.map(x => x.name);
      let inner = '';
      if (def.zauberWahl) inner = feld('Zaubertrick', select(base + '.trick', namen(R.zauberliste([def.zauberWahl.liste], 0, 0)))) +
        feld('Zauber 1. Grades', select(base + '.zauber', namen(R.zauberliste([def.zauberWahl.liste], 1, 1)))) + zauberDetail(w.trick) + zauberDetail(w.zauber);
      if (def.zauberFrei) inner = feld(`Zauber (bis ${def.zauberFrei.max}. Grad)`, select(base + '.zauber', namen(R.zauberliste([def.zauberFrei.liste], 1, def.zauberFrei.max, def.zauberFrei.extra)))) + zauberDetail(w.zauber);
      if (def.zauberAuswahl) inner += `<h4>Zauber zur Wahl (1. Grad)</h4>${zauberWahl(base + '.auswahl', auswahlListe(def), auswahlZahl(def, b))}`;
      if (inner) out += karte(`${esc(t.name)} <small>(${esc(t.quelle)})</small>`, inner);
    });
    const spz = b.zauber.filter(z => z.immer && !c.klassen.some(k => R.klasse(k.id).name === z.quelle) && z.quelle !== 'Talent');
    if (spz.length) out += karte('Zauber durch Spezies und Merkmale', spz.map(z => zauberDetail(z.name)).join(''));
    if (!out) return karte('', '<p>Dieser Charakter wirkt keine Zauber.</p>');
    return karte('', `${feld('Zauber suchen', `<input type="search" data-filter="zauber" id="filter-zauber" value="${esc(filter.zauber)}">`)}<p class="klein">Die Beschreibung erscheint beim Überfahren, am Telefon über ⓘ; gewählte Zauber kannst du darunter aufklappen.</p>
      ${einzeln([...fest, ...pakete]).some(p => p.zauber) ? '' : '<p class="hinweis">Im Moment stehen nur die SRD-Zauber zur Wahl. <label class="knopf">Zauberpaket importieren<input type="file" accept=".json" data-datei="paket" hidden></label></p>'}`) + out;
  }

  // ---------- Schritt: Ausrüstung ----------
  const itemText = (g, titel = g.name) => details(esc(titel), window.Erklaerung.erklaere('gegenstand', g.name)?.html || '<p class="klein">Keine weitere Beschreibung.</p>');
  const paketText = (items, gm) => [...items.map(([n, m, x]) => `${R.bezeichnung(n === '$instrument' ? 'Musikinstrument deiner Wahl' : n === '$werkzeug' ? 'Handwerkszeug/Instrument' : n === '$hgwerkzeug' ? 'dein gewähltes Werkzeug' : n, m)}${x ? ` (${x})` : ''}`), `${gm} GM`].join(', ');

  // Reihenfolge der Kategorien im Laden, angelehnt an das Buch.
  const ARTEN = ['Waffe', 'Munition', 'Rüstung', 'Werkzeug', 'Instrument', 'Spielset', 'Abenteurerausrüstung', 'Fokus', 'Tiere', 'Rossharnisch', 'Sattelzeug', 'Transportmittel', 'Lebensmittel', 'Dienstleistung', 'Lebensstil', 'Reisen & Mietlinge', 'Zauberwirken'];
  const rang = t => (ARTEN.indexOf(t) + 1) || ARTEN.length + 1;

  const waffenArt = g => (g.waffe ? (g.waffe.kriegs ? 'kriegs' : 'einfach') : '');
  const WAFFENARTEN = { einfach: 'Einfache Waffen', kriegs: 'Kriegswaffen' };
  const RUESTUNGSARTEN = { leicht: 'Leichte Rüstung', mittel: 'Mittelschwere Rüstung', schwer: 'Schwere Rüstung', schild: 'Schilde' };
  // Zweite Filterreihe im Laden: je Art des Gegenstands die Unterarten.
  const UNTERARTEN = {
    Waffe: { feld: 'waffe', alle: 'Alle Waffen', namen: WAFFENARTEN, von: waffenArt },
    'Rüstung': { feld: 'ruestung', alle: 'Alle Rüstungen', namen: RUESTUNGSARTEN, von: g => g.ruestung?.kat || '' }
  };
  const unterart = g => UNTERARTEN[g.typ]?.von(g) || '';
  const rangUnter = g => Object.keys(UNTERARTEN[g.typ]?.namen || {}).indexOf(unterart(g));
  const kategorie = g => UNTERARTEN[g.typ]?.namen[unterart(g)] || g.typ;

  function gegenstandsSuche(key, aktion) {
    const unter = key === 'shop' ? UNTERARTEN[filter.shopTyp] : null, nur = unter ? filter[unter.feld] : '';
    const f = filter[key].toLowerCase();
    const typen = R.uniq(DB.gegenstaende.filter(g => g.preis != null && !g.magisch).map(g => g.typ)).sort((a, b) => rang(a) - rang(b));
    const liste = DB.gegenstaende.filter(g => (key === 'shop' && filter.shopTyp === 'magisch' ? g.magisch : !g.magisch && g.preis != null) &&
      (key !== 'shop' || !filter.shopTyp || filter.shopTyp === 'magisch' || g.typ === filter.shopTyp) && (!nur || unterart(g) === nur) && (!f || g.name.toLowerCase().includes(f)));
    return `<div class="zeile">${feld('Suchen', `<input type="search" data-filter="${key}" id="filter-${key}" value="${esc(filter[key])}">`)}
      </div>
      ${key === 'shop' ? `<div class="chips">${[['', 'Alle'], ...typen.map(t => [t, t]), ['magisch', 'Magisch (mit SL absprechen)']].map(([v, l]) => `<button class="chip${(filter.shopTyp || '') === v ? ' an' : ''}" data-act="shop-art" data-id="${esc(v)}">${esc(l)}</button>`).join('')}</div>` : ''}
      ${unter ? `<div class="chips unterwahl">${[['', unter.alle], ...Object.entries(unter.namen)].map(([v, l]) => `<button class="chip${filter[unter.feld] === v ? ' an' : ''}" data-act="unterart" data-id="${v}">${l}</button>`).join('')}</div>` : ''}
      <div class="liste">${liste.sort((a, b) => rang(a.typ) - rang(b.typ) || rangUnter(a) - rangUnter(b) || a.name.localeCompare(b.name, 'de')).map((g, i) => `${kategorie(g) !== (liste[i - 1] && kategorie(liste[i - 1])) ? `<h5>${esc(kategorie(g))}</h5>` : ''}<div class="eintrag"><button data-act="${aktion}" data-id="${esc(g.name)}">+</button><span>${g.text || g.info ? itemText(g) : esc(g.name)}<small>${R.BUENDEL[g.name] ? R.BUENDEL[g.name] + ' Stück · ' : ''}${esc(g.typ)}${g.waffe ? ` · ${g.waffe.schaden} ${g.waffe.art}` : ''}${g.ruestung ? ` · RK ${g.ruestung.rk}` : ''}</small></span><em>${g.preis != null ? R.geld(g.preis) : '—'}</em></div>`).join('') || '<p>Nichts gefunden.</p>'}</div>`;
  }
  const korb = (liste, pfad) => liste.map((p, i) => `<div class="eintrag"><span>${esc(p.name)}${R.BUENDEL[p.name] ? `<small>Anzahl × ${R.BUENDEL[p.name]} Stück = ${p.menge * R.BUENDEL[p.name]} Stück</small>` : ''}</span>
    <input type="number" min="1" value="${p.menge}" data-menge="${pfad}.${i}" id="m-${pfad}-${i}">
    ${pfad === 'kauf' ? `<label class="klein"><input type="checkbox" data-geschenkt="${i}" id="g-${i}"${p.geschenkt ? ' checked' : ''}> geschenkt/gefunden</label>` : ''}
    <em>${p.geschenkt ? '—' : R.geld((p.km ?? R.preis(p.name)) * p.menge)}</em><button data-act="weg" data-pfad="${pfad}" data-i="${i}">×</button></div>`).join('');

  function sAusruestung() {
    const b = R.berechne(c), hg = R.hintergrund(c), d = R.klasse(c.klassen[0].id);
    let out = karte(`Startausrüstung: ${esc(d.name)}`, `<div class="optionen">${d.ausruestung.map((o, i) => `<button class="option${c.ausruestung.klasse === i ? ' an' : ''}" data-act="ausr-klasse" data-i="${i}"><strong>Option ${'ABC'[i]}</strong><span>${esc(paketText(o.items, o.gm))}</span></button>`).join('')}</div>`);
    if (hg) {
      const eigen = hg.id === 'eigen';
      out += karte(`Ausrüstung durch Hintergrund: ${esc(hg.name)}`, `<div class="optionen">
        <button class="option${c.ausruestung.hintergrund === 'paket' ? ' an' : ''}" data-act="ausr-hg" data-id="paket"><strong>Ausrüstung</strong><span>${eigen ? 'Eigenes Paket im Wert von 50 GM, Rest als Münzen' : esc(paketText(hg.paket || [], hg.gm || 0))}</span></button>
        <button class="option${c.ausruestung.hintergrund === 'gold' ? ' an' : ''}" data-act="ausr-hg" data-id="gold"><strong>Gold</strong><span>50 GM</span></button></div>
        ${eigen && c.ausruestung.hintergrund === 'paket' ? `<div class="zaehler ${b.inv.budget.rest >= 0 ? 'ok' : 'offen'}">${R.geld(b.inv.budget.kosten)} von 50 GM verplant, ${R.geld(b.inv.budget.rest)} übrig</div>
          ${korb(c.hintergrund.paket, 'hintergrund.paket')}${gegenstandsSuche('paket', 'paket-add')}` : ''}`);
    }
    if (b.inv.pakete.length) {
      out += karte('Teile der Startausrüstung abwählen', `<p class="klein">Was du entfernst, wird dir zum Listenpreis in Gold gutgeschrieben.</p>` + b.inv.pakete.map(p => `<div class="eintrag">
        <span>${p.menge - p.weg < 1 ? `<s>${esc(R.bezeichnung(p.name, p.menge))}</s>` : esc(R.bezeichnung(p.name, p.menge - p.weg))}
          <small>${p.quelle === 'klasse' ? 'Klasse' : 'Hintergrund'}${p.notiz ? ' · ' + esc(p.notiz) : ''}${p.weg ? ` · ${p.weg} entfernt (+${R.geld(p.weg * p.stueck)})` : ''}</small></span>
        ${p.weg ? `<button data-act="paket-zurueck" data-id="${esc(p.key)}">Zurücknehmen</button>` : ''}
        ${p.weg < p.menge ? `<button data-act="paket-raus" data-id="${esc(p.key)}">Entfernen (${p.stueck ? '+' + R.geld(p.stueck) : 'ohne Preis'})</button>` : ''}
      </div>`).join(''));
    }
    const hoch = R.startStufenGeld(c);
    if (hoch) {
      out += karte('Höherstufiger Start', `<label><input type="checkbox" data-hoch id="f-hoch"${c.stufenGeld.aktiv ? ' checked' : ''}> Zusatzgeld laut Tabelle: ${hoch.fix.toLocaleString('de-DE')} GM + 1W10 × ${hoch.faktor} GM</label>
        ${c.stufenGeld.aktiv ? `<div class="zeile">${feld('W10-Ergebnis', eingabe('stufenGeld.w10', 'number', 'min="1" max="10" data-max="10"'), 'schmal')}<button data-act="w10">Würfeln</button><strong>+${hoch.gm.toLocaleString('de-DE')} GM</strong></div>` : ''}
        <p class="klein">Magische Gegenstände nach Absprache mit dem SL als „geschenkt“ hinzufügen.</p>`);
    }
    out += karte('Einkaufen', `<div class="zaehler ${b.inv.muenzen >= 0 ? 'ok' : 'offen'}">Geldbörse: ${R.geld(b.inv.muenzen)}</div>${korb(c.kauf, 'kauf')}${gegenstandsSuche('shop', 'kaufen')}
      <h4>Materialkomponente oder eigener Gegenstand</h4>
      <p class="klein">Kostenlose Materialkomponenten ersetzt ein Zauberfokus oder ein Materialkomponentenbeutel. Komponenten mit Goldwert oder solche, die der Zauber verbraucht, brauchst du zusätzlich. Mit Wert wird gekauft, ohne Wert gilt der Gegenstand als geschenkt oder gefunden.</p>
      <div class="zeile">${feld('Name (z. B. Perle)', '<input type="text" id="eigenes-item">')}${feld('Wert in GM', '<input type="number" min="0" step="0.01" inputmode="decimal" id="eigener-wert">', 'schmal')}<button data-act="eigen-item">Hinzufügen</button></div>`);
    const zeilen = R.uniq(b.inv.items.map(i => i.name)).map(n => {
      const g = DB.gegenstandMap.get(n), menge = b.inv.items.filter(i => i.name === n).reduce((x, i) => x + i.menge, 0);
      const inhalt = R.paketInhalt(n), hinweis = R.ruestungsHinweis(c, n);
      return `<div class="eintrag"><span>${g ? (R.BUENDEL[n] ? itemText(g, R.bezeichnung(n, menge)) : (menge > 1 ? menge + ' × ' : '') + itemText(g)) : esc(R.bezeichnung(n, menge))}${hinweis ? `<small class="inhalt">${esc(hinweis)}</small>` : ''}${inhalt ? `<small class="inhalt">Enthält: ${esc(inhalt)}</small>` : ''}</span></div>`;
    }).join('');
    out += karte('Inventar', `<p class="klein">Die RK rechnet automatisch mit der besten Rüstung, mit der du geübt bist. Ein Schild zählt erst, wenn du ihn im Charakterbogen mit dem Häkchen unter der RK ausrüstest.</p>
      <div class="zeile"><strong>RK ${b.aus.rk}</strong></div>
      ${b.aus.warnungen.map(w => `<p class="warnung">${esc(w)}</p>`).join('')}${zeilen}`);
    return out;
  }

  // ---------- Schritt: Details ----------
  const namensWahl = { an: false, herkunft: '', geschlecht: '', umfang: 'beide' };
  function namensWuerfel() {
    const liste = (id, label, werte) => feld(label, `<select id="name-${id}">${werte.map(([v, l]) => option(v, l, namensWahl[id])).join('')}</select>`);
    const haken = `<p><label><input type="checkbox" id="name-an"${namensWahl.an ? ' checked' : ''}> Ich möchte einen zufälligen Namen</label></p>`;
    if (!namensWahl.an) return haken;
    return haken + `<div class="zeile namen">
      ${liste('herkunft', 'Herkunft', [['', `Passend zur Spezies (${R.spezies(c)?.name || 'Mensch'})`], ...window.NAMEN.herkuenfte])}
      ${liste('geschlecht', 'Geschlecht', [['', 'Egal'], ['m', 'Männlich'], ['w', 'Weiblich']])}
      ${liste('umfang', 'Umfang', [['beide', 'Vor- und Nachname'], ['vor', 'Nur Vorname']])}
      <button data-act="name-zufall">Zufälliger Name</button></div>`;
  }
  function sDetails() {
    return karte('Über deinen Charakter', `${namensWuerfel()}
      <div class="zeile">${feld('Name', eingabe('name'))}${feld('Gesinnung', select('gesinnung', C.GESINNUNGEN))}</div>
      <div class="zeile">${feld('Alter', eingabe('alter'))}${feld('Körpergröße', eingabe('groesseText'))}${feld('Gewicht', eingabe('gewicht'))}${feld('Erfahrungspunkte', eingabe('ep'))}</div>
      ${feld('Aussehen', `<textarea data-bind="aussehen" id="f-aussehen" rows="4">${esc(c.aussehen)}</textarea>`)}
      ${feld('Persönlichkeit und Hintergrundgeschichte', `<textarea data-bind="geschichte" id="f-geschichte" rows="8">${esc(c.geschichte)}</textarea>`)}`) + speziesKarte();
  }

  function speziesKarte() {
    const sp = R.spezies(c);
    if (!sp) return '';
    const i = window.Beschreibung.speziesInfo(sp), m = cm => (cm / 100).toFixed(2).replace('.', ',') + ' m';
    const zeilen = [
      ['Kreaturentyp', i.typ],
      ...i.spannen.map(s => [`Größe (${s.art.toLowerCase()})`, `${m(s.von)} bis ${m(s.bis)}`]),
      ['Lebenserwartung', i.alter],
      ['Bewegungsrate', sp.tempo ? `${String(sp.tempo).replace('.', ',')} m` : ''],
      ['Dunkelsicht', sp.dunkelsicht ? `${sp.dunkelsicht} m` : '']
    ].filter(z => z[1]);
    return karte(`Über deine Spezies: ${esc(sp.name)}`, `<table class="speziesinfo">${zeilen.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
      ${i.text ? md(i.text.replace(/\n+/g, '\n\n')) : '<p class="klein">Beschreibung und Lebenserwartung stehen in den Büchern und erscheinen, sobald die Buchdatei geladen ist.</p>'}`);
  }

  // ---------- Schritt: Stufenaufstieg ----------
  const kopie = x => JSON.parse(JSON.stringify(x));
  const zeileNeu = (name, alt, neu) => String(alt) === String(neu) ? '' : `<tr><th>${esc(name)}</th><td>${esc(alt)}</td><td>→</td><td><strong>${esc(neu)}</strong></td></tr>`;

  // Was sich zwischen zwei Ständen desselben Charakters ändert.
  function gewinne(alt, neu, i) {
    const a = R.berechne(alt), n = R.berechne(neu), ka = alt.klassen[i], kn = neu.klassen[i], d = R.klasse(kn.id);
    const za = R.zauberInfo(alt, ka), zn = R.zauberInfo(neu, kn);
    const grade = p => [...p.normal.map((x, g) => x ? `${x}× ${g + 1}.` : ''), p.pakt ? `${p.pakt.anzahl}× ${p.pakt.grad}. (Pakt)` : ''].filter(Boolean).join(', ') || '–';
    let z = zeileNeu('Trefferpunkte-Maximum', a.tp.tp, n.tp.tp) + zeileNeu(`Trefferwürfel (W${d.tw})`, ka.stufe, kn.stufe) + zeileNeu('Übungsbonus', R.vz(a.pb), R.vz(n.pb));
    C.ATTR.forEach(x => { z += zeileNeu(x.name, a.att[x.id], n.att[x.id]); });
    n.zauberwerte.forEach((w, j) => { z += zeileNeu('Zauberrettungswurf-SG', a.zauberwerte[j]?.sg ?? '–', w.sg) + zeileNeu('Zauberangriff', a.zauberwerte[j] ? R.vz(a.zauberwerte[j].angriff) : '–', R.vz(w.angriff)); });
    z += zeileNeu('Zauberplätze', grade(a.plaetze), grade(n.plaetze));
    if (zn) z += zeileNeu('Zaubertricks', za?.tricks || 0, zn.tricks || 0) + zeileNeu('Vorbereitete Zauber', za?.vorbereitet || 0, zn.vorbereitet || 0) +
      zeileNeu('Höchster Zaubergrad', za?.maxGrad || 0, zn.maxGrad) + (zn.buch ? zeileNeu('Zauber im Zauberbuch', za?.buch || 0, zn.buch) : '');
    for (const [name, werte] of Object.entries(d.werte)) z += zeileNeu(name, werte[ka.stufe - 1] || '–', werte[kn.stufe - 1] || '–');
    const hatte = new Set(R.merkmale(alt).map(m => m.quelle + m.name));
    const merkmale = R.merkmale(neu).filter(m => !hatte.has(m.quelle + m.name));
    const immerAlt = new Set(R.immerVorbereitet(ka)), immer = R.immerVorbereitet(kn).filter(x => !immerAlt.has(x));
    let out = `<table class="aufstieg">${z}</table>`;
    if ([5, 11, 17].includes(R.gesamtstufe(neu)) && n.zauber.some(x => DB.zauberMap.get(x.name)?.stufe === 0)) out += '<p>Deine Schadenszaubertricks bekommen einen zusätzlichen Würfel.</p>';
    if (merkmale.length) out += `<h4>Neue Merkmale</h4>${merkmale.map(m => details(`${esc(m.name)} <small>${esc(m.quelle)}</small>`, md(m.text))).join('')}`;
    if (immer.length) out += `<h4>Neu stets vorbereitet</h4>${immer.map(zauberDetail).join('')}`;
    return out;
  }

  // Attributswerte eines Talents wie im Reiter „Attribute“: Karten mit den Knöpfen +1 / +2.
  const attrTalent = name => name === 'Attributswerterhöhung' || name === 'Ringer' || DB.talentMap.get(name)?.kat === 'EPIC_BOON' || !!DB.talentMap.get(name)?.asi;
  function attrRaster(t, alt) {
    if (!attrTalent(t.name)) return '';
    const def = DB.talentMap.get(t.name), asi = t.name === 'Attributswerterhöhung', w = c.talentWahl[t.key] || {};
    const ids = asi || def?.kat === 'EPIC_BOON' ? C.ATTR.map(a => a.id) : t.name === 'Ringer' ? ['str', 'dex'] : R.asiAttribute(c, def);
    const vorher = R.berechne(alt).att, jetzt = R.berechne(c).att, max = def?.kat === 'EPIC_BOON' ? 30 : 20;
    const fest = !!def?.asi && ids.length === 1;
    const gewaehlt = id => asi ? [w.a1, w.a2].filter(x => x === id).length : (fest || (def?.asi ? R.asiZiel(c, def, w) : w.a1) === id) ? 1 : 0;
    const vergeben = ids.reduce((n, id) => n + gewaehlt(id), 0), soll = asi ? 2 : 1;
    return `<div class="zaehler ${vergeben === soll ? 'ok' : 'offen'}">${vergeben} / ${soll} ${soll > 1 ? 'Punkte' : 'Punkt'} verteilt</div>
      <p class="klein">${asi ? 'Einmal +2 oder zweimal +1.' : 'Ein Attribut um 1 erhöhen.'} Höchstwert ${max}.</p>
      <div class="attribute">${C.ATTR.filter(a => ids.includes(a.id)).map(a => `<div class="attr"><h4>${a.name}</h4>
        <div class="bonus" role="group" aria-label="Erhöhung ${a.name}">${(asi ? [0, 1, 2] : [0, 1]).map(n => `<button class="chip${gewaehlt(a.id) === n ? ' an' : ''}" id="a-${t.key}-${a.id}-${n}" data-act="aufstieg-attr" data-key="${t.key}" data-id="${a.id}" data-n="${n}" aria-pressed="${gewaehlt(a.id) === n}"${fest || (n && vorher[a.id] + n > max) ? ' disabled' : ''}>${n ? '+' + n : '–'}</button>`).join('')}</div>
        <div class="gross">${jetzt[a.id]}</div><div>${R.vz(R.mod(jetzt[a.id]))}</div>${jetzt[a.id] !== vorher[a.id] ? `<div class="klein">vorher ${vorher[a.id]} (${R.vz(R.mod(vorher[a.id]))})</div>` : ''}</div>`).join('')}</div>`;
  }

  const tauschHinweis = k => ({
    kleriker: 'Du darfst beim Aufstieg 1 Zaubertrick austauschen. Vorbereitete Zauber kannst du nach jeder langen Rast beliebig ändern.',
    druide: 'Du darfst beim Aufstieg 1 Zaubertrick austauschen. Vorbereitete Zauber kannst du nach jeder langen Rast beliebig ändern.',
    magier: 'Nach einer langen Rast darfst du 1 Zaubertrick austauschen und deine vorbereiteten Zauber beliebig aus dem Zauberbuch ändern.',
    artifizient: 'Nach einer langen Rast darfst du 1 Zaubertrick austauschen und deine vorbereiteten Zauber beliebig ändern.',
    paladin: 'Nach einer langen Rast darfst du 1 vorbereiteten Zauber austauschen.',
    waldlaeufer: 'Nach einer langen Rast darfst du 1 vorbereiteten Zauber austauschen.'
  })[k.id] || 'Beim Aufstieg darfst du höchstens 1 Zaubertrick und 1 vorbereiteten Zauber austauschen.';

  // Die Wahlen, die mit der neuen Stufe dazukommen.
  function neueWahlen(alt, i) {
    const k = c.klassen[i], ka = alt.klassen[i], b = R.berechne(c), quellen = R.fertigkeitsquellen(c);
    let t = '';
    if (k.stufe === 3) {
      const unter = DB.unterklassen.filter(u => u.klasse === k.id).sort((x, y) => x.name.localeCompare(y.name, 'de')).map(u => [u.name, u.name, false, buch(u)]);
      if (unter.length) t += feld('Unterklasse', select(`klassen.${i}.unterklasse`, unter));
    }
    // Vergleich mit der alten Stufe bei gleicher Unterklasse: nur dazugekommene Plätze zeigen.
    const vorher = new Map(klassenBloecke(Object.assign(kopie(ka), { unterklasse: k.unterklasse, wahlen: k.wahlen }), i, b, quellen).map(x => [x.key, x.n]));
    t += klassenBloecke(k, i, b, quellen).filter(x => x.n > (vorher.get(x.key) || 0)).map(x => x.html).join('');
    let out = t ? karte('Das wählst du', t) : '';
    const hatte = new Set(R.berechne(alt).talente.map(x => x.key));
    const neu = b.talente.filter(x => !hatte.has(x.key));
    out += neu.map(x => {
      // Die Attributwahl ersetzt hier die Auswahllisten und steht mit in der Karte des Talents.
      const raster = attrRaster(x, alt), html = talentKarte(x, quellen, !!raster);
      return !raster ? html : html ? html.replace(/<\/section>$/, raster + '</section>') : karte(`${esc(x.name)} <small>(${esc(x.quelle)})</small>`, raster);
    }).join('');
    if (neu.some(x => { const d = DB.talentMap.get(x.name); return x.name === 'Eingeweihter der Magie' || d?.zauberWahl || d?.zauberFrei || d?.zauberAuswahl; }))
      out += karte('', '<p>Dein neues Talent bringt Zauber mit. Du wählst sie im Reiter „Zauber“.</p>');
    const za = R.zauberInfo(alt, ka), zn = R.zauberInfo(c, k);
    if (zn) {
      const mehr = ['tricks', 'vorbereitet', 'maxGrad', 'buch'].some(x => (zn[x] || 0) > (za?.[x] || 0)) || zn.arkanum.length > (za?.arkanum.length || 0);
      const inhalt = klassenZauber(k, i);
      // Zurücksetzen nur anbieten, wenn sich an der Zauberwahl etwas geändert hat.
      const anders = ZAUBERWAHL.some(x => JSON.stringify(k.wahlen[x] || []) !== JSON.stringify(c.aufstieg.vorher.klassen[i].wahlen[x] || []));
      const zurueck = `<p><button data-act="aufstieg-zauber-zurueck" id="zauber-zurueck"${anders ? '' : ' disabled'}>↺ Zauber zurücksetzen</button> <span class="klein">auf die Auswahl vor dem Aufstieg</span></p>`;
      if (inhalt) out += karte('Zauber', `${zurueck}${mehr ? '' : '<p class="klein">Keine zusätzlichen Zauber auf dieser Stufe.</p>'}<p class="klein">${tauschHinweis(k)}</p>${mehr ? inhalt : details('Zauber austauschen', inhalt)}`);
    }
    return out;
  }

  function tpKarte(i) {
    const k = c.klassen[i], tw = R.klasse(k.id).tw, key = `${k.id}-${k.stufe}`, km = R.mod(R.berechne(c).att.con);
    const wurf = Number(c.tp.wuerfe[key]) || 0, basis = wurf || tw / 2 + 1;
    return karte('Trefferpunkte', `<div class="chips"><button class="chip${wurf ? '' : ' an'}" data-act="aufstieg-fest">Fester Wert (${tw / 2 + 1})</button>
      <button class="chip${wurf ? ' an' : ''}" data-act="aufstieg-wurf">W${tw} würfeln</button></div>
      ${feld('oder eigenen Wurf eintragen', eingabe(`tp.wuerfe.${key}`, 'number', `min="1" max="${tw}" data-max="${tw}"`), 'schmal')}
      <p><strong>+${Math.max(1, basis + km)} TP</strong> (${wurf ? `Wurf ${wurf}` : `fester Wert ${basis}`} ${km < 0 ? '−' : '+'} ${Math.abs(km)} KON)</p>`);
  }

  function sAufstieg() {
    // Wurde die Klasse inzwischen geändert, ist der offene Aufstieg hinfällig.
    if (c.aufstieg && c.klassen[c.aufstieg.i]?.id !== c.aufstieg.vorher.klassen[c.aufstieg.i]?.id) delete c.aufstieg;
    const gesamt = R.gesamtstufe(c);
    if (!c.aufstieg) {
      if (gesamt >= 20) return karte('Stufenaufstieg', '<p>Stufe 20 ist erreicht, höher geht es nicht.</p>');
      return c.klassen.map((k, i) => {
        const probe = kopie(c); probe.klassen[i].stufe = k.stufe + 1;
        const n = esc(R.klasse(k.id).name);
        return karte(`${n}: Stufe ${k.stufe} → ${k.stufe + 1}`, `${gewinne(c, probe, i)}${k.stufe === 2 ? '<p>Auf Stufe 3 wählst du deine Unterklasse.</p>' : ''}${R.ASI_STUFEN(probe.klassen[i]).includes(k.stufe + 1) ? '<p>Du wählst ein neues Talent (oder die Attributswerterhöhung).</p>' : ''}
          <p><button class="primaer" data-act="aufstieg-start" data-i="${i}">Auf Stufe ${k.stufe + 1} aufsteigen</button></p>
          <p class="klein">Du kannst den Aufstieg danach noch rückgängig machen.</p>`);
      }).join('') + (c.klassen.length === 1 ? '<p class="klein">Willst du stattdessen eine zweite Klasse beginnen, füge sie im Reiter „Klasse“ hinzu.</p>' : '');
    }
    const i = c.aufstieg.i, k = c.klassen[i], alt = Object.assign(kopie(c.aufstieg.vorher), { bogen: c.bogen });
    const o = offen(), rest = [...o.klasse, ...o.wahlen, ...o.zauber];
    return karte(`${esc(c.name || 'Dein Charakter')}: ${esc(R.klasse(k.id).name)} ${alt.klassen[i].stufe} → ${k.stufe}`,
      `<div class="zeile"><button class="primaer" data-act="aufstieg-fertig">Aufstieg abschließen</button><button data-act="aufstieg-zurueck">Rückgängig machen</button></div>
      ${rest.length ? `<p class="hinweis">Noch offen: ${rest.map(esc).join(' · ')}</p>` : ''}
      ${Object.keys(c.bogen).length ? '<p class="klein">Felder, die du auf dem Bogen von Hand geändert hast, bleiben unverändert. Prüfe sie nach dem Aufstieg.</p>' : ''}`) +
      tpKarte(i) + neueWahlen(alt, i) + karte('Das bekommst du', gewinne(alt, c, i));
  }

  // ---------- Schritt: Inhalte ----------
  function buecherKarte() {
    const buecher = R.uniq([...fest, ...einzeln(pakete)].map(p => buch({ quelle: p.name }))).filter(b => b !== 'Spielerhandbuch');
    if (!buecher.length) return '';
    return karte('Verwendete Bücher', `<fieldset class="zufallbuecher"><legend>Aus diesen Büchern wird ausgewählt und gewürfelt</legend>
      <label><input type="checkbox" checked disabled> Spielerhandbuch (Grundlage, immer dabei)</label>
      ${buecher.map((b, i) => `<label><input type="checkbox" id="buch-an-${i}" data-buch="${esc(b)}"${buecherAus.has(b) ? '' : ' checked'}> ${esc(b)}</label>`).join('')}</fieldset>
      <p class="klein">Gilt für alle Charaktere in diesem Browser. Was ein gespeicherter Charakter schon nutzt, behält er und bleibt deshalb auswählbar.</p>`);
  }

  function sInhalte() {
    return karte('Eigene Inhalte aus deinen Büchern', `<p>Inhaltspakete sind JSON-Dateien mit zusätzlichen Klassen, Spezies, Hintergründen, Talenten, Zaubern, Gegenständen oder Unterklassen. Sie werden <strong>nur in diesem Browser</strong> gespeichert.</p>
      <p><label class="knopf">Paket importieren<input type="file" accept=".json" data-datei="paket" hidden></label></p>
      ${fest.length ? `<p class="klein">Fest eingebaut: ${fest.map(p => esc(p.name)).join(', ')}</p>` : ''}
      ${pakete.length ? `<ul>${pakete.map((p, i) => `<li>${esc(p.name)} <button data-act="paket-weg" data-i="${i}">Entfernen</button></li>`).join('')}</ul>` : '<p class="klein">Keine weiteren Pakete importiert.</p>'}`) +
      buecherKarte() +
      karte('Lizenz', `<p class="klein">Dieses Werk enthält Material aus dem Systemreferenzdokument 5.2.1 („SRD 5.2.1“) von Wizards of the Coast LLC, verfügbar unter https://www.dndbeyond.com/srd. Das SRD 5.2.1 ist lizenziert gemäß Creative Commons Namensnennung 4.0 International Public License (verfügbar unter https://creativecommons.org/licenses/by/4.0/legalcode.de).</p>`);
  }

  // ---------- Schritt: Nachschlagen ----------
  function sNachschlagen() {
    if (!DB.nachschlagen.length) return karte('', '<p>Kein Nachschlagetext eingebaut. Er kommt mit einem Inhaltspaket.</p>');
    const f = (filter.nach || '').toLowerCase(), kap = filter.kapitel || '';
    const kapitel = R.uniq(DB.nachschlagen.map(x => x.kapitel));
    const treffer = !f && !kap ? [] : DB.nachschlagen.filter(x => (!kap || x.kapitel === kap) && (!f || (x.titel + ' ' + x.text).toLowerCase().includes(f)));
    return karte('Regeln nachschlagen', `<div class="zeile">${feld('Abschnitt', `<select data-filter="kapitel" id="filter-kapitel">${option('', 'Alle Abschnitte', kap)}${kapitel.map(k => option(k, k, kap)).join('')}</select>`)}
      ${feld('Suchen', `<input type="search" data-filter="nach" id="filter-nach" value="${esc(filter.nach || '')}">`)}</div>
      <p class="klein">${!f && !kap ? 'Wähle einen Abschnitt oder gib einen Suchbegriff ein.' : `${treffer.length} Treffer${treffer.length > 120 ? ' (die ersten 120 werden gezeigt)' : ''}`}</p>
      ${treffer.slice(0, 120).map(x => details(`${esc(x.titel)} <small>${esc(x.kapitel)}</small>`, x.text.split('\n').map(p => `<p>${esc(p)}</p>`).join(''))).join('')}`);
  }

  // ---------- Erklärungen zur Auswahl ----------
  let zuletzt = '';
  // Welche Art von Erklärung zu einem Auswahlfeld gehört, ergibt sich aus seinem Pfad.
  const artVon = pfad => {
    if (/\.(skills|wissen|urwissen|expertise|uebungen|feenglanz)$|spezies\.skill2?$|\.expertise$/.test(pfad)) return 'fertigkeit';
    if (/werkzeug|meisterschaft/.test(pfad)) return 'gegenstand';
    if (/talent|\.asi\.|kampfstil|invTalent/i.test(pfad)) return 'talent';
    if (/\.a[12]$|\.attr$|zauberAttr|hintergrund\.attribute/.test(pfad)) return 'attribut';
    if (/unterklasse$/.test(pfad)) return 'unterklasse';
    if (/anrufungen$/.test(pfad)) return 'anrufung';
    if (/metamagie$/.test(pfad)) return 'metamagie';
    if (/manoever$/.test(pfad)) return 'manoever';
    if (/sprache/.test(pfad)) return 'sprache';
    if (/ordnung$/.test(pfad)) return 'ordnung';
    if (pfad === 'gesinnung') return 'gesinnung';
    return null;
  };
  function kasten(art, wert, offen) {
    const e = window.Erklaerung.erklaere(art, wert);
    if (!e) return null;
    const d = document.createElement('details');
    d.className = 'erkl';
    d.open = offen ?? wert === zuletzt;
    d.innerHTML = `<summary>Erklärung: ${esc(e.titel)}</summary>${e.html}`;
    return d;
  }
  function erklaerungen() {
    const wurzel = $('#inhalt');
    const nach = (anker, paare) => paare.map(([a, w]) => kasten(a, w)).filter(Boolean).reverse().forEach(k => anker.after(k));
    // Aufklappfelder: unter dem Feld bzw. unter der Zeile.
    const zeilen = new Map();
    wurzel.querySelectorAll('select[data-bind], select[data-klasse]').forEach(s => {
      const art = s.dataset.klasse != null ? 'klasse' : artVon(s.dataset.bind);
      if (!art || !s.value) return;
      const anker = s.closest('.zeile') || s.closest('.feld') || s;
      zeilen.set(anker, [...(zeilen.get(anker) || []), [art, s.value]]);
    });
    zeilen.forEach((paare, anker) => nach(anker, [...new Map(paare.map(p => [p.join(), p])).values()]));
    // Mehrfachauswahl: alles Angekreuzte.
    wurzel.querySelectorAll('.chips').forEach(box => {
      const an = [...box.querySelectorAll('input[data-list]:checked')];
      const paare = an.map(i => [artVon(i.dataset.list), i.value]).filter(p => p[0]);
      const knopf = box.querySelector('button.an[data-act="hg"], button.an[data-act="spezies"]');
      if (knopf) paare.push([knopf.dataset.act === 'hg' ? 'hintergrund' : 'spezies', knopf.dataset.id]);
      nach(box, paare);
    });
    wurzel.querySelectorAll('.optionen').forEach(box => {
      nach(box, [...box.querySelectorAll('input[data-list]:checked')].map(i => [artVon(i.dataset.list), i.value]).filter(p => p[0]));
    });
    // Startausrüstung: jeder Gegenstand der gewählten Option.
    const paket = (knopf, items) => knopf && nach(knopf.closest('.optionen'),
      R.uniq(items.map(x => x[0])).filter(n => !n.startsWith('$')).map(n => ['gegenstand', n]));
    paket(wurzel.querySelector('[data-act="ausr-klasse"].an'), R.klasse(c.klassen[0].id).ausruestung[c.ausruestung.klasse]?.items || []);
    if (c.hintergrund.id !== 'eigen') paket(wurzel.querySelector('[data-act="ausr-hg"][data-id="paket"].an'), R.hintergrund(c)?.paket || []);
    // Im Laden: der zuletzt gekaufte Gegenstand klappt auf.
    wurzel.querySelectorAll('.eintrag').forEach(e => {
      const knopf = e.querySelector(`[data-act="kaufen"], [data-act="paket-add"]`);
      if (knopf && knopf.dataset.id === zuletzt) { const d = e.querySelector('details'); if (d) d.open = true; }
    });
    // Hintergrund: fest vorgegebene Fertigkeiten und Werkzeug.
    const hg = R.hintergrund(c), dl = wurzel.querySelector('dl');
    if (dl && hg) nach(dl, [...hg.skills.map(s => ['fertigkeit', s]), ...(hg.werkzeug && !wurzel.querySelector('[data-bind="hintergrund.werkzeug"]') ? [['gegenstand', hg.werkzeug]] : [])]);
  }

  // ---------- Reiter: Spielleiter ----------
  // Die Gruppe wird getrennt von den eigenen Charakteren gespeichert.
  const SL_MAX = 6;
  let gruppe = laden('dnd.sl', []);
  const sichereGruppe = () => sichern('dnd.sl', gruppe);
  // Gleiche Kennung oder gleicher Name ersetzt den bisherigen Eintrag (neuer Stand desselben Charakters).
  function inGruppe(d) {
    const x = normalisiere(JSON.parse(JSON.stringify(d)));
    delete x.aufstieg; delete x.letzterAufstieg;
    const i = gruppe.findIndex(g => g.id === x.id || (x.name && g.name === x.name));
    if (i >= 0) gruppe[i] = x;
    else if (gruppe.length < SL_MAX) gruppe.push(x);
    else return false;
    return true;
  }
  async function gruppeLesen(el) {
    const fehler = [];
    for (const f of [...el.files]) {
      try {
        const d = JSON.parse(await f.text());
        if (!Array.isArray(d.klassen)) throw new Error('Keine Charakterdatei.');
        if (!inGruppe(d)) fehler.push(`${f.name}: Die Gruppe ist mit ${SL_MAX} Charakteren voll.`);
      } catch (err) { fehler.push(`${f.name}: ${err.message}`); }
    }
    el.value = '';
    sichereGruppe(); render();
    if (fehler.length) frage('Nicht alles wurde importiert.\n\n' + fehler.join('\n'), 'Schließen');
  }
  function sSpielleiter() {
    const voll = gruppe.length >= SL_MAX;
    const eigene = Object.values(chars).filter(x => !gruppe.some(g => g.id === x.id));
    const zeile = (x, i) => {
      const klassen = (x.klassen || []).map(k => `${R.klasse(k.id)?.name || k.id} ${k.stufe}`).join(' / ');
      return `<div class="attr"><h4>${esc(x.name || 'Unbenannter Charakter')}</h4><div>${esc(klassen)}</div><div class="klein">${esc(R.spezies(x)?.name || '')}</div>
        <p><button data-act="sl-weg" data-i="${i}" id="sl-weg-${i}">Entfernen</button></p></div>`;
    };
    return karte('Gruppe', `<div class="zaehler ${gruppe.length ? 'ok' : 'offen'}">${gruppe.length} / ${SL_MAX} Charaktere</div>
      <p class="klein">Importiere die Charakterdateien deiner Spieler (über „Exportieren“ erzeugt). Importierst du einen Charakter erneut, wird er aktualisiert. Deine eigenen Charaktere bleiben davon unberührt.</p>
      <p><label class="knopf${voll ? ' aus' : ''}">Charaktere importieren<input type="file" accept=".json" multiple data-datei="sl" id="sl-datei"${voll ? ' disabled' : ''} hidden></label></p>
      ${eigene.length && !voll ? `<p><select id="sl-eigene" aria-label="Gespeicherten Charakter hinzufügen"><option value="">Aus diesem Browser hinzufügen …</option>${eigene.map(x => option(x.id, x.name || 'Unbenannter Charakter', '')).join('')}</select></p>` : ''}
      ${gruppe.length ? `<div class="attribute">${gruppe.map(zeile).join('')}</div>` : ''}`) +
      karte('Übersicht für den Spielleiterschirm', '<p>Hier entsteht eine A4-Seite mit den wichtigsten Werten der Gruppe. Welche Angaben darauf kommen, ist noch offen.</p>') +
      karte('Gegnergenerator', window.Gegner.html(render, gruppe.map(x => ({ name: x.name || 'Unbenannter Charakter', stufe: R.gesamtstufe(x) }))));
  }

  // Was wegen einer niedrigeren Stufe gerade nicht zählt.
  function ruhendHinweis() {
    const namen = R.uniq(c.klassen.flatMap(k => Object.values(k.ruhend || {}).flatMap(x => Array.isArray(x) ? x : Object.values(x))));
    return namen.length && schritt !== 'spielleiter' && schritt !== 'nachschlagen' ? `<p class="hinweis">Für diese Stufe nicht verfügbar und deshalb nicht auf dem Bogen: ${namen.map(esc).join(', ')}. Steigst du wieder auf, sind sie zurück.</p>` : '';
  }

  // ---------- Rahmen ----------
  const SCHRITTE = [['klasse', 'Klasse', sKlasse], ['hintergrund', 'Hintergrund', sHintergrund], ['spezies', 'Spezies', sSpezies], ['attribute', 'Attribute', sAttribute],
    ['wahlen', 'Entscheidungen', sWahlen], ['zauber', 'Zauber', sZauber], ['ausruestung', 'Ausrüstung', sAusruestung], ['details', 'Details', sDetails],
    ['bogen', 'Charakterbogen', () => window.Bogen.html(c, offen())], ['aufstieg', 'Stufenaufstieg', sAufstieg], ['nachschlagen', 'Nachschlagen', sNachschlagen],
    ['spielleiter', 'Spielleiter', sSpielleiter]];

  function render() {
    const fokus = document.activeElement?.id, pos = document.activeElement?.selectionStart;
    const scroll = window.scrollY;
    const listen = [...document.querySelectorAll('.liste')].map(x => x.scrollTop);
    const offeneDetails = new Set([...document.querySelectorAll('details:not(.erkl)[open] > summary')].map(x => x.textContent));
    zauberUmbenennen();
    if (R.bereinigen(c)) speichern();
    const o = offen();
    $('#charwahl').innerHTML = Object.values(chars).map(x => option(x.id, x.name || 'Unbenannter Charakter', c.id)).join('');
    $('#nav').innerHTML = SCHRITTE.map(([id, label]) => `<button class="${schritt === id ? 'an' : ''}" data-schritt="${id}">${label}${o[id]?.length ? `<b title="${esc(o[id].join('\n'))}">${o[id].length}</b>` : ''}</button>`).join('');
    const i = SCHRITTE.findIndex(s => s[0] === schritt);
    // Den aktiven Reiter in die Mitte der Leiste holen.
    const reiter = $('#nav button.an');
    $('#nav').scrollLeft = reiter.offsetLeft - ($('#nav').clientWidth - reiter.offsetWidth) / 2;
    $('#inhalt').innerHTML = (speicherFehler ? '<p class="warnung">Speichern im Browser nicht möglich. Bitte sichere den Charakter über „Exportieren“.</p>' : '') +
      ruhendHinweis() +
      (o[schritt]?.length ? `<p class="hinweis">Noch offen: ${o[schritt].map(esc).join(' · ')}</p>` : '') + SCHRITTE[i][2]() +
      (i < 8 ? `<div class="weiter">${i > 0 ? `<button data-schritt="${SCHRITTE[i - 1][0]}">← ${SCHRITTE[i - 1][1]}</button>` : '<span></span>'}<button class="primaer" data-schritt="${SCHRITTE[i + 1][0]}">${SCHRITTE[i + 1][1]} →</button></div>` : '');
    erklaerungen();
    if (schritt === 'bogen') window.Bogen.anpassen($('#inhalt'), c);
    document.querySelectorAll('details > summary').forEach(s => { if (offeneDetails.has(s.textContent)) s.parentElement.open = true; });
    document.querySelectorAll('.liste').forEach((x, n) => x.scrollTop = listen[n] || 0);
    window.scrollTo(0, scroll);
    if (fokus) {
      const el = document.getElementById(fokus);
      if (el) { el.focus({ preventScroll: true }); try { if (pos != null) el.setSelectionRange(pos, pos); } catch { /* nicht für alle Eingabetypen */ } }
    }
  }
  const aendern = () => { speichern(); render(); };

  // Als gehostete Seite (claude.ai) sind Downloads und Drucken nur über die Plattform möglich.
  let plattform = null;
  window.claude?.use?.('downloads').then(d => { plattform = d; }, () => {});
  const gehostet = () => !!window.claude?.use;

  // Eigener Dialog, weil alert/confirm in eingebetteten Seiten gesperrt sind.
  function frage(text, ja = 'OK', nein = null) {
    return new Promise(fertig => {
      const d = document.createElement('dialog');
      d.innerHTML = `<p>${esc(text)}</p><div class="zeile">${nein ? `<button value="nein">${esc(nein)}</button>` : ''}<button class="primaer" value="ja">${esc(ja)}</button></div>`;
      d.addEventListener('click', e => { if (e.target.value) d.close(e.target.value); });
      d.addEventListener('close', () => { d.remove(); fertig(d.returnValue === 'ja'); });
      document.body.append(d);
      d.showModal();
    });
  }

  async function speichereDatei(name, inhalt, typ) {
    if (gehostet()) {
      if (!plattform) return frage('Speichern ist in dieser Ansicht nicht möglich.');
      try { await plattform.save({ filename: name, data: inhalt }); } catch { /* vom Nutzer abgebrochen */ }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([inhalt], { type: typ }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const dateiName = () => (c.name || 'charakter').replace(/[^\wäöüÄÖÜß-]+/g, '_');

  // Eigenständige HTML-Datei des Bogens, die man im Browser öffnet und druckt.
  function bogenDatei() {
    const kopie = $('.bogen').cloneNode(true);
    const felder = [...$('.bogen').querySelectorAll('input, textarea')];
    kopie.querySelectorAll('input, textarea').forEach((el, i) => {
      const original = felder[i];
      if (el.type === 'checkbox') el.toggleAttribute('checked', original.checked);
      else if (el.tagName === 'INPUT') el.setAttribute('value', original.value);
      else {
        const div = document.createElement('div');
        div.className = 'text ' + el.className; div.contentEditable = 'true'; div.textContent = original.value;
        if (el.getAttribute('style')) div.setAttribute('style', el.getAttribute('style'));
        el.replaceWith(div);
      }
    });
    if (!$('#mit-anhang').checked) kopie.querySelectorAll('.anhang:not(.zauberseite):not(.tabellenseite)').forEach(x => x.remove());
    if ($('#mit-tabelle') && !$('#mit-tabelle').checked) kopie.querySelectorAll('.tabellenseite').forEach(x => x.remove());
    if ($('#mit-zauber') && !$('#mit-zauber').checked) kopie.querySelectorAll('.zauberseite').forEach(x => x.remove());
    const css = [...document.styleSheets].flatMap(s => [...s.cssRules].map(r => r.cssText)).join('\n');
    return `<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(c.name || 'Charakterbogen')}</title><style>${css}</style></head>
<body><main><p class="nichtdrucken"><button class="primaer" onclick="print()">Drucken / als PDF speichern</button></p>${kopie.outerHTML}</main></body></html>`;
  }

  const AKTIONEN = {
    'aufstieg-start': el => {
      const i = +el.dataset.i, vorher = kopie(c);
      delete vorher.bogen; delete vorher.aufstieg; delete vorher.letzterAufstieg;
      delete c.letzterAufstieg;
      c.aufstieg = { i, vorher };
      // Bisherige Stufen behalten ihren Wert: Alte, ungenutzte Würfe zählen beim festen Wert nicht.
      if (c.tp.modus !== 'wurf') c.tp = { modus: 'wurf', wuerfe: {} };
      c.klassen[i].stufe++;
      delete c.tp.wuerfe[`${c.klassen[i].id}-${c.klassen[i].stufe}`];
      setTimeout(() => window.scrollTo(0, 0), 0);
    },
    'aufstieg-fest': () => { const k = c.klassen[c.aufstieg.i]; delete c.tp.wuerfe[`${k.id}-${k.stufe}`]; },
    'aufstieg-wurf': () => { const k = c.klassen[c.aufstieg.i]; c.tp.wuerfe[`${k.id}-${k.stufe}`] = w(R.klasse(k.id).tw); },
    'aufstieg-fertig': () => {
      if (!Object.values(c.tp.wuerfe).some(Boolean)) c.tp.modus = c.aufstieg.vorher.tp.modus;
      const stufe = R.gesamtstufe(c);
      c.letzterAufstieg = { vorher: c.aufstieg.vorher, stufe, an: false, aus: {} };
      delete c.aufstieg;
      setTimeout(() => window.scrollTo(0, 0), 0);
      frage(`Du bist jetzt Stufe ${stufe}. Möchtest du die Seiten des Charakterbogens drucken, die sich geändert haben?`, 'Geänderte Seiten ansehen', 'Später').then(ja => {
        if (!ja) return;
        c.letzterAufstieg.an = true; schritt = 'bogen'; aendern(); window.scrollTo(0, 0);
      });
    },
    'sl-weg': el => { gruppe.splice(+el.dataset.i, 1); sichereGruppe(); },
    'aufstieg-druck-weg': () => { delete c.letzterAufstieg; },
    'aufstieg-zurueck': () => { Object.assign(c, c.aufstieg.vorher); delete c.aufstieg; },
    zufall: () => { zufallsCharakter(); setTimeout(() => window.scrollTo(0, 0), 0); },
    'name-zufall': () => { c.name = window.NAMEN.wuerfle({ ...namensWahl, spezies: R.spezies(c)?.name }); },
    'klasse-neu': () => { const frei = DB.klassen.find(k => !c.klassen.some(x => x.id === k.id)); c.klassen.push({ id: frei.id, stufe: 1, unterklasse: '', wahlen: {} }); },
    'klasse-weg': el => c.klassen.splice(+el.dataset.i, 1),
    'tp-wuerfeln': () => R.berechne(c).tp.zeilen.slice(1).forEach(z => { if (!c.tp.wuerfe[z.key]) c.tp.wuerfe[z.key] = w(z.tw); }),
    hg: el => { c.hintergrund.id = el.dataset.id; c.hintergrund.werkzeug = ''; c.hintergrund.talentOption = ''; c.boost.werte = {}; delete c.talentWahl.hg; },
    spezies: el => { c.spezies = { id: el.dataset.id, option: '', groesse: '', zauberAttr: '', skill: '', skill2: '', werkzeug: '', trick: '', talent: '' }; delete c.talentWahl.spezies; },
    'sp-option': el => c.spezies.option = el.dataset.id,
    methode: el => {
      const m = el.dataset.id;
      if (m === c.werte.methode) return;
      c.werte.methode = m; c.werte.zuweisung = {}; c.werte.wurfDetails = [];
      c.werte.pool = m === 'standard' ? [15, 14, 13, 12, 10, 8] : [];
    },
    'attr-wuerfeln': () => {
      c.werte.wurfDetails = Array.from({ length: 6 }, () => { const d = [w(6), w(6), w(6), w(6)].sort((a, b) => b - a); return { w: d, summe: d[0] + d[1] + d[2] }; });
      c.werte.pool = c.werte.wurfDetails.map(d => d.summe); c.werte.zuweisung = {};
    },
    'aufstieg-zauber-zurueck': () => {
      const i = c.aufstieg.i, alt = c.aufstieg.vorher.klassen[i].wahlen, neu = c.klassen[i].wahlen;
      for (const x of ZAUBERWAHL) { if (alt[x] === undefined) delete neu[x]; else neu[x] = kopie(alt[x]); }
    },
    'aufstieg-attr': el => {
      const { key, id } = el.dataset, n = +el.dataset.n, w = c.talentWahl[key] ||= {};
      if (DB.talentMap.get(R.berechne(c).talente.find(t => t.key === key)?.name)?.name !== 'Attributswerterhöhung') { w.a1 = n ? id : ''; return; }
      // Zwei Punkte: Die ältere Wahl weicht, wenn kein Platz mehr ist.
      const punkte = [w.a1, w.a2].filter(x => x && x !== id).concat(Array(n).fill(id)).slice(-2);
      [w.a1, w.a2] = [punkte[0] || '', punkte[1] || ''];
    },
    bonus: el => {
      const id = el.dataset.id, n = +el.dataset.n, werte = c.boost.werte;
      for (const k of Object.keys(werte)) if (!R.boostErlaubt(c, k)) delete werte[k];
      delete werte[id];
      if (n) {
        // Platz schaffen: höchstens ein +2 und zusammen höchstens 3 Punkte; gleich große Boni weichen zuerst.
        if (n === 2) for (const k of Object.keys(werte)) if (werte[k] === 2) delete werte[k];
        for (const k of Object.keys(werte).sort((x, y) => (werte[x] === n ? 0 : 1) - (werte[y] === n ? 0 : 1))) {
          if (Object.values(werte).reduce((s, v) => s + v, 0) + n > 3) delete werte[k];
        }
        werte[id] = n;
      }
      // Eigener Hintergrund: die drei Attribute folgen der Verteilung.
      if (c.hintergrund.id === 'eigen') c.hintergrund.attribute = R.uniq([...Object.keys(werte), ...c.hintergrund.attribute]).slice(0, 3);
    },
    'paket-raus': el => { const k = el.dataset.id; c.entfernt[k] = (c.entfernt[k] || 0) + 1; },
    'paket-zurueck': el => { const k = el.dataset.id; if (--c.entfernt[k] <= 0) delete c.entfernt[k]; },
    vorschlag: () => { const s = R.klasse(c.klassen[0].id).standard; C.ATTR.forEach((a, i) => c.werte.zuweisung[a.id] = s[i]); },
    'ausr-klasse': el => c.ausruestung.klasse = +el.dataset.i,
    'ausr-hg': el => c.ausruestung.hintergrund = el.dataset.id,
    kaufen: el => { const g = DB.gegenstandMap.get(el.dataset.id), x = c.kauf.find(p => p.name === g.name); if (x) x.menge++; else c.kauf.push({ name: g.name, menge: 1, geschenkt: g.preis == null || g.magisch }); },
    'paket-add': el => { const x = c.hintergrund.paket.find(p => p.name === el.dataset.id); if (x) x.menge++; else c.hintergrund.paket.push({ name: el.dataset.id, menge: 1 }); },
    weg: el => get(c, el.dataset.pfad).splice(+el.dataset.i, 1),
    w10: () => c.stufenGeld.w10 = w(10),
    'shop-art': el => { filter.shopTyp = el.dataset.id; },
    unterart: el => { filter[UNTERARTEN[filter.shopTyp].feld] = el.dataset.id; },
    'eigen-item': () => {
      const n = $('#eigenes-item').value.trim(), km = Math.round(Math.max(0, +$('#eigener-wert').value || 0) * 100);
      // Der Wert gehört zum Namen, damit er auch im Inventar und auf dem Bogen steht.
      if (n) c.kauf.push(km ? { name: `${n} (${R.geld(km)})`, menge: 1, km } : { name: n, menge: 1, geschenkt: true });
    },
    'paket-weg': el => { pakete.splice(+el.dataset.i, 1); sicherePakete(); baueDB(pakete); c = chars[c.id] = normalisiere(c); },
    'bogen-zoom': () => document.body.classList.toggle('bogen-gross'),
    'bogen-reset': async () => { if (await frage('Alle manuellen Änderungen am Charakterbogen verwerfen?', 'Verwerfen', 'Abbrechen')) { c.bogen = {}; aendern(); } },
    drucken: () => gehostet() ? speichereDatei(dateiName() + '_bogen.html', bogenDatei(), 'text/html') : window.print()
  };

  document.addEventListener('click', e => {
    const nav = e.target.closest('[data-schritt]');
    if (nav) { schritt = nav.dataset.schritt; filter.zauber = ''; render(); window.scrollTo(0, 0); return; }
    const el = e.target.closest('[data-act]');
    if (el && AKTIONEN[el.dataset.act]) { if (el.dataset.id) zuletzt = el.dataset.id; AKTIONEN[el.dataset.act](el); aendern(); }
  });

  document.addEventListener('change', e => {
    const el = e.target, d = el.dataset;
    if (el.id === 'charwahl') { c = chars[el.value] = normalisiere(chars[el.value]); aendern(); return; }
    if (el.id === 'zufall-klasse') { zufall.klasse = el.value; zufall.unterklasse = ''; render(); return; }
    if (el.id === 'zufall-unterklasse') { zufall.unterklasse = el.value; return; }
    if (el.id === 'zufall-spezies') { zufall.spezies = el.value; return; }
    if (el.id === 'zufall-stufe') { zufall.stufe = +el.value; render(); return; }
    if (d.buch) {
      if (el.checked) buecherAus.delete(d.buch); else buecherAus.add(d.buch);
      sichern('dnd.buecheraus', [...buecherAus]);
      speichern(); baueDB(pakete); zufall.klasse = zufall.unterklasse = zufall.spezies = '';
      c = chars[c.id] = normalisiere(c); render(); return;
    }
    if (d.zufallbuch) { if (el.checked) ohneBuecher.delete(d.zufallbuch); else ohneBuecher.add(d.zufallbuch); sichern('dnd.zufallohne', [...ohneBuecher]); return; }
    if (d.aktionsregel) { window.Bogen.aktionsregel(d.aktionsregel, el.checked); render(); return; }
    if (d.ausruestungstexte) { window.Bogen.ausruestungDruck(el.checked); render(); return; }
    if (d.aufstiegsdruck) {
      if (d.aufstiegsdruck === 'an') c.letzterAufstieg.an = el.checked; else c.letzterAufstieg.aus[d.aufstiegsdruck] = !el.checked;
      aendern(); return;
    }
    if (el.id === 'name-an') { namensWahl.an = el.checked; render(); return; }
    if (el.id.startsWith('name-')) { namensWahl[el.id.slice(5)] = el.value; return; }
    if (d.datei === 'sl') { gruppeLesen(el); return; }
    if (el.id === 'sl-eigene') { if (chars[el.value]) { inGruppe(chars[el.value]); sichereGruppe(); render(); } return; }
    if (d.datei) { dateiLesen(el); return; }
    if (d.filter) { if ((filter[d.filter] || '') !== el.value) { filter[d.filter] = el.value; render(); } return; }
    if (d.klasse != null || d.bind || (d.list && el.checked)) zuletzt = el.value;
    if (d.klasse != null) { c.klassen[+d.klasse] = { id: el.value, stufe: c.klassen[+d.klasse].stufe, unterklasse: '', wahlen: {} }; if (+d.klasse === 0) c.ausruestung.klasse = 0; }
    else if (d.angriffOben != null) c.angriffUnten = el.checked ? c.angriffUnten.filter(n => n !== d.angriffOben) : [...c.angriffUnten, d.angriffOben];
    else if (d.list) {
      const arr = get(c, d.list) || [];
      set(c, d.list, el.checked ? [...arr, el.value] : arr.filter(x => x !== el.value));
    } else if (d.bind) {
      let v = el.value;
      if (v !== '' && d.max) v = Math.min(+d.max, Math.max(1, Math.round(+v)));
      else if (v !== '' && d.num != null) v = +v;
      set(c, d.bind, v);
    } else if (d.menge) set(c, d.menge + '.menge', Math.max(1, Math.round(+el.value) || 1));
    else if (d.geschenkt != null) c.kauf[+d.geschenkt].geschenkt = el.checked;
    else if (d.hoch != null) c.stufenGeld.aktiv = el.checked;
    else if (d.frei != null) c.boost.frei = el.checked;
    else return;
    // Zwischen change und neu zeichnen kurz warten, damit Tab/Klick das nächste Feld erreicht.
    speichern(); setTimeout(render, 0);
  });

  document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.filter && el.type === 'search') { filter[el.dataset.filter] = el.value; render(); }
    else if (el.dataset.bogen) { c.bogen[el.dataset.bogen] = el.type === 'checkbox' ? el.checked : el.value ?? el.innerText; speichern();
      if (el.dataset.bogen === 'schild') setTimeout(render, 0); } // ändert die RK
  });

  function dateiLesen(el) {
    const f = el.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (el.dataset.datei === 'paket') {
          if (typeof d.name !== 'string') throw new Error('Dem Paket fehlt „name“.');
          if (d.bogenbilder && !d.bogenbilder.every(x => /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(x))) throw new Error('Ungültige Bogenbilder.');
          const rest = pakete.filter(p => p.name !== d.name);
          baueDB([...rest, d]); // wirft bei kaputtem Aufbau, bevor gespeichert wird
          pakete.splice(0, pakete.length, ...rest, d); sicherePakete();
        } else {
          if (!Array.isArray(d.klassen)) throw new Error('Keine Charakterdatei.');
          if (buecherAus.size) baueDB(pakete, d);
          c = normalisiere(d);
          if (!/^[\w-]+$/.test(c.id)) c.id = neu().id;
          chars[c.id] = c;
        }
        aendern();
      } catch (err) { baueDB(pakete); frage('Import fehlgeschlagen: ' + err.message); }
      el.value = '';
    };
    r.readAsText(f);
  }

  $('#mehr').onclick = () => $('#mehr').setAttribute('aria-expanded', $('.verwaltung').classList.toggle('offen'));
  // Auf Touchgeräten ersetzt ein Fenster die Erklärung, die am Rechner beim Überfahren erscheint.
  document.addEventListener('click', e => {
    const knopf = e.target.closest('.info');
    if (!knopf) return;
    e.preventDefault();
    frage(`${knopf.parentElement.textContent.replace(/ⓘ$/, '')}\n\n${knopf.parentElement.title}`, 'Schließen');
  });
  $('#neu').onclick = () => { c = neu(); chars[c.id] = c; schritt = 'klasse'; aendern(); };
  $('#kopie').onclick = () => { c = Object.assign(JSON.parse(JSON.stringify(c)), { id: neu().id, name: (c.name || 'Charakter') + ' (Kopie)' }); chars[c.id] = c; aendern(); };
  $('#loeschen').onclick = async () => {
    if (!await frage(`„${c.name || 'Unbenannter Charakter'}“ wirklich löschen?`, 'Löschen', 'Abbrechen')) return;
    delete chars[c.id];
    c = Object.values(chars)[0] || neu(); c = chars[c.id] = normalisiere(c); aendern();
  };
  $('#export').onclick = () => speichereDatei(dateiName() + '.json', JSON.stringify(c, null, 2), 'application/json');

  render();
})();
