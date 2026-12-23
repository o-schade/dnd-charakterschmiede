// Eigene Bogenvorlage für alle, die keine Buchdatei mit dem Originalbogen geladen haben.
// Selbst gezeichnet, ohne Logo und Illustrationen. Die Felder liegen an denselben Stellen
// wie in bogen.js (Raster 960 × 1232).
(function () {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const kasten = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" class="k"/>`;
  const linie = (x, y, w) => `<path d="M${x} ${y}h${w}" class="l"/>`;
  const text = (x, y, s, k = 'b', anker = 'start') => `<text x="${x}" y="${y}" class="${k}" text-anchor="${anker}">${esc(s)}</text>`;
  const titel = (x, y, s) => text(x, y, s.toUpperCase(), 't', 'middle');
  const kreis = (x, y, r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" class="l"/>`;
  const raute = (x, y, r = 7) => `<path d="M${x} ${y - r}l${r} ${r}l${-r} ${r}l${-r} ${-r}z" class="l"/>`;
  const bild = inhalt => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 1232" width="960" height="1232"><style>
    .k{fill:#fff;stroke:#555;stroke-width:1.4}.l{fill:none;stroke:#888;stroke-width:1}
    text{font-family:Arial,Helvetica,sans-serif;fill:#222}.t{font-size:11px;font-weight:700}.b{font-size:10px;fill:#444}
    </style><rect width="960" height="1232" fill="#fff"/>${inhalt}</svg>`);

  function seite1() {
    let s = kasten(22, 14, 382, 116);
    [[40, 49, 352, 'Charaktername'], [40, 82, 190, 'Hintergrund'], [237, 82, 160, 'Klasse'], [40, 117, 190, 'Spezies'], [237, 117, 160, 'Unterklasse']]
      .forEach(([x, y, w, n]) => { s += linie(x, y, w) + text(x, y + 10, n); });
    s += kasten(410, 14, 60, 116) + text(440, 82, 'Stufe', 'b', 'middle') + linie(416, 108, 48) + text(440, 120, 'EP', 'b', 'middle');
    s += kasten(500, 14, 80, 120) + titel(540, 31, 'Rüstungs-') + titel(540, 44, 'klasse') + text(540, 111, 'Schild', 'b', 'middle') + raute(540, 121);
    s += kasten(592, 14, 180, 116) + titel(682, 31, 'Trefferpunkte') + text(604, 122, 'Aktuell') + linie(696, 80, 68) + text(696, 90, 'Temp.') + text(696, 122, 'Max.');
    s += kasten(776, 14, 74, 116) + titel(813, 31, 'Treffer-') + titel(813, 43, 'würfel') + linie(781, 80, 64) + text(781, 90, 'Verbr.') + text(781, 122, 'Max.');
    s += kasten(854, 14, 86, 116) + titel(897, 31, 'Todes-') + titel(897, 43, 'rettung') + text(897, 90, 'Erfolge', 'b', 'middle') + text(897, 122, 'Fehlschläge', 'b', 'middle');
    [0, 1, 2].forEach(i => { s += raute(866 + i * 15.5, 71) + raute(866 + i * 15.5, 105); });

    const kopf = (x, w, n) => kasten(x, 180, w, 68) + titel(x + w / 2, 196, n);
    s += kasten(24, 180, 136, 100) + titel(92, 196, 'Übungsbonus');
    s += kopf(352, 132, 'Initiative') + kopf(498, 139, 'Bewegungsrate') + kopf(651, 134, 'Größe') + kopf(800, 140, 'Passive Wahrnehmung');

    // Attribute mit Rettungswurf und Fertigkeiten.
    const attribute = [
      ['Stärke', 68, 355, 422, ['Athletik'], 295, 470], ['Geschicklichkeit', 68, 543, 611, ['Akrobatik', 'Fingerfertigkeit', 'Heimlichkeit'], 483, 702],
      ['Konstitution', 68, 775, 842, [], 715, 860], ['Intelligenz', 237, 232, 299, ['Arkane Kunde', 'Geschichte', 'Nachforschungen', 'Naturkunde', 'Religion'], 180, 436],
      ['Weisheit', 237, 509, 576, ['Heilkunde', 'Mit Tieren umgehen', 'Motiv erkennen', 'Überlebenskunst', 'Wahrnehmung'], 449, 714],
      ['Charisma', 237, 785, 853, ['Auftreten', 'Einschüchtern', 'Täuschen', 'Überzeugen'], 725, 968]
    ];
    const zeilen = { str: [453], dex: [642, 664, 687], int: [331, 354, 376, 398, 420], wis: [607, 629, 652, 675, 698], cha: [884, 907, 929, 951] };
    const orte = [zeilen.str, zeilen.dex, [], zeilen.int, zeilen.wis, zeilen.cha];
    attribute.forEach(([name, x, y, rw, fert, oben, unten], i) => {
      const links = x - 35;
      s += kasten(x - 44, oben, 158, unten - oben) + titel(x + 35, oben + 16, name) + kreis(x, y, 27) + kasten(x + 32, y - 14, 46, 32) +
        text(x, y + 40, 'Modifikator', 'b', 'middle') + text(x + 55, y + 34, 'Wert', 'b', 'middle');
      [['Rettungswurf', rw], ...fert.map((f, j) => [f, orte[i][j]])].forEach(([f, zy]) => {
        s += kreis(links, zy) + linie(links + 10, zy + 7, 30) + text(links + 43, zy + 4, f);
      });
    });

    s += kasten(24, 880, 152, 92) + titel(100, 898, 'Heldische') + titel(100, 911, 'Inspiration') + raute(91, 941, 13);
    s += kasten(20, 982, 320, 228) + titel(180, 999, 'Vertrautheit und Übung');
    s += text(24, 1020, 'Rüstung') + [['Leicht', 99], ['Mittel', 149], ['Schwer', 232], ['Schild', 288]].map(([n, x]) => raute(x, 1033, 6) + text(x + 9, 1037, n)).join('');
    s += linie(24, 1046, 312) + text(24, 1060, 'Waffen') + linie(24, 1140, 312) + text(24, 1153, 'Werkzeug');

    s += kasten(352, 256, 594, 246) + titel(649, 274, 'Waffen und Schadenszaubertricks');
    [['Name', 362], ['Bonus/SG', 535], ['Schaden & Art', 611], ['Notizen', 735]].forEach(([n, x]) => { s += text(x, 303, n); });
    for (let i = 0; i < 6; i++) { const y = 337 + i * 31; s += linie(362, y, 168) + linie(535, y, 70) + linie(611, y, 119) + linie(735, y, 205); }
    s += kasten(352, 514, 594, 376) + titel(649, 534, 'Klassenmerkmale') + `<path d="M647 556V882" class="l"/>`;
    s += kasten(352, 900, 284, 314) + titel(494, 920, 'Speziesmerkmale') + kasten(646, 900, 300, 314) + titel(796, 920, 'Talente');
    return bild(s);
  }

  function seite2() {
    let s = kasten(16, 18, 204, 194) + linie(36, 50, 176) + text(124, 62, 'Attribut zum Zauberwirken', 'b', 'middle');
    [['Zaubermodifikator', 76], ['Rettungswurf-SG', 120], ['Angriffsbonus', 164]].forEach(([n, y]) => { s += kasten(22, y, 50, 36) + text(80, y + 22, n, 't'); });
    s += kasten(230, 88, 402, 122) + titel(431, 106, 'Zauberplätze');
    [[288, [321, 335, 350, 366]], [424, [459, 474, 489]], [551, [585, 600]]].forEach(([x]) => { s += text(x - 2, 128, 'Gesamt') + text(x + 36, 128, 'Verbraucht'); });
    const plaetze = [[288, 145, [321, 335, 350, 366]], [288, 167, [321, 335, 350]], [288, 189, [321, 335, 350]], [424, 145, [459, 474, 489]], [424, 167, [459, 474, 489]], [424, 189, [465, 480]], [551, 145, [585, 600]], [551, 167, [586]], [551, 189, [586]]];
    plaetze.forEach(([x, y, rauten], g) => { s += text(x - 50, y + 3, `${g + 1}. Grad`) + linie(x - 2, y + 7, 28) + rauten.map(rx => raute(rx, y, 6)).join(''); });

    s += kasten(16, 218, 616, 998) + titel(324, 236, 'Zaubertricks & vorbereitete Zauber');
    [['Grad', 28], ['Name', 68], ['Zeit', 245], ['Reichweite', 300], ['Konz. · Ritual · Material', 375], ['Notizen', 484]].forEach(([n, x]) => { s += text(x, 268, n); });
    for (let i = 0; i < 30; i++) {
      const y = 294 + i * 30.93;
      s += [[28, 32], [68, 172], [245, 50], [300, 66], [484, 138]].map(([x, w]) => linie(x, y + 13, w)).join('') + [385, 420, 455].map(x => raute(x, y, 6)).join('');
    }

    const block = (y, h, n) => kasten(645, y, 300, h) + titel(795, y + 18, n);
    s += block(18, 160, 'Aussehen') + block(186, 306, 'Geschichte & Persönlichkeit') + linie(657, 481, 276) + text(657, 453, 'Gesinnung');
    s += block(502, 110, 'Sprachen') + block(620, 432, 'Ausrüstung') + text(657, 944, 'Einstimmung auf magische Gegenstände');
    [0, 1, 2].forEach(i => { s += raute(672, 962 + i * 32, 6) + linie(690, 972 + i * 32, 238); });
    s += block(1060, 120, 'Münzen') + ['KM', 'SM', 'EM', 'GM', 'PM'].map((n, i) => text(681 + i * 56.4, 1112, n, 't', 'middle') + kasten(659 + i * 56.4, 1120, 44, 34)).join('');
    return bild(s);
  }

  window.BOGENVORLAGE = [seite1(), seite2()];
})();
