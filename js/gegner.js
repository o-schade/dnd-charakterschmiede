// Gegnergenerator im Spielleiter-Reiter: frei wählbare Werte, Aktionen aus dem SRD, Wertekasten im Stil von 2024.
(function () {
  const R = window.R, DB = R.DB, C = window.CORE;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  const vz = n => (n < 0 ? '−' + -n : '+' + n);
  const mod = w => Math.floor((w - 10) / 2);
  const zahl = (s, sonst = 0) => { const n = parseInt(String(s).replace(/[−–]/g, '-'), 10); return Number.isNaN(n) ? sonst : n; };
  const komma = x => String(x).replace('.', ',');

  const ATTR = [['str', 'Stä'], ['dex', 'Ges'], ['con', 'Kon'], ['int', 'Int'], ['wis', 'Wei'], ['cha', 'Cha']];
  const GROESSEN = ['Winzig', 'Klein', 'Mittelgroß', 'Klein oder mittelgroß', 'Groß', 'Riesig', 'Gigantisch'];
  const TREFFERWUERFEL = { Winzig: 4, Klein: 6, Mittelgroß: 8, 'Klein oder mittelgroß': 8, Groß: 10, Riesig: 12, Gigantisch: 20 };
  // Art → grammatisches Geschlecht, damit „Großer Drache“ und „Große Aberration“ stimmen.
  const TYPEN = { Aberration: 'f', 'Celestisches Wesen': 'n', Drache: 'm', Elementar: 'm', Feenwesen: 'n', Humanoide: 'm', Konstrukt: 'n', Monstrosität: 'f', Pflanze: 'f', Riese: 'm', Schlick: 'm', Tier: 'n', Unhold: 'm', Untoter: 'm' };
  const GESINNUNGEN = ['rechtschaffen gut', 'neutral gut', 'chaotisch gut', 'rechtschaffen neutral', 'neutral', 'chaotisch neutral', 'rechtschaffen böse', 'neutral böse', 'chaotisch böse', 'gesinnungslos'];
  const EP = { 0: 10, '1/8': 25, '1/4': 50, '1/2': 100 };
  [200, 450, 700, 1100, 1800, 2300, 2900, 3900, 5000, 5900, 7200, 8400, 10000, 11500, 13000, 15000, 18000, 20000, 22000, 25000, 33000, 41000, 50000, 62000, 75000, 90000, 105000, 120000, 135000, 155000]
    .forEach((ep, i) => EP[i + 1] = ep);
  const HG = ['0', '1/8', '1/4', '1/2', ...Array.from({ length: 30 }, (_, i) => String(i + 1))];
  const uebung = hg => (hg.includes('/') || +hg <= 4 ? 2 : 2 + Math.floor((+hg - 1) / 4));
  const SCHADEN = ['Blitz', 'Energie', 'Feuer', 'Gift', 'Gleißend', 'Hieb', 'Kälte', 'Nekrotisch', 'Psychisch', 'Säure', 'Schall', 'Stich', 'Wucht'];
  const ZUSTAENDE = ['Betäubt', 'Bewusstlos', 'Bezaubert', 'Blind', 'Erschöpft', 'Festgesetzt', 'Gelähmt', 'Gepackt', 'Kampfunfähig', 'Liegend', 'Taub', 'Unsichtbar', 'Verängstigt', 'Vergiftet', 'Versteinert'];
  const BEWEGUNG = [['gehen', 'Gehen'], ['klettern', 'Klettern'], ['fliegen', 'Fliegen'], ['schwimmen', 'Schwimmen'], ['graben', 'Graben']];
  const SINNE = [['dunkel', 'Dunkelsicht'], ['blind', 'Blindsicht'], ['erschuett', 'Erschütterungssinn'], ['wahr', 'Wahrer Blick']];
  const ABSCHNITTE = [['merkmale', 'Merkmale'], ['aktionen', 'Aktionen'], ['bonus', 'Bonusaktionen'], ['reaktionen', 'Reaktionen'], ['legendaer', 'Legendäre Aktionen']];
  const HAEUFIGKEIT = ['Beliebig oft', 'Je 3-mal täglich', 'Je 2-mal täglich', 'Je 1-mal täglich'];

  const neu = () => ({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: '', groesse: 'Mittelgroß', typ: 'Humanoide', tags: '', gesinnung: 'neutral', spezies: '',
    hg: '1', rk: 12, rkNotiz: '', iniStufe: 0, tpAnzahl: 4, tp: '', bew: { gehen: '9' }, schweben: false,
    att: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, rw: {}, fert: {}, schaden: {}, schadenText: '', zustand: [], sinne: {}, sprachen: [], sprachenText: '', ausr: '',
    merkmale: [], aktionen: [], bonus: [], reaktionen: [], legendaer: [], legendaerIntro: '', breit: false, extra: {}
  });

  let liste = [], aktiv = '', zeichnen = () => {};
  try { liste = JSON.parse(localStorage.getItem('dnd.gegner')) || []; aktiv = localStorage.getItem('dnd.gegnerAktiv') || ''; } catch { /* kaputter Speicher: leer beginnen */ }
  liste = liste.map(x => Object.assign(neu(), x));
  if (!liste.length) liste = [neu()];
  const g = () => liste.find(x => x.id === aktiv) || liste[0];
  const sichere = () => {
    try { localStorage.setItem('dnd.gegner', JSON.stringify(liste)); localStorage.setItem('dnd.gegnerAktiv', g().id); } catch { /* Speicher voll oder gesperrt */ }
  };

  // Gegnergruppe: eigenständige Kopien, damit der Generator danach für den nächsten Gegner frei ist.
  const GRUPPE_MAX = 30;
  let gruppe = [];
  try { gruppe = (JSON.parse(localStorage.getItem('dnd.gegnerGruppe')) || []).map(e => ({ anzahl: e.anzahl, wuerfe: e.wuerfe, x: Object.assign(neu(), e.x) })); } catch { /* kaputter Speicher: leer beginnen */ }
  const sichereGruppe = () => { try { localStorage.setItem('dnd.gegnerGruppe', JSON.stringify(gruppe)); } catch { /* Speicher voll oder gesperrt */ } };
  const anzahlVon = w => Math.min(GRUPPE_MAX, Math.max(1, zahl(w, 1)));
  const tpWert = x => Math.max(1, zahl(x.tp || tpSchnitt(x), 1));
  // Schriftgröße der Ausdrucke in pt; leer = normal (9,5 pt).
  const SCHRIFTEN = ['6', '6.5', '7', '7.5', '8', '8.5', '9', '', '10', '11', '12'];
  let druckSchrift = '';
  try { druckSchrift = localStorage.getItem('dnd.gegnerSchrift') || ''; } catch { /* gesperrt: normal */ }
  let auswuerfeln = false;
  try { auswuerfeln = localStorage.getItem('dnd.gegnerTpWurf') === '1'; } catch { /* gesperrt: Standardwerte */ }
  // Gewürfelte TP bleiben höchstens 30 % unter oder über dem Standardwert.
  const tpGrenzen = x => [Math.ceil(tpWert(x) * 7 / 10), Math.floor(tpWert(x) * 13 / 10)];
  // Würfelt die Trefferwürfel des Monsters; selbst festgelegte TP bleiben, wie sie sind.
  function wuerfleTp(x) {
    const f = !x.tpFest && /(\d+)W(\d+)\s*(?:([+−–-])\s*(\d+))?/.exec(x.tpf || tpFormel(x));
    if (!f) return tpWert(x);
    const [min, max] = tpGrenzen(x);
    let summe = 0;
    // Außerhalb der Grenzen wird neu gewürfelt; der Deckel fängt Formeln ab, die nicht zum Standardwert passen.
    for (let versuch = 0; versuch < 50; versuch++) {
      summe = f[4] ? (f[3] === '+' ? +f[4] : -f[4]) : 0;
      for (let i = 0; i < +f[1]; i++) summe += 1 + Math.floor(Math.random() * +f[2]);
      if (summe >= min && summe <= max) return summe;
    }
    return Math.min(max, Math.max(min, summe));
  }
  // Jeder Gegner behält seinen Wurf, auch wenn die Anzahl geändert wird.
  function tpListe(e) {
    if (!auswuerfeln) return Array(e.anzahl).fill(tpWert(e.x));
    const [min, max] = tpGrenzen(e.x);
    // Früher gespeicherte Würfe außerhalb der Grenzen werden ersetzt.
    e.wuerfe = (e.wuerfe || []).map(w => (e.x.tpFest || (w >= min && w <= max) ? w : wuerfleTp(e.x)));
    while (e.wuerfe.length < e.anzahl) e.wuerfe.push(wuerfleTp(e.x));
    return e.wuerfe.slice(0, e.anzahl);
  }
  function zurGruppe(x, anzahl) {
    const gleich = y => JSON.stringify({ ...y, id: '' });
    const da = gruppe.find(e => gleich(e.x) === gleich(x));
    if (da) da.anzahl = anzahlVon(da.anzahl + anzahl);
    else gruppe.push({ anzahl, x: JSON.parse(JSON.stringify(x)) });
    sichereGruppe();
  }

  // ---------- Berechnung ----------
  const pb = x => uebung(x.hg);
  // „extra“ hält Abweichungen fest, die einzelne SRD-Monster gegenüber der Grundrechnung haben.
  const extra = (x, k) => x.extra?.[k] || 0;
  const rettung = (x, a) => mod(x.att[a]) + (x.rw[a] || 0) * pb(x) + extra(x, 'rw.' + a);
  const fertwert = (x, f) => mod(x.att[C.FERTIGKEITEN[f]]) + (x.fert[f] || 0) * pb(x) + extra(x, 'fert.' + f);
  const initiative = x => mod(x.att.dex) + x.iniStufe * pb(x) + extra(x, 'ini');
  const tpBonus = x => x.tpAnzahl * mod(x.att.con) + extra(x, 'tp');
  const tpSchnitt = x => Math.max(1, Math.floor(x.tpAnzahl * (TREFFERWUERFEL[x.groesse] + 1) / 2) + tpBonus(x));
  const tpFormel = x => { const bonus = tpBonus(x); return `${x.tpAnzahl}W${TREFFERWUERFEL[x.groesse]}${bonus ? (bonus > 0 ? '+' : '−') + Math.abs(bonus) : ''}`; };
  const typZeile = x => {
    const art = TYPEN[x.typ] || 'm', endung = { m: 'er', f: 'e', n: 'es' }[art];
    const groesse = x.groesse.split(' oder ').map((w, i) => (i ? w.toLowerCase() : w) + endung).join(' oder ');
    const typ = x.typ === 'Celestisches Wesen' ? 'celestisches Wesen' : x.typ;
    return `${groesse} ${typ}${x.tags ? ` (${x.tags})` : ''}, ${x.gesinnung}`;
  };

  // Angriff mit einer Waffe: Bonus und Schaden folgen Attributen und HG.
  function waffenText(x, e) {
    const w = DB.gegenstandMap.get(e.waffe)?.waffe;
    if (!w) return e.t || '';
    const fein = /Finesse/.test(w.eigenschaften);
    const attr = e.attr || (fein ? (x.att.dex > x.att.str ? 'dex' : 'str') : w.fern ? 'dex' : 'str');
    const m = mod(x.att[attr]), wurf = /(\d+)W(\d+)/.exec(w.schaden);
    const schnitt = wurf ? Math.floor(+wurf[1] * (+wurf[2] + 1) / 2) : zahl(w.schaden);
    const weite = /Reichweite ([\d,]+\/[\d,]+)/.exec(w.eigenschaften)?.[1];
    const nah = /Weitreich/.test(w.eigenschaften) ? '3' : '1,5';
    const art = w.fern ? `Fernkampfangriffswurf: ${vz(m + pb(x))}, Reichweite ${weite || '—'} m.`
      : weite ? `Nah- oder Fernkampfangriffswurf: ${vz(m + pb(x))}, Reichweite ${nah} m oder Reichweite ${weite} m.`
        : `Nahkampfangriffswurf: ${vz(m + pb(x))}, Reichweite ${nah} m.`;
    const dazu = wurf ? (m ? (m > 0 ? '+' : '−') + Math.abs(m) : '') : '';
    return `${art} Treffer: ${Math.max(0, schnitt + m)}${wurf ? ` (${w.schaden}${dazu})` : ''} ${w.art}schaden.`;
  }
  function zauberText(x, e) {
    const a = C.ATTR.find(y => y.id === e.attr), m = mod(x.att[e.attr]);
    const wer = x.name || 'Die Kreatur';
    return `${wer} wirkt einen der folgenden Zauber mit ${a.name} als Attribut zum Zauberwirken (Zauberrettungswurf-SG ${8 + pb(x) + m}, ${vz(pb(x) + m)} für Zauberangriffe):\n` +
      HAEUFIGKEIT.filter(h => e.zauber[h]?.length).map(h => `${h}: ${e.zauber[h].join(', ')}`).join('\n');
  }
  // Texte aus dem SRD nennen das ursprüngliche Monster; dort steht dann der eigene Name.
  function eintragText(x, e) {
    if (e.waffe) return waffenText(x, e);
    if (e.zauber) return zauberText(x, e);
    let t = e.t || '';
    if (e.von && x.name && e.von !== x.name) t = t.replace(new RegExp(`(?<![\\p{L}])${e.von.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:en|n|s|es)?(?![\\p{L}])`, 'gu'), x.name);
    return t;
  }

  // ---------- Vorlage aus dem SRD ----------
  function ausVorlage(m) {
    const x = neu(), uebungsbonus = uebung(m.hg.split(' ')[0]);
    if (m.seite) x.seite = m.seite;
    x.name = m.name; x.hg = m.hg.split(' ')[0]; x.hgText = m.hg;
    const t = /^(.*), ([^,]+)$/.exec(m.typ) || [m.typ, m.typ, 'neutral'], vorne = t[1];
    x.gesinnung = t[2];
    x.tags = /\((.*)\)/.exec(vorne)?.[1] || '';
    const ohne = vorne.replace(/ \(.*\)/, '');
    x.groesse = /oder/.test(ohne) ? 'Klein oder mittelgroß' : GROESSEN.find(w => ohne.startsWith(w)) || 'Mittelgroß';
    x.typ = /Schwarm/.test(ohne) ? (/Untote/.test(ohne) ? 'Untoter' : 'Tier') : Object.keys(TYPEN).find(y => ohne.toLowerCase().endsWith(y.toLowerCase())) || 'Monstrosität';
    if (/Schwarm/.test(ohne)) x.tags = ohne.slice(ohne.indexOf('Schwarm'));
    ATTR.forEach(([a], i) => {
      x.att[a] = m.att[i];
      x.rw[a] = Math.max(0, Math.min(2, Math.round((m.rw[i] - mod(m.att[i])) / uebungsbonus)));
      x.extra['rw.' + a] = m.rw[i] - rettung(x, a);
    });
    x.rk = m.rk;
    x.iniStufe = Math.max(0, Math.min(2, Math.round((zahl(m.ini) - mod(x.att.dex)) / uebungsbonus)));
    x.extra.ini = zahl(m.ini) - initiative(x);
    x.tpAnzahl = zahl(m.tpf, 1);
    x.extra.tp = zahl(/W\d+\s*([+−–-]\s*\d+)/.exec(m.tpf)?.[1].replace(/\s/g, '') || 0) - tpBonus(x);
    if (tpSchnitt(x) !== m.tp) x.tp = String(m.tp);
    x.tpf = m.tpf;
    x.bew = {};
    for (const teil of m.bew.split(/, (?=\p{Lu})/u)) {
      const b = /^(?:(\p{L}+) )?([\d,]+) m(.*)$/u.exec(teil);
      if (!b) continue;
      x.bew[BEWEGUNG.find(y => y[1] === b[1])?.[0] || 'gehen'] = b[2];
      if (/schweb/i.test(b[3])) x.schweben = true;
    }
    for (const f of (m.fert || '').split(', ')) {
      const y = /^(.*) ([+−–-]\d+)$/.exec(f);
      if (!y || !C.FERTIGKEITEN[y[1]]) continue;
      x.fert[y[1]] = Math.max(1, Math.min(2, Math.round((zahl(y[2]) - mod(x.att[C.FERTIGKEITEN[y[1]]])) / uebungsbonus)));
      x.extra['fert.' + y[1]] = zahl(y[2]) - fertwert(x, y[1]);
    }
    const rest = [];
    for (const [feld, art] of [['resist', 'r'], ['immun', 'i'], ['anfaellig', 'a']]) {
      for (const teil of (m[feld] || '').split(/; ?/).filter(Boolean)) {
        const namen = teil.split(', ');
        if (namen.every(n => SCHADEN.includes(n))) namen.forEach(n => x.schaden[n] = art);
        else if (namen.every(n => ZUSTAENDE.includes(n))) x.zustand.push(...namen);
        else rest.push(teil);
      }
    }
    x.schadenText = rest.join('; ');
    for (const [id, name] of SINNE) x.sinne[id] = new RegExp(name + ' ([\\d,]+) m').exec(m.sinne || '')?.[1] || '';
    x.sprachenText = /^[−–-]$/.test(m.sprachen || '') ? '' : m.sprachen || '';
    x.ausr = m.ausr || '';
    for (const [s] of ABSCHNITTE) x[s] = (m[s] || []).map(e => ({ n: e.n, t: e.t, von: m.name }));
    x.legendaerIntro = m.legendaerIntro || '';
    return x;
  }

  function setzeSpezies(x, name) {
    x.merkmale = x.merkmale.filter(e => !e.spezies);
    x.spezies = name;
    const sp = DB.spezies.find(s => s.name === name);
    if (!sp) return;
    const info = window.Beschreibung.speziesInfo(sp);
    x.typ = Object.keys(TYPEN).find(t => info.typ.startsWith(t)) || x.typ;
    x.groesse = sp.groessen.length > 1 ? 'Klein oder mittelgroß' : sp.groessen[0];
    x.bew.gehen = komma(sp.tempo);
    x.sinne.dunkel = sp.dunkelsicht ? String(sp.dunkelsicht) : '';
    x.tags = sp.name;
    x.merkmale.push(...window.Bogen.speziesMerkmale({ spezies: { option: '' } }, sp).map(m => ({ n: m.name, t: m.text.replace(/\*\*/g, ''), spezies: true })));
  }

  // ---------- Wertekasten ----------
  const absaetze = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').split(/\n+/).filter(Boolean);
  function kasten(x) {
    // Seite im Monsterhandbuch (aus der Buchdatei); der Namensvergleich deckt früher gespeicherte Gegner ab.
    const seite = x.seite || monster().find(m => m.name === x.name)?.seite;
    const zeile = (k, v) => (v ? `<p class="mk-z"><b>${k}</b> ${esc(v)}</p>` : '');
    const ini = initiative(x);
    const bew = BEWEGUNG.filter(([id]) => x.bew[id]).map(([id, n]) => `${id === 'gehen' ? '' : n + ' '}${x.bew[id]} m${id === 'fliegen' && x.schweben ? ' (schwebt)' : ''}`).join(', ');
    const block = paar => `<table class="mk-att"><thead><tr><th></th><th></th><th>MOD</th><th>RW</th></tr></thead><tbody>${paar.map(([a, n]) =>
      `<tr><th>${n}</th><td>${x.att[a]}</td><td>${vz(mod(x.att[a]))}</td><td>${vz(rettung(x, a))}</td></tr>`).join('')}</tbody></table>`;
    const mit = art => SCHADEN.filter(s => x.schaden[s] === art).join(', ');
    const immun = [mit('i'), x.zustand.join(', ')].filter(Boolean).join('; ');
    const sinne = SINNE.filter(([id]) => x.sinne[id]).map(([id, n]) => `${n} ${x.sinne[id]} m`);
    const passiv = 10 + fertwert(x, 'Wahrnehmung');
    const fert = Object.keys(C.FERTIGKEITEN).filter(f => x.fert[f]).map(f => `${f} ${vz(fertwert(x, f))}`).join(', ');
    const sprachen = [x.sprachen.join(', '), x.sprachenText].filter(Boolean).join(', ') || '–';
    const eintrag = e => {
      const [erster, ...weitere] = absaetze(eintragText(x, e));
      const text = (erster || '').replace(/^((?:Nah- oder |Nah|Fern)kampfangriffswurf:|\p{Lu}\p{L}+rettungswurf:)/u, '<i>$1</i>').replace(/(Treffer|Misserfolg|Erfolg oder Misserfolg|Erfolg|Auslöser|Reaktion):/g, '<i>$1:</i>');
      return `<p><b><i>${esc(e.n || 'Ohne Namen')}:</i></b> ${text}</p>${weitere.map(w => `<p class="mk-zusatz">${w}</p>`).join('')}`;
    };
    return `<article class="monsterkasten${x.breit ? ' breit' : ''}">
      <h3>${esc(x.name || 'Unbenannter Gegner')}${seite ? ` <small class="mk-seite">MM S. ${esc(seite)}</small>` : ''}</h3>
      <p class="mk-typ">${esc(typZeile(x))}</p>
      <div class="mk-kopf"><p class="mk-z"><b>RK</b> ${esc(x.rk)}${x.rkNotiz ? ` (${esc(x.rkNotiz)})` : ''}</p><p class="mk-z"><b>Initiative</b> ${vz(ini)} (${10 + ini})</p></div>
      <p class="mk-z"><b>TP</b> ${esc(x.tp || tpSchnitt(x))} (${tpFormel(x)})</p>
      ${zeile('Bewegungsrate', bew)}
      <div class="mk-attribute">${block([ATTR[0], ATTR[3]])}${block([ATTR[1], ATTR[4]])}${block([ATTR[2], ATTR[5]])}</div>
      ${zeile('Fertigkeiten', fert)}
      ${zeile('Anfälligkeiten', mit('a'))}
      ${zeile('Resistenzen', mit('r'))}
      ${zeile('Immunitäten', [immun, x.schadenText].filter(Boolean).join('; '))}
      ${zeile('Ausrüstung', x.ausr)}
      ${zeile('Sinne', [sinne.join(', '), `Passive Wahrnehmung ${passiv}`].filter(Boolean).join('; '))}
      ${zeile('Sprachen', sprachen)}
      ${zeile('HG', x.hgText?.startsWith(x.hg + ' ') ? x.hgText : `${x.hg} (EP ${(EP[x.hg] || 0).toLocaleString('de-DE')}; ÜB +${pb(x)})`)}
      ${ABSCHNITTE.filter(([s]) => x[s].length).map(([s, n]) => `<h4>${n}</h4>${s === 'legendaer' && x.legendaerIntro ? `<p class="mk-intro">${esc(x.legendaerIntro)}</p>` : ''}${x[s].map(eintrag).join('')}`).join('')}
    </article>`;
  }

  // ---------- TP-Kästchen ----------
  // Ein Kästchen je Trefferpunkt, in Fünfern und Zehnern; die Zahl unter jedem Zehner zählt mit.
  function tpLeiste(name, tp) {
    const zehner = [];
    for (let start = 0; start < tp; start += 10) {
      const n = Math.min(10, tp - start);
      const fuenf = von => (n > von ? `<span class="tpf">${'<i></i>'.repeat(Math.min(5, n - von))}</span>` : '');
      zehner.push(`<span class="tpz">${fuenf(0)}${fuenf(5)}<small>${start + n}</small></span>`);
    }
    return `<div class="tpleiste"><p><b>${esc(name)}</b> · ${tp} TP</p><div>${zehner.join('')}</div></div>`;
  }
  function gruppenBlatt() {
    const zaehler = {}, gesamt = {};
    const name = e => e.x.name || 'Unbenannter Gegner';
    gruppe.forEach(e => { gesamt[name(e)] = (gesamt[name(e)] || 0) + e.anzahl; });
    // Erst alle Wertekästen, dann die TP gesammelt darunter; sie füllen den freien Platz und laufen auf der nächsten Seite weiter.
    const leisten = gruppe.flatMap(e => {
      const n = name(e);
      return tpListe(e).map(tp => {
        zaehler[n] = (zaehler[n] || 0) + 1;
        return tpLeiste(gesamt[n] > 1 ? `${n} ${zaehler[n]}` : n, tp);
      });
    });
    const kaesten = gruppe.map(e => `<section class="gruppenteil">${kasten({ ...e.x, breit: false })}</section>`);
    return `<div class="gruppenblatt">${kaesten.join('')}</div><div class="tpblatt"><h2>Trefferpunkte</h2><div>${leisten.join('')}</div></div>`;
  }
  function gruppeHtml() {
    const vorher = JSON.stringify(gruppe);
    const namen = monster().map(m => m.name);
    const zeilen = gruppe.map((e, i) => `<div class="zeile gzeile">
        ${feld('Name', `<input type="text" data-grp="name" data-i="${i}" id="grp-name-${i}" value="${esc(e.x.name)}" placeholder="Unbenannter Gegner">`, 'gsuche')}
        ${feld('Anzahl', `<input type="number" min="1" max="${GRUPPE_MAX}" data-grp="anzahl" data-i="${i}" id="grp-anzahl-${i}" value="${e.anzahl}">`, 'schmal')}
        <span class="klein">HG ${esc(e.x.hg)} · ${auswuerfeln ? 'TP ' + tpListe(e).join(', ') : tpWert(e.x) + ' TP'}</span><button data-gact="grp-weg" data-i="${i}">Entfernen</button></div>`).join('');
    const koepfe = gruppe.reduce((n, e) => n + e.anzahl, 0);
    if (JSON.stringify(gruppe) !== vorher) sichereGruppe();
    return `<h4>Gegnergruppe${koepfe ? ` (${koepfe} Gegner)` : ''}</h4>
      <p class="klein">Stelle mehrere Gegner zusammen und drucke ihre Wertekästen in einem Dokument, mit TP-Kästchen zum Ankreuzen für jeden einzelnen Gegner. Für eine PDF im Druckdialog „Als PDF speichern“ wählen.</p>
      <div class="zeile">${feld(`Monster direkt hinzufügen (${namen.length})`, '<input type="text" list="g-monster" id="grp-vorlage" placeholder="z. B. Goblin">', 'gsuche')}${feld('Anzahl', `<input type="number" min="1" max="${GRUPPE_MAX}" id="grp-neu-anzahl" value="1">`, 'schmal')}<button data-gact="grp-vorlage">Zur Gruppe</button></div>
      ${gruppe.length ? `<p>${haken('tpwurf', 'TP für jeden Gegner auswürfeln (höchstens 30 % über oder unter dem Standardwert)', auswuerfeln)}${auswuerfeln ? ' <button data-gact="grp-wuerfeln">TP neu würfeln</button>' : ''}</p>` : ''}
      ${zeilen}
      ${gruppe.length ? `<div class="zeile">${feld('Schriftgröße im Ausdruck', `<select data-g="druckschrift" id="g-druckschrift">${SCHRIFTEN.map(v => opt(v, v ? v.replace('.', ',') + ' pt' : 'normal', druckSchrift)).join('')}</select>`, 'schmal')}<button class="primaer" data-gact="grp-drucken">Gruppe drucken / als PDF</button><button data-gact="grp-leeren">Gruppe leeren</button></div>` : ''}`;
  }

  // ---------- Zufallsbegegnung ----------
  let party = [], fund = null, zuletzt = '';
  let zk = { quelle: 'party', stufen: [1, 1, 1, 1], grad: 1, ort: '', arten: [] };
  try { zk = Object.assign(zk, JSON.parse(localStorage.getItem('dnd.zufallskampf'))); } catch { /* kaputter Speicher: Vorgaben */ }
  const sichereZk = () => { try { localStorage.setItem('dnd.zufallskampf', JSON.stringify(zk)); } catch { /* Speicher voll oder gesperrt */ } };
  const ausParty = () => zk.quelle === 'party' && party.length > 0;
  const stufenJetzt = () => (ausParty() ? party.map(p => p.stufe) : zk.stufen);
  const STUFEN = Array.from({ length: 20 }, (_, i) => i + 1);

  function zufallHtml() {
    const Kampf = window.Kampf;
    const wer = ausParty()
      ? `<p class="klein">${party.map(p => `${esc(p.name)} (Stufe ${p.stufe})`).join(', ')}</p>`
      : `<div class="zeile">${feld('Anzahl Charaktere', `<select data-zk="anzahl" id="zk-anzahl">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => opt(n, n, zk.stufen.length)).join('')}</select>`, 'schmal')}
          ${zk.stufen.map((st, i) => feld(`Stufe ${i + 1}. Char.`, `<select data-zk="stufe" data-i="${i}" id="zk-stufe-${i}">${STUFEN.map(n => opt(n, n, st)).join('')}</select>`, 'schmal')).join('')}</div>`;
    const ergebnis = fund === null ? '' : fund === false
      ? '<p class="hinweis">Für diese Auswahl passt kein Gegner ins Budget. Probiere einen anderen Ort oder eine höhere Schwierigkeit.</p>'
      : `<div class="geintrag"><p><b>${esc(fund.name)}</b></p><ul>${fund.gegner.map(y => `<li>${y.anzahl} × ${esc(y.m.name)} <span class="klein">(HG ${esc(y.m.hg.split(' ')[0])}, je ${y.ep.toLocaleString('de-DE')} EP)</span></li>`).join('')}</ul>
          <p class="klein">${fund.ep.toLocaleString('de-DE')} von ${fund.budget.toLocaleString('de-DE')} EP Budget${fund.ep < fund.budget * .7 ? ' – für diesen Ort gibt es auf dieser Stufe nichts Stärkeres' : ''}</p>
          ${fund.passend ? '' : `<p class="hinweis">Für diesen Ort und diese Stufe gibt es keine Gegner der gewählten Art, deshalb eine andere Mischung.</p>`}
          <p><button class="primaer" data-gact="zk-nehmen">In die Gegnergruppe übernehmen</button></p></div>`;
    return `<h4>Zufallsbegegnung</h4>
      <p class="klein">Würfelt eine passende Gegnermischung aus. Das Budget folgt dem Spielleiterhandbuch 2024: Leicht, Mittel und Schwer entsprechen dort niedriger, mittlerer und hoher Schwierigkeit.</p>
      ${party.length ? `<div class="zeile">${feld('Charaktere', `<select data-zk="quelle" id="zk-quelle">${opt('party', 'Importierte Gruppe (oben)', zk.quelle)}${opt('selbst', 'Stufen selbst wählen', zk.quelle)}</select>`)}</div>` : ''}
      ${wer}
      <fieldset class="zufallbuecher"><legend>Bevorzugte Gegner (keine Auswahl = egal)</legend>${Kampf.ARTEN.map((a, i) => `<label><input type="checkbox" data-zk="art" data-art="${esc(a)}" id="zk-art-${i}"${zk.arten.includes(a) ? ' checked' : ''}> ${esc(a)}</label>`).join('')}</fieldset>
      <div class="zeile">${feld('Schwierigkeit', `<select data-zk="grad" id="zk-grad">${Kampf.GRADE.map((n, i) => opt(i, n, zk.grad)).join('')}</select>`)}
        ${feld('Ort', `<select data-zk="ort" id="zk-ort">${opt('', 'Völlig zufällig', zk.ort)}${Kampf.ORTE.map(o => opt(o, o, zk.ort)).join('')}</select>`)}
        <button data-gact="zk-wuerfeln">${fund ? 'Neu würfeln' : 'Begegnung würfeln'}</button></div>
      ${ergebnis}`;
  }

  // ---------- Bedienung ----------
  const opt = (v, l, w) => `<option value="${esc(v)}"${String(v) === String(w) ? ' selected' : ''}>${esc(l)}</option>`;
  const feld = (label, inhalt, klasse = '') => `<label class="feld ${klasse}"><span>${label}</span>${inhalt}</label>`;
  const ein = (pfad, wert, typ = 'text', extra = '') => `<input type="${typ}" data-g="${pfad}" id="g-${pfad}" value="${esc(wert)}" ${extra}>`;
  const wahl = (pfad, werte, wert) => `<select data-g="${pfad}" id="g-${pfad}">${werte.map(v => (Array.isArray(v) ? opt(v[0], v[1], wert) : opt(v, v, wert))).join('')}</select>`;
  const haken = (pfad, label, an) => `<label class="ghaken"><input type="checkbox" data-g="${pfad}" id="g-${pfad}"${an ? ' checked' : ''}> ${esc(label)}</label>`;
  const klapp = (titel, inhalt) => `<details class="gteil"><summary>${titel}</summary>${inhalt}</details>`;

  // Monster aus dem SRD und aus den geladenen Büchern; nach dem Laden eines Pakets neu zusammengestellt.
  let stand = null, alleMonster = [], bibliothek = {};
  function monster() {
    if (stand !== DB.monster) {
      stand = DB.monster; bibliothek = {};
      alleMonster = [...new Map([...window.MONSTER, ...DB.monster].map(m => [m.name, m])).values()];
    }
    return alleMonster;
  }
  function eintraege(s) {
    const liste = monster();
    if (!bibliothek[s]) {
      bibliothek[s] = new Map();
      for (const m of liste) for (const e of m[s] || []) bibliothek[s].set(`${e.n} — ${m.name}`, { n: e.n, t: e.t, von: m.name });
    }
    return bibliothek[s];
  }

  function abschnitt(x, [s, titel]) {
    const vorhanden = x[s].map((e, i) => `<div class="geintrag">
      <div class="zeile">${feld('Name', ein(`${s}.${i}.n`, e.n))}<button data-gact="hoch" data-s="${s}" data-i="${i}" title="Nach oben">↑</button><button data-gact="weg" data-s="${s}" data-i="${i}">Entfernen</button></div>
      ${e.waffe ? `<div class="zeile">${feld('Attribut', wahl(`${s}.${i}.attr`, [['', 'automatisch'], ...C.ATTR.map(a => [a.id, a.name])], e.attr || ''))}</div><p class="klein">${esc(waffenText(x, e))}</p>`
        : e.zauber ? `<div class="zeile">${feld('Attribut zum Zauberwirken', wahl(`${s}.${i}.attr`, ['int', 'wis', 'cha'].map(a => [a, C.ATTR.find(y => y.id === a).name]), e.attr))}</div>
          ${HAEUFIGKEIT.map(h => (e.zauber[h] || []).map((z, j) => `<button class="chip an" data-gact="zauber-weg" data-s="${s}" data-i="${i}" data-h="${h}" data-j="${j}">${esc(z)} (${h.replace('Je ', '')}) ×</button>`).join('')).join('')}
          <div class="zeile">${feld('Zauber', `<input type="text" list="g-zauberliste" id="g-zauber-${s}-${i}">`)}${feld('Wie oft', `<select id="g-oft-${s}-${i}">${HAEUFIGKEIT.map(h => opt(h, h.replace('Je ', ''), '')).join('')}</select>`)}<button data-gact="zauber-dazu" data-s="${s}" data-i="${i}">Zauber dazu</button></div>`
          : `<textarea data-g="${s}.${i}.t" id="g-${s}.${i}.t" rows="3">${esc(eintragText(x, e))}</textarea>`}
    </div>`).join('');
    const waffen = s === 'aktionen' || s === 'bonus' || s === 'reaktionen';
    return klapp(titel, `${vorhanden}
      <div class="zeile">${feld(`Aus den Monstern (${eintraege(s).size} zur Auswahl, tippen zum Suchen)`, `<input type="text" list="g-liste-${s}" id="g-suche-${s}" placeholder="z. B. ${s === 'aktionen' ? 'Biss' : s === 'merkmale' ? 'Rudeltaktik' : s === 'reaktionen' ? 'Parieren' : s === 'bonus' ? 'Behände' : 'Peitschenhieb'}">`, 'gsuche')}<button data-gact="bib" data-s="${s}">Hinzufügen</button></div>
      <datalist id="g-liste-${s}">${[...eintraege(s).keys()].sort((a, b) => a.localeCompare(b, 'de')).map(k => `<option value="${esc(k)}">`).join('')}</datalist>
      ${waffen ? `<div class="zeile">${feld('Waffenangriff', `<select id="g-waffe-${s}"><option value="">Waffe wählen …</option>${DB.gegenstaende.filter(y => y.waffe).map(y => y.name).sort((a, b) => a.localeCompare(b, 'de')).map(n => opt(n, n, '')).join('')}</select>`)}<button data-gact="waffe" data-s="${s}">Hinzufügen</button></div>` : ''}
      <p>${s === 'aktionen' || s === 'bonus' ? `<button data-gact="zauber" data-s="${s}">Zauberwirken hinzufügen</button> ` : ''}<button data-gact="leer" data-s="${s}">Eigenen Eintrag schreiben</button></p>`);
  }

  function html() {
    const x = g();
    const namen = monster().map(m => m.name).sort((a, b) => a.localeCompare(b, 'de'));
    const sprachen = ['Gemeinsprache', ...C.SPRACHEN_STANDARD, ...C.SPRACHEN_SELTEN.filter(s => s !== 'Gemeinsprache')];
    return `<div class="zeile">${feld('Gegner', `<select data-g="aktiv" id="g-aktiv">${liste.map(y => opt(y.id, y.name || 'Unbenannter Gegner', x.id)).join('')}</select>`)}
        <button data-gact="neu">Neu</button><button data-gact="kopie">Kopieren</button><button data-gact="loeschen">Löschen</button></div>
      <div class="zeile">${feld(`Mit Vorlage beginnen (${namen.length} Monster)`, '<input type="text" list="g-monster" id="g-vorlage" placeholder="z. B. Bandit">', 'gsuche')}<button data-gact="vorlage">Vorlage übernehmen</button></div>
      <p class="klein">Die Vorlage ersetzt alle Werte des gewählten Gegners.</p>
      <datalist id="g-monster">${namen.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <datalist id="g-zauberliste">${[...DB.zauberMap.keys()].sort((a, b) => a.localeCompare(b, 'de')).map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      ${klapp('Grunddaten', `<div class="zeile">${feld('Name', ein('name', x.name))}${feld('Spezies (optional)', wahl('spezies', [['', '—'], ...DB.spezies.map(s => [s.name, s.name])], x.spezies))}</div>
        <div class="zeile">${feld('Größe', wahl('groesse', GROESSEN, x.groesse))}${feld('Art', wahl('typ', Object.keys(TYPEN), x.typ))}${feld('Zusatz in Klammern', ein('tags', x.tags))}${feld('Gesinnung', wahl('gesinnung', GESINNUNGEN, x.gesinnung))}</div>
        <div class="zeile">${feld('Herausforderungsgrad', wahl('hg', HG, x.hg))}<p class="klein">EP ${(EP[x.hg] || 0).toLocaleString('de-DE')} · Übungsbonus +${pb(x)}</p></div>`)}
      ${klapp('Kampfwerte', `<div class="zeile">${feld('Rüstungsklasse', ein('rk', x.rk, 'number'), 'schmal')}${feld('RK-Zusatz', ein('rkNotiz', x.rkNotiz))}${feld('Initiative', wahl('iniStufe', [[0, 'nur GES'], [1, 'geübt'], [2, 'Expertise']], x.iniStufe))}</div>
        <div class="zeile">${feld(`Trefferwürfel (W${TREFFERWUERFEL[x.groesse]})`, ein('tpAnzahl', x.tpAnzahl, 'number', 'min="1"'), 'schmal')}${feld('TP selbst festlegen', ein('tp', x.tp, 'number', `min="1" placeholder="${tpSchnitt(x)}"`), 'schmal')}<p class="klein">${tpSchnitt(x)} (${tpFormel(x)})</p></div>
        <div class="zeile">${BEWEGUNG.map(([id, n]) => feld(n + ' (m)', ein('bew.' + id, x.bew[id] || ''), 'schmal')).join('')}${haken('schweben', 'schwebt', x.schweben)}</div>`)}
      ${klapp('Attribute und Übungen', `<div class="attribute">${ATTR.map(([a]) => { const name = C.ATTR.find(y => y.id === a).name; return `<div class="attr"><h4>${name}</h4>${ein('att.' + a, x.att[a], 'number', `min="1" max="30" aria-label="${name}"`)}
          <div class="klein">Mod ${vz(mod(x.att[a]))} · RW ${vz(rettung(x, a))}</div>${feld('Rettungswurf', wahl('rw.' + a, [[0, 'ungeübt'], [1, 'geübt'], [2, 'Expertise']], x.rw[a] || 0))}</div>`; }).join('')}</div>
        <h4>Fertigkeiten</h4><div class="gfert">${Object.keys(C.FERTIGKEITEN).map(f => feld(`${f} ${x.fert[f] ? vz(fertwert(x, f)) : ''}`, wahl('fert.' + f, [[0, '—'], [1, 'geübt'], [2, 'Expertise']], x.fert[f] || 0))).join('')}</div>`)}
      ${klapp('Verteidigung, Sinne, Sprachen, Ausrüstung', `<h4>Schadensarten</h4><div class="gfert">${SCHADEN.map(s => feld(s, wahl('schaden.' + s, [['', '—'], ['r', 'Resistenz'], ['i', 'Immunität'], ['a', 'Anfälligkeit']], x.schaden[s] || ''))).join('')}</div>
        <div class="zeile">${feld('Weiteres zu Immunitäten/Resistenzen', ein('schadenText', x.schadenText), 'gsuche')}</div>
        <h4>Zustandsimmunitäten</h4><div>${ZUSTAENDE.map(z => haken('zustand:' + z, z, x.zustand.includes(z))).join('')}</div>
        <h4>Sinne (Reichweite in m)</h4><div class="zeile">${SINNE.map(([id, n]) => feld(n, ein('sinne.' + id, x.sinne[id] || ''), 'schmal')).join('')}</div>
        <h4>Sprachen</h4><div>${sprachen.map(s => haken('sprachen:' + s, s, x.sprachen.includes(s))).join('')}</div>
        <div class="zeile">${feld('Weitere Sprachen oder Zusatz', ein('sprachenText', x.sprachenText), 'gsuche')}</div>
        <div class="zeile">${feld('Ausrüstung', ein('ausr', x.ausr), 'gsuche')}</div>`)}
      ${ABSCHNITTE.map(a => abschnitt(x, a)).join('')}
      <div class="zeile"><button class="primaer" data-gact="drucken">Wertekasten drucken</button><button data-gact="grp-dazu">Diesen Gegner zur Gruppe</button>${haken('breit', 'zweispaltig (für lange Wertekästen)', x.breit)}</div>
      <div id="gegnervorschau">${kasten(x)}</div>
      <div id="zufallskampf">${zufallHtml()}</div>
      <div id="gegnergruppe">${gruppeHtml()}</div>`;
  }

  // ---------- Ereignisse ----------
  const fertig = () => { sichere(); setTimeout(zeichnen, 0); };
  document.addEventListener('change', e => {
    const el = e.target, pfad = el.dataset.g;
    if (pfad === 'druckschrift') {
      druckSchrift = el.value;
      try { localStorage.setItem('dnd.gegnerSchrift', druckSchrift); } catch { /* gesperrt */ }
      return;
    }
    if (pfad === 'tpwurf') {
      auswuerfeln = el.checked;
      try { localStorage.setItem('dnd.gegnerTpWurf', auswuerfeln ? '1' : ''); } catch { /* gesperrt */ }
      setTimeout(zeichnen, 0); return;
    }
    if (el.dataset.zk) {
      const k = el.dataset.zk;
      if (k === 'anzahl') zk.stufen = Array.from({ length: +el.value }, (_, i) => zk.stufen[i] ?? zk.stufen[zk.stufen.length - 1]);
      else if (k === 'stufe') zk.stufen[+el.dataset.i] = +el.value;
      else if (k === 'art') zk.arten = el.checked ? [...zk.arten, el.dataset.art] : zk.arten.filter(a => a !== el.dataset.art);
      else zk[k] = k === 'grad' ? +el.value : el.value;
      fund = null; sichereZk(); setTimeout(zeichnen, 0); return;
    }
    if (el.dataset.grp) {
      const eintrag = gruppe[+el.dataset.i];
      if (el.dataset.grp === 'anzahl') eintrag.anzahl = anzahlVon(el.value);
      // Texte der Vorlage nennen weiter den richtigen Namen (siehe eintragText).
      else eintrag.x.name = el.value.trim();
      sichereGruppe(); setTimeout(zeichnen, 0); return;
    }
    if (!pfad) return;
    const x = g(), wert = el.type === 'checkbox' ? el.checked : el.value;
    if (pfad === 'aktiv') aktiv = wert;
    else if (pfad === 'spezies') setzeSpezies(x, wert);
    else if (pfad.includes(':')) {
      const [l, n] = pfad.split(':');
      x[l] = wert ? [...x[l], n] : x[l].filter(y => y !== n);
    } else {
      const teile = pfad.split('.'), letzter = teile.pop(), ziel = teile.reduce((o, k) => o[k], x);
      if (teile[0] === 'att') ziel[letzter] = Math.min(30, Math.max(1, zahl(wert, 10)));
      else if (letzter === 'tpAnzahl') ziel[letzter] = Math.max(1, zahl(wert, 1));
      else if (letzter === 'iniStufe' || teile[0] === 'rw' || teile[0] === 'fert') ziel[letzter] = +wert;
      else ziel[letzter] = wert;
      const eigen = { iniStufe: 'ini', tpAnzahl: 'tp' }[letzter] || (teile[0] === 'rw' || teile[0] === 'fert' ? pfad : teile[0] === 'att' && letzter === 'con' ? 'tp' : '');
      if (eigen) delete x.extra[eigen];
      // Eigene TP werden nie überwürfelt; geänderte Grundwerte ersetzen die Würfelformel der Vorlage.
      if (pfad === 'tp') x.tpFest = !!wert;
      else if (['tpAnzahl', 'groesse', 'att.con'].includes(pfad)) delete x.tpf;
      // Ein selbst geschriebener Text behält seine Namen.
      if (letzter === 't') delete ziel.von;
    }
    fertig();
  });

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-gact]');
    if (!el) return;
    const x = g(), { gact, s, i } = el.dataset, wertVon = id => document.getElementById(id)?.value.trim() || '';
    if (gact === 'neu') { const n = neu(); liste.push(n); aktiv = n.id; }
    else if (gact === 'kopie') { const n = Object.assign(JSON.parse(JSON.stringify(x)), { id: neu().id, name: x.name + ' (Kopie)' }); liste.push(n); aktiv = n.id; }
    else if (gact === 'loeschen') {
      if (!confirm(`„${x.name || 'Unbenannter Gegner'}“ löschen?`)) return;
      liste = liste.filter(y => y !== x); if (!liste.length) liste = [neu()]; aktiv = liste[0].id;
    } else if (gact === 'vorlage') {
      const m = monster().find(y => y.name.toLowerCase() === wertVon('g-vorlage').toLowerCase());
      if (!m) { alert('Bitte ein Monster aus der Vorschlagsliste wählen.'); return; }
      const n = Object.assign(ausVorlage(m), { id: x.id }); liste[liste.indexOf(x)] = n; aktiv = n.id;
    } else if (gact === 'bib') {
      const suche = wertVon('g-suche-' + s).toLowerCase(), alle = [...eintraege(s)];
      const treffer = alle.find(([k]) => k.toLowerCase() === suche) || alle.find(([k]) => suche && k.toLowerCase().startsWith(suche));
      if (!treffer) { alert('Bitte einen Eintrag aus der Vorschlagsliste wählen.'); return; }
      x[s].push({ ...treffer[1] });
      document.getElementById('g-suche-' + s).value = '';
    } else if (gact === 'waffe') {
      const n = wertVon('g-waffe-' + s);
      if (!n) return;
      x[s].push({ n, waffe: n });
    } else if (gact === 'zauber') x[s].push({ n: 'Zauberwirken', attr: 'int', zauber: {} });
    else if (gact === 'zauber-dazu') {
      const name = [...DB.zauberMap.keys()].find(n => n.toLowerCase() === wertVon(`g-zauber-${s}-${i}`).toLowerCase()) || wertVon(`g-zauber-${s}-${i}`);
      if (!name) return;
      (x[s][+i].zauber[wertVon(`g-oft-${s}-${i}`)] ||= []).push(name);
      document.getElementById(`g-zauber-${s}-${i}`).value = '';
    } else if (gact === 'zauber-weg') x[s][+i].zauber[el.dataset.h].splice(+el.dataset.j, 1);
    else if (gact === 'leer') x[s].push({ n: 'Neu', t: '' });
    else if (gact === 'weg') x[s].splice(+i, 1);
    else if (gact === 'hoch') { if (+i > 0) x[s].splice(+i - 1, 0, ...x[s].splice(+i, 1)); }
    else if (gact === 'drucken') { drucke(kasten(x)); return; }
    else if (gact === 'zk-wuerfeln') {
      fund = window.Kampf.erzeugen({ stufen: stufenJetzt(), grad: zk.grad, ort: zk.ort, arten: zk.arten }, monster(), hg => EP[hg], DB.nachschlagen, zuletzt) || false;
      zuletzt = fund?.name || '';
    } else if (gact === 'zk-nehmen') {
      if (gruppe.length && !confirm('Die bisherige Gegnergruppe wird ersetzt. Weiter?')) return;
      gruppe = [];
      fund.gegner.forEach(y => zurGruppe(ausVorlage(y.m), y.anzahl));
    }
    else if (gact === 'grp-dazu') zurGruppe(x, 1);
    else if (gact === 'grp-vorlage') {
      const m = monster().find(y => y.name.toLowerCase() === wertVon('grp-vorlage').toLowerCase());
      if (!m) { alert('Bitte ein Monster aus der Vorschlagsliste wählen.'); return; }
      zurGruppe(ausVorlage(m), anzahlVon(wertVon('grp-neu-anzahl')));
      document.getElementById('grp-vorlage').value = '';
    } else if (gact === 'grp-wuerfeln') { gruppe.forEach(e => delete e.wuerfe); sichereGruppe(); }
    else if (gact === 'grp-weg') { gruppe.splice(+i, 1); sichereGruppe(); }
    else if (gact === 'grp-leeren') {
      if (!confirm('Die ganze Gegnergruppe leeren?')) return;
      gruppe = []; sichereGruppe();
    } else if (gact === 'grp-drucken') { drucke(gruppenBlatt()); return; }
    fertig();
  });

  // Verteilt die Wertekästen auf Seiten mit zwei Spalten, ohne einen Kasten zu teilen.
  // Selbst verteilt statt per CSS-Spalten, weil Browser Kästen dort sonst trotzdem umbrechen.
  function setzeSpalten(blatt) {
    const ziel = blatt.querySelector('.gruppenblatt');
    if (!ziel) return;
    const teile = [...ziel.children];
    blatt.classList.add('messen');
    const mm = ziel.getBoundingClientRect().width / 190, hoechstens = 270 * mm, abstand = 4 * mm;
    const messe = (t, breite) => {
      const spalte = document.createElement('div');
      spalte.className = 'gspalte' + breite;
      ziel.appendChild(spalte).appendChild(t);
      const h = () => t.getBoundingClientRect().height;
      return { h, fertig: () => spalte.remove() };
    };
    const verkleinere = (t, h, bis) => { for (let zoom = .95; h() > hoechstens && zoom >= bis - .001; zoom -= .05) t.style.zoom = zoom.toFixed(2); };
    const masse = teile.map(t => {
      let m = messe(t, '');
      verkleinere(t, m.h, .8);
      let h = m.h(), ganz = false;
      m.fertig();
      // Zu lang für eine Spalte, ohne unlesbar zu werden: eigene Seite, beide Spalten nebeneinander.
      if (h > hoechstens) {
        ganz = true; t.style.zoom = '';
        t.firstElementChild.classList.add('breit');
        m = messe(t, ' ganz');
        verkleinere(t, m.h, .6);
        h = m.h(); m.fertig();
      }
      return { h, ganz };
    });
    blatt.classList.remove('messen');
    ziel.textContent = '';
    let seite, spalte, belegt = 0;
    const neueSeite = () => { seite = ziel.appendChild(document.createElement('div')); seite.className = 'gseite'; };
    // Die seitenfüllenden Kästen ans Ende, damit davor keine Spalte leer bleibt.
    const folge = teile.map((t, i) => i).sort((a, b) => masse[a].ganz - masse[b].ganz);
    folge.forEach(i => {
      const t = teile[i], { h, ganz } = masse[i];
      if (ganz) {
        neueSeite();
        spalte = seite.appendChild(document.createElement('div')); spalte.className = 'gspalte ganz';
        spalte.appendChild(t);
        seite = spalte = null;
        return;
      }
      if (!spalte || belegt + abstand + h > hoechstens) {
        if (!seite || seite.children.length === 2) neueSeite();
        spalte = seite.appendChild(document.createElement('div')); spalte.className = 'gspalte';
        belegt = -abstand;
      }
      spalte.appendChild(t);
      belegt += abstand + h;
    });
    passeTpAn(blatt, mm);
  }

  // Fehlt den TP-Kästchen nur wenig Platz auf der letzten Seite, wird diese leicht verkleinert, statt sie umzubrechen.
  function passeTpAn(blatt, mm) {
    const tp = blatt.querySelector('.tpblatt'), seite = blatt.querySelector('.gseite:last-child');
    if (!tp || !seite) return;
    const teile = [...seite.querySelectorAll('.gruppenteil'), tp];
    const vorher = teile.map(t => t.style.zoom);
    blatt.classList.add('messen');
    const hoehe = () => seite.getBoundingClientRect().height + tp.getBoundingClientRect().height;
    const passt = () => hoehe() <= 273 * mm;
    for (let f = .98; !passt() && f >= .9; f -= .02) teile.forEach((t, i) => { t.style.zoom = ((Number(vorher[i]) || 1) * f).toFixed(3); });
    // Reicht auch das nicht, bleibt alles in der gewählten Größe.
    if (!passt()) teile.forEach((t, i) => { t.style.zoom = vorher[i]; });
    blatt.classList.remove('messen');
  }

  function drucke(inhalt) {
    document.getElementById('gegnerdruck')?.remove();
    const blatt = document.body.appendChild(document.createElement('div'));
    blatt.id = 'gegnerdruck';
    blatt.innerHTML = inhalt;
    if (druckSchrift) blatt.style.setProperty('--gzoom', (Number(druckSchrift) / 9.5).toFixed(3));
    setzeSpalten(blatt);
    document.body.classList.add('druck-gegner');
    window.addEventListener('afterprint', () => { document.body.classList.remove('druck-gegner'); blatt.remove(); }, { once: true });
    window.print();
  }

  window.Gegner = { html: (neuZeichnen, charaktere = []) => {
    zeichnen = neuZeichnen;
    // Geänderte Gruppe: ein altes Würfelergebnis passt nicht mehr zum Budget.
    if (JSON.stringify(charaktere) !== JSON.stringify(party)) { party = charaktere; fund = null; }
    return html();
  }, ausVorlage, kasten };
})();
