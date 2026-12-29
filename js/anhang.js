// Verbrauchbare Ressourcen der (Unter-)Klassen und die Tabellen, auf die ihre Merkmale verweisen.
(function () {
  const R = window.R, DB = R.DB;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  // ---------- Ressourcen ----------
  // Ab welcher Stufe, wie viele, und nach welcher Rast zurück: 'K' kurze oder lange, 'L' lange,
  // 'k' eine bei kurzer, alle bei langer Rast.
  // ---------- Resistenzen, Immunitäten, Anfälligkeiten ----------
  const HSW = 'Hieb, Stich, Wucht';
  // Merkmalname → Zeilen [Art, wogegen, Bedingung]
  const SCHUTZ = {
    'Kampfrausch': [['Res', HSW, 'im Kampfrausch']],
    'Geistloser Kampfrausch': [['Imm', 'Bezaubert, Verängstigt', 'im Kampfrausch']],
    'Kampfrausch der Götter': [['Res', 'Gleißend, Nekrotisch, Psychisch', 'in Kriegergestalt']],
    'Kampfrausch der Wildnis': [['Res', 'alles außer Energie, Gleißend, Nekrotisch, Psychisch', 'Kampfrausch, Bär']],
    'Chemische Meisterschaft': [['Res', 'Säure, Gift']],
    'Sturmgeboren': [['Res', 'Blitz, Kälte, Schall', 'bei Grimm der See']],
    'Voller Sterne': [['Res', HSW, 'in Sterngestalt']],
    'Gleißende Seele': [['Res', 'Gleißend']],
    'Betörende Abwehr': [['Imm', 'Bezaubert']],
    'Gedankenschild': [['Res', 'Psychisch']],
    'Form des Schreckens': [['Imm', 'Verängstigt', 'in Form des Schreckens']],
    'Nekrotische Hülle': [['Res', 'Nekrotisch'], ['Imm', 'Nekrotisch', 'in Form des Schreckens']],
    'Überlegener Schrecken': [['Res', HSW, 'in Form des Schreckens']],
    'Bewachter Wille': [['Res', 'Psychisch']],
    'Verkörperung der Schlacht': [['Res', HSW]],
    'Zauberresistenz': [['Res', 'Schaden durch Zauber']],
    'Überlegene Verteidigung': [['Res', 'alles außer Energie', '1 Min., 3 Fokuspunkte']],
    'Elementarer Schritt': [['Res', 'Blitz, Feuer, Kälte, Säure oder Schall (eine)', 'Elementare Einstimmung']],
    'Aura der Tapferkeit': [['Imm', 'Verängstigt', 'in der Aura']],
    'Aura der Hingabe': [['Imm', 'Bezaubert', 'in der Aura']],
    'Aura der Abwehr': [['Res', 'Nekrotisch, Psychisch, Gleißend', 'in der Aura']],
    'Uralte Macht': [['Imm', 'Erschöpft']],
    'Widerstandskraft des Unholds': [['Res', '______ (nach Rast wählen)']],
    'Elementare Affinität': [['Res', '______ (Blitz, Feuer, Gift, Kälte, Säure)']],
    'Psychische Verteidigung': [['Res', 'Psychisch']],
    'Schattenform': [['Res', 'alles außer Energie, Gleißend', 'in Schattenform']]
  };
  function widerstaende(c, b) {
    const zeilen = [];
    const sp = R.spezies(c), art = sp?.name, opt = sp?.optionen?.find(o => o.name === c.spezies.option);
    const fest = { 'Aasimar': 'Gleißend, Nekrotisch', 'Dhampir': 'Nekrotisch', 'Kalashtar': 'Psychisch', 'Kriegsgeschmiedeter': 'Gift', 'Zwerg': 'Gift' }[art];
    if (fest) zeilen.push(['Res', fest, '']);
    if (opt?.resistenz) zeilen.push(['Res', opt.resistenz, '']);
    R.merkmale(c).forEach(m => {
      if (m.name === 'Schutz der Natur') {
        const land = c.klassen.find(k => k.wahlen.land)?.wahlen.land;
        zeilen.push(['Imm', 'Vergiftet', ''], ['Res', { 'Gemäßigt': 'Blitz', 'Polar': 'Kälte', 'Trocken': 'Feuer', 'Tropisch': 'Gift' }[land] || '______ (je nach Land)', '']);
      } else (SCHUTZ[m.name] || []).forEach(z => zeilen.push(z));
    });
    const talent = n => b.talente.some(t => t.name === n);
    if (talent('Mal des Sturms')) zeilen.push(['Res', 'Blitz', '']);
    if (talent('Gabe der Energieresistenz')) zeilen.push(['Res', '______, ______ (nach Rast wählen)', '']);
    if (talent('Gabe des Nachtgeists')) zeilen.push(['Res', 'alles außer Gleißend, Psychisch', 'Dämmerlicht/Dunkelheit']);
    const kopf = { Res: 'Resistent', Imm: 'Immun', Anf: 'Anfällig' };
    return R.uniq(zeilen.map(([a, was, wann]) => `${kopf[a]}: ${was}${wann ? ` (${wann})` : ''}`)).join('\n');
  }

  function ressourcen(c, b) {
    const out = [];
    // Begrenzt nutzbare Fähigkeiten der Spezies und das Talent Glückspilz.
    const art = R.spezies(c)?.name, pb = b.pb;
    const s2 = (name, max, rast = 'L', w = '', ab = 1) => { if (b.stufe >= ab) out.push({ key: `art-${name}`, name, max, rast, w }); };
    ({
      'Aasimar': () => { s2('Heilende Hände', 1, 'L', `${pb}W4`); s2('Celestische Offenbarung', 1, 'L', '', 3); },
      'Dhampir': () => s2('Vampirbiss: Verstärkung', pb),
      'Drachenblütiger': () => { s2('Odemwaffe', pb); s2('Drakonischer Flug', 1, 'L', '', 5); },
      'Gnom': () => { if (c.spezies.option === 'Waldgnom') s2('Mit Tieren sprechen (frei)', pb); },
      'Goliath': () => { s2('Riesische Abstammung', pb); s2('Große Gestalt', 1, 'L', '', 5); },
      'Hexblut': () => { s2('Gruselzeichen', 1); s2('Hexmagie (je Zauber 1×)', 2); },
      'Khoravar': () => s2('Widerstand gegen Lethargie (1W4 LR)', 1),
      'Lupine': () => s2('Heulen', pb),
      'Ork': () => { s2('Adrenalinrausch', pb, 'K'); s2('Durchhaltevermögen', 1); },
      'Wandler': () => s2('Wandeln', pb),
      'Wiedergeborener': () => s2('Wissen aus vergangenem Leben', pb, 'L', '+1W6 bei misslungenem Attributswurf'),
      'Zwerg': () => s2('Steingespür', pb)
    })[art]?.();
    if (b.talente.some(t => t.name === 'Glückspilz')) out.push({ key: 'talent-Glückspunkte', name: 'Glückspunkte', max: pb, rast: 'L', w: '' });
    c.klassen.forEach(k => {
      const s = Number(k.stufe), werte = R.klasse(k.id).werte, uk = s >= 3 ? k.unterklasse : '';
      const mod = a => Math.max(1, R.mod(b.att[a]));
      const wert = n => Number(werte[n]?.[s - 1]) || 0;
      const stufen = (...paare) => paare.reduce((n, [ab, z]) => (s >= ab ? z : n), 0);
      // r(Name, ab Stufe, Anzahl, Rast, Würfel)
      const r = (name, ab, max, rast = 'L', w = '') => { if (s >= ab && max) out.push({ key: `${k.id}-${name}`, name, max, rast, w }); };
      const psi = () => r('Psi-Energie-Würfel', 3, stufen([3, 4], [5, 6], [9, 8], [13, 10], [17, 12]), 'k', stufen([3, 'W6'], [5, 'W8'], [11, 'W10'], [17, 'W12']));
      ({
        artifizient: () => {
          r('Tüftlermagie', 1, mod('int'));
          r('Gegenstand aufladen/entziehen', 6, 1);
          r('Geistesblitz', 7, mod('int'), s >= 14 ? 'k' : 'L');
          r('Zauberspeichernder Gegenstand', 11, Math.max(2, 2 * R.mod(b.att.int)));
          if (uk === 'Reanimator') { r('Reanimator-Anpassung', 3, mod('int')); r('Reanimierter Gefährte', 3, 1); r('Tote erwecken (frei)', 15, 1); }
          if (uk === 'Alchemist') { r('Wiederherstellende Reagenzien', 9, mod('int')); r('Chemische Meisterschaft', 15, 1); }
          if (uk === 'Rüstungsschmied') { r('Rüstungsmodell: Bonusaktion', 3, mod('int')); r('Vervollkommnete Rüstung', 15, mod('int')); }
          if (uk === 'Artillerist') r('Schaurige Kanone', 3, 1);
          if (uk === 'Kampfschmied') r('Arkaner Stoß', 9, mod('int'));
          if (uk === 'Kartograf') { r('Kartografische Magie', 3, mod('int')); r('Überlegener Atlas', 15, 1); }
        },
        barbar: () => {
          r('Kampfrausch', 1, wert('Kampfrausch-Anzahl'), 'k');
          if (uk === 'Pfad des Berserkers') r('Einschüchternde Präsenz', 14, 1);
          if (uk === 'Pfad des Eiferers') { r('Krieger der Götter (Vorrat)', 3, stufen([3, 4], [6, 5], [12, 6], [17, 7]), 'L', 'W12'); r('Hingebungsvolle Präsenz', 10, 1); r('Kampfrausch der Götter', 14, 1); }
        },
        barde: () => {
          r('Bardische Inspiration', 1, mod('cha'), s >= 5 ? 'K' : 'L', werte['Bardenwürfel']?.[s - 1]);
          if (uk === 'Schule des Zauberbanns') { r('Betörende Magie', 3, 1); r('Mantel der Erhabenheit', 6, 1); r('Stete Erhabenheit', 14, 1, 'K'); }
          if (uk === 'Schule der Geister') r('Mächtige Beschwörung', 6, 1, 'K');
        },
        druide: () => {
          r('Tiergestalt', 2, wert('Tiergestalt'), 'k');
          r('Wilde Wiederkehr', 5, 1);
          r('Erzdruide: Naturmagier', 20, 1);
          if (uk === 'Zirkel des Landes') r('Natürliche Erholung', 6, 1);
          if (uk === 'Zirkel des Mondes') r('Mondscheinschritt', 10, mod('wis'));
          if (uk === 'Zirkel der Sterne') { r('Lenkendes Geschoss (frei)', 3, mod('wis')); r('Kosmisches Omen', 6, mod('wis')); }
        },
        hexenmeister: () => {
          r('Magische Raffinesse', 2, 1);
          r('Schutzherrn kontaktieren', 9, 1);
          r('Mystisches Arkanum', 11, stufen([11, 1], [13, 2], [15, 3], [17, 4]));
          if (uk === 'Unhold-Schutzherr') { r('Schicksal des Dunklen Meisters', 6, mod('cha')); r('Schlund des Wahnsinns', 14, 1); }
          if (uk === 'Celestischer Schutzherr') { r('Heilendes Licht (Vorrat)', 3, 1 + s, 'L', 'W6'); r('Sengende Rache', 14, 1); }
          if (uk === 'Erzfee-Schutzherr') { r('Schritte der Feenwesen', 3, mod('cha')); r('Betörende Abwehr', 10, 1); }
          if (uk === 'Großer-Alter-Schutzherr') r('Hellsichtiger Kämpfer', 6, 1, 'K');
          if (uk === 'Untoter Schutzherr') { r('Form des Schreckens', 3, mod('cha')); r('Nekrotische Hülle', 10, 1, 'K'); }
        },
        kaempfer: () => {
          r('Durchschnaufen', 1, wert('Durchschnaufen'), 'k');
          r('Tatendrang', 2, stufen([2, 1], [17, 2]), 'K');
          r('Unbeugsamkeit', 9, stufen([9, 1], [13, 2], [17, 3]));
          if (uk === 'Kampfmeister') { r('Überlegenheitswürfel', 3, stufen([3, 4], [7, 5], [15, 6]), 'K', stufen([3, 'W8'], [10, 'W10'], [18, 'W12'])); r('Kenne deinen Feind', 7, 1); }
          if (uk === 'Psi-Krieger') { psi(); r('Telekinetische Bewegung', 3, 1, 'K'); r('Mentaler Schutzwall', 15, 1); r('Meister der Telekinese', 18, 1); }
        },
        kleriker: () => {
          r('Göttliche Macht fokussieren', 2, wert('Göttliche Macht fokussieren'), 'k');
          r('Göttliche Intervention', 10, 1);
          if (uk === 'Domäne des Krieges') r('Kriegspriester', 3, mod('wis'), 'K');
          if (uk === 'Domäne des Lichts') { r('Schützendes Flackern', 3, mod('wis'), s >= 6 ? 'K' : 'L'); r('Korona des Lichts', 17, mod('wis')); }
          if (uk === 'Domäne des Grabes') { r('Wächter an der Schwelle zum Tod', 6, mod('wis')); r('Göttlicher Schnitter', 17, 1, 'K'); }
        },
        magier: () => {
          r('Arkane Erholung', 1, 1);
          r('Lieblingszauber', 20, 2, 'K');
          if (uk === 'Bannmagier') r('Arkaner Schutz', 3, 1);
          if (uk === 'Illusionist') { r('Geisterhafte Kreaturen (frei)', 6, 1); r('Illusorisches Selbst', 10, 1, 'K'); }
          if (uk === 'Seher') { r('Vorhersagewürfe', 3, stufen([3, 2], [14, 3]), 'L', 'W20'); r('Das dritte Auge', 10, 1, 'K'); }
        },
        moench: () => {
          r('Fokuspunkte', 2, wert('Fokuspunkte'), 'K');
          r('Unglaublicher Stoffwechsel', 2, 1);
          if (uk === 'Krieger der Offenen Hand') r('Unversehrtheit des Körpers', 6, mod('wis'));
          if (uk === 'Krieger der Gnade') { r('Schläge von Heilung und Leid', 11, mod('wis')); r('Hand der hohen Barmherzigkeit', 17, 1); }
        },
        paladin: () => {
          r('Handauflegen (Trefferpunkte)', 1, 5 * s);
          r('Niederstrecken (frei)', 2, 1);
          r('Göttliche Macht fokussieren', 3, wert('Göttliche Macht fokussieren'), 'k');
          r('Treues Reittier (frei)', 5, 1);
          if (uk === 'Schwur der Hingabe') r('Heiliger Nimbus', 20, 1);
          if (uk === 'Schwur der Alten') { r('Unsterblicher Wächter', 15, 1); r('Champion der Uralten', 20, 1); }
          if (uk === 'Schwur der Rache') r('Racheengel', 20, 1);
          if (uk === 'Schwur des Ruhmes') { r('Glorreiche Verteidigung', 15, mod('cha')); r('Lebende Legende', 20, 1); }
        },
        schurke: () => {
          r('Glückstreffer', 20, 1, 'K');
          if (uk === 'Arkaner Betrüger') r('Zauberdieb', 17, 1);
          if (uk === 'Seelenmesser') { psi(); r('Psychischer Schleier', 13, 1); r('Geist zerfetzen', 17, 1); }
          if (uk === 'Phantom') { r('Wehklagen der Toten', 3, mod('dex')); r('Spektralgestalt', 13, 1); }
        },
        waldlaeufer: () => {
          r('Erzfeind (frei)', 1, wert('Erzfeind (freie Anwendungen)'));
          r('Unermüdlichkeit', 10, mod('wis'));
          r('Naturschleier', 14, mod('wis'));
          if (uk === 'Düsterpirscher') r('Fürchterlicher Lauerjäger', 3, mod('wis'));
          if (uk === 'Feenwanderer') { r('Feenverstärkung (frei)', 11, 1); r('Nebelwanderer', 15, mod('wis')); }
          if (uk === 'Tiefenhüter') r('Uralte Macht', 15, 1);
        },
        zauberer: () => {
          r('Zaubereipunkte', 2, wert('Zaubereipunkte'));
          r('Intuitive Zauberei', 1, 2);
          r('Zaubereiauffrischung', 5, 1);
          if (uk === 'Drakonische Zauberei') { r('Drachenflügel', 14, 1); r('Drachengefährte (frei)', 18, 1); }
          if (uk === 'Aberrante Zauberei') r('Verzerrende Implosion', 18, 1);
          if (uk === 'Uhrwerkzauberei') { r('Gleichgewicht wiederherstellen', 3, mod('cha')); r('Trance der Ordnung', 14, 1); r('Uhrwerkkavalkade', 18, 1); }
          if (uk === 'Wilde Magie') { r('Gezeiten des Chaos', 3, 1); r('Gezähmte Woge', 18, 1); }
          if (uk === 'Schattenzauberei') { r('Macht der Schatten', 3, 1); r('Schattenform', 18, 1); }
        }
      })[k.id]?.();
    });
    return out;
  }

  // ---------- Tabellen ----------
  const zahlen = 'Zaubertricks|Vorber. Zauber';
  const grade = n => Array.from({ length: n }, (_, i) => `${i + 1}.`).join('|');
  const merkmalKopf = (mitte, n) => `Stufe|ÜB|Klassenmerkmale|${mitte}${n ? '|' + grade(n) : ''}`.split('|');
  // Spaltenköpfe der Klassentabellen; im eingelesenen Buchtext sind sie umbrochen.
  const KLASSENKOPF = {
    'Merkmale des Artifizienten': merkmalKopf('Pläne|Gegen­stände|' + zahlen, 5),
    'Barbarenmerkmale': merkmalKopf('Kampfrausch|Schaden|Meister­schaft'),
    'Bardenmerkmale': merkmalKopf('Würfel|' + zahlen, 9),
    'Druidenmerkmale': merkmalKopf('Tier­gestalt|' + zahlen, 9),
    'Hexenmeistermerkmale': merkmalKopf('Anrufungen|' + zahlen + '|Plätze|Platzgrad'),
    'Kämpfermerkmale': merkmalKopf('Durch­schnaufen|Meister­schaft'),
    'Klerikermerkmale': merkmalKopf('Göttl. Macht|' + zahlen, 9),
    'Magiermerkmale': merkmalKopf(zahlen, 9),
    'Mönchsmerkmale': merkmalKopf('Kampf­künste|Fokus­punkte|Bewegung'),
    'Paladinmerkmale': merkmalKopf('Göttl. Macht|Vorber. Zauber', 5),
    'Schurkenmerkmale': merkmalKopf('Hinterh. Angriff'),
    'Waldläufermerkmale': merkmalKopf('Erzfeind|Vorber. Zauber', 5),
    'Zauberermerkmale': merkmalKopf('Zauberei­punkte|' + zahlen, 9)
  };
  const zellen = z => z.split('|').map(x => x.trim());

  // Zeilen, die mit passt() beginnen, sind neue Tabellenzeilen; alle anderen setzen die vorige fort.
  function zusammen(zeilen, passt) {
    const out = [];
    zeilen.forEach(z => {
      if (passt(z)) out.push(z);
      else if (out.length) out[out.length - 1] = out[out.length - 1].replace(/-$/, '') + (/-$/.test(out[out.length - 1]) && /^[a-zäöü]/.test(z) ? '' : ' ') + z;
    });
    return out;
  }

  // Aus dem eingelesenen Text eines Nachschlage-Eintrags eine Tabelle bauen.
  function ausText(titel, text) {
    const zeilen = text.split('\n').map(z => z.trim()).filter(Boolean);
    const kopf = KLASSENKOPF[titel];
    if (kopf) {
      const rows = [];
      let offen = false;
      zeilen.forEach(z => {
        if (/^\d+ \|/.test(z)) { rows.push(zellen(z)); offen = true; }
        // Umbrochene Merkmalsnamen stehen in der Folgezeile.
        else if (offen && z.length < 40 && !z.endsWith('.') && !z.includes('|')) rows[rows.length - 1][2] += ' ' + z;
        else offen = false;
      });
      return rows.length ? { titel, kopf, zeilen: rows, klasse: 'ktab' } : null;
    }
    if (/Energie-Würfel/.test(titel)) return { titel, kopf: ['Stufe', 'Würfelgröße', 'Anzahl'], zeilen: zeilen.filter(z => /^\d+ W\d+ \d+$/.test(z)).map(z => z.split(' ')) };
    if (/^Zauber des (Mystischen|Arkanen)/.test(titel)) return { titel, kopf: ['Stufe', 'Vorber. Zauber', '1.', '2.', '3.', '4.'], zeilen: zeilen.filter(z => /^\d+ \d+ /.test(z)).map(z => z.split(' ')) };
    if (titel === 'Tiergestalten') return { titel, kopf: ['Druidenstufe', 'Bekannte Gestalten', 'Max. HG', 'Flugbewegungsrate'], zeilen: zeilen.filter(z => /^\d+ \d+ \S+ (Ja|Nein)$/.test(z)).map(z => z.split(' ')) };
    if (/^Pläne für/.test(titel)) {
      const roh = zusammen(zeilen.filter(z => !/^Plan für|^[*†]/.test(z)), () => true), rows = [];
      let rest = '';
      roh.forEach(z => {
        const m = /^(.*) (Ja|Nein)$/.exec(z);
        if (m) { rows.push([(rest + ' ' + m[1]).trim(), m[2]]); rest = ''; }
        else rest = (rest + ' ' + z).trim();
        // „Unterschiedlich“ steht im Buch in der rechten Spalte, mitten im Eintrag.
        if (rest.includes('Unterschiedlich') && /\*$/.test(rest)) { rows.push([rest.replace(/ ?Unterschiedlich/, ''), 'Unterschiedlich']); rest = ''; }
      });
      return { titel, kopf: ['Plan für magischen Gegenstand', 'Einstimmung'], zeilen: rows };
    }
    // Würfeltabellen: „1 …“, „2 …“ mit Fortsetzungszeilen.
    const wurf = /^(1W\d+) (.+)$/.exec(zeilen[0]);
    if (wurf) {
      const rows = zusammen(zeilen.slice(1).filter(z => z !== zeilen[0]), z => /^\d+(–\d+)? \D/.test(z)).map(z => [z.slice(0, z.indexOf(' ')), z.slice(z.indexOf(' ') + 1)]);
      return rows.length ? { titel, kopf: [wurf[1], wurf[2]], zeilen: rows } : null;
    }
    return null;
  }

  // Liefert die Tabellen, auf die Merkmale und Talente dieses Charakters verweisen.
  function tabellen(c, b) {
    const merkmale = R.merkmale(c);
    const texte = [...merkmale.map(m => m.text), ...b.talente.map(t => DB.talentMap.get(t.name)?.text || '')];
    const eigene = new Set(c.klassen.map(k => R.unterklasseVon(k)?.bogenTabelle?.titel).filter(Boolean));
    const namen = new Set();
    texte.forEach(t => {
      for (const m of t.matchAll(/Tabelle\s+„([^“”"]+)[“”"]/g)) namen.add(m[1].replace(/\s+/g, ' '));
      for (const m of t.matchAll(/\*\*([^*\n]+)\*\*\n\n\|/g)) namen.add(m[1]);
      if (/Tabelle der Sternkarte/.test(t)) namen.add('Sternkarte');
    });
    const out = [], schon = new Set();
    const dazu = tb => { if (tb?.zeilen.length && !schon.has(tb.titel)) { schon.add(tb.titel); out.push(tb); } };
    const stufe = Math.max(...c.klassen.filter(k => k.id === 'artifizient').map(k => k.stufe), 0);
    namen.forEach(name => {
      if (eigene.has(name)) return;
      // 1. Schon als Tabelle in einem Merkmalstext.
      for (const t of texte) {
        const i = t.indexOf(`**${name}**\n\n|`);
        if (i < 0) continue;
        const rows = t.slice(i).split('\n\n')[1].split('\n').map(z => z.split('|').slice(1, -1).map(x => x.trim()));
        dazu({ titel: name, kopf: rows[0], zeilen: rows.slice(1) });
        return;
      }
      // 2. Geister aus dem Jenseits stehen als nummerierte Liste im Merkmal.
      if (name === 'Geister aus dem Jenseits') {
        const t = texte.find(x => /\*\*1\*\* – /.test(x)) || '';
        dazu({ titel: name, kopf: ['Wurf', 'Geist'], zeilen: [...t.matchAll(/\*\*(\d+)\*\* – (.+)/g)].map(m => [m[1], m[2]]) });
        return;
      }
      // 3. Eintrag im Nachschlageteil der Buchdatei.
      if (name.startsWith('Pläne für magische Gegenstände')) {
        DB.nachschlagen.filter(x => x.titel.startsWith('Pläne für magische Gegenstände') && Number(/ab (\d+)\./.exec(x.titel)?.[1]) <= stufe)
          .forEach(x => dazu(ausText(x.titel, x.text)));
        return;
      }
      for (const x of DB.nachschlagen.filter(x => x.titel === name)) {
        const tb = ausText(x.titel, x.text);
        if (tb) { dazu(tb); return; }
      }
    });
    // Klassentabelle zuerst.
    return out.sort((x, y) => (y.klasse === 'ktab') - (x.klasse === 'ktab'));
  }

  const tabelleHtml = tb => `<section class="rtabelle"><h4>${esc(tb.titel)}</h4><table class="wtab ${tb.klasse || ''}"><thead><tr>${tb.kopf.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead>
    <tbody>${tb.zeilen.map(z => `<tr>${z.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`;

  // Alle Metamagie-Optionen im Wortlaut, die gewählten zuerst. Ohne Buchdatei gilt die Kurzfassung.
  function metamagie(c) {
    const k = c.klassen.find(x => x.id === 'zauberer' && x.stufe >= 2);
    if (!k) return [];
    const gew = k.wahlen.metamagie || [];
    return window.CORE.METAMAGIE.map(m => {
      const buch = DB.nachschlagen.find(x => x.titel === m.name)?.text;
      return { name: m.name, gewaehlt: gew.includes(m.name), text: buch || `Kosten: ${m.kosten} Zaubereipunkte\n${m.text}` };
    }).sort((a, b) => b.gewaehlt - a.gewaehlt || a.name.localeCompare(b.name, 'de'));
  }

  window.Anhang = { ressourcen, widerstaende, tabellen, tabelleHtml, metamagie };
})();
