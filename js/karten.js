// Zauberkarten zum Ausschneiden: vier Karten (A6) auf einem A4-Blatt, gebaut aus den geladenen Zauberdaten.
(function () {
  const R = window.R, DB = R.DB;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const gradName = g => g ? `${g}. Grad` : 'Zaubertrick';

  // Auswahl; bleibt gespeichert. Die Grade merkt sich jeder Charakter für sich (grade[g] überschreibt die Vorgabe),
  // sonst blendet ein bei einem anderen abgewählter Grad hier Karten aus.
  const wahl = { an: false, umfang: 'meine', gradJe: {} };
  try { Object.assign(wahl, JSON.parse(localStorage.getItem('dnd.karten'))); } catch { /* Vorgaben behalten */ }
  const merken = () => localStorage.setItem('dnd.karten', JSON.stringify(wahl));
  let daten = { meine: [], klasse: [], maxGrad: 0 };
  let wer = '';
  const grade = () => wahl.gradJe[wer] || {};

  function sammeln(c, b) {
    const finde = n => DB.zauberMap.get(n);
    const infos = c.klassen.map(k => ({ k, i: R.zauberInfo(c, k) })).filter(x => x.i);
    const klasse = new Map();
    for (const { i } of infos) for (const z of R.zauberliste(i.listen, 0, 9, i.extra)) klasse.set(z.name, z);
    const meine = R.uniq(b.zauber.map(z => z.name)).map(finde).filter(Boolean);
    const maxGrad = Math.max(0, ...infos.map(x => Math.max(x.i.maxGrad, ...x.i.arkanum)));
    daten = { meine, klasse: [...klasse.values()], maxGrad };
    wer = c.id;
  }

  const alleDerKlasse = () => wahl.umfang === 'klasse' && daten.klasse.length > 0;
  // Zur Klassenliste gehören auch die eigenen Zauber aus Spezies, Talenten und anderen Quellen.
  const liste = () => (alleDerKlasse() ? R.uniq([...daten.klasse, ...daten.meine]) : daten.meine);
  const gradAn = g => grade()[g] ?? (!alleDerKlasse() || g <= daten.maxGrad || daten.meine.some(z => z.stufe === g));
  // Nach einem Stufenaufstieg: nur Karten für diese Zauber (null = normale Auswahl).
  let nurNamen = null;
  const nur = namen => { nurNamen = namen; };
  const gewaehlt = () => liste().filter(z => gradAn(z.stufe)).sort((a, b) => a.stufe - b.stufe || a.name.localeCompare(b.name, 'de'));

  function gradWahl() {
    return [...new Set(liste().map(z => z.stufe))].sort((a, b) => a - b)
      .map(g => `<label><input type="checkbox" data-kartengrad="${g}"${gradAn(g) ? ' checked' : ''}> ${g ? g + '.' : 'Zaubertricks'}</label>`).join('');
  }

  // Bedienfeld über dem Bogen.
  function bedienung(c, b) {
    sammeln(c, b);
    if (!daten.meine.length && !daten.klasse.length) return '';
    const option = (wert, text) => `<option value="${wert}"${wahl.umfang === wert ? ' selected' : ''}>${text}</option>`;
    return `<fieldset class="kartenwahl"><legend>Zauberkarten</legend>
      <label><input type="checkbox" id="karten-an"${wahl.an ? ' checked' : ''}> Zauberkarten mitdrucken (4 je A4-Blatt)</label>
      <label>Welche <select id="karten-umfang">${option('meine', `meine Zauber (${daten.meine.length})`)}${daten.klasse.length ? option('klasse', `alle Zauber meiner Klasse (${daten.klasse.length})`) : ''}</select></label>
      <span class="kartengrade">Grade: ${gradWahl()}</span>
      <small id="karten-anzahl"></small>
    </fieldset>`;
  }

  // Ein Absatz des Zaubertexts als HTML.
  const fett = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, ' ');
  const istTabelle = p => p.split('\n').every(z => /^\|.*\|$/.test(z));
  const tabelle = zeilen => `<table>${zeilen.map((z, i) => `<tr>${z.split('|').slice(1, -1).map(x => i ? `<td>${fett(x.trim())}</td>` : `<th>${fett(x.trim())}</th>`).join('')}</tr>`).join('')}</table>`;
  const zwischentitel = p => /^(Merkmale|Aktionen|Bonusaktionen|Reaktionen)$/.test(p);

  function neueKarte(z, fortsetzung) {
    const el = document.createElement('div');
    el.className = 'zkarte';
    const klassen = z.klassen.map(k => R.klasse(k)?.name).filter(Boolean).join(', ');
    el.innerHTML = `<div class="zk-kopf"><b>${esc(z.name)}</b><span class="zk-grad">${gradName(z.stufe)}</span></div>` +
      (fortsetzung ? '<i class="zk-art">Fortsetzung</i>' : `<i class="zk-art">${esc(z.kopf.replace(/\s*\(.*\)$/, ''))}${z.konz ? ' · Konzentration' : ''}${z.ritual ? ' · Ritual' : ''}</i>
      <div class="zk-werte"><div><b>Zeitaufwand:</b> ${esc(z.zeit)}</div><div><b>Reichweite:</b> ${esc(z.reichweite)}</div><div><b>Dauer:</b> ${esc(z.dauer)}</div><div><b>Komponenten:</b> ${esc(z.komponenten)}</div></div>`) +
      `<div class="zk-text"></div><div class="zk-fuss"><span>${esc(klassen)}</span><span></span></div>`;
    return el;
  }

  // Verteilt den Text eines Zaubers auf so viele Karten wie nötig.
  function kartenFuer(z, ablegen) {
    const karten = [];
    let feld;
    const karte = () => { const k = neueKarte(z, karten.length > 0); ablegen(k); karten.push(k); feld = k.querySelector('.zk-text'); };
    const passt = () => feld.scrollHeight <= feld.clientHeight + 1;
    const haenge = html => { feld.insertAdjacentHTML('beforeend', html); return feld.lastElementChild; };
    const offen = z.text.split(/\n{2,}/).filter(p => p.trim()).map(p => p.trim());
    karte();
    while (offen.length) {
      const p = offen.shift();
      const tab = istTabelle(p);
      const el = haenge(tab ? tabelle(p.split('\n')) : `<p${zwischentitel(p) ? ' class="zk-titel"' : ''}>${fett(p)}</p>`);
      if (passt()) continue;
      el.remove();
      // Nur den Teil behalten, der noch passt: bei Tabellen ganze Zeilen, sonst ganze Wörter.
      const teile = tab ? p.split('\n') : p.split(/\s+/);
      const bauen = n => tab ? tabelle(teile.slice(0, n)) : `<p>${fett(teile.slice(0, n).join(' '))}</p>`;
      let von = 0, bis = teile.length - 1;
      while (von < bis) {
        const mitte = Math.ceil((von + bis) / 2), probe = haenge(bauen(mitte));
        if (passt()) von = mitte; else bis = mitte - 1;
        probe.remove();
      }
      if (von < (tab ? 2 : 6)) von = 0; // keine einzelnen Krümel am Kartenende
      if (!von && !feld.childElementCount) von = tab ? teile.length : Math.max(1, bis);
      if (von) haenge(bauen(von));
      const rest = tab ? (von ? [teile[0], ...teile.slice(von)] : teile).join('\n') : teile.slice(von).join(' ');
      if (von < teile.length) offen.unshift(rest);
      if (!offen.length) break;
      // Eine Zwischenüberschrift nicht allein am Ende stehen lassen.
      const letzte = feld.lastElementChild;
      if (letzte?.classList.contains('zk-titel')) { offen.unshift(letzte.textContent); letzte.remove(); }
      karte();
    }
    if (karten.length > 1) karten.forEach((k, i) => { k.querySelector('.zk-fuss span:last-child').textContent = `Karte ${i + 1}/${karten.length}`; });
    return karten.length;
  }

  function baue(wurzel) {
    const ziel = wurzel.querySelector('.kartenblaetter');
    if (!ziel) return;
    ziel.textContent = '';
    const anzahl = wurzel.querySelector('#karten-anzahl');
    if (!wahl.an && !nurNamen?.length || nurNamen && !nurNamen.length) { if (anzahl) anzahl.textContent = ''; return; }
    let blatt, n = 0;
    const ablegen = karte => {
      if (n % 4 === 0) { blatt = document.createElement('div'); blatt.className = 'kartenblatt'; ziel.appendChild(blatt); }
      n++; blatt.appendChild(karte);
    };
    const zauber = nurNamen ? nurNamen.map(n => DB.zauberMap.get(n)).filter(Boolean) : gewaehlt();
    zauber.forEach(z => kartenFuer(z, ablegen));
    if (anzahl) anzahl.textContent = !zauber.length ? 'Kein Grad angehakt, deshalb werden keine Karten gedruckt.' : `${zauber.length} Zauber, ${n} Karten auf ${Math.ceil(n / 4)} Blatt. Beim Drucken A4 und „Tatsächliche Größe“ (100 %) wählen.`;
  }

  document.addEventListener('change', e => {
    const el = e.target, feld = el.closest?.('.kartenwahl');
    if (!feld) return;
    if (el.id === 'karten-an') wahl.an = el.checked;
    else if (el.id === 'karten-umfang') { wahl.umfang = el.value; delete wahl.gradJe[wer]; feld.querySelector('.kartengrade').innerHTML = 'Grade: ' + gradWahl(); }
    else if (el.dataset.kartengrad !== undefined) wahl.gradJe[wer] = { ...grade(), [el.dataset.kartengrad]: el.checked };
    merken();
    baue(feld.closest('#inhalt') || document);
  });

  window.Karten = { bedienung, baue, nur };
})();
