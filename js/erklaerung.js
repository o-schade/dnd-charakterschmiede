// Erklärungen zu allem, was man auswählen kann. erklaere(art, name) liefert { titel, html } oder null.
(function () {
  const C = window.CORE, R = window.R, DB = R.DB;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const md = s => esc(String(s || '').trim()).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').split(/\n{2,}/).map(p => p.split('\n').every(z => /^\|.*\|$/.test(z)) ? `<table class="rtab">${p.split('\n').map(z => `<tr>${z.split('|').slice(1, -1).map(x => `<td>${x.trim()}</td>`).join('')}</tr>`).join('')}</table>` : `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');

  const FERTIGKEITEN = {
    'Akrobatik': 'Auf den Beinen bleiben, balancieren, Stunts und Überschläge.',
    'Arkane Kunde': 'Wissen über Zauber, magische Gegenstände und die Ebenen.',
    'Athletik': 'Klettern, springen, schwimmen, ringen.',
    'Auftreten': 'Mit Musik, Tanz, Schauspiel oder Erzählen unterhalten.',
    'Einschüchtern': 'Durch Drohungen oder Auftreten Furcht erzeugen.',
    'Fingerfertigkeit': 'Taschendiebstahl, Gegenstände verstecken, Handgriffe unbemerkt ausführen.',
    'Geschichte': 'Wissen über Ereignisse, Personen, Reiche und Kulturen.',
    'Heilkunde': 'Sterbende stabilisieren und Krankheiten erkennen.',
    'Heimlichkeit': 'Sich verstecken und lautlos bewegen.',
    'Mit Tieren umgehen': 'Tiere beruhigen, lenken und ihr Verhalten deuten.',
    'Motiv erkennen': 'Absichten, Stimmungen und Lügen durchschauen.',
    'Nachforschungen': 'Hinweise finden und Schlüsse ziehen.',
    'Naturkunde': 'Wissen über Gelände, Pflanzen, Tiere und Wetter.',
    'Religion': 'Wissen über Götter, Riten und heilige Symbole.',
    'Täuschen': 'Überzeugend lügen oder die Wahrheit verschleiern.',
    'Überlebenskunst': 'Spuren lesen, jagen, Wege finden, Gefahren der Wildnis meiden.',
    'Überzeugen': 'Mit Argumenten, Takt und Freundlichkeit für sich gewinnen.',
    'Wahrnehmung': 'Mit den Sinnen etwas bemerken, das leicht entgeht.'
  };
  const ATTRIBUTE = {
    str: 'Körperkraft: Nahkampfangriffe, Heben, Tragen, Athletik.',
    dex: 'Gewandtheit: Fernkampf- und Finesse-Angriffe, Rüstungsklasse, Initiative.',
    con: 'Gesundheit und Ausdauer: Trefferpunkte und Konzentration.',
    int: 'Verstand und Gedächtnis: Wissensfertigkeiten; Zauberattribut des Magiers.',
    wis: 'Aufmerksamkeit und Intuition: Wahrnehmung; Zauberattribut von Kleriker, Druide, Waldläufer.',
    cha: 'Ausstrahlung und Willensstärke: Umgang mit anderen; Zauberattribut von Barde, Hexenmeister, Paladin, Zauberer.'
  };
  const MEISTERSCHAFT = {
    'Auslaugen': 'Triffst du eine Kreatur, hat sie beim nächsten Angriffswurf vor Beginn deines nächsten Zugs Nachteil.',
    'Einkerben': 'Den zusätzlichen Angriff durch „Leicht“ führst du als Teil der Angriffsaktion statt als Bonusaktion aus (1× pro Zug).',
    'Plagen': 'Nach Treffer mit Schaden bist du beim nächsten Angriffswurf gegen diese Kreatur im Vorteil (bis Ende deines nächsten Zugs).',
    'Spalten': 'Triffst du im Nahkampf, kannst du eine zweite Kreatur daneben angreifen; Schaden ohne Attributsmodifikator (1× pro Zug).',
    'Stoßen': 'Du stößt eine höchstens große Kreatur bei einem Treffer bis zu 3 m von dir weg.',
    'Streifen': 'Verfehlst du, erleidet das Ziel trotzdem Schaden in Höhe deines Attributsmodifikators.',
    'Umstoßen': 'Bei einem Treffer: KON-Rettungswurf (SG 8 + Attributsmodifikator + Übungsbonus), sonst liegt das Ziel.',
    'Verlangsamen': 'Nach Treffer mit Schaden sinkt die Bewegungsrate des Ziels bis zu deinem nächsten Zug um 3 m.'
  };
  const EIGENSCHAFTEN = {
    'Finesse': 'Stärke oder Geschicklichkeit für Angriff und Schaden.',
    'Geschosse': 'Fernkampfangriffe nur mit passender Munition.',
    'Laden': 'Pro Aktion, Bonusaktion oder Reaktion nur ein Geschoss.',
    'Leicht': 'Nach einem Angriff damit erlaubt eine Bonusaktion einen Angriff mit einer anderen leichten Waffe (Schaden ohne positiven Attributsmodifikator).',
    'Reichweite': 'Normale / maximale Reichweite in Metern; jenseits der normalen mit Nachteil.',
    'Schwer': 'Nachteil, wenn bei Nahkampfwaffen Stärke bzw. bei Fernkampfwaffen Geschicklichkeit unter 13 liegt.',
    'Vielseitig': 'Ein- oder zweihändig; der Wert in Klammern gilt zweihändig.',
    'Weitreichend': '1,5 m zusätzliche Reichweite im Nahkampf.',
    'Wurfwaffe': 'Kann geworfen werden.',
    'Zweihändig': 'Braucht beim Angreifen beide Hände.'
  };
  const FOKUS = {
    'Arkaner Fokus': ['Kristall', 'Kugel', 'Rute', 'Stab (auch Kampfstab)', 'Zauberstab'],
    'Druidischer Fokus': ['Mistelzweig', 'Holzstab (auch Kampfstab)', 'Zauberstab aus Eibe'],
    'Heiliges Symbol': ['Amulett (getragen oder gehalten)', 'Emblem (auf Stoff oder Schild)', 'Reliquie (gehalten)']
  };

  // Abschnitte des Spielerhandbuchs (aus dem Inhaltspaket) mit passender Überschrift.
  const buch = (name, kapitel) => DB.nachschlagen
    .filter(x => x.titel === name && x.text && (!kapitel || x.kapitel === kapitel))
    .map(x => md(x.text)).join('');
  const attrName = id => C.ATTR.find(a => a.id === id)?.name || id;

  function gegenstand(name) {
    const g = DB.gegenstandMap.get(name);
    if (!g) return '';
    const eigener = [g.kopf && `<p class="klein">${esc(g.kopf)}</p>`, md(g.info), md(g.text)].filter(Boolean).join('');
    // Instrumente, Spielsets und Fokus-Varianten erklärt das Buch gemeinsam.
    const ober = g.typ === 'Instrument' ? 'Musikinstrument' : g.typ === 'Spielset' && name !== 'Spielset' ? 'Spielset'
      : Object.keys(FOKUS).find(k => FOKUS[k].includes(name));
    let html = eigener + (ober && !g.text ? md(DB.gegenstandMap.get(ober)?.text) : '');
    if (g.waffe) {
      const p = g.waffe.eigenschaften, m = g.waffe.beherrschung;
      html += Object.entries(EIGENSCHAFTEN).filter(([k]) => p.includes(k)).map(([k, v]) => `<p><strong>${k}:</strong> ${v}</p>`).join('');
      if (MEISTERSCHAFT[m]) html += `<p><strong>Meisterschaft ${m}:</strong> ${MEISTERSCHAFT[m]}</p>`;
    }
    if (g.ruestung) html += g.ruestung.kat === 'schild' ? '<p>Ein Schild erhöht die RK um 2, sofern du mit Schilden vertraut bist.</p>'
      : '<p>Ohne Vertrautheit mit dieser Rüstung: Nachteil bei allen W20-Prüfungen mit Stärke oder Geschicklichkeit, und du kannst nicht zaubern.</p>';
    return html;
  }

  function erklaere(art, name) {
    let html = '', titel = name;
    if (art === 'talent') {
      const t = DB.talentMap.get(name);
      if (t) html = (t.kopf ? `<p class="klein">${esc(t.kopf)}</p>` : '') + md(t.text);
    } else if (art === 'gegenstand') html = gegenstand(name);
    else if (art === 'fertigkeit') {
      if (name in FERTIGKEITEN) html = `<p><em>${attrName(C.FERTIGKEITEN[name])}</em> · ${FERTIGKEITEN[name]}</p>`;
      else html = gegenstand(name);
    } else if (art === 'attribut') { titel = attrName(name); html = md(ATTRIBUTE[name]); }
    else if (art === 'klasse') {
      const k = R.klasse(name);
      if (k) {
        titel = k.name;
        html = `<p>Trefferpunktewürfel W${k.tw} · Hauptattribut ${k.haupt.map(attrName).join(k.hauptOder ? ' oder ' : ' und ')} · Rettungswürfe ${k.rettung.map(attrName).join(', ')}</p>` +
          DB.nachschlagen.filter(x => x.kapitel === k.name && (x.titel === k.name || /^Ein .*werden/i.test(x.titel))).map(x => md(x.text)).join('');
      }
    } else if (art === 'unterklasse') html = buch(name);
    else if (art === 'hintergrund') {
      const h = DB.hintergruende.find(x => x.id === name);
      if (h) {
        titel = h.name;
        html = `<p>Attribute: ${(h.attribute || []).map(attrName).join(', ')}<br>Talent: ${esc(h.talent)}<br>Fertigkeiten: ${(h.skills || []).map(esc).join(', ')}${h.werkzeug ? `<br>Werkzeug: ${esc(h.werkzeug)}` : ''}</p>` + buch(h.name, 'Herkunft');
      }
    } else if (art === 'spezies') {
      const s = DB.spezies.find(x => x.id === name || x.name === name);
      if (s) { titel = s.name; html = buch(s.name, 'Herkunft') + (s.merkmale || []).map(m => `<p><strong>${esc(m.name)}:</strong> ${esc(m.text)}</p>`).join(''); }
    } else if (art === 'anrufung') html = md(C.ANRUFUNGEN.find(x => x.name === name)?.text);
    else if (art === 'metamagie') {
      const m = C.METAMAGIE.find(x => x.name === name);
      if (m) html = md(`${m.kosten} Zaubereipunkte: ${m.text}`);
    } else if (art === 'manoever') html = md(DB.unterklassen.flatMap(u => u.auswahl?.optionen || []).find(x => x.name === name)?.text);
    else if (art === 'gesinnung') {
      const zeile = DB.nachschlagen.find(x => x.titel === 'Die neun Gesinnungen')?.text.split('\n').find(z => z.toLowerCase().startsWith(name.toLowerCase()));
      html = md(zeile);
    } else if (art === 'sprache') {
      html = buch(C.SPRACHEN_SELTEN.includes(name) ? 'Seltene Sprachen' : 'Standardsprachen', 'Charaktererstellung');
    } else if (art === 'ordnung') {
      const f = DB.klassen.flatMap(k => k.merkmale || window.SRD.merkmale).find(m => /Ordnung/.test(m.name) && m.text.includes(name));
      html = md(f?.text);
    }
    return html ? { titel, html } : null;
  }

  // Waffenmeisterschaft: Kurzfassung für den Bogen, Wortlaut aus dem Buch (falls geladen) für den Anhang.
  const meisterschaft = name => ({ kurz: MEISTERSCHAFT[name] || '', html: buch(name, 'Ausrüstung') || md(MEISTERSCHAFT[name]) });

  window.Erklaerung = { erklaere, meisterschaft };
})();
