// Zufällige Größe, Aussehen und Persönlichkeit. Die Stichwörter und Beispiele zu Gesinnung und Attributen
// werden aus den geladenen Buchtexten gelesen; Haare, Augen und Merkmale sind eigene Ergänzungen.
(function () {
  const R = window.R, DB = R.DB;
  const eins = l => l[Math.floor(Math.random() * l.length)];
  const text = titel => DB.nachschlagen.find(e => e.kapitel === 'Charaktererstellung' && e.titel === titel)?.text || '';

  // „Chaotisch 1 Prahlerisch“, danach „2 Impulsiv“ usw.
  function gesinnungsWoerter() {
    const out = {};
    let teil = '';
    for (const z of text('Persönlichkeitsmerkmale nach Gesinnung').split('\n')) {
      const m = /^(?:(\p{L}+) )?\d (\p{Lu}\p{L}+)\s*$/u.exec(z);
      if (!m) continue;
      if (m[1]) teil = m[1];
      (out[teil] ||= []).push(m[2]);
    }
    return out;
  }
  // „1 Muskulös 1 Schwach“: links das Wort für hohe, rechts für niedrige Werte.
  function attributWoerter(name) {
    const hoch = [], tief = [];
    for (const z of text(name).split('\n')) {
      const m = /^\d (\p{Lu}\p{L}+) \d (\p{Lu}\p{L}+)\s*$/u.exec(z);
      if (m) { hoch.push(m[1]); tief.push(m[2]); }
    }
    return { hoch, tief };
  }
  // Das Wort zum auffälligsten Attribut der Gruppe (höchste oder niedrigste Abweichung vom Durchschnitt).
  function ausAttributen(att, ids) {
    return ids.map(id => ({ id, mod: R.mod(att[id]) })).sort((a, b) => Math.abs(b.mod) - Math.abs(a.mod) || Math.random() - .5)
      .filter((a, i) => a.mod && i < 2)
      .map(a => eins(attributWoerter(window.CORE.ATTR.find(x => x.id === a.id).name)[a.mod > 0 ? 'hoch' : 'tief']))
      .filter(Boolean).map(w => w.toLowerCase());
  }

  function groesse(c, sp) {
    const klein = (c.spezies.groesse || sp.groessen[0]) === 'Klein';
    const stamm = sp.name.replace(/er$/, '');
    const quelle = DB.nachschlagen.find(e => e.titel.includes(stamm) && e.text.includes('Größe:'))?.text.match(/Größe:[^\n]*/)?.[0] || '';
    const m = new RegExp((klein ? 'klein' : 'mittelgroß') + '\\s*\\((?:ca\\. )?(\\d+)–(\\d+)\\s*cm', 'i').exec(quelle);
    const [von, bis] = m ? [+m[1], +m[2]] : klein ? [80, 120] : [150, 200];
    // Werte aus der Mitte sind häufiger als die Ränder.
    const cm = Math.round(von + (bis - von) * (Math.random() + Math.random()) / 2);
    return (cm / 100).toFixed(2).replace('.', ',') + ' m';
  }

  const HAAR = ['schwarzes', 'dunkelbraunes', 'kastanienbraunes', 'rotes', 'blondes', 'aschblondes', 'graues', 'weißes'];
  const SCHNITT = ['kurzes', 'schulterlanges', 'langes', 'lockiges', 'geflochtenes', 'zerzaustes'];
  const AUGEN = ['braune', 'grüne', 'blaue', 'graue', 'bernsteinfarbene', 'dunkle'];
  const MERKMAL = ['eine Narbe über der Augenbraue', 'Sommersprossen', 'ein Muttermal am Hals', 'eine einst gebrochene Nase', 'eine verblasste Tätowierung am Unterarm',
    'auffallend große Hände', 'ein schiefes Lächeln', 'ein fehlendes Stück am Ohr', 'Brandnarben an den Fingern', 'eine Zahnlücke'];
  const FARBEN = ['kupferfarbene', 'rote', 'grüne', 'blaue', 'schwarze', 'weiße', 'bronzefarbene', 'silberne'];
  function koerper(sp) {
    if (/Drachenblüt/.test(sp.name)) return `${eins(FARBEN)} Schuppen, ${eins(AUGEN)} Augen`;
    if (/Kriegsgeschmiedet/.test(sp.name)) return `Körper aus ${eins(['dunklem Holz', 'mattem Stahl', 'Stein und Eisen', 'poliertem Messing'])}, ${eins(['blau', 'grün', 'bernsteinfarben', 'rot'])} leuchtende Augen`;
    const haar = `${eins(SCHNITT)}, ${eins(HAAR)} Haar, ${eins(AUGEN)} Augen`;
    return /Tiefling/.test(sp.name) ? `${haar}, ${eins(['geschwungene', 'kurze', 'gewundene', 'nach hinten gebogene'])} Hörner` : haar;
  }

  function wuerfle(c) {
    const sp = R.spezies(c), att = R.berechne(c).att;
    const gross = s => s.charAt(0).toUpperCase() + s.slice(1);
    const leib = ausAttributen(att, ['str', 'dex', 'con']);
    const aussehen = `${gross(koerper(sp))} und ${eins(MERKMAL)}.${leib.length ? ` Wirkt ${leib.join(' und ')}.` : ''}`;

    const woerter = gesinnungsWoerter();
    const teile = c.gesinnung === 'Neutral' ? ['Neutral', 'Neutral'] : c.gesinnung.split(' ').map(gross);
    const wesen = [];
    teile.forEach(t => { const w = eins((woerter[t] || []).filter(x => !wesen.includes(x.toLowerCase()))); if (w) wesen.push(w.toLowerCase()); });
    wesen.push(...ausAttributen(att, ['int', 'wis', 'cha']).filter(w => !wesen.includes(w)));
    // Der erste Satz aus „Die neun Gesinnungen“ zur gewählten Gesinnung.
    const zeile = text('Die neun Gesinnungen').split('\n').find(z => z.startsWith(c.gesinnung + ' ('));
    const haltung = zeile?.replace(/^[^:]+:\s*/, '').split(/(?<=\.)\s/)[0];
    const geschichte = [wesen.length && `Persönlichkeit: ${wesen.join(', ')}.`, haltung].filter(Boolean).join('\n');

    return { groesseText: groesse(c, sp), aussehen, geschichte };
  }

  window.Beschreibung = { wuerfle };
})();
