// Bildschirmvorschau der Anhänge als A4-Seiten. Gedruckt werden weiterhin die ursprünglichen Blätter.
(function () {
  const passt = spalte => spalte.scrollHeight <= spalte.clientHeight + 1;

  // Verteilt einen Anhang auf A4-Seiten und liefert sie zurück.
  function seiten(quelle, ziel) {
    const zweispaltig = !!quelle.querySelector(':scope > .spaltentext');
    const kopf = quelle.querySelector(':scope > h2');
    // Kleinste Stücke, die auch im Druck zusammenbleiben.
    const stuecke = zweispaltig
      ? [...quelle.querySelectorAll(':scope > .spaltentext > *')].flatMap(x => x.matches('article') ? [...x.children] : [x])
      : [...quelle.children].filter(x => x !== kopf);
    let spalte, spalten = [];

    const neueSeite = () => {
      const seite = document.createElement('div');
      seite.className = quelle.className + ' vorschau';
      if (quelle.getAttribute('style')) seite.setAttribute('style', quelle.getAttribute('style'));
      if (!ziel.querySelector(`[data-von="${quelle.dataset.teil}"]`) && kopf) seite.appendChild(kopf.cloneNode(true));
      seite.dataset.von = quelle.dataset.teil;
      const rahmen = seite.appendChild(document.createElement('div'));
      rahmen.className = 'vspalten';
      spalten = Array.from({ length: zweispaltig ? 2 : 1 }, () => {
        const s = rahmen.appendChild(document.createElement('div'));
        s.className = 'vspalte' + (zweispaltig ? ' spaltentext' : '');
        return s;
      });
      spalte = spalten[0];
      ziel.appendChild(seite);
    };
    const weiter = () => { const i = spalten.indexOf(spalte); if (i + 1 < spalten.length) spalte = spalten[i + 1]; else neueSeite(); };

    // Lange Tabellen werden wie im Druck zeilenweise geteilt, mit wiederholtem Tabellenkopf.
    function teile(stueck) {
      let rest = [...stueck.querySelectorAll('tbody > tr')];
      for (let durchgang = 0; rest.length && durchgang < 40; durchgang++) {
        const teil = stueck.cloneNode(true), rumpf = teil.querySelector('tbody');
        rumpf.textContent = '';
        if (durchgang) teil.querySelector('h4')?.remove();
        spalte.appendChild(teil);
        let n = 0;
        while (n < rest.length) {
          const zeile = rumpf.appendChild(rest[n].cloneNode(true));
          if (!passt(spalte) && (n || spalte.childElementCount > 1)) { zeile.remove(); break; }
          n++;
        }
        if (!n) teil.remove();
        rest = rest.slice(n);
        if (rest.length) weiter();
      }
    }

    neueSeite();
    for (const stueck of stuecke) {
      const probe = spalte.appendChild(stueck.cloneNode(true));
      if (passt(spalte)) continue;
      const zeilen = probe.querySelectorAll('tbody > tr').length;
      // Große Tabellen beginnen auf der angefangenen Seite, alles andere rückt weiter.
      if (!zweispaltig && zeilen > 25) { probe.remove(); teile(stueck); continue; }
      if (spalte.childElementCount === 1) { if (zeilen) { probe.remove(); teile(stueck); } continue; }
      probe.remove();
      // Eine Überschrift nicht allein am Spaltenende stehen lassen.
      const letzte = spalte.lastElementChild, mit = letzte?.matches('h4, h5') && spalte.childElementCount > 1 ? letzte : null;
      weiter();
      if (mit) spalte.appendChild(mit);
      spalte.appendChild(stueck.cloneNode(true));
      if (!passt(spalte) && spalte.childElementCount === 1 && zeilen) { spalte.textContent = ''; teile(stueck); }
    }
  }

  const A4_BREITE = 210 * 96 / 25.4;
  const zoomFuer = bogen => Math.min(1, bogen.clientWidth / A4_BREITE);

  function baue(wurzel) {
    const bogen = wurzel.querySelector('.bogen');
    if (!bogen) return;
    bogen.querySelector('.anhangvorschau')?.remove();
    const ziel = document.createElement('div');
    ziel.className = 'anhangvorschau';
    // Schon verkleinert aufbauen, damit beim Messen dieselben Umbrüche entstehen wie beim Anzeigen.
    ziel.style.zoom = zoomFuer(bogen);
    bogen.insertBefore(ziel, bogen.querySelector('.kartenblaetter'));
    bogen.querySelectorAll(':scope > .blatt.anhang').forEach(q => seiten(q, ziel));
  }

  // Beim Drehen des Telefons oder Ändern der Fensterbreite neu aufbauen.
  let breite = window.innerWidth, warte;
  window.addEventListener('resize', () => {
    if (window.innerWidth === breite) return;
    breite = window.innerWidth;
    clearTimeout(warte);
    warte = setTimeout(() => { if (document.querySelector('.anhangvorschau')) baue(document); }, 200);
  });
  window.Vorschau = { baue };
})();
