// Zufallsbegegnungen für den Spielleiter: EP-Budget nach dem Spielleiterhandbuch 2024, gefüllt mit typischen Gegnerbanden.
(function () {
  // EP je Charakter und Stufe: [leicht, mittel, schwer] (im Buch: niedrige, mittlere, hohe Schwierigkeit).
  const BUDGET = [[50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100], [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100],
    [1900, 2900, 4100], [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800], [3800, 6100, 9800], [4500, 7200, 11700], [5000, 8700, 14200], [5500, 10700, 17200], [6400, 13200, 22000]];
  const GRADE = ['Leicht', 'Mittel', 'Schwer'];
  const ORTE = ['Stadt', 'Wald', 'Grasland', 'Hügel', 'Gebirge', 'Sumpf', 'Wüste', 'Arktis', 'Küste', 'Gewässer', 'Unterreich', 'Gruft', 'Untere Ebenen'];

  // Bevorzugte Art: [Anzeige, Muster in der Typzeile des Wertekastens].
  const ARTEN = [['Humanoide', /Humanoide/], ['Tiere und Bestien', /Tier(e|es)?(?![a-zäöü])/], ['Monstrositäten', /Monstrosität/], ['Untote', /Untote/], ['Unholde', /Unhold/], ['Drachen', /Drache/], ['Feenwesen und Goblins', /Feenwesen/],
    ['Riesen', /Riese(?![a-zäöü])/], ['Elementare', /Elementar/], ['Aberrationen', /Aberration/], ['Konstrukte', /Konstrukt/], ['Pflanzen und Pilze', /Pflanze/], ['Schleime', /Schlick/], ['Celestische Wesen', /elestisch/]];
  // Nur die Typzeile vor dem Zusatz in Klammern und der Gesinnung zählt.
  const hatArt = (m, arten) => {
    const typ = (m.typ || '').replace(/\(.*?\)/g, '').replace(/,[^,]*$/, '');
    return ARTEN.some(([name, muster]) => arten.includes(name) && muster.test(typ));
  };

  // Bande: Name, Orte, Mitglieder als [Monster, mindestens, höchstens]. „a|b“: zweite Schreibweise, falls die erste fehlt.
  const B = (name, orte, ...teile) => ({ name, orte: orte.split(','), teile });
  const GOBLIN = 'Goblin-Krieger|Goblinkrieger', GNOLL = 'Gnoll-Krieger|Gnollkrieger';
  const BANDEN = [
    // Stadt und Straße
    B('Rattenplage', 'Stadt,Unterreich,Gruft', ['Riesenratte', 2, 10], ['Rattenschwarm', 0, 3], ['Werratte', 0, 2]),
    B('Straßenräuber', 'Stadt,Wald,Grasland,Hügel', ['Bandit', 2, 10], ['Zäher', 0, 3], ['Banditenhauptmann', 0, 1], ['Dogge', 0, 2]),
    B('Diebesgilde', 'Stadt', ['Zäher', 1, 6], ['Spion', 0, 3], ['Zäher-Boss', 0, 1], ['Banditenschwindler', 0, 1], ['Banditen-Verbrecherfürst', 0, 1]),
    B('Kult im Verborgenen', 'Stadt,Gruft,Unterreich', ['Kultist', 2, 8], ['Kultistenfanatiker', 0, 3], ['Kultistenhierophant', 0, 1]),
    B('Korrupte Wachen', 'Stadt', ['Wache', 2, 8], ['Wachanführer', 0, 1], ['Spion', 0, 2], ['Assassine', 0, 2]),
    B('Auftragsmörder', 'Stadt', ['Assassine', 1, 4], ['Meisterspion', 0, 1], ['Zäher-Boss', 0, 2]),
    B('Werratten im Untergrund', 'Stadt,Unterreich', ['Werratte', 1, 6], ['Riesenratte', 2, 8], ['Rattenschwarm', 0, 2]),
    B('Nächtliche Jäger', 'Stadt,Gruft', ['Vampir-Vertrauter', 0, 4], ['Vampirbrut', 1, 4], ['Fledermausschwarm', 0, 3], ['Vampir', 0, 1]),
    B('Belebtes Inventar', 'Stadt,Gruft', ['Belebtes fliegendes Schwert', 1, 6], ['Belebte Rüstung', 0, 4], ['Belebter Teppich des Erstickens', 0, 2], ['Belebter Besen', 0, 4]),
    B('Söldnertrupp', 'Stadt,Grasland,Hügel', ['Kriegerinfanterist', 2, 8], ['Kriegerveteran', 0, 4], ['Ritter', 0, 2], ['Kriegerbefehlshaber', 0, 1]),
    B('Arkaner Zirkel', 'Stadt', ['Magierlehrling', 1, 4], ['Magier', 0, 2], ['Erzmagier', 0, 1], ['Belebte Rüstung', 0, 4]),
    // Wald, Grasland, Hügel
    B('Wolfsrudel', 'Wald,Grasland,Hügel,Gebirge,Arktis', ['Wolf', 2, 8], ['Schreckenswolf', 0, 2]),
    B('Goblinbande', 'Wald,Hügel,Grasland,Unterreich', [GOBLIN, 2, 8], ['Goblin-Scherge', 0, 6], ['Goblin-Boss', 0, 1], ['Goblin-Hexer', 0, 1], ['Wolf', 0, 4]),
    B('Eulenbären', 'Wald', ['Eulenbär', 1, 3], ['Urtümlicher Eulenbär', 0, 1]),
    B('Grottenschrate', 'Wald,Unterreich,Hügel', ['Grottenschratkrieger', 1, 5], ['Grottenschratpirscher', 0, 2], ['Goblin-Scherge', 0, 6]),
    B('Riesenspinnen', 'Wald,Unterreich,Gruft', ['Riesenspinne', 1, 5], ['Riesenwolfsspinne', 0, 6], ['Insektenschwarm', 0, 2]),
    B('Atterkopps Netz', 'Wald', ['Atterkopp', 1, 3], ['Riesenspinne', 1, 4]),
    B('Feenspuk', 'Wald', ['Feengeist', 0, 6], ['Pixie', 0, 4], ['Satyr', 0, 3], ['Dryade', 0, 2], ['Irrlicht', 0, 2]),
    B('Zorniger Wald', 'Wald', ['Nadelplage', 0, 6], ['Rankenplage', 0, 4], ['Erwachter Baum', 0, 3], ['Baumhirte', 0, 2], ['Baumplage', 0, 1]),
    B('Wildtiere', 'Wald,Hügel', ['Eber', 0, 5], ['Rieseneber', 0, 2], ['Schwarzbär', 0, 3], ['Braunbär', 0, 2]),
    B('Hobgoblin-Trupp', 'Grasland,Hügel,Wald', ['Hobgoblin-Krieger', 2, 8], ['Hobgoblin-Hauptmann', 0, 2], ['Hobgoblin-Kriegsherr', 0, 1], ['Worg', 0, 4]),
    B('Gnollmeute', 'Grasland,Wüste,Hügel', [GNOLL, 2, 8], ['Hyäne', 0, 4], ['Riesenhyäne', 0, 3], ['Gnoll-Rudelfürst', 0, 2], ['Gnoll-Reißzahn von Yeenoghu', 0, 1]),
    B('Worgreiter', 'Grasland,Hügel', ['Worg', 1, 5], [GOBLIN, 1, 5], ['Goblin-Boss', 0, 1]),
    B('Zentauren', 'Grasland,Wald', ['Zentaurensoldat', 1, 6], ['Zentaurenaufseher', 0, 1]),
    B('Löwenrudel', 'Grasland', ['Löwe', 2, 6]),
    B('Ankheg-Nest', 'Grasland,Wald', ['Ankheg', 1, 5]),
    B('Oger und Gefolge', 'Hügel,Gebirge,Grasland,Sumpf', ['Oger', 1, 4], [GOBLIN, 0, 6], ['Ettin', 0, 1], ['Troll', 0, 2]),
    B('Hügelriesen', 'Hügel', ['Hügelriese', 1, 3], ['Oger', 0, 4], ['Schreckenswolf', 0, 4]),
    // Gebirge, Arktis, Wüste
    B('Koboldnest', 'Gebirge,Hügel,Unterreich', ['Koboldkrieger', 3, 10], ['Geflügelter Kobold', 0, 5], ['Roter Drachennestling', 0, 1]),
    B('Harpyien', 'Gebirge,Küste', ['Harpyie', 2, 6]),
    B('Greifen und Adler', 'Gebirge,Hügel', ['Riesenadler', 0, 4], ['Greif', 0, 4], ['Peryton', 0, 4]),
    B('Riesen aus Stein', 'Gebirge', ['Steinriese', 1, 3], ['Galeb Duhr', 0, 2], ['Erdelementar', 0, 2]),
    B('Wolkenpalast', 'Gebirge', ['Wolkenriese', 1, 3], ['Riesenadler', 0, 4], ['Sturmriese', 0, 1]),
    B('Wyvern-Horst', 'Gebirge,Hügel', ['Wyvern', 1, 4]),
    B('Yetis', 'Arktis,Gebirge', ['Yeti', 1, 4], ['Abscheulicher Yeti', 0, 1]),
    B('Winterjagd', 'Arktis', ['Winterwolf', 1, 5], ['Frostriese', 0, 2], ['Eis-Mephit', 0, 5]),
    B('Eisbären', 'Arktis', ['Eisbär', 1, 4], ['Säbelzahntiger', 0, 2], ['Mammut', 0, 2]),
    B('Skorpione und Schakale', 'Wüste', ['Schakal', 0, 8], ['Skorpion', 0, 6], ['Riesenskorpion', 0, 3]),
    B('Wüstengeister', 'Wüste', ['Staub-Mephit', 0, 6], ['Lamia', 0, 2], ['Mumie', 0, 4], ['Mumienfürst', 0, 1], ['Ifrit', 0, 1]),
    B('Sandjäger', 'Wüste,Grasland', ['Landhai', 1, 2], ['Junger Landhai', 0, 3], ['Riesengeier', 0, 4]),
    // Sumpf, Küste, Gewässer
    B('Echsen im Schlamm', 'Sumpf', ['Krokodil', 0, 5], ['Riesenkrokodil', 0, 2], ['Riesenkröte', 0, 4], ['Riesenfrosch', 0, 6]),
    B('Vettelhain', 'Sumpf,Wald', ['Grüne Vettel', 1, 3], ['Schlamm-Mephit', 0, 6], ['Irrlicht', 0, 3], ['Oger', 0, 2]),
    B('Bullywugs', 'Sumpf', ['Bullywug-Krieger', 3, 8], ['Bullywug-Sumpfweiser', 0, 1], ['Riesenfrosch', 0, 4]),
    B('Hydra-Sumpf', 'Sumpf', ['Hydra', 1, 2], ['Giftschlangenschwarm', 0, 3], ['Riesengiftschlange', 0, 4]),
    B('Piraten', 'Küste,Gewässer,Stadt', ['Pirat', 2, 8], ['Piratenkapitän', 0, 1], ['Piratenadmiral', 0, 1]),
    B('Sahuagin-Überfall', 'Küste,Gewässer', ['Sahuagin-Krieger', 2, 8], ['Sahuagin-Priester', 0, 2], ['Sahuagin-Baron', 0, 1], ['Riffhai', 0, 4], ['Jagdhai', 0, 2]),
    B('Meervolk', 'Küste,Gewässer', ['Meervolk-Scharmützler', 2, 8], ['Meervolk-Wogenzwinger', 0, 2], ['Riesenseepferdchen', 0, 4]),
    B('Seevetteln', 'Küste,Gewässer', ['Seevettel', 1, 3], ['Seeoger', 0, 3], ['Wassergeist', 0, 3]),
    B('Tiefsee', 'Gewässer', ['Riesenhai', 0, 2], ['Schwertwal', 0, 3], ['Riesenoktopus', 0, 4], ['Krake', 0, 1], ['Marid', 0, 2]),
    // Unterreich
    B('Höhlenschrecken', 'Unterreich', ['Grimlock', 0, 8], ['Düstermantel', 0, 6], ['Grick', 0, 4], ['Uralter Grick', 0, 1]),
    B('Kuo-toa', 'Unterreich,Gewässer', ['Kuo-toa', 3, 8], ['Kuo-toa-Geißel', 0, 3], ['Kuo-toa-Aufseher', 0, 2], ['Kuo-toa-Erzpriester', 0, 1]),
    B('Pilzgrotte', 'Unterreich', ['Violetter Pilz', 0, 4], ['Ausgewachsener Mykonide', 0, 6], ['Mykoniden-Souverän', 0, 1], ['Violetter-Pilz-Nekrokoloss', 0, 1]),
    B('Schleime', 'Unterreich,Gruft', ['Grauschlick', 0, 5], ['Ockergallerte', 0, 3], ['Gallertwürfel', 0, 2], ['Schwarzer Blob', 0, 2]),
    B('Gedankenschinder', 'Unterreich', ['Gedankenschinder', 1, 3], ['Intellektverschlinger', 0, 4], ['Quaggoth', 0, 4], ['Gedankenschinder-Arkanist', 0, 1]),
    B('Augen in der Tiefe', 'Unterreich', ['Beobachter', 0, 2], ['Betrachter-Zombie', 0, 2], ['Betrachter', 0, 1], ['Todestyrann', 0, 1]),
    B('Purpurwürmer', 'Unterreich,Wüste', ['Purpurwurm', 1, 2]),
    // Gruft
    B('Unruhige Tote', 'Gruft', ['Skelett', 0, 8], ['Zombie', 0, 8], ['Ogerzombie', 0, 3], ['Minotaurus-Skelett', 0, 2]),
    B('Ghulrotte', 'Gruft,Unterreich', ['Ghul', 2, 6], ['Gruftschrecken', 0, 3]),
    B('Spuk', 'Gruft', ['Schatten', 0, 6], ['Schreckgespenst', 0, 4], ['Todesalb', 0, 3], ['Geist', 0, 2], ['Poltergeist', 0, 3]),
    B('Fürst der Gruft', 'Gruft', ['Todesritter', 0, 1], ['Lich', 0, 1], ['Demilich', 0, 1], ['Flammenskelett', 0, 4], ['Flammenschädel', 0, 3], ['Wiedergänger', 0, 3]),
    // Untere Ebenen
    B('Teufelspakt', 'Untere Ebenen', ['Teufelchen', 0, 6], ['Bartteufel', 0, 5], ['Klingenteufel', 0, 3], ['Kettenteufel', 0, 2], ['Knochenteufel', 0, 2], ['Hornteufel', 0, 2], ['Eisteufel', 0, 1], ['Höllenschlundteufel', 0, 1]),
    B('Dämonenhorde', 'Untere Ebenen', ['Mane', 0, 8], ['Dretch', 0, 8], ['Vrock', 0, 3], ['Hezrou', 0, 2], ['Glabrezu', 0, 2], ['Nalfeshnee', 0, 2], ['Marilith', 0, 1], ['Balor', 0, 1]),
    B('Höllenhunde', 'Untere Ebenen,Gebirge', ['Höllenhund', 1, 5], ['Magmin', 0, 4]),
    // Drachen und Sagenhaftes
    B('Junger Drache mit Gefolge', 'Wald,Sumpf,Hügel', ['Junger grüner Drache|Junger schwarzer Drache', 1, 1], ['Koboldkrieger', 0, 8]),
    B('Drachenhort', 'Gebirge,Hügel,Wüste', ['Junger roter Drache|Junger blauer Drache', 1, 2], ['Koboldkrieger', 0, 8]),
    B('Alter Drache', 'Gebirge,Wüste', ['Ausgewachsener roter Drache', 0, 1], ['Ausgewachsener blauer Drache', 0, 1], ['Uralter roter Drache', 0, 1], ['Koboldkrieger', 0, 8]),
    B('Weißer Drache', 'Arktis', ['Junger weißer Drache', 0, 2], ['Ausgewachsener weißer Drache', 0, 1], ['Uralter weißer Drache', 0, 1], ['Eis-Mephit', 0, 6]),
    B('Sagenungeheuer', 'Gebirge,Grasland,Küste', ['Mantikor', 0, 3], ['Chimäre', 0, 2], ['Roch', 0, 1], ['Tarraske', 0, 1]),
  ];

  const zufall = n => Math.floor(Math.random() * n);
  const eins = a => a[zufall(a.length)];

  // Höchstens das Budget, möglichst nah daran; die Bande liefert die Mischung.
  function fuellen(teile, budget, maxKoepfe) {
    const anzahl = teile.map(t => t.min);
    let ep = teile.reduce((s, t) => s + t.min * t.ep, 0), koepfe = anzahl.reduce((a, b) => a + b, 0);
    if (ep > budget || koepfe > maxKoepfe) return null;
    for (;;) {
      const passt = teile.map((t, i) => i).filter(i => anzahl[i] < teile[i].max && ep + teile[i].ep <= budget);
      if (!passt.length || koepfe >= maxKoepfe || (ep >= budget * .85 && Math.random() < .35)) break;
      const i = eins(passt);
      anzahl[i]++; koepfe++; ep += teile[i].ep;
    }
    return koepfe ? { ep, gegner: teile.map((t, i) => ({ m: t.m, anzahl: anzahl[i], ep: t.ep })).filter(t => t.anzahl) } : null;
  }

  // Monster-Lebensräume aus dem geladenen Monsterhandbuch: „Habitat: Wald, Hügel; Schätze: …“
  function lebensraeume(nachschlagen, monster) {
    const orte = new Map();
    for (const e of nachschlagen) {
      const h = /Habitat: ?([^\n;]*)/.exec(e.text)?.[1];
      if (!h) continue;
      const wo = ORTE.filter(o => h.includes(o));
      if (/Planar \((Abyss|Neun Höllen|Untere)/.test(h)) wo.push('Untere Ebenen');
      for (const m of monster) if (m.name === e.titel || m.name.startsWith(e.titel + '-')) orte.set(m.name, wo);
    }
    return orte;
  }

  // wahl: { stufen: [3, 3, 4], grad: 0–2, ort: '' (alles) oder aus ORTE, arten: [] (egal) oder mehrere aus ARTEN }
  function erzeugen({ stufen, grad, ort, arten = [] }, monster, epVon, nachschlagen = [], meiden = '') {
    const budget = stufen.reduce((s, st) => s + BUDGET[Math.min(20, Math.max(1, st)) - 1][grad], 0);
    const maxKoepfe = Math.min(24, stufen.length * 3), hgMax = Math.max(...stufen);
    const nachName = new Map(monster.map(m => [m.name, m]));
    const hg = m => { const [a, b] = m.hg.split(' ')[0].split('/'); return b ? a / b : +a; };
    const teil = (m, min, max) => ({ m, min, max, ep: epVon(m.hg.split(' ')[0]) || 10 });
    // Ein Monster über der höchsten Stufe kann Charaktere in einem Zug umwerfen.
    const erlaubt = m => m && hg(m) <= hgMax;
    const banden = [];
    for (const b of BANDEN) {
      if (ort && !b.orte.includes(ort)) continue;
      const teile = b.teile.map(([n, min, max]) => ({ m: n.split('|').map(x => nachName.get(x)).find(Boolean), min, max })).filter(t => erlaubt(t.m) || t.min);
      if (teile.length && teile.every(t => erlaubt(t.m))) banden.push({ name: b.name, teile: teile.map(t => teil(t.m, t.min, t.max)) });
    }
    // Zusätzlich Rudel einer einzelnen Art aus dem Lebensraum, damit es abwechslungsreich bleibt.
    const orte = lebensraeume(nachschlagen, monster);
    const einzeln = [...orte].filter(([n, wo]) => (ort ? wo.includes(ort) : true) && erlaubt(nachName.get(n)))
      .map(([n]) => ({ name: n, teile: [teil(nachName.get(n), 1, 8)], rudel: true }));
    // Mit Vorliebe auch Rudel aus den Bandenmitgliedern, damit die Art ohne Monsterhandbuch nicht zu kurz kommt.
    if (arten.length) for (const b of banden) for (const t of b.teile) if (hatArt(t.m, arten) && !einzeln.some(e => e.name === t.m.name)) einzeln.push({ name: t.m.name, teile: [{ ...t, min: 1, max: 8 }], rudel: true });
    const versuche = liste => liste.flatMap(b => {
      const e = [0, 1, 2, 3].map(() => fuellen(b.teile, budget, maxKoepfe)).filter(Boolean);
      return e.length ? [{ name: b.name, rudel: b.rudel, e }] : [];
    });
    const alle = versuche([...banden, ...einzeln]);
    if (!alle.length) return null;
    const gut = alle.map(b => ({ ...b, e: b.e.filter(x => x.ep >= budget * .7) })).filter(b => b.e.length);
    let wahl = gut;
    if (!wahl.length) {
      const best = Math.max(...alle.flatMap(b => b.e.map(x => x.ep)));
      wahl = alle.map(b => ({ ...b, e: b.e.filter(x => x.ep >= best * .9) })).filter(b => b.e.length);
    }
    // Vorliebe: möglichst Mischungen, in denen die gewählten Arten überwiegen, sonst wenigstens vorkommen.
    let passend = true;
    if (arten.length) {
      const anteil = x => x.gegner.reduce((s, g) => s + (hatArt(g.m, arten) ? g.anzahl * g.ep : 0), 0) / x.ep;
      const mit = min => alle.map(b => ({ ...b, e: b.e.filter(x => anteil(x) > min && x.ep >= budget * .5) })).filter(b => b.e.length);
      const treffer = [mit(.8), mit(.5), mit(0)].find(l => l.length) || alle.map(b => ({ ...b, e: b.e.filter(x => anteil(x) > 0) })).filter(b => b.e.length);
      if (treffer.length) {
        const nah = treffer.map(b => ({ ...b, e: b.e.filter(x => x.ep >= budget * .7) })).filter(b => b.e.length);
        wahl = nah.length ? nah : treffer;
      } else passend = false;
    }
    if (wahl.length > 1) wahl = wahl.filter(b => b.name !== meiden);
    // Gemischte Banden kommen weit häufiger dran als einzelne Arten.
    const gemischt = wahl.filter(b => !b.rudel), rudel = wahl.filter(b => b.rudel);
    const b = eins(gemischt.length && (!rudel.length || Math.random() < .8) ? gemischt : rudel);
    const mehrere = b.e.filter(x => x.gegner.reduce((s, g) => s + g.anzahl, 0) > 1);
    return { name: b.name, budget, passend, ...eins(mehrere.length && Math.random() < .85 ? mehrere : b.e) };
  }

  window.Kampf = { erzeugen, GRADE, ORTE, BANDEN, ARTEN: ARTEN.map(a => a[0]) };
})();
