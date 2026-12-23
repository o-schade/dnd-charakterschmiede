// Ausgefüllter deutscher Charakterbogen. Jedes Feld ist überschreibbar; Änderungen landen in c.bogen.
(function () {
  const C = window.CORE, R = window.R, DB = R.DB;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const zahl = n => String(n).replace('.', ',');

  function html(c, offen) {
    const b = R.berechne(c), sp = R.spezies(c), hg = R.hintergrund(c);
    const wert = (key, standard) => c.bogen[key] ?? standard;
    const f = (key, standard, label, klasse = '') => `<label class="bf ${klasse}"><input data-bogen="${key}" value="${esc(wert(key, standard))}"${c.bogen[key] != null ? ' class="geaendert"' : ''}><span>${label}</span></label>`;
    const t = (key, standard, label, zeilen = 4) => `<div class="kasten"><h4>${label}</h4><textarea data-bogen="${key}" rows="${zeilen}"${c.bogen[key] != null ? ' class="geaendert"' : ''}>${esc(wert(key, standard))}</textarea></div>`;
    const punkt = (key, an) => `<input type="checkbox" data-bogen="${key}"${wert(key, an) ? ' checked' : ''}>`;
    const klassen = c.klassen.map(k => `${R.klasse(k.id).name} ${k.stufe}`).join(' / ');
    const unter = c.klassen.filter(k => k.stufe >= 3).map(k => k.unterklasse).filter(Boolean).join(' / ');
    const sopt = sp?.optionen?.find(o => o.name === c.spezies.option);
    const tw = R.uniq(c.klassen.map(k => R.klasse(k.id).tw)).map(w => `${c.klassen.filter(k => R.klasse(k.id).tw === w).reduce((s, k) => s + Number(k.stufe), 0)}W${w}`).join(' + ');

    const attribute = C.ATTR.map(a => `<div class="battr">
      <h4>${a.name}</h4>
      <div class="bkopf">${f('mod-' + a.id, R.vz(R.mod(b.att[a.id])), 'Mod.', 'gross')}${f('att-' + a.id, b.att[a.id], 'Wert')}</div>
      <div class="bzeile">${punkt('rp-' + a.id, b.rettung[a.id].geuebt)}<input data-bogen="rw-${a.id}" value="${esc(wert('rw-' + a.id, R.vz(b.rettung[a.id].wert)))}"><span>Rettungswurf</span></div>
      ${b.fertigkeiten.filter(x => x.attr === a.id).map(x => `<div class="bzeile">${punkt('fp-' + x.name, x.geuebt)}<input data-bogen="fw-${x.name}" value="${esc(wert('fw-' + x.name, R.vz(x.wert)))}"><span>${x.name}${x.expertise ? ' <em>(Expertise)</em>' : ''}</span></div>`).join('')}
    </div>`).join('');

    const angriffe = b.angriffe.map((a, i) => `<tr>${[['n', a.name], ['a', a.angriff], ['s', a.schaden], ['x', a.notiz]].map(([k, v]) => `<td><input data-bogen="atk${i}${k}" value="${esc(wert(`atk${i}${k}`, v))}"></td>`).join('')}</tr>`).join('') +
      [0, 1, 2].map(i => `<tr>${['n', 'a', 's', 'x'].map(k => `<td><input data-bogen="atkx${i}${k}" value="${esc(wert(`atkx${i}${k}`, ''))}"></td>`).join('')}</tr>`).join('');

    const ressourcen = c.klassen.flatMap(k => Object.entries(R.klasse(k.id).werte).filter(([, v]) => v[k.stufe - 1]).map(([n, v]) => `${n}: ${v[k.stufe - 1]}`)).join('\n');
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
    const spMerkmale = [sopt ? `${sp.wahlName}: ${sopt.name} – ${sopt.text}` : '', ...(sp?.merkmale || []).filter(m => (m.ab || 1) <= b.stufe).map(m => `${m.name}: ${m.text}`)].filter(Boolean).join('\n');
    const talente = b.talente.map(x => `${x.name} (${x.quelle})`).join('\n');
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
    const inventar = b.inv.items.filter(i => !imFeld.has(i.name)).map(i => `${R.bezeichnung(i.name, i.menge)}${i.notiz ? ` (${i.notiz})` : ''}${R.paketInhalt(i.name) ? `: ${R.paketInhalt(i.name)}` : ''}`).join('\n');
    const km = Math.max(0, b.inv.muenzen);
    const ruestUeb = { leicht: 'Leichte', mittel: 'Mittelschwere', schwer: 'Schwere', schild: 'Schilde' };
    const waffUeb = { einfach: 'Einfache Waffen', kriegs: 'Kriegswaffen', kriegsFinesseLeicht: 'Kriegswaffen (Finesse/Leicht)', kriegsLeicht: 'Kriegswaffen (Leicht)', kriegsFern: 'Fernkampf-Kriegswaffen' };

    const zauber = b.zauber.map(z => Object.assign({ d: DB.zauberMap.get(z.name) }, z)).sort((x, y) => (x.d?.stufe ?? 0) - (y.d?.stufe ?? 0) || x.name.localeCompare(y.name, 'de'));
    const zauberSeite = !zauber.length && !b.zauberwerte.length ? '' : `<div class="blatt">
      <h2>Zauber <small>${esc(c.name)}</small></h2>
      ${b.zauberwerte.map((z, i) => `<div class="breihe">${f(`zk${i}`, z.klasse, 'Klasse')}${f(`za${i}`, C.ATTR.find(a => a.id === z.attr).name, 'Zauberattribut')}${f(`zm${i}`, R.vz(z.mod), 'Modifikator')}${f(`zs${i}`, z.sg, 'Rettungswurf-SG')}${f(`zg${i}`, R.vz(z.angriff), 'Angriffsbonus')}</div>`).join('')}
      <div class="plaetze">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(g => {
        const n = (b.plaetze.normal[g - 1] || 0), p = b.plaetze.pakt?.grad === g ? b.plaetze.pakt.anzahl : 0;
        return `<div><strong>${g}. Grad</strong><span>${'○'.repeat(n) || (p ? '' : '–')}</span>${p ? `<span title="Paktmagie">${'◇'.repeat(p)}</span>` : ''}</div>`;
      }).join('')}</div>
      ${b.plaetze.pakt ? '<p class="klein">○ Zauberplatz · ◇ Paktmagie-Platz (kurze Rast)</p>' : ''}
      <table class="ztab"><thead><tr><th>Grad</th><th>Zauber</th><th>Zeit</th><th>Reichweite</th><th>K/R/M</th><th>Notiz</th></tr></thead><tbody>
      ${zauber.map((z, i) => `<tr${i && (z.d?.stufe ?? 0) !== (zauber[i - 1].d?.stufe ?? 0) ? ' class="neuer-grad"' : ''}><td>${z.d?.stufe || 'ZT'}</td><td>${esc(z.name)}</td><td>${esc(z.d?.zeit)}</td><td>${esc(z.d?.reichweite)}</td><td>${[z.d?.konz && 'K', z.d?.ritual && 'R', /\bM\b/.test(z.d?.komponenten) && 'M'].filter(Boolean).join(' ')}</td><td><input data-bogen="zn-${esc(z.name)}" value="${esc(wert('zn-' + z.name, z.immer ? `stets (${z.quelle})` : z.quelle))}"></td></tr>`).join('')}
      </tbody></table></div>`;


    // ---------- Aussehen wie der originale Bogen ----------
    // Liegen die Seitenbilder des Bogens vor, werden die Felder passgenau darübergelegt.
    // Alle Maße beziehen sich auf eine 960 × 1232 große Seite.
    const original = () => {
      const ort = (x, y, w, h) => `left:${(x / 9.6).toFixed(2)}%;top:${(y / 12.32).toFixed(2)}%;width:${(w / 9.6).toFixed(2)}%;height:${(h / 12.32).toFixed(2)}%`;
      const geaendert = key => c.bogen[key] != null ? ' geaendert' : '';
      const e = (key, standard, x, y, w, h, klasse = '', titel = key) => `<input class="of ${klasse}${geaendert(key)}" style="${ort(x, y, w, h)}" data-bogen="${esc(key)}" value="${esc(wert(key, standard))}" aria-label="${esc(titel)}">`;
      const t = (key, standard, x, y, w, h, klasse = '') => `<textarea class="of passend ${klasse}${geaendert(key)}" style="${ort(x, y, w, h)}" data-bogen="${esc(key)}" aria-label="${esc(key)}">${esc(wert(key, standard))}</textarea>`;
      const k = (key, an, x, y, titel = key) => `<input type="checkbox" class="ok" style="left:${(x / 9.6).toFixed(2)}%;top:${(y / 12.32).toFixed(2)}%" data-bogen="${esc(key)}" aria-label="${esc(titel)}"${wert(key, an) ? ' checked' : ''}>`;
      const seite = (nr, inhalt) => `<div class="blatt original"><img src="${window.BOGENBILDER[nr]}" alt="">${inhalt}</div>`;

      // Attribute: [Mitte x, Mitte y des Kreises, Zeile Rettungswurf, Zeilen der Fertigkeiten]
      const orte = {
        str: [68, 355, 422, [453]], dex: [68, 543, 611, [642, 664, 687]], con: [68, 775, 842, []],
        int: [237, 232, 299, [331, 354, 376, 398, 420]], wis: [237, 509, 576, [607, 629, 652, 675, 698]], cha: [237, 785, 853, [884, 907, 929, 951]]
      };
      const reihenfolge = { wis: ['Heilkunde', 'Mit Tieren umgehen', 'Motiv erkennen', 'Überlebenskunst', 'Wahrnehmung'] };
      const attrFelder = C.ATTR.map(a => {
        const [x, y, rw, zeilen] = orte[a.id];
        const links = x - 35;
        const liste = b.fertigkeiten.filter(f => f.attr === a.id);
        if (reihenfolge[a.id]) liste.sort((p, q) => reihenfolge[a.id].indexOf(p.name) - reihenfolge[a.id].indexOf(q.name));
        return e('mod-' + a.id, R.vz(R.mod(b.att[a.id])), x - 24, y - 17, 48, 32, 'mitte gross') +
          e('att-' + a.id, b.att[a.id], x + 32, y - 11, 44, 26, 'mitte mittel') +
          k('rp-' + a.id, b.rettung[a.id].geuebt, links, rw) + e('rw-' + a.id, R.vz(b.rettung[a.id].wert), links + 10, rw - 9, 30, 16, 'mitte') +
          liste.map((f, i) => k('fp-' + f.name, f.geuebt, links, zeilen[i], f.name) + e('fw-' + f.name, R.vz(f.wert) + (f.expertise ? '*' : ''), links + 10, zeilen[i] - 9, 30, 16, 'mitte', f.name)).join('');
      }).join('');

      // Waffen und Schadenszaubertricks: sechs Zeilen wie auf der Vorlage.
      const sw = b.zauberwerte[0];
      const tricks = b.zauber.map(z => DB.zauberMap.get(z.name)).filter(z => z && z.stufe === 0 && /W\d+[^.]{0,30}schaden/i.test(z.text)).map(z => {
        const rettung = /(\S+)rettungswurf/i.exec(z.text);
        return { name: z.name, angriff: !sw ? '' : rettung ? 'SG ' + sw.sg : R.vz(sw.angriff), schaden: (/(\d+W\d+)[\s-]+([A-Za-zÄÖÜäöü]+?)-?\s?schaden/.exec(z.text) || []).slice(1).join(' '), notiz: rettung ? rettung[1] + 'rettungswurf' : z.reichweite };
      });
      const alleAngriffe = [...b.angriffe.filter(x => x.name !== 'Waffenloser Schlag'), ...tricks, ...b.angriffe.filter(x => x.name === 'Waffenloser Schlag')];
      const angriffFelder = [0, 1, 2, 3, 4, 5].map(i => {
        const a = alleAngriffe[i] || {}, y = 317 + i * 31;
        return e(`atk${i}n`, a.name || '', 362, y, 168, 20) + e(`atk${i}a`, a.angriff || '', 535, y, 70, 20, 'mitte') +
          e(`atk${i}s`, a.schaden || '', 611, y, 119, 20, 'klein') + e(`atk${i}x`, a.notiz || '', 735, y, 205, 20, 'klein');
      }).join('');

      const merkZeilen = [...(ressourcen ? ressourcen.split('\n') : []), ...merkmale.map(m => `• ${m.name} (${m.quelle})`), ...(wahlen ? wahlen.split('\n') : [])];
      const mitte = Math.ceil(merkZeilen.length / 2);
      const ueb = b.uebungen;

      const seite1 = seite(0,
        e('name', c.name, 40, 22, 352, 26, 'gross') + e('hintergrund', hg?.name || '', 40, 64, 190, 17) + e('klasse', klassen, 237, 64, 160, 17) +
        e('spezies', sp ? sp.name + (sopt ? ` (${sopt.name})` : '') : '', 40, 99, 190, 17) + e('unterklasse', unter, 237, 99, 160, 17) +
        e('stufe', b.stufe, 414, 46, 52, 27, 'mitte gross') + e('ep', c.ep, 414, 90, 52, 18, 'mitte') +
        e('rk', b.aus.rk, 512, 55, 56, 40, 'mitte riesig') + k('schild', b.aus.schild, 540, 121) +
        e('tpakt', '', 602, 62, 80, 50, 'mitte riesig') + e('tptemp', '', 696, 52, 68, 26, 'mitte') + e('tpmax', b.tp.tp, 696, 92, 68, 25, 'mitte mittel') +
        e('twverbraucht', '', 781, 52, 64, 26, 'mitte') + e('tw', tw, 779, 92, 68, 25, 'mitte') +
        [0, 1, 2].map(i => k('te' + (i + 1), false, 866 + i * 15.5, 71) + k('tf' + (i + 1), false, 866 + i * 15.5, 105)).join('') +
        e('pb', R.vz(b.pb), 58, 222, 66, 44, 'mitte riesig') + e('init', R.vz(b.init), 385, 206, 66, 34, 'mitte riesig') +
        e('tempo', zahl(b.aus.tempo) + ' m', 535, 206, 66, 34, 'mitte gross') + e('groesse', c.spezies.groesse || sp?.groessen[0] || '', 672, 208, 92, 30, 'mitte') +
        e('passiv', b.passiv, 835, 206, 66, 34, 'mitte riesig') + attrFelder + k('insp', false, 91, 941) +
        [['leicht', 97], ['mittel', 147], ['schwer', 236], ['schild', 298]].map(([art, x]) => k('rv-' + art, ueb.ruestung.includes(art), x, 1033, 'Vertrautheit ' + art)).join('') +
        t('uebwaffen', ueb.waffen.map(x => waffUeb[x]).join(', '), 24, 1063, 308, 74) + t('uebwerkzeug', b.werkzeuge.join(', '), 24, 1157, 308, 38) +
        angriffFelder +
        t('merkmale', merkZeilen.slice(0, mitte).join('\n'), 362, 558, 280, 322) + t('merkmale2', merkZeilen.slice(mitte).join('\n'), 653, 558, 280, 322) +
        t('spmerkmale', spMerkmale, 361, 940, 265, 268) + t('talente', talente, 655, 940, 278, 268));

      // Seite 2: Zauber und alles Weitere. Passen nicht alle Zauber auf eine Seite, folgt eine weitere.
      const seiten = Math.max(1, Math.ceil(zauber.length / 30));
      const verbinde = f => b.zauberwerte.map(f).join(' / ');
      const zauberZeilen = n => Array.from({ length: 30 }, (_, i) => {
        const j = n * 30 + i, z = zauber[j], d = z?.d, y = 294 + i * 30.93;
        const neuerGrad = z && i > 0 && (d?.stufe ?? 0) !== (zauber[j - 1]?.d?.stufe ?? 0);
        return (neuerGrad ? `<i class="gradlinie" style="${ort(28, y - 18.5, 594, 0)}"></i>` : '') + e(`sg${j}`, z ? d?.stufe || 'ZT' : '', 28, y - 4, 32, 17, 'mitte klein') + e(`sn${j}`, z?.name || '', 68, y - 4, 172, 17, 'klein') +
          e(`sz${j}`, (d?.zeit || '').replace(/(,| oder ).*$/, ''), 245, y - 4, 50, 17, 'winzig') + e(`sr${j}`, d?.reichweite || '', 300, y - 4, 66, 17, 'winzig') +
          k(`sk${j}`, !!d?.konz, 385, y, 'Konzentration') + k(`sri${j}`, !!d?.ritual, 420, y, 'Ritual') + k(`sm${j}`, /\bM\b/.test(d?.komponenten || ''), 455, y, 'Material') +
          (z ? e('zn-' + z.name, z.immer ? `stets (${z.quelle})` : z.quelle, 484, y - 4, 138, 17, 'winzig') : e(`sx${j}`, '', 484, y - 4, 138, 17, 'winzig'));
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
    const tabellenSeiten = tabellen.map(tb => `<div class="blatt anhang tabellenseite">
      <h2>Anhang: ${esc(tb.titel)} <small>${esc(c.name)}</small></h2>
      <p>${esc(tb.einleitung)}</p>
      <table class="wtab"><thead><tr>${tb.kopf.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead>
      <tbody>${tb.zeilen.map(z => `<tr>${z.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');

    const alleOffen = Object.values(offen).flat();
    return `<div class="werkzeug nichtdrucken">
        <button class="primaer" data-act="drucken">${window.claude?.use ? 'Druckdatei speichern' : 'Drucken / als PDF speichern'}</button>
        ${window.claude?.use ? '<p class="klein">Öffne die gespeicherte Datei in deinem Browser und drucke sie dort.</p>' : ''}
        <button data-act="bogen-reset">Manuelle Änderungen zurücksetzen</button>
        <label><input type="checkbox" id="mit-anhang"${druck['mit-anhang'] ? ' checked' : ''}> Anhang mit Regeltexten drucken</label>
        ${zauber.some(z => z.d) ? `<label><input type="checkbox" id="mit-zauber"${druck['mit-zauber'] ? ' checked' : ''}> Zauberbeschreibungen drucken</label>` : ''}
        ${tabellen.length ? `<label><input type="checkbox" id="mit-tabelle"${druck['mit-tabelle'] ? ' checked' : ''}> ${tabellen.map(tb => esc(tb.titel)).join(' · ')}: Tabelle drucken</label>` : ''}
        <p class="klein">Jedes Feld kannst du direkt überschreiben. Geänderte Felder sind farbig markiert und bleiben erhalten, auch wenn sich der Charakter ändert.</p>
        ${alleOffen.length ? `<p class="hinweis">Noch offen: ${alleOffen.map(esc).join(' · ')}</p>` : ''}
      </div>
    <div class="bogen">
    ${window.BOGENBILDER ? original() : `<div class="blatt">
      <header class="bogenkopf">
        ${f('name', c.name, 'Charaktername', 'titel')}
        <div class="breihe">${f('klasse', klassen, 'Klasse & Stufe')}${f('unterklasse', unter, 'Unterklasse')}${f('hintergrund', hg?.name || '', 'Hintergrund')}${f('spieler', c.spieler, 'Spieler')}</div>
        <div class="breihe">${f('spezies', sp ? sp.name + (sopt ? ` (${sopt.name})` : '') : '', 'Spezies')}${f('gesinnung', c.gesinnung, 'Gesinnung')}${f('ep', c.ep, 'Erfahrungspunkte')}${f('stufe', b.stufe, 'Stufe')}</div>
      </header>
      <div class="breihe kampf">${f('rk', b.aus.rk, 'Rüstungsklasse', 'gross')}${f('init', R.vz(b.init), 'Initiative', 'gross')}${f('tempo', zahl(b.aus.tempo) + ' m', 'Bewegungsrate', 'gross')}${f('pb', R.vz(b.pb), 'Übungsbonus', 'gross')}${f('passiv', b.passiv, 'Passive Wahrnehmung', 'gross')}${f('groesse', c.spezies.groesse || sp?.groessen[0] || '', 'Größe')}</div>
      <div class="breihe">${f('tpmax', b.tp.tp, 'TP-Maximum', 'gross')}${f('tpakt', '', 'Aktuelle TP', 'gross')}${f('tptemp', '', 'Temporäre TP', 'gross')}${f('tw', tw, 'Trefferpunktewürfel')}${f('twverbraucht', '', 'Verbraucht')}
        <div class="bf tod"><div>Erfolge ${[1, 2, 3].map(i => punkt('te' + i, false)).join('')}</div><div>Fehlschläge ${[1, 2, 3].map(i => punkt('tf' + i, false)).join('')}</div><span>Todesrettungswürfe</span></div></div>
      <div class="spalten">
        <div class="links">${attribute}<div class="bzeile">${punkt('insp', false)}<span>Heldische Inspiration</span></div></div>
        <div class="rechts">
          <div class="kasten"><h4>Angriffe & Zaubertricks</h4><table><thead><tr><th>Name</th><th>Bonus</th><th>Schaden & Art</th><th>Notizen</th></tr></thead><tbody>${angriffe}</tbody></table></div>
          ${ressourcen || c.bogen.ressourcen != null ? t('ressourcen', ressourcen, 'Klassenressourcen', Math.max(2, ressourcen.split('\n').length)) : ''}
          ${t('merkmale', merkmale.map(m => `${m.name} (${m.quelle})`).join('\n') + (wahlen ? '\n\n' + wahlen : ''), 'Klassenmerkmale', Math.min(26, Math.max(6, merkmale.length + 4)))}
          ${t('talente', talente, 'Talente', Math.max(2, b.talente.length))}
        </div>
      </div>
    </div>
    <div class="blatt">
      <h2>Herkunft & Ausrüstung <small>${esc(c.name)}</small></h2>
      ${t('spmerkmale', spMerkmale, 'Speziesmerkmale', 9)}
      <div class="zwei">
        ${t('uebungen', `Rüstung: ${b.uebungen.ruestung.map(x => ruestUeb[x]).join(', ') || 'keine'}\nWaffen: ${b.uebungen.waffen.map(x => waffUeb[x]).join(', ')}\nWerkzeuge: ${b.werkzeuge.join(', ') || 'keine'}`, 'Übung & Vertrautheit', 6)}
        ${t('sprachen', b.sprachen.join('\n'), 'Sprachen', 6)}
      </div>
      <div class="zwei">
        ${t('inventar', inventar, 'Ausrüstung', Math.max(12, b.inv.items.length + 2))}
        <div>
          <div class="kasten"><h4>Munition</h4>${munZeilen.map(m => `<div class="munreihe"><input data-bogen="${esc(m.nk)}" aria-label="Munition: Art" value="${esc(wert(m.nk, m.name))}">${schritt(-1, 'Eins weniger')}<input class="munzahl" inputmode="numeric" data-bogen="${esc(m.zk)}" aria-label="Munition: Anzahl" value="${esc(wert(m.zk, m.zahl))}">${schritt(1, 'Eins mehr')}</div>`).join('')}</div>
          <div class="kasten"><h4>Münzen</h4><div class="breihe">${f('km', km % 10, 'KM')}${f('sm', Math.floor(km % 100 / 10), 'SM')}${f('em', 0, 'EM')}${f('gm', Math.floor(km / 100), 'GM')}${f('pm', 0, 'PM')}</div></div>
          ${t('attune', '', 'Eingestimmte magische Gegenstände (max. 3)', 3)}
          ${t('aussehen', [c.alter && 'Alter: ' + c.alter, c.groesseText && 'Größe: ' + c.groesseText, c.gewicht && 'Gewicht: ' + c.gewicht, c.aussehen].filter(Boolean).join('\n'), 'Aussehen', 5)}
        </div>
      </div>
      ${t('geschichte', c.geschichte, 'Persönlichkeit & Hintergrundgeschichte', 8)}
      ${t('notizen', '', 'Notizen', 4)}
    </div>
    ${zauberSeite}`}
    <div class="blatt anhang">
      <h2>Anhang: Regeltexte <small>${esc(c.name)}</small></h2>
      <div class="spaltentext">
        ${merkmale.map(m => artikel(`<h5>${esc(m.name)} <small>${esc(m.quelle)}</small></h5>`, md(m.text))).join('')}
        ${R.uniq(b.talente.map(x => x.name)).map(n => artikel(`<h5>${esc(n)} <small>Talent</small></h5>`, md(DB.talentMap.get(n)?.text || ''))).join('')}
      </div>
    </div>
    ${tabellenSeiten}
    ${zauber.some(z => z.d) ? `<div class="blatt anhang zauberseite">
      <h2>Anhang: Zaubertricks & Zauber <small>${esc(c.name)}</small></h2>
      <div class="spaltentext">
        ${zauber.filter(z => z.d).map((z, i, alle) => artikel(
          (z.d.stufe !== alle[i - 1]?.d.stufe ? `<h4 class="zgrad${i ? '' : ' erste'}">${z.d.stufe ? `${z.d.stufe}. Grad` : 'Zaubertricks'}</h4>` : '') +
          `<h5>${esc(z.name)} <small>${esc(z.d.kopf)}</small></h5><p><em>${esc(z.d.zeit)} · ${esc(z.d.reichweite)} · ${esc(z.d.komponenten)} · ${esc(z.d.dauer)}</em></p>`, md(z.d.text))).join('')}
      </div>
    </div>` : ''}
    </div>`;
  }
  // Überschrift und erster Absatz bleiben zusammen; auch sonst wird kein Absatz über Spalten oder Seiten geteilt.
  const artikel = (kopf, text) => `<article>${/^<p>/.test(text) ? text.replace(/^<p>[\s\S]*?<\/p>/, p => `<div class="zusammen">${kopf}${p}</div>`) : kopf + text}</article>`;
  const absatz = p => p.split('\n').every(z => /^\|.*\|$/.test(z)) ? `<table class="rtab">${p.split('\n').map((z, i) => `<tr>${z.split('|').slice(1, -1).map(x => i ? `<td>${x.trim()}</td>` : `<th>${x.trim()}</th>`).join('')}</tr>`).join('')}</table>` : `<p>${p.replace(/\n/g, ' ')}</p>`;
  // Welche Anhänge gedruckt werden; bleibt beim Neuzeichnen erhalten.
  const druck = { 'mit-anhang': true, 'mit-zauber': true, 'mit-tabelle': true };
  document.addEventListener('change', e => { if (e.target.id in druck) druck[e.target.id] = e.target.checked; });

  // − und + zählen die Munition herunter oder hoch.
  document.addEventListener('click', e => {
    const knopf = e.target.closest('[data-mun]');
    if (!knopf) return;
    const feld = knopf.parentElement.querySelector('.munzahl');
    feld.value = Math.max(0, (parseInt(feld.value, 10) || 0) + Number(knopf.dataset.mun));
    feld.classList.add('geaendert');
    feld.dispatchEvent(new Event('input', { bubbles: true }));
  });

  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').split(/\n{2,}/).map(absatz).join('');

  // Lange Texte so weit verkleinern, dass sie in ihr Feld auf dem Bogen passen.
  function anpassen(wurzel) {
    wurzel.querySelectorAll('.original input.of').forEach(el => {
      el.style.fontSize = '';
      let groesse = parseFloat(getComputedStyle(el).fontSize);
      const min = groesse * .6;
      while (el.scrollWidth > el.clientWidth && groesse > min) el.style.fontSize = (groesse -= .4) / el.closest('.blatt').clientWidth * 100 + 'cqw';
    });
    wurzel.querySelectorAll('textarea.passend').forEach(el => {
      let groesse = 1.3;
      el.style.fontSize = groesse + 'cqw';
      while (el.scrollHeight > el.clientHeight + 1 && groesse > .6) el.style.fontSize = (groesse -= .05).toFixed(2) + 'cqw';
    });
  }

  window.Bogen = { html, anpassen };
})();
