// Importierte Inhaltspakete liegen in IndexedDB: Sie sind für localStorage zu groß.
(function () {
  const db = () => new Promise((ok, fehler) => {
    const r = indexedDB.open('dnd-charakterschmiede', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('daten');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fehler(r.error);
  });
  const tun = async (art, fn) => {
    const d = await db();
    return new Promise((ok, fehler) => {
      const t = d.transaction('daten', art), r = fn(t.objectStore('daten'));
      t.oncomplete = () => { d.close(); ok(r.result); };
      t.onerror = t.onabort = () => { d.close(); fehler(t.error); };
    });
  };
  window.Speicher = {
    lade: () => tun('readonly', s => s.get('pakete')),
    sichere: wert => tun('readwrite', s => s.put(wert, 'pakete'))
  };
})();
