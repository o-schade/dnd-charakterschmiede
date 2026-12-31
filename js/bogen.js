// Ausgefüllter deutscher Charakterbogen. Jedes Feld ist überschreibbar; Änderungen landen in c.bogen.
(function () {
  const C = window.CORE, R = window.R, DB = R.DB;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const zahl = n => String(n).replace('.', ',');

  // Speziesmerkmale im Wortlaut des Buchs; ohne Buchdatei die Kurzfassungen. Von den wählbaren Vorzügen
  // erscheint nur der gewählte.
  function speziesMerkmale(c, sp) {
    if (!sp) return [];
    const stamm = sp.name.replace(/er$/, '');
    const buch = DB.nachschlagen.find(x => x.kapitel === 'Herkunft' && (x.titel.startsWith(`Merkmale der ${stamm}`) || x.titel === `${sp.name}-Merkmale`));
    const gewaehlt = sp.optionen?.find(o => o.name === c.spezies.option);
    if (!buch) return [...(sp.merkmale || []).map(m => ({ name: m.name, text: m.text })), ...(gewaehlt ? [{ name: sp.wahlName, text: `${gewaehlt.name}: ${gewaehlt.text}` }] : [])];
    const teile = [];
    let gefunden = false;
    let zeilen = buch.text.split('\n');
    // Bei den Drachenblütigen geht der Text hinter der Ahnentabelle weiter.
    if (stamm === 'Drachenblütig') {
      const rest = DB.nachschlagen.find(x => x.kapitel === 'Herkunft' && x.titel === 'Drakonische Ahnen')?.text.split('\n') || [];
      zeilen = zeilen.concat(rest.slice(Math.max(0, rest.findIndex(z => z.includes(':')))));
    }
    for (const zeile of zeilen) {
      if (/^(Kreaturentyp|Größe|Bewegungsrate):|diese besonderen Merkmale/.test(zeile) || !zeile.trim()) continue;
      const wahl = sp.optionen?.find(o => zeile.startsWith(o.name));
      if (wahl) { if (wahl === gewaehlt && teile.length) { teile[teile.length - 1].text += `\n\nDeine Wahl – ${zeile}`; gefunden = true; } continue; }
      const m = /^([^:.|]{2,60}):\s+(.+)$/.exec(zeile);
      if (m) teile.push({ name: m[1], text: m[2] });
      else if (teile.length) teile[teile.length - 1].text += '\n\n' + zeile;
    }
    if (gewaehlt && !gefunden) teile.push({ name: `${sp.wahlName}: ${gewaehlt.name}`, text: gewaehlt.text });
    return teile;
  }

  // Fundstelle hinter der Herkunftsangabe im Anhang; ohne Angabe in der Buchdatei bleibt sie weg.
  const stelle = key => (DB.seiten[key] ? ` · ${esc(DB.seiten[key])}` : '');

  function html(c, offen) {
    const b = R.berechne(c), sp = R.spezies(c), hg = R.hintergrund(c);
    const wert = (key, standard) => c.bogen[key] ?? standard;
    const klassen = c.klassen.map(k => `${R.klasse(k.id).name} ${k.stufe}`).join(' / ');
    const unter = c.klassen.filter(k => k.stufe >= 3).map(k => k.unterklasse).filter(Boolean).join(' / ');
    const sopt = sp?.optionen?.find(o => o.name === c.spezies.option);
    const tw = R.uniq(c.klassen.map(k => R.klasse(k.id).tw)).map(w => `${c.klassen.filter(k => R.klasse(k.id).tw === w).reduce((s, k) => s + Number(k.stufe), 0)}W${w}`).join(' + ');

    const vorraete = window.Anhang.ressourcen(c, b);
    // Feste Klassenwerte ohne Verbrauch (z. B. Hinterhältiger Angriff) bleiben bei den Merkmalen.
    const verbrauch = ['Kampfrausch-Anzahl', 'Tiergestalt', 'Durchschnaufen', 'Göttliche Macht fokussieren', 'Fokuspunkte', 'Handauflegen (Vorrat)', 'Erzfeind (freie Anwendungen)', 'Zaubereipunkte'];
    const festwerte = c.klassen.flatMap(k => Object.entries(R.klasse(k.id).werte).filter(([n, v]) => v[k.stufe - 1] && !verbrauch.includes(n)).map(([n, v]) => `${n}: ${v[k.stufe - 1]}`)).join('\n');
    const merkmale = R.merkmale(c).filter(m => m.name !== 'Attributswerterhöhung' && !m.name.endsWith('-Unterklasse'));
    const wahlen = c.klassen.flatMap(k => {
      const w = k.wahlen, z = [];
      if (w.ordnung) z.push(`Ordnung: ${w.ordnung}`);
      if (w.land && k.id === 'druide' && k.stufe >= 3) z.push(`Art des Landes: ${w.land}`);
      if (w.anrufungen?.length) z.push(`Anrufungen: ${w.anrufungen.join(', ')}`);
      if (w.metamagie?.length) z.push(`Metamagie: ${w.metamagie.join(', ')}`);
      (R.klasse(k.id).auswahlen || []).forEach(a => { if (w[a.key]?.length) z.push(`${a.titel}: ${w[a.key].join(', ')}`); });
      const uk = R.unterklasseVon(k);
      if (uk?.wahl && w[uk.wahl.key]) z.push(`${uk.wahl.titel}: ${w[uk.wahl.key]}`);
      if (uk?.auswahl && w[uk.auswahl.key]?.length) z.push(`${uk.auswahl.titel}: ${w[uk.auswahl.key].join(', ')}`);
      if (w.meisterschaft?.length) z.push(`Waffenbeherrschung: ${w.meisterschaft.join(', ')}`);
      return z;
    }).join('\n');
    const spMerkmale = [sopt ? `${sp.wahlName}: ${sopt.name} – ${sopt.kurz || sopt.text}` : '', ...(sp?.merkmale || []).filter(m => (m.ab || 1) <= b.stufe).map(m => `${m.name}: ${m.kurz || m.text}`)].filter(Boolean).join('\n');
    let talente = b.talente.map(x => `${x.name} (${x.quelle})`).join('\n');
    // Munition steht in einem eigenen Feld mit Stückzahl, damit man im Spiel mitzählen kann.
    const istMunition = name => DB.gegenstandMap.get(name)?.typ === 'Munition' || /^(Pfeile|Bolzen|Munition)\b/.test(name);
    const vorrat = new Map();
    b.inv.items.filter(i => istMunition(i.name)).forEach(i => vorrat.set(i.name, (vorrat.get(i.name) || 0) + i.menge * (R.BUENDEL[i.name] || 1)));
    const munition = [...vorrat].slice(0, 3);
    while (munition.length < 3) munition.push(null);
    const munZeilen = munition.map((m, i) => m
      ? { nk: `mun-n-${m[0]}`, name: m[0], zk: `mun-z-${m[0]}`, zahl: m[1] }
      : { nk: `mun-n${i}`, name: '', zk: `mun-z${i}`, zahl: '' });
    const schritt = (d, titel) => `<button type="button" class="munknopf nichtdrucken" data-mun="${d}" aria-label="${titel}">${d < 0 ? '−' : '+'}</button>`;
    const imFeld = new Set(munition.filter(Boolean).map(m => m[0]));
    const inventar = b.inv.items.filter(i => !imFeld.has(i.name)).map(i => `${R.bezeichnung(i.name, i.menge)}${i.notiz ? ` (${i.notiz})` : ''}${R.ruestungsHinweis(c, i.name) ? ` (${R.ruestungsHinweis(c, i.name)})` : ''}${R.paketInhalt(i.name) ? `: ${R.paketInhalt(i.name)}` : ''}`).join('\n');
    const km = Math.max(0, b.inv.muenzen);
    const ruestUeb = { leicht: 'Leichte', mittel: 'Mittelschwere', schwer: 'Schwere', schild: 'Schilde' };
    const waffUeb = { einfach: 'Einfache Waffen', kriegs: 'Kriegswaffen', kriegsFinesseLeicht: 'Kriegswaffen (Finesse/Leicht)', kriegsLeicht: 'Kriegswaffen (Leicht)', kriegsFern: 'Fernkampf-Kriegswaffen' };

    const zauber = b.zauber.map(z => Object.assign({ d: DB.zauberMap.get(z.name) }, z)).sort((x, y) => (x.d?.stufe ?? 0) - (y.d?.stufe ?? 0) || x.name.localeCompare(y.name, 'de'));
    // ---------- Der Bogen ----------
    // Die Felder liegen passgenau über den Seitenbildern: dem Originalbogen aus der Buchdatei
    // oder sonst der eigenen Vorlage aus vorlage.js.
    const bilder = window.BOGENBILDER || window.BOGENVORLAGE;
    // Alle Maße beziehen sich auf eine 960 × 1232 große Seite.
    let alleAngriffe = [], angriffeOben = [], angriffeUnten = [];
    // Die Arten der gewählten Waffenmeisterschaften, erklärt unter den Talenten und im Anhang.
    const arten = R.uniq(c.klassen.flatMap(k => k.wahlen.meisterschaft || []).map(n => DB.gegenstandMap.get(n)?.waffe?.beherrschung).filter(Boolean));
    const original = () => {
      const ort = (x, y, w, h) => `left:${(x / 9.6).toFixed(2)}%;top:${(y / 12.32).toFixed(2)}%;width:${(w / 9.6).toFixed(2)}%;height:${(h / 12.32).toFixed(2)}%`;
      const geaendert = key => c.bogen[key] != null ? ' geaendert' : '';
      const e = (key, standard, x, y, w, h, klasse = '', titel = key) => `<input class="of ${klasse}${geaendert(key)}" style="${ort(x, y, w, h)}" data-bogen="${esc(key)}" value="${esc(wert(key, standard))}" aria-label="${esc(titel)}">`;
      const t = (key, standard, x, y, w, h, klasse = '') => `<textarea class="of passend ${klasse}${geaendert(key)}" style="${ort(x, y, w, h)}" data-bogen="${esc(key)}" aria-label="${esc(key)}">${esc(wert(key, standard))}</textarea>`;
      const k = (key, an, x, y, titel = key) => `<input type="checkbox" class="ok" style="left:${(x / 9.6).toFixed(2)}%;top:${(y / 12.32).toFixed(2)}%" data-bogen="${esc(key)}" aria-label="${esc(titel)}"${wert(key, an) ? ' checked' : ''}>`;
      const seite = (nr, inhalt) => `<div class="blatt original"><img src="${bilder[nr]}" alt="">${inhalt}</div>`;

      // Attribute: [Mitte x, Mitte y des Kreises, Zeile Rettungswurf, Zeilen der Fertigkeiten]
      const orte = {
        str: [68, 355, 422, [453]], dex: [68, 543, 611, [642, 664, 687]], con: [68, 775, 842, []],
        int: [237, 232, 299, [331, 354, 376, 398, 420]], wis: [237, 509, 576, [607, 629, 652, 675, 698]], cha: [237, 785, 853, [884, 907, 929, 951]]
      };
      const reihenfolge = { wis: ['Heilkunde', 'Mit Tieren umgehen', 'Motiv erkennen', 'Überlebenskunst', 'Wahrnehmung'] };
      // Vorteil auf Rettungswürfe eines Attributs: [Attribute, Quelle]. In Klammern, wenn er nur zeitweise gilt.
      const vorteile = [];
      if (sp?.name === 'Gnom') vorteile.push([['int', 'wis', 'cha'], 'Gnomische Gerissenheit']);
      if (sp?.name === 'Kalashtar') vorteile.push([['wis', 'cha'], 'Doppelter Geist']);
      const hatMerkmal = n => merkmale.some(m => m.name === n);
      if (hatMerkmal('Gefahrengespür')) vorteile.push([['dex'], 'Gefahrengespür']);
      if (hatMerkmal('Kampfrausch')) vorteile.push([['str'], 'Kampfrausch', true]);
      const vorteil = (id, x, rw) => {
        const q = vorteile.filter(v => v[0].includes(id));
        if (!q.length) return '';
        const nurZeitweise = q.every(v => v[2]);
        return `<div class="of rwvorteil" style="${ort(x + 66, rw - 7, 30, 13)}" title="Vorteil: ${esc(q.map(v => v[1]).join(', '))}">${nurZeitweise ? '(Vorteil)' : 'Vorteil'}</div>`;
      };
      const attrFelder = C.ATTR.map(a => {
        const [x, y, rw, zeilen] = orte[a.id];
        const links = x - 35;
        const liste = b.fertigkeiten.filter(f => f.attr === a.id);
        if (reihenfolge[a.id]) liste.sort((p, q) => reihenfolge[a.id].indexOf(p.name) - reihenfolge[a.id].indexOf(q.name));
        return e('mod-' + a.id, R.vz(R.mod(b.att[a.id])), x - 24, y - 17, 48, 32, 'mitte gross') +
          e('att-' + a.id, b.att[a.id], x + 32, y - 11, 44, 26, 'mitte mittel') +
          k('rp-' + a.id, b.rettung[a.id].geuebt, links, rw) + e('rw-' + a.id, R.vz(b.rettung[a.id].wert), links + 10, rw - 9, 30, 16, 'mitte') + vorteil(a.id, x, rw) +
          liste.map((f, i) => k('fp-' + f.name, f.geuebt, links, zeilen[i], f.name) + e('fw-' + f.name, R.vz(f.wert) + (f.expertise ? '*' : ''), links + 10, zeilen[i] - 9, 30, 16, 'mitte', f.name)).join('');
      }).join('');

      // Waffen und Schadenszaubertricks: sechs Zeilen wie auf der Vorlage.
      const sw = b.zauberwerte[0];
      const tricks = b.zauber.map(z => DB.zauberMap.get(z.name)).filter(z => z && z.name !== R.kanon('Zielsicherer Schlag')).map(z => {
        const s = R.trickSchaden(z, b.stufe);
        if (!s) return null;
        const rettung = /(\S+)rettungswurf/i.exec(z.text);
        const hinweis = R.wuerfelHinweis(z.name, { mod: sw?.mod || 0, anzahl: s.anzahl });
        return { name: z.name, angriff: !sw ? '' : rettung ? 'SG ' + sw.sg : R.vz(sw.angriff), schaden: s.schaden,
          notiz: [hinweis, s.strahlen > 1 ? `${s.strahlen} Strahlen` : '', rettung ? rettung[1] + 'rettungswurf' : 'Reichweite ' + z.reichweite.replace(/ Meter$/, ' m')].filter(Boolean).join(' · ') };
      }).filter(Boolean);
      // Selbst angehakte Zeilen stehen direkt nach den Waffen, damit sie bei wenig Platz nicht zuerst wegfallen.
      alleAngriffe = [...b.angriffe.filter(x => x.name !== 'Waffenloser Schlag'),
        ...b.zielsicher.filter(x => (c.zielsicher || []).includes(x.waffe)), ...tricks, ...b.angriffe.filter(x => x.name === 'Waffenloser Schlag')];
      // Sechs Zeilen im Kasten: Was abgewählt ist oder nicht mehr passt, steht mit denselben Angaben bei den Klassenmerkmalen.
      const oben = alleAngriffe.filter(a => !(c.angriffUnten || []).includes(a.name));
      angriffeOben = oben.slice(0, 6);
      angriffeUnten = alleAngriffe.filter(a => !angriffeOben.includes(a));
      const angriffFelder = [0, 1, 2, 3, 4, 5].map(i => {
        const a = angriffeOben[i] || {}, y = 317 + i * 31;
        return (a.meisterschaft ? e(`atk${i}n`, a.name + ' (Meisterschaft)', 362, y, 168, 20, 'klein') : e(`atk${i}n`, a.name || '', 362, y, 168, 20)) + e(`atk${i}a`, a.angriff || '', 535, y, 70, 20, 'mitte') +
          e(`atk${i}s`, a.schaden || '', 611, y, 119, 20, 'klein') + // Lange Notizen bekommen zwei Zeilen, statt am Rand abgeschnitten zu werden.
          (wert(`atk${i}x`, a.notiz || '').length > 55 ? t(`atk${i}x`, a.notiz || '', 735, y - 5, 205, 29, 'klein') : e(`atk${i}x`, a.notiz || '', 735, y, 205, 20, 'klein'));
      }).join('');

      // Waffenmeisterschaften als eigener Punkt unter den Talenten.
      const meister = R.uniq(c.klassen.flatMap(k => k.wahlen.meisterschaft || [])).map(n => `${n} (${DB.gegenstandMap.get(n)?.waffe?.beherrschung || '?'})`);
      if (meister.length) talente += `${talente ? '\n\n' : ''}Waffenmeisterschaften: ${meister.join(', ')}` + arten.map(a => `\n• ${a}: ${window.Erklaerung.meisterschaft(a).kurz}`).join('');
      const merkZeilen = [...(festwerte ? festwerte.split('\n') : []), ...merkmale.map(m => `• ${m.name} (${m.quelle})`), ...(wahlen ? wahlen.split('\n') : [])];
      if (angriffeUnten.length) merkZeilen.push('', 'Weitere Angriffe:', ...angriffeUnten.map(x =>
        `• ${x.name}${x.meisterschaft ? ' (Meisterschaft)' : ''}: ${[x.angriff, x.schaden].filter(Boolean).join(', ')}${x.notiz ? ` · ${x.notiz}` : ''}`));
      const mitte = Math.ceil(merkZeilen.length / 2);
      const ueb = b.uebungen;

      // Kampfübersicht: was in einem Zug Aktion, Bonusaktion oder Reaktion kostet.
      const zuege = kampfUebersicht(c, b, sp, merkmale, alleAngriffe);

      // Verbrauchbares zum Abhaken unten im Kasten „Klassenmerkmale“, zweispaltig.
      const reihen = Math.ceil(vorraete.length / 2), hoehe = reihen ? reihen * 20 + 20 : 0;
      const RAST = { K: 'KR', L: 'LR', k: 'KR 1 / LR' };
      const vorratFelder = !reihen ? '' : `<div class="of restitel" style="${ort(362, 880 - hoehe, 570, 17)}">Ressourcen <small>(zurück nach: KR = kurzer, LR = langer Rast)</small></div>` + vorraete.map((v, i) => {
        const x = 362 + Math.floor(i / reihen) * 291, y = 880 - hoehe + 19 + (i % reihen) * 20;
        const key = 'res-' + v.key;
        const stand = v.max <= 8
          ? Array.from({ length: v.max }, (_, n) => `<input type="checkbox" class="resbox" data-bogen="${esc(key + '-' + n)}" aria-label="${esc(v.name)} verbraucht ${n + 1}"${wert(`${key}-${n}`, false) ? ' checked' : ''}>`).join('')
          : `<span class="reszahl">${[-1, 0, 1].map(d => d ? schritt(d, d < 0 ? 'Eins weniger' : 'Eins mehr') : `<input class="of mitte munzahl${geaendert(key)}" data-bogen="${esc(key)}" aria-label="${esc(v.name)}: übrig" data-voll="${v.max}" value="${esc(wert(key, ''))}">`).join('')}/ ${v.max}</span>`;
        return `<div class="reszeile" style="${ort(x, y, 279, 19)}"><span class="resname">${esc(v.name)}${v.w ? ` (${esc(v.w)})` : ''} <small>${RAST[v.rast]}</small></span>${stand}</div>`;
      }).join('');

      // Spalten [links, Breite]: Unter „Aktion“ steht am meisten.
      const zugSpalten = [[362, 244], [612, 196], [814, 122]];
      const zeilenZahl = Math.max(...zuege.map((z, i) => z.text.split('\n').reduce((s, x) => s + Math.ceil(x.length / (zugSpalten[i][1] / 6)), 0)));
      const zugHoehe = Math.max(52, Math.min(24 + zeilenZahl * 15, 322 - hoehe - 110));
      const zugOben = 880 - hoehe - zugHoehe;
      // Weißer Grund, damit die Mittellinie des Kastens nicht durch die Spalten läuft.
      const zugFelder = `<div class="of zuggrund" style="${ort(358, zugOben, 578, zugHoehe)}"></div>` + zuege.map((z, i) => {
        const [x, w] = zugSpalten[i];
        return `<div class="of restitel" style="${ort(x, zugOben, w, 16)}">${z.titel}</div>` + t('zug-' + i, z.text, x, zugOben + 18, w, zugHoehe - 20, 'klein');
      }).join('');

      const seite1 = seite(0,
        e('name', c.name, 40, 22, 352, 26, 'gross') + e('hintergrund', hg?.name || '', 40, 64, 190, 17) + e('klasse', klassen, 237, 64, 160, 17) +
        e('spezies', sp ? sp.name + (sopt ? ` (${sopt.name})` : '') : '', 40, 99, 190, 17) + e('unterklasse', unter, 237, 99, 160, 17) +
        e('stufe', b.stufe, 414, 46, 52, 27, 'mitte gross') + e('ep', c.ep, 414, 90, 52, 18, 'mitte') +
        e('rk', b.aus.rk, 512, 55, 56, 40, 'mitte riesig') + k('schild', false, 540, 121, 'Schild ausgerüstet') +
        (b.aus.hatSchild ? `<div class="of winzig" style="${ort(550, 115, 28, 13)}">+2</div>` : '') +
        e('tpakt', '', 602, 62, 80, 50, 'mitte riesig') + e('tptemp', '', 696, 52, 68, 26, 'mitte') + e('tpmax', b.tp.tp, 696, 92, 68, 25, 'mitte mittel') +
        e('twverbraucht', '', 781, 52, 64, 26, 'mitte') + e('tw', tw, 779, 92, 68, 25, 'mitte') +
        [0, 1, 2].map(i => k('te' + (i + 1), false, 866 + i * 15.5, 71) + k('tf' + (i + 1), false, 866 + i * 15.5, 105)).join('') +
        e('pb', R.vz(b.pb), 58, 222, 66, 44, 'mitte riesig') + e('init', R.vz(b.init), 385, 206, 66, 34, 'mitte riesig') +
        e('tempo', zahl(b.aus.tempo) + ' m', 535, 206, 66, 34, 'mitte gross') + e('groesse', c.spezies.groesse || sp?.groessen[0] || '', 672, 208, 92, 30, 'mitte') +
        e('passiv', b.passiv, 835, 206, 66, 34, 'mitte riesig') + attrFelder + k('insp', false, 91, 941) +
        [['leicht', 99], ['mittel', 149], ['schwer', 232], ['schild', 288]].map(([art, x]) => k('rv-' + art, ueb.ruestung.includes(art), x, 1033, 'Vertrautheit ' + art)).join('') +
        t('uebwaffen', ueb.waffen.map(x => waffUeb[x]).join(', '), 24, 1063, 308, 74) + t('uebwerkzeug', b.werkzeuge.join(', '), 24, 1157, 308, 38) +
        angriffFelder +
        t('merkmale', merkZeilen.slice(0, mitte).join('\n'), 362, 558, 280, 318 - hoehe - zugHoehe) + t('merkmale2', merkZeilen.slice(mitte).join('\n'), 653, 558, 280, 318 - hoehe - zugHoehe) + zugFelder + vorratFelder +
        t('spmerkmale', spMerkmale, 361, 940, 265, 268) + t('talente', talente, 655, 940, 278, 184) +
        // Unteres Drittel des Talente-Kastens: abgegrenzt für Resistenzen und Ähnliches.
        `<div class="of restitel" style="${ort(655, 1128, 278, 16)}">Resistenzen &amp; Anfälligkeiten</div>` + t('widerstand', window.Anhang.widerstaende(c, b), 655, 1146, 278, 62));

      // Seite 2: Zauber und alles Weitere. Passen nicht alle Zauber auf eine Seite, folgt eine weitere.
      const seiten = Math.max(1, Math.ceil(zauber.length / 30));
      const verbinde = f => b.zauberwerte.map(f).join(' / ');
      // Notizspalte der Zauberliste: Materialkomponente und Würfel-Besonderheit; sonst die Herkunft des Zaubers.
      const notizFeld = (z, j, y) => {
        if (!z) return e(`sx${j}`, '', 484, y - 4, 138, 17, 'winzig');
        const quelle = z.merkmal ? 'über Merkmal' : z.immer ? `stets (${z.quelle})` : z.quelle;
        const hinweis = R.wuerfelHinweis(z.name, { mod: b.zauberwerte[0]?.mod || 0, anzahl: R.trickSchaden(z.d || {}, b.stufe)?.anzahl || 1 });
        const material = materialKurz(z.d?.komponenten);
        const text = [z.merkmal && quelle, hinweis, material && 'M: ' + material].filter(Boolean).join(' · ') || quelle;
        if (text.length <= 36) return e('zn-' + z.name, text, 484, y - 4, 138, 17, 'winzig');
        // Längere Angaben brechen um und werden so weit verkleinert, dass sie in die Zeile passen.
        return t('zn-' + z.name, text, 484, y - 16, 138, 28, 'winzig materialfeld').replace('<textarea ', '<textarea data-groesse="0.95" data-min="0.45" ');
      };
      const zauberZeilen = n => Array.from({ length: 30 }, (_, i) => {
        const j = n * 30 + i, z = zauber[j], d = z?.d, y = 294 + i * 30.93;
        const neuerGrad = z && i > 0 && (d?.stufe ?? 0) !== (zauber[j - 1]?.d?.stufe ?? 0);
        return (neuerGrad ? `<i class="gradlinie" style="${ort(28, y - 18.5, 594, 0)}"></i>` : '') + e(`sg${j}`, z ? d?.stufe || 'ZT' : '', 28, y - 4, 32, 17, 'mitte klein') + e(`sn${j}`, z?.name || '', 68, y - 4, 172, 17, 'klein') +
          e(`sz${j}`, (d?.zeit || '').replace(/(,| oder ).*$/, ''), 245, y - 4, 50, 17, 'winzig') + e(`sr${j}`, d?.reichweite || '', 300, y - 4, 66, 17, 'winzig') +
          k(`sk${j}`, !!d?.konz, 385, y, 'Konzentration') + k(`sri${j}`, !!d?.ritual, 420, y, 'Ritual') + k(`sm${j}`, /\bM\b/.test(d?.komponenten || ''), 455, y, 'Material') +
          notizFeld(z, j, y);
      }).join('');
      const platzOrte = [[288, 145, [321, 335, 350, 366]], [288, 167, [321, 335, 350]], [288, 189, [321, 335, 350]], [424, 145, [459, 474, 489]], [424, 167, [459, 474, 489]], [424, 189, [465, 480]], [551, 145, [585, 600]], [551, 167, [586]], [551, 189, [586]]];
      const plaetzeFelder = platzOrte.map(([x, y, rauten], g) => {
        const pakt = b.plaetze.pakt?.grad === g + 1 ? b.plaetze.pakt.anzahl : 0;
        const n = (b.plaetze.normal[g] || 0) + pakt;
        return e(`sl${g}`, n || '', x - 2, y - 10, 28, 17, 'mitte', `Zauberplätze ${g + 1}. Grad`) + rauten.map((rx, i) => k(`sv${g}-${i}`, false, rx, y, `Verbraucht ${g + 1}. Grad`)).join('');
      }).join('');
      const rest = [
        t('aussehen', [c.alter && 'Alter: ' + c.alter, c.groesseText && 'Größe: ' + c.groesseText, c.gewicht && 'Gewicht: ' + c.gewicht, c.aussehen].filter(Boolean).join('\n'), 655, 52, 278, 112),
        t('geschichte', c.geschichte, 655, 218, 278, 220), e('gesinnung', c.gesinnung, 657, 462, 272, 19),
        t('sprachen', b.sprachen.join(', '), 655, 542, 278, 56), t('inventar', inventar, 655, 650, 278, 188),
        `<div class="of muntitel" style="${ort(655, 841, 278, 18)}">Munition</div>` + munZeilen.map((m, i) => {
          const y = 862 + i * 23;
          return `<div class="munzeile" style="${ort(655, y, 278, 21)}">${['nk', 'zk'].map((art, j) => {
            const key = m[art], v = wert(key, j ? m.zahl : m.name);
            const feld = `<input class="of ${j ? 'mitte munzahl' : 'munname'}${geaendert(key)}" data-bogen="${esc(key)}" aria-label="${j ? 'Munition: Anzahl' : 'Munition: Art'}" value="${esc(v)}"${j ? ' inputmode="numeric"' : ''}>`;
            return j ? schritt(-1, 'Eins weniger') + feld + schritt(1, 'Eins mehr') : feld;
          }).join('')}</div>`;
        }).join(''),
        [0, 1, 2].map(i => e('attune' + i, '', 690, 952 + i * 32, 238, 20)).join(''),
        [['km', km % 10], ['sm', Math.floor(km % 100 / 10)], ['em', 0], ['gm', Math.floor(km / 100)], ['pm', 0]].map(([key, v], i) => e(key, v, 659 + i * 56.4, 1122, 44, 28, 'mitte')).join('')
      ].join('');
      const seite2 = Array.from({ length: seiten }, (_, n) => seite(1, n ? zauberZeilen(n) :
        e('za', verbinde(z => C.ATTR.find(a => a.id === z.attr).name), 36, 28, 176, 22, 'mitte') +
        e('zm', verbinde(z => R.vz(z.mod)), 22, 76, 50, 34, 'mitte mittel') + e('zs', verbinde(z => z.sg), 22, 120, 50, 34, 'mitte mittel') +
        e('zg', verbinde(z => R.vz(z.angriff)), 22, 164, 50, 34, 'mitte mittel') + plaetzeFelder + zauberZeilen(0) + rest)).join('');
      return seite1 + seite2;
    };

    // Würfeltabellen der Unterklasse (z. B. Woge der Wilden Magie) bekommen eine eigene Seite.
    const tabellen = c.klassen.filter(k => k.stufe >= 3).map(k => R.unterklasseVon(k)?.bogenTabelle).filter(Boolean);
    const tabellenSeiten = tabellen.map(tb => `<div class="blatt anhang tabellenseite${eng('tabelle')}" data-teil="tabelle"${schrift('tabelle')}>
      <h2>Anhang: ${esc(tb.titel)} <small>${esc(c.name)}</small></h2>
      <p>${esc(tb.einleitung)}</p>
      <table class="wtab"><thead><tr>${tb.kopf.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead>
      <tbody>${tb.zeilen.map(z => `<tr>${z.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');

    const refs = window.Anhang.tabellen(c, b);
    const refSeite = refs.length ? `<div class="blatt anhang refseite${eng('ref')}" data-teil="ref"${schrift('ref')}>
      <h2>Anhang: Tabellen <small>${esc(c.name)}</small></h2>
      ${refs.map(window.Anhang.tabelleHtml).join('')}</div>` : '';

    const meta = window.Anhang.metamagie(c);
    const metaSeite = meta.length ? `<div class="blatt anhang metaseite${eng('meta')}" data-teil="meta"${schrift('meta')}>
      <h2>Anhang: Metamagie-Optionen <small>${esc(c.name)}</small></h2>
      <div class="spaltentext">${meta.map(m => artikel(`<h5>${esc(m.name)} <small>${m.gewaehlt ? '✓ gewählt' : ''}${stelle('x|' + m.name)}</small></h5>`,
        m.text.split('\n').map(z => `<p>${esc(z).replace(/^(Kosten:)/, '<em>$1</em>')}</p>`).join(''))).join('')}</div></div>` : '';

    const regelInhalt = [
          merkmale.map(m => artikel(`<h5>${esc(m.name)} <small>${esc(m.quelle)}${stelle(`m|${m.quelle.replace(/ \d+$/, '')}|${m.name}`)}</small></h5>`, md(m.text))).join(''),
          speziesMerkmale(c, sp).map(m => artikel(`<h5>${esc(m.name)} <small>${esc(sp.name)}${stelle('a|' + sp.name)}</small></h5>`, md(m.text))).join(''),
          R.uniq(b.talente.map(x => x.name)).map(n => artikel(`<h5>${esc(n)} <small>Talent${stelle('t|' + n)}</small></h5>`, md(DB.talentMap.get(n)?.text || ''))).join(''),
          arten.map(a => artikel(`<h5>${esc(a)} <small>Waffenmeisterschaft${stelle('w|' + a)}</small></h5>`, window.Erklaerung.meisterschaft(a).html)).join('')
    ].join('');
    const zauberInhalt = zauber.filter(z => z.d).map((z, i, alle) => artikel(
          (z.d.stufe !== alle[i - 1]?.d.stufe ? `<h4 class="zgrad${i ? '' : ' erste'}">${z.d.stufe ? `${z.d.stufe}. Grad` : 'Zaubertricks'}</h4>` : '') +
          `<h5>${esc(z.name)} <small>${esc(z.d.kopf)}${stelle('z|' + z.name)}</small></h5><p><em>${esc(z.d.zeit)} · ${esc(z.d.reichweite)} · ${esc(z.d.komponenten)} · ${esc(z.d.dauer)}</em></p>`, md(z.d.text))).join('');
    const ausruestung = ausruestungsTexte(b.inv.items.map(i => i.name));
    const ausruestungsInhalt = druck['mit-ausruestung'] ? ausruestung.map(([n, text], i) => artikel(
      `${i ? '' : '<h4 class="zgrad">Ausrüstung</h4>'}<h5>${esc(n)} <small>Ausrüstung${stelle('g|' + n)}</small></h5>`, md(text))).join('') : '';
    const regeln = verwiesen(regelInhalt + zauberInhalt + ausruestungsInhalt);
    const alleOffen = Object.values(offen).flat();
    const bogenBlaetter = original();
    return `<div class="werkzeug nichtdrucken">
        <button class="primaer" data-act="drucken">${window.claude?.use ? 'Druckdatei speichern' : 'Drucken / als PDF speichern'}</button>
        ${window.claude?.use ? '<p class="klein">Öffne die gespeicherte Datei in deinem Browser und drucke sie dort.</p>' : ''}
        <button class="nur-mobil" data-act="bogen-zoom">${document.body.classList.contains('bogen-gross') ? 'Ganze Seite zeigen' : 'Vergrößern zum Ausfüllen'}</button>
        <button data-act="bogen-reset">Manuelle Änderungen zurücksetzen</button>
        <div class="druckzeile"><label><input type="checkbox" id="mit-anhang"${druck['mit-anhang'] ? ' checked' : ''}> Anhang mit Regeltexten drucken</label>
        ${engWahl('anhang', 'Regeltexte')}</div>
        ${ausruestung.length ? `<div class="druckzeile"><label><input type="checkbox" id="ausr-druck" data-ausruestungstexte="1"${druck['mit-ausruestung'] ? ' checked' : ''}> Beschreibungen der Ausrüstung in den Regeltexten</label></div>` : ''}
        ${zauber.some(z => z.d) ? `<div class="druckzeile"><label><input type="checkbox" id="mit-zauber"${druck['mit-zauber'] ? ' checked' : ''}> Zauberbeschreibungen drucken</label>${engWahl('zauber', 'Zauberbeschreibungen')}</div>` : ''}
        ${regeln.length ? `<div class="druckzeile"><span>Regeln zu Aktionen drucken:</span>${regeln.map(n => `<label><input type="checkbox" data-aktionsregel="${n}"${gewollt(n) ? ' checked' : ''}> ${n}</label>`).join('')}</div>` : ''}
        ${b.zielsicher.length ? `<fieldset class="zielsicher"><legend>Zielsicherer Schlag als eigene Angriffszeile</legend>
          ${b.zielsicher.map(x => `<label><input type="checkbox" data-list="zielsicher" value="${esc(x.waffe)}"${(c.zielsicher || []).includes(x.waffe) ? ' checked' : ''}> mit ${esc(x.waffe)} (${x.angriff}, ${esc(x.schaden)})</label>`).join('')}
        </fieldset>` : ''}
        ${angriffeUnten.length ? `<fieldset class="zielsicher angriffwahl"><legend>Angriffe: oben im Kasten (höchstens 6)</legend>
          ${alleAngriffe.map(x => { const an = angriffeOben.includes(x); return `<label><input type="checkbox" data-angriff-oben="${esc(x.name)}"${an ? ' checked' : angriffeOben.length >= 6 ? ' disabled' : ''}> ${esc(x.name)}</label>`; }).join('')}
          <p class="klein">Ohne Haken steht ein Angriff mit allen Angaben bei den Klassenmerkmalen. Zum Tauschen erst einen Haken entfernen.</p></fieldset>` : ''}
        ${meta.length ? `<div class="druckzeile"><label><input type="checkbox" id="mit-meta"${druck['mit-meta'] ? ' checked' : ''}> Metamagie-Optionen drucken</label>${engWahl('meta', 'Metamagie')}</div>` : ''}
        ${refs.length ? `<div class="druckzeile"><label><input type="checkbox" id="mit-ref"${druck['mit-ref'] ? ' checked' : ''}> Tabellen drucken</label>${engWahl('ref', 'Tabellen')}</div>` : ''}
        ${tabellen.length ? `<div class="druckzeile"><label><input type="checkbox" id="mit-tabelle"${druck['mit-tabelle'] ? ' checked' : ''}> ${tabellen.map(tb => esc(tb.titel)).join(' · ')}: Tabelle drucken</label>${engWahl('tabelle', tabellen.length > 1 ? 'Tabellen' : 'Tabelle')}</div>` : ''}
        <p class="klein">Jedes Feld kannst du direkt überschreiben. Geänderte Felder sind farbig markiert und bleiben erhalten, auch wenn sich der Charakter ändert.</p>
        ${window.Karten.bedienung(c, b)}
        ${alleOffen.length ? `<p class="hinweis">Noch offen: ${alleOffen.map(esc).join(' · ')}</p>` : ''}
      </div>
    <div class="bogen">
    ${bogenBlaetter}
    <div class="blatt anhang${eng('anhang')}" data-teil="anhang"${schrift('anhang')}>
      <h2>Anhang: Regeltexte <small>${esc(c.name)}</small></h2>
      <div class="spaltentext">
        ${regelInhalt + ausruestungsInhalt + aktionsArtikel(regeln)}
      </div>
    </div>
    ${metaSeite}
    ${tabellenSeiten}
    ${refSeite}
    ${zauber.some(z => z.d) ? `<div class="blatt anhang zauberseite${eng('zauber')}" data-teil="zauber"${schrift('zauber')}>
      <h2>Anhang: Zaubertricks & Zauber <small>${esc(c.name)}</small></h2>
      <div class="spaltentext">
        ${zauberInhalt}
      </div>
    </div>` : ''}
    <div class="kartenblaetter"></div>
    </div>`;
  }
  // Überschrift und erster Absatz bleiben zusammen; auch sonst wird kein Absatz über Spalten oder Seiten geteilt.
  const artikel = (kopf, text) => `<article>${/^<p>/.test(text) ? text.replace(/^<p>[\s\S]*?<\/p>/, p => `<div class="zusammen">${kopf}${p}</div>`) : kopf + text}</article>`;
  const absatz = p => p.split('\n').every(z => /^\|.*\|$/.test(z)) ? `<table class="rtab">${p.split('\n').map((z, i) => `<tr>${z.split('|').slice(1, -1).map(x => i ? `<td>${x.trim()}</td>` : `<th>${x.trim()}</th>`).join('')}</tr>`).join('')}</table>` : `<p>${p.replace(/\n/g, ' ')}</p>`;
  // Die drei Spalten der Kampfübersicht. Zauber folgen ihrem Zeitaufwand, Merkmale und Talente ihrem Wortlaut.
  function kampfUebersicht(c, b, sp, merkmale, angriffe) {
    const waffenlosOhne = b.angriffe.some(a => /ohne Kampfkünste/.test(a.notiz));
    const gewaehlt = c.klassen.flatMap(k => {
      const u = R.unterklasseVon(k);
      const liste = u?.auswahl?.optionen || [];
      return [...(k.wahlen[u?.auswahl?.key] || []).map(n => liste.find(o => o.name === n)),
        ...(k.wahlen.anrufungen || []).map(n => window.CORE.ANRUFUNGEN.find(o => o.name === n))].filter(Boolean);
    });
    const sopt = sp?.optionen?.find(o => o.name === c.spezies.option);
    const quellen = [...merkmale, ...(sp?.merkmale || []).filter(m => (m.ab || 1) <= b.stufe), ...(sopt ? [sopt] : []), ...gewaehlt,
      ...b.talente.map(x => ({ name: x.name, text: DB.talentMap.get(x.name)?.text }))]
      .filter(q => !(waffenlosOhne && q.name === 'Kampfkünste'))
      .map(q => ({ name: q.name, text: String(q.text || '').replace(/\*/g, '').replace(/\s+/g, ' ')
        // Einschränkungen („keine Bonusaktion“) und allgemeine Aufzählungen sind keine eigene Möglichkeit.
        .replace(/keine (Aktion oder )?Bonusaktion|eine Aktion ausführen(,| oder) eine Bonusaktion ausführen|Aktion, Bonusaktion oder Reaktion/g, '') }));
    const passend = muster => R.uniq(quellen.filter(q => muster.test(q.text)).map(q => q.name));
    // Schadenszaubertricks stehen schon bei den Angriffen.
    const zauber = muster => b.zauber.filter(z => muster.test(DB.zauberMap.get(z.name)?.zeit || '') && !angriffe.some(a => a.name === z.name)).map(z => z.name);
    // Zweiter Angriff: zwei leichte Waffen (oder dieselbe zweimal) und keine Hand am Schild.
    const leicht = b.inv.items.flatMap(i => {
      const w = DB.gegenstandMap.get(i.name)?.waffe;
      return w?.eigenschaften.includes('Leicht') ? Array(Math.min(2, i.menge)).fill({ name: i.name, w }) : [];
    });
    const seiten = x => +(/W(\d+)/.exec(x.w.schaden)?.[1] || 0);
    const paar = b.aus.schild ? [] : leicht.sort((x, y) => seiten(y) - seiten(x)).slice(0, 2);
    let zweiter = '';
    if (paar.length === 2) {
      const [x, y] = paar;
      // Einkerben gilt nur, wenn die Meisterschaft dieser Waffe gewählt wurde.
      const meister = c.klassen.flatMap(k => k.wahlen.meisterschaft || []);
      const einkerben = paar.some(p => p.w.beherrschung === 'Einkerben' && meister.includes(p.name));
      const zusatz = [b.talente.some(t => t.name === 'Zwei-Waffen-Kampf') ? '' : 'Schaden ohne Attributsbonus', einkerben ? 'Einkerben: ohne Bonusaktion' : ''].filter(Boolean).join('; ');
      zweiter = `Wenn du mit ${x.name} angreifst: zweiter Angriff mit ${x.name === y.name ? `${y.name} Nr. 2` : y.name}${zusatz ? ` (${zusatz})` : ''}`;
    }
    const text = teile => teile.filter(([, l]) => l.length).map(([titel, l]) => `${titel}: ${R.uniq(l).join(', ')}`).join('\n');
    return [
      { titel: 'Aktion', text: text([['Angriff', angriffe.map(a => a.name)], ['Zauber', zauber(/^Aktion/)], ['Merkmale', passend(/[Mm]agische[n]? Aktion|[Aa]ls (eine )?Verwenden-Aktion/)],
        ['Immer', ['Spurten', 'Rückzug', 'Ausweichen', 'Helfen', 'Verstecken']]]) },
      { titel: 'Bonusaktion', text: text([['Angriff', zweiter ? [zweiter] : []], ['Zauber', zauber(/^Bonusaktion/)], ['Merkmale', passend(/Bonusaktion/)]]) },
      { titel: 'Reaktion', text: text([['Angriff', ['Gelegenheitsangriff']], ['Zauber', zauber(/^Reaktion/)], ['Merkmale', passend(/Reaktion (ausführen|wirken)|[Aa]ls Reaktion|mit einer Reaktion|deine Reaktion/)]]) }
    ];
  }

  // Beschreibungen zum Inventar; bei Ausrüstungspaketen auch zu jedem Gegenstand darin.
  function ausruestungsTexte(namen) {
    const alle = R.uniq(namen.flatMap(n => [n, ...R.paketGegenstaende(n)]));
    const texte = new Map();
    alle.forEach(n => {
      let g = DB.gegenstandMap.get(n);
      // Instrumente erklärt das Buch gemeinsam.
      if (g && !g.text && g.typ === 'Instrument') g = DB.gegenstandMap.get('Musikinstrument');
      // Werkzeugwerte stehen zeilenweise im Text und sollen so bleiben.
      const text = (g?.text || '').trim().replace(/\n(?=(Attribut|Gewicht|Verwenden|Herstellen|Varianten):)/g, '\n\n');
      if (text) texte.set(g.name, text);
    });
    return [...texte];
  }
  const ausruestungDruck = an => {
    druck['mit-ausruestung'] = an;
    localStorage.setItem('dnd.druck', JSON.stringify(druck));
  };
  // Welche Anhänge gedruckt werden; bleibt beim Neuzeichnen erhalten.
  const druck = { 'mit-ausruestung': true, 'mit-anhang': true, 'mit-zauber': true, 'mit-tabelle': true, 'mit-ref': true, 'mit-meta': true, 'eng-meta': false, 'schrift-meta': '', 'eng-ref': false, 'schrift-ref': '', 'eng-anhang': false, 'eng-zauber': false, 'eng-tabelle': false, 'schrift-anhang': '', 'schrift-zauber': '', 'schrift-tabelle': '' };
  try { Object.assign(druck, JSON.parse(localStorage.getItem('dnd.druck'))); } catch { /* kaputte Einstellung: Vorgaben behalten */ }
  // Je Anhang: Schriftgröße (leer = normal) und enge Abstände, damit ein knapper Überlauf noch auf die Seite davor passt.
  const eng = teil => druck['eng-' + teil] ? ' eng' : '';
  const GROESSEN = ['6', '6.5', '7', '7.5', '8', '', '9', '9.5', '10', '11'];
  const schrift = teil => druck['schrift-' + teil] ? ` style="--schrift:${Number(druck['schrift-' + teil])}pt"` : '';
  const engWahl = (teil, name) => `<label class="schriftwahl">Schrift ${name} <select id="schrift-${teil}">${GROESSEN.map(g => `<option value="${g}"${druck['schrift-' + teil] === g ? ' selected' : ''}>${g ? g.replace('.', ',') + ' pt' : 'normal'}</option>`).join('')}</select></label>` +
    `<label class="engwahl"><input type="checkbox" id="eng-${teil}"${druck['eng-' + teil] ? ' checked' : ''}> enge Abstände</label>`;
  document.addEventListener('change', e => {
    if (!(e.target.id in druck)) return;
    const [art, teil] = e.target.id.split('-'), wert = art === 'schrift' ? e.target.value : e.target.checked;
    druck[e.target.id] = wert;
    localStorage.setItem('dnd.druck', JSON.stringify(druck));
    document.querySelectorAll(`.blatt[data-teil="${teil}"]`).forEach(x => {
      if (art === 'eng') x.classList.toggle('eng', wert);
      if (art === 'schrift') { if (wert) x.style.setProperty('--schrift', wert + 'pt'); else x.style.removeProperty('--schrift'); }
    });
    window.Vorschau.baue(document);
  });

  // − und + zählen die Munition herunter oder hoch.
  document.addEventListener('click', e => {
    const knopf = e.target.closest('[data-mun]');
    if (!knopf) return;
    const feld = knopf.parentElement.querySelector('.munzahl');
    // Ein leeres Vorratsfeld zählt als voll.
    const stand = feld.value === '' ? Number(feld.dataset.voll || 0) : parseInt(feld.value, 10) || 0;
    feld.value = Math.max(0, stand + Number(knopf.dataset.mun));
    feld.classList.add('geaendert');
    feld.dispatchEvent(new Event('input', { bubbles: true }));
  });

  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').split(/\n{2,}/).map(absatz).join('');

  // Regeln zu Aktionen, auf die Merkmale oder Zauber verweisen („Beeinflussen-Aktion“), stehen am Ende der Regeltexte.
  // Einzelne Regeln lassen sich abwählen; die Wahl bleibt wie die übrigen Druckeinstellungen erhalten.
  const verwiesen = inhalt => Object.keys(window.AKTIONEN).filter(n => new RegExp(n + '-').test(inhalt));
  const gewollt = n => !(druck.ohneAktion || []).includes(n);
  const aktionsregel = (name, an) => {
    druck.ohneAktion = (druck.ohneAktion || []).filter(n => n !== name).concat(an ? [] : [name]);
    localStorage.setItem('dnd.druck', JSON.stringify(druck));
  };
  const aktionsArtikel = namen => namen.filter(gewollt)
    .map(n => artikel(`<h5>${n}-Aktion <small>Regel</small></h5>`, md(window.AKTIONEN[n]))).join('');

  // „M (ein Diamant im Wert von mindestens 50 GM, den der Zauber verbraucht)“ → „ein Diamant (≥ 50 GM), wird verbraucht“.
  const materialKurz = komponenten => (/\bM ?\((.*)\)/.exec(komponenten || '')?.[1] || '')
    .replace(/([a-zäöü])(?=[A-ZÄÖÜ])/g, '$1-') // beim Einlesen verlorene Bindestriche („FledermausGuano“)
    .replace(/,(?= im Wert von)/g, '')
    .replace(/ im Wert von (?:jeweils )?mindestens ([\d.]+\+? ?(?:GM|SM|KM))/g, ' (≥ $1)')
    .replace(/ im Wert von ([\d.]+\+? ?(?:GM|SM|KM))/g, ' ($1)')
    .replace(/(,| –)? ?(den|die|das) der Zauber (jeweils )?verbraucht/g, ', wird verbraucht');

  // Lange Texte so weit verkleinern, dass sie in ihr Feld auf dem Bogen passen.
  function anpassen(wurzel, c) {
    window.Karten.nur(null);
    if (c?.letzterAufstieg) {
      // Den Bogen von vor dem Aufstieg mit denselben Handeinträgen nachbauen und vergleichen.
      const alt = Object.assign(JSON.parse(JSON.stringify(c.letzterAufstieg.vorher)), { bogen: c.bogen });
      const namen = x => R.uniq(R.berechne(x).zauber.map(z => z.name));
      const vorherHtml = html(alt, {}), hatte = new Set(namen(alt)), neu = namen(c).filter(n => !hatte.has(n));
      window.Karten.bedienung(c, R.berechne(c)); // Kartenauswahl wieder auf den jetzigen Stand
      window.AufstiegsDruck.anwenden(wurzel, c, vorherHtml, neu);
    }
    window.Karten.baue(wurzel);
    wurzel.querySelectorAll('.original input.of').forEach(el => {
      el.style.fontSize = '';
      let groesse = parseFloat(getComputedStyle(el).fontSize);
      const min = groesse * .6;
      while (el.scrollWidth > el.clientWidth && groesse > min) el.style.fontSize = (groesse -= .4) / el.closest('.blatt').clientWidth * 100 + 'cqw';
    });
    wurzel.querySelectorAll('textarea.passend').forEach(el => {
      let groesse = Number(el.dataset.groesse) || 1.3;
      const min = Number(el.dataset.min) || .6;
      el.style.fontSize = groesse + 'cqw';
      while (el.scrollHeight > el.clientHeight + 1 && groesse > min) el.style.fontSize = (groesse -= .05).toFixed(2) + 'cqw';
    });
    window.Vorschau.baue(wurzel);
  }

  window.Bogen = { html, anpassen, aktionsregel, ausruestungDruck, speziesMerkmale };
})();
