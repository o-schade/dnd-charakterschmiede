// Nach einem Stufenaufstieg nur die Seiten des Bogens drucken, die sich geändert haben.
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const NAMEN = { anhang: 'Anhang: Regeltexte', meta: 'Anhang: Metamagie-Optionen', tabelle: 'Anhang: Würfeltabelle', ref: 'Anhang: Tabellen', zauber: 'Anhang: Zaubertricks & Zauber' };

  // Druckbare Abschnitte eines Bogens in Seitenreihenfolge, jeweils mit ihrem Inhalt zum Vergleichen.
  function abschnitte(wurzel) {
    const liste = new Map();
    let seite = 0;
    wurzel.querySelectorAll('.bogen > .blatt').forEach(blatt => {
      const original = blatt.classList.contains('original');
      const key = original ? 'seite' + ++seite : blatt.dataset.teil;
      const inhalt = original
        ? [...blatt.querySelectorAll('[data-bogen]')].map(e => `${e.dataset.bogen}=${e.type === 'checkbox' ? e.hasAttribute('checked') : e.getAttribute('value') ?? e.textContent}`).join('|')
        : blatt.textContent.replace(/\s+/g, ' ');
      const a = liste.get(key) || { key, name: original ? `Charakterbogen Seite ${seite}` : NAMEN[key] || key, inhalt: '', blaetter: [] };
      a.inhalt += inhalt; a.blaetter.push(blatt);
      liste.set(key, a);
    });
    return liste;
  }

  // Ergänzt das Bedienfeld und blendet im Druck alles Unveränderte aus. vorherHtml ist der Bogen vor dem Aufstieg.
  function anwenden(wurzel, c, vorherHtml, neueZauber) {
    const l = c.letzterAufstieg, bogen = wurzel.querySelector('.bogen');
    const alt = document.createElement('template');
    alt.innerHTML = vorherHtml;
    const vorher = abschnitte(alt.content), geaendert = [...abschnitte(wurzel).values()].filter(a => vorher.get(a.key)?.inhalt !== a.inhalt);
    // Zauberkarten nur auf ausdrücklichen Wunsch, Seiten sind vorausgewählt.
    const gewaehlt = key => key === 'karten' ? l.aus?.karten === false : !l.aus?.[key];
    const haken = (key, text) => `<label><input type="checkbox" data-aufstiegsdruck="${key}" id="ad-${key}"${gewaehlt(key) ? ' checked' : ''}> ${text}</label>`;
    const karten = neueZauber.length > 0;

    wurzel.querySelector('.werkzeug').insertAdjacentHTML('afterbegin', `<fieldset class="aufstiegsdruck"><legend>Nach dem Aufstieg auf Stufe ${l.stufe}</legend>
      <label><input type="checkbox" data-aufstiegsdruck="an" id="ad-an"${l.an ? ' checked' : ''}> <strong>Nur geänderte Seiten drucken</strong></label>
      ${l.an ? `<div class="druckzeile">${geaendert.map(a => haken(a.key, esc(a.name))).join('')}${karten ? haken('karten', `Zauberkarten nur für neue Zauber (${neueZauber.map(esc).join(', ')})`) : ''}</div>
        <p><button class="primaer" data-act="drucken">Geänderte Seiten drucken</button></p>` : ''}
      <button data-act="aufstieg-druck-weg">Hinweis ausblenden</button></fieldset>`);
    if (!l.an) return;

    bogen.classList.add('gefiltert');
    const dabei = new Set(geaendert.filter(a => gewaehlt(a.key)).flatMap(a => a.blaetter));
    bogen.querySelectorAll(':scope > .blatt').forEach(b => b.classList.toggle('nichtdabei', !dabei.has(b)));
    // Karten: nur die neuen Zauber, sonst keine.
    window.Karten.nur(karten && gewaehlt('karten') ? neueZauber : []);
  }

  window.AufstiegsDruck = { anwenden };
})();
