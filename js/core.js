// Regeltabellen aus dem SRD 5.2.1 (deutsch), CC-BY-4.0. Von Hand übertragen.
(function () {
  const list = s => s.split(',').map(x => x.trim());
  const nums = s => s.split(' ').map(Number);

  const ATTR = [
    { id: 'str', kurz: 'STÄ', name: 'Stärke' }, { id: 'dex', kurz: 'GES', name: 'Geschicklichkeit' },
    { id: 'con', kurz: 'KON', name: 'Konstitution' }, { id: 'int', kurz: 'INT', name: 'Intelligenz' },
    { id: 'wis', kurz: 'WEI', name: 'Weisheit' }, { id: 'cha', kurz: 'CHA', name: 'Charisma' }
  ];

  const FERTIGKEITEN = {
    'Akrobatik': 'dex', 'Arkane Kunde': 'int', 'Athletik': 'str', 'Auftreten': 'cha', 'Einschüchtern': 'cha',
    'Fingerfertigkeit': 'dex', 'Geschichte': 'int', 'Heilkunde': 'wis', 'Heimlichkeit': 'dex',
    'Mit Tieren umgehen': 'wis', 'Motiv erkennen': 'wis', 'Nachforschungen': 'int', 'Naturkunde': 'int',
    'Religion': 'int', 'Täuschen': 'cha', 'Überlebenskunst': 'wis', 'Überzeugen': 'cha', 'Wahrnehmung': 'wis'
  };

  const HANDWERK = list('Alchemistenausrüstung, Brauereizubehör, Glasbläserwerkzeug, Holzschnitzwerkzeug, Juwelierwerkzeug, Kalligrafiewerkzeug, Kartografenwerkzeug, Kochutensilien, Ledererwerkzeug, Malutensilien, Maurerwerkzeug, Schmiedewerkzeug, Schreinerwerkzeug, Schusterwerkzeug, Töpferwerkzeug, Tüftlerwerkzeug, Weberwerkzeug');
  // [Name, Preis in KM, Gewicht in kg]
  const INSTRUMENTE = [['Dudelsack', 3000, 3], ['Flöte', 200, 0.5], ['Gambe', 3000, 0.5], ['Hackbrett', 2500, 5], ['Horn', 300, 1], ['Laute', 3500, 1], ['Leier', 3000, 1], ['Panflöte', 1200, 1], ['Schalmei', 200, 0.5], ['Trommel', 600, 1.5]];
  const SPIELSETS = [['Drachenschach', 100], ['Drei-Drachen-Ante', 100], ['Spielkarten', 50], ['Würfel', 10]];
  const SONSTWERKZEUG = list('Diebeswerkzeug, Fälscherausrüstung, Giftmischerausrüstung, Kräuterkundeausrüstung, Navigationswerkzeug, Verkleidungsausrüstung');
  const WERKZEUGE = [...HANDWERK, ...INSTRUMENTE.map(x => x[0]), ...SPIELSETS.map(x => x[0]), ...SONSTWERKZEUG];
  const WERKZEUGGRUPPEN = {
    handwerk: HANDWERK, instrument: INSTRUMENTE.map(x => x[0]), spielset: SPIELSETS.map(x => x[0]),
    handwerkOderInstrument: [...HANDWERK, ...INSTRUMENTE.map(x => x[0])]
  };
  // Gegenstände, die in der Gegenstandsliste nur als Sammeleintrag vorkommen.
  const ZUSATZGEGENSTAENDE = [
    ...INSTRUMENTE.map(([name, preis, gewicht]) => ({ name, preis, gewicht, typ: 'Instrument' })),
    ...SPIELSETS.map(([name, preis]) => ({ name, preis, typ: 'Spielset' })),
    { name: 'Zauberbuch', preis: 5000, gewicht: 1.5, typ: 'Abenteurerausrüstung' }
  ];

  const SPRACHEN_STANDARD = list('Drakonisch, Elfisch, Gebärden-Gemeinsprache, Gnomisch, Goblinisch, Halblingisch, Orkisch, Riesisch, Zwergisch');
  const SPRACHEN_SELTEN = list('Abyssisch, Celestisch, Diebessprache, Druidisch, Gemeinsprache der Unterreiche, Infernalisch, Sylvanisch, Tiefensprache, Urtümlich');
  const GESINNUNGEN = list('Rechtschaffen gut, Neutral gut, Chaotisch gut, Rechtschaffen neutral, Neutral, Chaotisch neutral, Rechtschaffen böse, Neutral böse, Chaotisch böse');

  // Zauberplätze Grad 1–9 je Zauberwirkerstufe
  const PLAETZE_VOLL = ['2', '3', '4 2', '4 3', '4 3 2', '4 3 3', '4 3 3 1', '4 3 3 2', '4 3 3 3 1', '4 3 3 3 2', '4 3 3 3 2 1', '4 3 3 3 2 1', '4 3 3 3 2 1 1', '4 3 3 3 2 1 1', '4 3 3 3 2 1 1 1', '4 3 3 3 2 1 1 1', '4 3 3 3 2 1 1 1 1', '4 3 3 3 3 1 1 1 1', '4 3 3 3 3 2 1 1 1', '4 3 3 3 3 2 2 1 1'].map(nums);
  const PLAETZE_HALB = ['2', '2', '3', '3', '4 2', '4 2', '4 3', '4 3', '4 3 2', '4 3 2', '4 3 3', '4 3 3', '4 3 3 1', '4 3 3 1', '4 3 3 2', '4 3 3 2', '4 3 3 3 1', '4 3 3 3 1', '4 3 3 3 2', '4 3 3 3 2'].map(nums);
  const PAKT = {
    plaetze: nums('1 2 2 2 2 2 2 2 2 2 3 3 3 3 3 3 4 4 4 4'),
    grad: nums('1 1 2 2 3 3 4 4 5 5 5 5 5 5 5 5 5 5 5 5')
  };

  const bis = (arr) => arr; // Lesbarkeit: Werte je Klassenstufe 1–20
  const stufen = paare => Array.from({ length: 20 }, (_, i) => paare.filter(p => i + 1 >= p[0]).pop()?.[1] ?? 0);
  const VORB_VOLL = nums('4 5 6 7 9 10 11 12 14 15 16 16 17 17 18 18 19 20 21 22');
  const VORB_HALB = nums('2 3 4 5 6 6 7 7 9 9 10 10 11 11 12 12 14 14 15 15');

  const KLASSEN = [
    {
      id: 'barbar', name: 'Barbar', tw: 12, haupt: ['str'], rettung: ['str', 'con'],
      skills: { n: 2, liste: list('Athletik, Einschüchtern, Mit Tieren umgehen, Naturkunde, Überlebenskunst, Wahrnehmung') },
      ruestung: ['leicht', 'mittel', 'schild'], waffen: ['einfach', 'kriegs'],
      multi: { ruestung: ['schild'], waffen: ['kriegs'] },
      standard: [15, 13, 14, 10, 12, 8],
      ausruestung: [{ items: [['Zweihandaxt', 1], ['Beil', 4], ['Entdeckerausrüstung', 1]], gm: 15 }, { items: [], gm: 75 }],
      unterklasse: 'Pfad des Berserkers',
      meisterschaft: stufen([[1, 2], [4, 3], [10, 4]]), meisterschaftNah: true,
      werte: { 'Kampfrausch-Anzahl': stufen([[1, 2], [3, 3], [6, 4], [12, 5], [17, 6]]), 'Kampfrausch-Schaden': stufen([[1, '+2'], [9, '+3'], [16, '+4']]) }
    },
    {
      id: 'barde', name: 'Barde', tw: 8, haupt: ['cha'], rettung: ['dex', 'cha'],
      skills: { n: 3, liste: Object.keys(FERTIGKEITEN) },
      ruestung: ['leicht'], waffen: ['einfach'], werkzeugWahl: { gruppe: 'instrument', n: 3 },
      multi: { ruestung: ['leicht'], waffen: [], skills: 1, werkzeugWahl: { gruppe: 'instrument', n: 1 } },
      standard: [8, 14, 12, 13, 10, 15],
      ausruestung: [{ items: [['Lederrüstung', 1], ['Dolch', 2], ['$instrument', 1], ['Unterhaltungskünstler-Ausrüstung', 1]], gm: 19 }, { items: [], gm: 90 }],
      unterklasse: 'Schule des Wissens',
      zauber: { attr: 'cha', art: 'voll', tricks: stufen([[1, 2], [4, 3], [10, 4]]), vorbereitet: VORB_VOLL },
      werte: { 'Bardenwürfel': stufen([[1, 'W6'], [5, 'W8'], [10, 'W10'], [15, 'W12']]) }
    },
    {
      id: 'druide', name: 'Druide', tw: 8, haupt: ['wis'], rettung: ['int', 'wis'],
      skills: { n: 2, liste: list('Arkane Kunde, Heilkunde, Mit Tieren umgehen, Motiv erkennen, Naturkunde, Religion, Überlebenskunst, Wahrnehmung') },
      ruestung: ['leicht', 'schild'], waffen: ['einfach'], werkzeug: ['Kräuterkundeausrüstung'],
      multi: { ruestung: ['leicht', 'schild'], waffen: [] },
      standard: [8, 12, 14, 13, 15, 10],
      ausruestung: [{ items: [['Lederrüstung', 1], ['Schild', 1], ['Sichel', 1], ['Kampfstab', 1, 'Druidischer Fokus'], ['Entdeckerausrüstung', 1], ['Kräuterkundeausrüstung', 1]], gm: 9 }, { items: [], gm: 50 }],
      unterklasse: 'Zirkel des Landes',
      zauber: { attr: 'wis', art: 'voll', tricks: stufen([[1, 2], [4, 3], [10, 4]]), vorbereitet: VORB_VOLL },
      werte: { 'Tiergestalt': stufen([[2, 2], [6, 3], [17, 4]]) }
    },
    {
      id: 'hexenmeister', name: 'Hexenmeister', tw: 8, haupt: ['cha'], rettung: ['wis', 'cha'],
      skills: { n: 2, liste: list('Arkane Kunde, Einschüchtern, Geschichte, Nachforschungen, Naturkunde, Religion, Täuschen') },
      ruestung: ['leicht'], waffen: ['einfach'],
      multi: { ruestung: ['leicht'], waffen: [] },
      standard: [8, 14, 13, 12, 10, 15],
      ausruestung: [{ items: [['Lederrüstung', 1], ['Sichel', 1], ['Dolch', 2], ['Kugel', 1, 'Arkaner Fokus'], ['Buch', 1, 'okkulte Überlieferungen'], ['Gelehrtenausrüstung', 1]], gm: 15 }, { items: [], gm: 100 }],
      unterklasse: 'Unhold-Schutzherr',
      zauber: { attr: 'cha', art: 'pakt', tricks: stufen([[1, 2], [4, 3], [10, 4]]), vorbereitet: nums('2 3 4 5 6 7 8 9 10 10 11 11 12 12 13 13 14 14 15 15') },
      werte: { 'Schauerliche Anrufungen': nums('1 3 3 3 5 5 6 6 7 7 7 8 8 8 9 9 9 10 10 10') }
    },
    {
      id: 'kaempfer', name: 'Kämpfer', tw: 10, haupt: ['str', 'dex'], hauptOder: true, rettung: ['str', 'con'],
      skills: { n: 2, liste: list('Akrobatik, Athletik, Einschüchtern, Geschichte, Mit Tieren umgehen, Motiv erkennen, Überlebenskunst, Überzeugen, Wahrnehmung') },
      ruestung: ['leicht', 'mittel', 'schwer', 'schild'], waffen: ['einfach', 'kriegs'],
      multi: { ruestung: ['leicht', 'mittel', 'schild'], waffen: ['kriegs'] },
      standard: [15, 14, 13, 8, 10, 12], asiExtra: [6, 14],
      ausruestung: [
        { items: [['Kettenpanzer', 1], ['Zweihandschwert', 1], ['Flegel', 1], ['Wurfspeer', 8], ['Gewölbeforscherausrüstung', 1]], gm: 4 },
        { items: [['Beschlagene Lederrüstung', 1], ['Krummsäbel', 1], ['Kurzschwert', 1], ['Langbogen', 1], ['Pfeile', 1], ['Köcher', 1], ['Gewölbeforscherausrüstung', 1]], gm: 11 },
        { items: [], gm: 155 }],
      unterklasse: 'Champion', kampfstil: 1,
      meisterschaft: stufen([[1, 3], [4, 4], [10, 5], [16, 6]]),
      werte: { 'Durchschnaufen': stufen([[1, 2], [4, 3], [10, 4]]) }
    },
    {
      id: 'kleriker', name: 'Kleriker', tw: 8, haupt: ['wis'], rettung: ['wis', 'cha'],
      skills: { n: 2, liste: list('Geschichte, Heilkunde, Motiv erkennen, Religion, Überzeugen') },
      ruestung: ['leicht', 'mittel', 'schild'], waffen: ['einfach'],
      multi: { ruestung: ['leicht', 'mittel', 'schild'], waffen: [] },
      standard: [14, 8, 13, 10, 15, 12],
      ausruestung: [{ items: [['Kettenhemd', 1], ['Schild', 1], ['Streitkolben', 1], ['Heiliges Symbol', 1], ['Priesterausrüstung', 1]], gm: 7 }, { items: [], gm: 110 }],
      unterklasse: 'Domäne des Lebens',
      zauber: { attr: 'wis', art: 'voll', tricks: stufen([[1, 3], [4, 4], [10, 5]]), vorbereitet: VORB_VOLL },
      werte: { 'Göttliche Macht fokussieren': stufen([[2, 2], [6, 3], [18, 4]]) }
    },
    {
      id: 'magier', name: 'Magier', tw: 6, haupt: ['int'], rettung: ['int', 'wis'],
      skills: { n: 2, liste: list('Arkane Kunde, Geschichte, Heilkunde, Motiv erkennen, Nachforschungen, Naturkunde, Religion') },
      ruestung: [], waffen: ['einfach'],
      multi: { ruestung: [], waffen: [] },
      standard: [8, 12, 13, 15, 14, 10],
      ausruestung: [{ items: [['Dolch', 2], ['Kampfstab', 1, 'Arkaner Fokus'], ['Robe', 1], ['Zauberbuch', 1], ['Gelehrtenausrüstung', 1]], gm: 5 }, { items: [], gm: 55 }],
      unterklasse: 'Hervorrufer',
      zauber: { attr: 'int', art: 'voll', tricks: stufen([[1, 3], [4, 4], [10, 5]]), vorbereitet: nums('4 5 6 7 9 10 11 12 14 15 16 16 17 18 19 21 22 23 24 25'), buch: true },
      werte: {}
    },
    {
      id: 'moench', name: 'Mönch', tw: 8, haupt: ['dex', 'wis'], rettung: ['str', 'dex'],
      skills: { n: 2, liste: list('Akrobatik, Athletik, Geschichte, Heimlichkeit, Motiv erkennen, Religion') },
      ruestung: [], waffen: ['einfach', 'kriegsLeicht'], werkzeugWahl: { gruppe: 'handwerkOderInstrument', n: 1 },
      multi: { ruestung: [], waffen: [] },
      standard: [12, 15, 13, 10, 14, 8],
      ausruestung: [{ items: [['Speer', 1], ['Dolch', 5], ['$werkzeug', 1], ['Entdeckerausrüstung', 1]], gm: 11 }, { items: [], gm: 50 }],
      unterklasse: 'Krieger der Offenen Hand',
      werte: { 'Kampfkünste': stufen([[1, '1W6'], [5, '1W8'], [11, '1W10'], [17, '1W12']]), 'Fokuspunkte': stufen([[1, 0], ...Array.from({ length: 19 }, (_, i) => [i + 2, i + 2])]) }
    },
    {
      id: 'paladin', name: 'Paladin', tw: 10, haupt: ['str', 'cha'], rettung: ['wis', 'cha'],
      skills: { n: 2, liste: list('Athletik, Einschüchtern, Heilkunde, Motiv erkennen, Religion, Überzeugen') },
      ruestung: ['leicht', 'mittel', 'schwer', 'schild'], waffen: ['einfach', 'kriegs'],
      multi: { ruestung: ['leicht', 'mittel', 'schild'], waffen: ['kriegs'] },
      standard: [15, 10, 13, 8, 12, 14],
      ausruestung: [{ items: [['Kettenpanzer', 1], ['Schild', 1], ['Langschwert', 1], ['Wurfspeer', 6], ['Heiliges Symbol', 1], ['Priesterausrüstung', 1]], gm: 9 }, { items: [], gm: 150 }],
      unterklasse: 'Schwur der Hingabe', kampfstil: 2,
      meisterschaft: stufen([[1, 2]]),
      zauber: { attr: 'cha', art: 'halb', tricks: stufen([]), vorbereitet: VORB_HALB },
      werte: { 'Handauflegen (Vorrat)': Array.from({ length: 20 }, (_, i) => 5 * (i + 1)), 'Göttliche Macht fokussieren': stufen([[3, 2], [11, 3]]) }
    },
    {
      id: 'schurke', name: 'Schurke', tw: 8, haupt: ['dex'], rettung: ['dex', 'int'],
      skills: { n: 4, liste: list('Akrobatik, Athletik, Einschüchtern, Fingerfertigkeit, Heimlichkeit, Motiv erkennen, Nachforschungen, Täuschen, Überzeugen, Wahrnehmung') },
      ruestung: ['leicht'], waffen: ['einfach', 'kriegsFinesseLeicht'], werkzeug: ['Diebeswerkzeug'],
      multi: { ruestung: ['leicht'], waffen: [], skills: 1, werkzeug: ['Diebeswerkzeug'] },
      standard: [12, 15, 13, 14, 10, 8], asiExtra: [10],
      ausruestung: [{ items: [['Lederrüstung', 1], ['Dolch', 2], ['Kurzschwert', 1], ['Kurzbogen', 1], ['Pfeile', 1], ['Köcher', 1], ['Diebeswerkzeug', 1], ['Einbrecherausrüstung', 1]], gm: 8 }, { items: [], gm: 100 }],
      unterklasse: 'Dieb',
      meisterschaft: stufen([[1, 2]]),
      werte: { 'Hinterhältiger Angriff': Array.from({ length: 20 }, (_, i) => Math.ceil((i + 1) / 2) + 'W6') }
    },
    {
      id: 'waldlaeufer', name: 'Waldläufer', tw: 10, haupt: ['dex', 'wis'], rettung: ['str', 'dex'],
      skills: { n: 3, liste: list('Athletik, Heimlichkeit, Mit Tieren umgehen, Motiv erkennen, Nachforschungen, Naturkunde, Überlebenskunst, Wahrnehmung') },
      ruestung: ['leicht', 'mittel', 'schild'], waffen: ['einfach', 'kriegs'],
      multi: { ruestung: ['leicht', 'mittel', 'schild'], waffen: ['kriegs'], skills: 1 },
      standard: [12, 15, 13, 8, 14, 10],
      ausruestung: [{ items: [['Beschlagene Lederrüstung', 1], ['Krummsäbel', 1], ['Kurzschwert', 1], ['Langbogen', 1], ['Pfeile', 1], ['Köcher', 1], ['Mistelzweig', 1, 'Druidischer Fokus'], ['Entdeckerausrüstung', 1]], gm: 7 }, { items: [], gm: 150 }],
      unterklasse: 'Jäger', kampfstil: 2,
      meisterschaft: stufen([[1, 2]]),
      zauber: { attr: 'wis', art: 'halb', tricks: stufen([]), vorbereitet: VORB_HALB },
      werte: { 'Erzfeind (freie Anwendungen)': stufen([[1, 2], [5, 3], [9, 4], [13, 5], [17, 6]]) }
    },
    {
      id: 'zauberer', name: 'Zauberer', tw: 6, haupt: ['cha'], rettung: ['con', 'cha'],
      skills: { n: 2, liste: list('Arkane Kunde, Einschüchtern, Motiv erkennen, Religion, Täuschen, Überzeugen') },
      ruestung: [], waffen: ['einfach'],
      multi: { ruestung: [], waffen: [] },
      standard: [10, 13, 14, 8, 12, 15],
      ausruestung: [{ items: [['Speer', 1], ['Dolch', 2], ['Kristall', 1, 'Arkaner Fokus'], ['Gewölbeforscherausrüstung', 1]], gm: 28 }, { items: [], gm: 50 }],
      unterklasse: 'Drakonische Zauberei',
      zauber: { attr: 'cha', art: 'voll', tricks: stufen([[1, 4], [4, 5], [10, 6]]), vorbereitet: nums('2 4 6 7 9 10 11 12 14 15 16 16 17 17 18 18 19 20 21 22') },
      werte: { 'Zaubereipunkte': stufen(Array.from({ length: 19 }, (_, i) => [i + 2, i + 2])) }
    }
  ];

  // Stets vorbereitete Zauber je Klasse/Unterklasse: { Klassenstufe: [Zauber] }
  const KLASSENZAUBER = {
    druide: { 1: ['Mit Tieren sprechen'] },
    waldlaeufer: { 1: ['Zeichen des Jägers'] },
    paladin: { 2: ['Göttliches Niederstrecken'], 5: ['Reittier finden'] },
    hexenmeister: { 9: ['Kontakt zu anderen Ebenen'] }
  };
  // Zauber, die ein Merkmal nur im Fließtext verleiht (Klasse oder Unterklasse, ab Stufe).
  const MERKMALZAUBER = {
    barde: { 20: ['Wort der Macht: Heilung', 'Wort der Macht: Tod'] },
    'Schule des Zauberbanns': { 3: ['Person bezaubern', 'Spiegelbilder'], 6: ['Befehl'] },
    'Zirkel der Sterne': { 3: ['Göttliche Führung', 'Lenkendes Geschoss'] },
    'Großer-Alter-Schutzherr': { 10: ['Verwünschen'] },
    'Psi-Krieger': { 18: ['Telekinese'] },
    'Bannmagier': { 10: ['Gegenzauber', 'Magie bannen'] },
    'Illusionist': { 3: ['Einfache Illusion'], 6: ['Feenwesen herbeirufen', 'Tier herbeirufen'] },
    'Krieger der Elemente': { 3: ['Elementalismus'] },
    'Krieger der Schatten': { 3: ['Einfache Illusion'] }
  };
  // Zauber, die ein Merkmal wirken lässt, ohne sie vorzubereiten (Klasse oder Unterklasse, ab Stufe).
  const WIRKZAUBER = {
    druide: { 2: ['Vertrauten finden'] },
    'Pfad des Wilden Herzens': { 3: ['Tiersinn', 'Mit Tieren sprechen'], 10: ['Einswerden mit der Natur'] },
    'Seher': { 10: ['Unsichtbares sehen'] },
    'Krieger der Schatten': { 3: ['Dunkelheit'] },
    'Feenwanderer': { 11: ['Feenwesen herbeirufen'] },
    'Phantom': { 9: ['Mit Toten sprechen', 'Vorahnung'] },
    'Schattenzauberei': { 6: ['Tier herbeirufen'] },
    'Alchemist': { 9: ['Schwache Genesung'], 15: ['Tashas Brodelnder Kessel'] },
    'Kartograf': { 15: ['Weg finden'] }
  };
  const ANRUFUNGSZAUBER = {
    'Aufsteigender Schritt': 'Schweben', 'Außerweltlicher Sprung': 'Springen', 'Gabe der Tiefen': 'Wasser atmen', 'Grabesflüstern': 'Mit Toten sprechen',
    'Maske der vielen Gesichter': 'Selbstverkleidung', 'Meister der myriaden Formen': 'Gestalt verändern', 'Mit den Schatten verschmelzen': 'Unsichtbarkeit',
    'Neblige Visionen': 'Lautloses Trugbild', 'Pakt der Kette': 'Vertrauten finden', 'Schattenrüstung': 'Magierrüstung',
    'Unholdische Vitalität': 'Falsches Leben', 'Visionen von fernen Gefilden': 'Arkanes Auge'
  };
  const UNTERKLASSENZAUBER = {
    'Domäne des Lebens': { 3: list('Beistand, Schwache Genesung, Segnen, Wunden heilen'), 5: list('Massen-Heilendes Wort, Wiederbeleben'), 7: list('Aura des Lebens, Todesschutz'), 9: list('Massen-Wunden heilen, Vollständige Genesung') },
    'Schwur der Hingabe': { 3: list('Schild des Glaubens, Schutz vor Gut und Böse'), 5: list('Beistand, Zone der Wahrheit'), 9: list('Leuchtfeuer der Hoffnung, Magie bannen'), 13: list('Bewegungsfreiheit, Hüter des Glaubens'), 17: list('Flammenschlag, Heiliges Gespräch') },
    'Unhold-Schutzherr': { 3: list('Befehl, Brennende Hände, Einflüsterung, Sengender Strahl'), 5: list('Feuerball, Stinkende Wolke'), 7: list('Feuerschild, Feuerwand'), 9: list('Geas, Insektenplage') },
    'Drakonische Zauberei': { 3: list('Befehl, Chromatische Kugel, Drachenodem, Gestalt verändern'), 5: list('Flug, Furcht'), 7: list('Arkanes Auge, Monster bezaubern'), 9: list('Drachen herbeirufen, Sagenkunde') }
  };
  const LAENDER = {
    'Gemäßigt': { 3: list('Nebelschritt, Schlaf, Schockgriff'), 5: ['Blitz'], 7: ['Bewegungsfreiheit'], 9: ['Baumwandeln'] },
    'Polar': { 3: list('Kältestrahl, Nebelwolke, Person festhalten'), 5: ['Schneesturm'], 7: ['Eissturm'], 9: ['Kältekegel'] },
    'Trocken': { 3: list('Brennende Hände, Feuerpfeil, Verschwimmen'), 5: ['Feuerball'], 7: ['Dürre'], 9: ['Steinwand'] },
    'Tropisch': { 3: list('Spinnennetz, Säurespritzer, Strahl der Übelkeit'), 5: ['Stinkende Wolke'], 7: ['Verwandlung'], 9: ['Insektenplage'] }
  };

  // ab = Mindeststufe, braucht = vorausgesetzte Anrufung, mehrfach = wiederholbar
  const inv = (name, ab, text, extra) => Object.assign({ name, ab, text }, extra);
  const ANRUFUNGEN = [
    inv('Aufsteigender Schritt', 5, 'Schweben auf dich selbst ohne Zauberplatz.'),
    inv('Außerweltlicher Sprung', 2, 'Springen auf dich selbst ohne Zauberplatz.'),
    inv('Dürstende Klinge', 5, 'Zusätzlicher Angriff mit der Paktwaffe.', { braucht: 'Pakt der Klinge' }),
    inv('Gabe der Beschützer', 9, 'Kreaturen, die ihren Namen ins Buch der Schatten schreiben, fallen einmal auf 1 TP statt 0.', { braucht: 'Pakt des Buches' }),
    inv('Gabe der Tiefen', 5, 'Unter Wasser atmen, Schwimmbewegungsrate; Wasser atmen 1×/lange Rast ohne Zauberplatz.'),
    inv('Gabe des Kettenmeisters', 5, 'Dein Vertrauter wird deutlich stärker (Flug/Schwimmen, Angriff als Bonusaktion).', { braucht: 'Pakt der Kette' }),
    inv('Gedankenblick', 5, 'Sinne einer bereitwilligen Kreatur nutzen und von ihrer Position aus zaubern.'),
    inv('Grabesflüstern', 7, 'Mit Toten sprechen ohne Zauberplatz.'),
    inv('Hexensicht', 15, 'Wahrer Blick, 9 m.'),
    inv('Lebenstrinker', 9, '1×/Zug +1W6 Schaden mit der Paktwaffe und Heilung über einen Trefferpunktewürfel.', { braucht: 'Pakt der Klinge' }),
    inv('Lektionen der Ältesten', 2, 'Du erhältst ein Herkunftstalent deiner Wahl.', { mehrfach: true, talent: true }),
    inv('Maske der vielen Gesichter', 2, 'Selbstverkleidung ohne Zauberplatz.'),
    inv('Meister der myriaden Formen', 5, 'Gestalt verändern ohne Zauberplatz.'),
    inv('Mit den Schatten verschmelzen', 5, 'Unsichtbarkeit auf dich selbst in dämmrigem Licht oder Dunkelheit ohne Zauberplatz.'),
    inv('Neblige Visionen', 2, 'Lautloses Trugbild ohne Zauberplatz.'),
    inv('Pakt der Kette', 1, 'Vertrauten finden als magische Aktion ohne Zauberplatz, mit besonderen Gestalten.'),
    inv('Pakt der Klinge', 1, 'Paktwaffe beschwören; Angriffe und Schaden mit Charisma.'),
    inv('Pakt des Buches', 1, 'Buch der Schatten: 3 Zaubertricks und 2 Rituale des 1. Grades aus beliebigen Listen.', { buch: true }),
    inv('Qualvoller Strahl', 2, 'Charismamodifikator auf den Schaden eines Hexenmeisterzaubertricks.', { mehrfach: true }),
    inv('Schattenrüstung', 1, 'Magierrüstung auf dich selbst ohne Zauberplatz.'),
    inv('Schauerliches Niederstrecken', 5, 'Paktplatz verbrauchen: zusätzlicher Energieschaden mit der Paktwaffe, ggf. umstoßen.', { braucht: 'Pakt der Klinge' }),
    inv('Schauerlicher Verstand', 1, 'Vorteil bei Konzentrationswürfen.'),
    inv('Teufelssicht', 2, 'Normale Sicht in Dunkelheit (auch magischer), 36 m.'),
    inv('Unheimlicher Speer', 2, 'Größere Reichweite für einen Schadenszaubertrick.', { mehrfach: true }),
    inv('Unholdische Vitalität', 2, 'Falsches Leben ohne Zauberplatz mit Höchstwert.'),
    inv('Verschlingende Klinge', 12, 'Zwei zusätzliche Angriffe mit der Paktwaffe.', { braucht: 'Dürstende Klinge' }),
    inv('Visionen von fernen Gefilden', 9, 'Arkanes Auge ohne Zauberplatz.'),
    inv('Zurückdrängender Strahl', 2, 'Treffer mit einem Angriffszaubertrick stößt 3 m weg.', { mehrfach: true })
  ];

  const meta = (name, kosten, text) => ({ name, kosten, text });
  const METAMAGIE = [
    meta('Bedachter Zauber', 1, 'Ausgewählte Kreaturen bestehen ihren Rettungswurf automatisch.'),
    meta('Beschleunigter Zauber', 2, 'Zeitaufwand Aktion → Bonusaktion.'),
    meta('Gespiegelter Zauber', 1, 'Effektiver Grad +1, um eine weitere Kreatur als Ziel zu wählen.'),
    meta('Konzentrierter Zauber', 2, 'Ein Ziel ist beim Rettungswurf im Nachteil.'),
    meta('Mächtiger Zauber', 1, 'Schadenswürfel bis zur Höhe des CHA-Mod neu würfeln.'),
    meta('Subtiler Zauber', 1, 'Ohne Verbal-, Gesten- und kostenlose Materialkomponenten wirken.'),
    meta('Verlängerter Zauber', 1, 'Wirkungsdauer verdoppeln, Vorteil auf Konzentration.'),
    meta('Verwandelter Zauber', 1, 'Schadensart wechseln (Blitz, Feuer, Gift, Kälte, Säure, Schall).'),
    meta('Weitreichender Zauber', 1, 'Reichweite verdoppeln bzw. Berührung → 9 m.'),
    meta('Zielsuchzauber', 1, 'Misslungenen Zauberangriff neu würfeln.')
  ];

  const trait = (name, text, ab) => ({ name, text, ab: ab || 1 });
  const opt = (name, text, extra) => Object.assign({ name, text }, extra);
  const SPEZIES = [
    {
      id: 'drachenbluetiger', name: 'Drachenblütiger', groessen: ['Mittelgroß'], tempo: 9, dunkelsicht: 18,
      wahlName: 'Drakonische Ahnen',
      optionen: [['Blau', 'Blitz'], ['Bronze', 'Blitz'], ['Gold', 'Feuer'], ['Grün', 'Gift'], ['Kupfer', 'Säure'], ['Messing', 'Feuer'], ['Rot', 'Feuer'], ['Schwarz', 'Säure'], ['Silber', 'Kälte'], ['Weiß', 'Kälte']].map(([n, art]) => opt(n, 'Schadensart: ' + art, { resistenz: art })),
      merkmale: [
        trait('Odemwaffe', 'Ersetze einen Angriff durch einen Kegel (4,5 m) oder eine Linie (9 m × 1,5 m). GES-Rettungswurf (SG 8 + KON-Mod + Übungsbonus), 1W10 Schaden (2W10 ab 5., 3W10 ab 11., 4W10 ab 17. Stufe), halb bei Erfolg. Anwendungen: Übungsbonus pro lange Rast.'),
        trait('Schadensresistenz', 'Resistenz gegen die Schadensart deiner Ahnen.'),
        trait('Drakonischer Flug', 'Bonusaktion: 10 Minuten Flügel, Flugrate = Bewegungsrate. 1×/lange Rast.', 5)
      ]
    },
    {
      id: 'elf', name: 'Elf', groessen: ['Mittelgroß'], tempo: 9, dunkelsicht: 18,
      wahlName: 'Elfische Abstammung', zauberAttr: true, skillWahl: ['Motiv erkennen', 'Überlebenskunst', 'Wahrnehmung'],
      optionen: [
        opt('Drow', 'Dunkelsicht 36 m, Tanzende Lichter.', { dunkelsicht: 36, zauber: { 1: ['Tanzende Lichter'], 3: ['Feenfeuer'], 5: ['Dunkelheit'] } }),
        opt('Hochelf', 'Taschenspielerei (nach langer Rast gegen einen Magierzaubertrick tauschbar).', { zauber: { 1: ['Taschenspielerei'], 3: ['Magie entdecken'], 5: ['Nebelschritt'] } }),
        opt('Waldelf', 'Bewegungsrate 10,5 m, Druidenkunst.', { tempo: 10.5, zauber: { 1: ['Druidenkunst'], 3: ['Lange Schritte'], 5: ['Spurloses Gehen'] } })
      ],
      merkmale: [
        trait('Feenblut', 'Vorteil bei Rettungswürfen gegen den Zustand Bezaubert.'),
        trait('Scharfe Sinne', 'Übung in Motiv erkennen, Überlebenskunst oder Wahrnehmung.'),
        trait('Trance', 'Kein Schlaf nötig; lange Rast in 4 Stunden.')
      ]
    },
    {
      id: 'gnom', name: 'Gnom', groessen: ['Klein'], tempo: 9, dunkelsicht: 18,
      wahlName: 'Gnomische Abstammung', zauberAttr: true,
      optionen: [
        opt('Felsengnom', 'Ausbessern und Taschenspielerei; baue bis zu drei kleine Uhrwerkgeräte.', { zauber: { 1: ['Ausbessern', 'Taschenspielerei'] } }),
        opt('Waldgnom', 'Einfache Illusion; Mit Tieren sprechen stets vorbereitet (Übungsbonus-mal ohne Zauberplatz pro lange Rast).', { zauber: { 1: ['Einfache Illusion', 'Mit Tieren sprechen'] } })
      ],
      merkmale: [trait('Gnomische Gerissenheit', 'Vorteil bei INT-, WEI- und CHA-Rettungswürfen.')]
    },
    {
      id: 'goliath', name: 'Goliath', groessen: ['Mittelgroß'], tempo: 10.5,
      wahlName: 'Riesische Abstammung',
      optionen: [
        opt('Eiseskälte (Frostriese)', 'Bei Treffer +1W6 Kälteschaden und Bewegungsrate −3 m.'),
        opt('Felsenfestigkeit (Steinriese)', 'Reaktion: Schaden um 1W12 + KON-Mod verringern.'),
        opt('Feuersbrunst (Feuerriese)', 'Bei Treffer +1W10 Feuerschaden.'),
        opt('Hügelsturz (Hügelriese)', 'Treffer stößt höchstens große Kreatur um.'),
        opt('Sturmdonner (Sturmriese)', 'Reaktion bei Schaden aus 18 m: 1W8 Schallschaden.'),
        opt('Wolkensprung (Wolkenriese)', 'Bonusaktion: 9 m teleportieren.')
      ],
      merkmale: [
        trait('Riesische Abstammung', 'Anwendungen: Übungsbonus pro lange Rast.'),
        trait('Kräftiger Körperbau', 'Vorteil beim Beenden von Gepackt; Traglast eine Größenkategorie höher.'),
        trait('Große Gestalt', 'Bonusaktion: 10 Minuten Größe Groß, Vorteil bei STÄ-Würfen, +3 m Bewegung. 1×/lange Rast.', 5)
      ]
    },
    {
      id: 'halbling', name: 'Halbling', groessen: ['Klein'], tempo: 9,
      merkmale: [
        trait('Angeborene Verstohlenheit', 'Verstecken auch hinter Kreaturen, die eine Kategorie größer sind.'),
        trait('Halblingsgewandtheit', 'Durch den Bereich größerer Kreaturen bewegen.'),
        trait('Halblingsglück', 'Eine 1 bei W20-Prüfungen neu würfeln.'),
        trait('Tapferkeit', 'Vorteil bei Rettungswürfen gegen Verängstigt.')
      ]
    },
    {
      id: 'mensch', name: 'Mensch', groessen: ['Mittelgroß', 'Klein'], tempo: 9, skillWahl: Object.keys(FERTIGKEITEN), talentWahl: true,
      merkmale: [
        trait('Einfallsreich', 'Heldische Inspiration nach jeder langen Rast.'),
        trait('Geschickt', 'Übung in einer Fertigkeit deiner Wahl.'),
        trait('Vielseitig', 'Ein Herkunftstalent deiner Wahl.')
      ]
    },
    {
      id: 'ork', name: 'Ork', groessen: ['Mittelgroß'], tempo: 9, dunkelsicht: 36,
      merkmale: [
        trait('Adrenalinrausch', 'Spurt als Bonusaktion, temporäre TP = Übungsbonus. Anwendungen: Übungsbonus pro kurze/lange Rast.'),
        trait('Durchhaltevermögen', 'Statt auf 0 TP auf 1 TP fallen, 1×/lange Rast.')
      ]
    },
    {
      id: 'tiefling', name: 'Tiefling', groessen: ['Mittelgroß', 'Klein'], tempo: 9, dunkelsicht: 18,
      wahlName: 'Unholdisches Erbe', zauberAttr: true, zauber: { 1: ['Thaumaturgie'] },
      optionen: [
        opt('Abyssisch', 'Giftresistenz, Gift versprühen.', { resistenz: 'Gift', zauber: { 1: ['Gift versprühen'], 3: ['Strahl der Übelkeit'], 5: ['Person festhalten'] } }),
        opt('Chthonisch', 'Nekrotische Resistenz, Kalte Hand.', { resistenz: 'Nekrotisch', zauber: { 1: ['Kalte Hand'], 3: ['Falsches Leben'], 5: ['Schwächestrahl'] } }),
        opt('Infernalisch', 'Feuerresistenz, Feuerpfeil.', { resistenz: 'Feuer', zauber: { 1: ['Feuerpfeil'], 3: ['Höllischer Tadel'], 5: ['Dunkelheit'] } })
      ],
      merkmale: [trait('Außerweltliche Präsenz', 'Du kennst den Zaubertrick Thaumaturgie.')]
    },
    {
      id: 'zwerg', name: 'Zwerg', groessen: ['Mittelgroß'], tempo: 9, dunkelsicht: 36, tpProStufe: 1,
      merkmale: [
        trait('Zwergische Unverwüstlichkeit', 'Giftresistenz, Vorteil gegen Vergiftet.'),
        trait('Zwergische Zähigkeit', '+1 TP pro Stufe.'),
        trait('Steingespür', 'Bonusaktion: auf Stein 10 Minuten Erschütterungssinn 18 m. Anwendungen: Übungsbonus pro lange Rast.')
      ]
    }
  ];

  // talentListe: feste Zauberliste für „Eingeweihter der Magie“
  const HINTERGRUENDE = [
    { id: 'akolyth', name: 'Akolyth', attribute: ['int', 'wis', 'cha'], talent: 'Eingeweihter der Magie', talentListe: 'kleriker', skills: ['Motiv erkennen', 'Religion'], werkzeug: 'Kalligrafiewerkzeug', paket: [['Kalligrafiewerkzeug', 1], ['Buch', 1, 'Gebete'], ['Heiliges Symbol', 1], ['Pergament', 10], ['Robe', 1]], gm: 8 },
    { id: 'krimineller', name: 'Krimineller', attribute: ['dex', 'con', 'int'], talent: 'Wachsam', skills: ['Fingerfertigkeit', 'Heimlichkeit'], werkzeug: 'Diebeswerkzeug', paket: [['Dolch', 2], ['Diebeswerkzeug', 1], ['Brechstange', 1], ['Beutel', 2], ['Kleidung, Reise', 1]], gm: 16 },
    { id: 'soldat', name: 'Soldat', attribute: ['str', 'dex', 'con'], talent: 'Wilder Angreifer', skills: ['Athletik', 'Einschüchtern'], werkzeugGruppe: 'spielset', paket: [['Speer', 1], ['Kurzbogen', 1], ['Pfeile', 1], ['$hgwerkzeug', 1], ['Heilerausrüstung', 1], ['Köcher', 1], ['Kleidung, Reise', 1]], gm: 14 },
    { id: 'weiser', name: 'Weiser', attribute: ['con', 'int', 'wis'], talent: 'Eingeweihter der Magie', talentListe: 'magier', skills: ['Arkane Kunde', 'Geschichte'], werkzeug: 'Kalligrafiewerkzeug', paket: [['Kampfstab', 1], ['Kalligrafiewerkzeug', 1], ['Buch', 1, 'Geschichte'], ['Pergament', 8], ['Robe', 1]], gm: 8 }
  ];

  // Weitere Kaufoptionen aus Kapitel „Ausrüstung“; Preise in Kupfermünzen.
  const ware = (typ, name, gm, info = '') => ZUSATZGEGENSTAENDE.push({ name, typ, preis: Math.round(gm * 100), info });
  ware('Abenteurerausrüstung', 'Zauberschriftrolle (1. Grad)', 50, 'Enthält einen Zauber des 1. Grades (Rettungswurf-SG 13, Angriffsbonus +5). Den Zaubernamen mit dem SL festlegen.');
  [['Gepolsterte Rüstung', 5], ['Lederrüstung', 10], ['Beschlagene Lederrüstung', 45], ['Fellrüstung', 10], ['Kettenhemd', 50], ['Schuppenpanzer', 50], ['Brustplatte', 400], ['Plattenpanzer', 750], ['Ringpanzer', 30], ['Kettenpanzer', 75], ['Schienenpanzer', 200], ['Ritterrüstung', 1500]]
    .forEach(([n, gm]) => ware('Rossharnisch', 'Rossharnisch: ' + n, gm * 4, 'Rüstung für ein Reittier: vierfacher Preis und doppeltes Gewicht der normalen Rüstung.'));
  [['jämmerlich', 0], ['ärmlich', 0.1], ['schlecht', 0.2], ['einfach', 1], ['komfortabel', 2], ['wohlhabend', 4], ['edel', 10]]
    .forEach(([n, gm]) => ware('Lebensstil', `Lebensstil, ${n} (pro Tag)`, gm, 'Unterkunft, Essen und alltäglicher Bedarf für einen Tag. Die Anzahl gibt die Tage an.'));
  ware('Reisen & Mietlinge', 'Kutschfahrt in der Stadt (pro 1,6 km)', 0.01);
  ware('Reisen & Mietlinge', 'Kutschfahrt zwischen Städten (pro 1,6 km)', 0.03);
  ware('Reisen & Mietlinge', 'Schiffspassage (pro 1,6 km)', 0.1);
  ware('Reisen & Mietlinge', 'Fachkundiger Mietling (pro Tag)', 2);
  ware('Reisen & Mietlinge', 'Mietling ohne Fachkunde (pro Tag)', 0.2);
  ware('Reisen & Mietlinge', 'Bote (pro 1,6 km)', 0.02);
  [['Zaubertrick', 30], ['1. Grad', 50], ['2. Grad', 200], ['3. Grad', 300], ['4.–5. Grad', 2000], ['6.–8. Grad', 20000], ['9. Grad', 100000]]
    .forEach(([n, gm]) => ware('Zauberwirken', `Zauberdienst: ${n}`, gm, 'Jemand wirkt den Zauber für dich; teure Materialkomponenten kommen hinzu.'));

  window.CORE = {
    ATTR, FERTIGKEITEN, WERKZEUGE, WERKZEUGGRUPPEN, ZUSATZGEGENSTAENDE, SPRACHEN_STANDARD, SPRACHEN_SELTEN, GESINNUNGEN,
    PLAETZE_VOLL, PLAETZE_HALB, PAKT, KLASSEN, KLASSENZAUBER, MERKMALZAUBER, WIRKZAUBER, ANRUFUNGSZAUBER, UNTERKLASSENZAUBER, LAENDER, ANRUFUNGEN, METAMAGIE, SPEZIES, HINTERGRUENDE
  };
})();
