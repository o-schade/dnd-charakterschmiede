// Zufallsnamen, angelehnt an die Völker und Kulturen Faerûns.
// Je Herkunft: männliche und weibliche Vornamen sowie Nach-, Sippen- oder Clannamen.
(function () {
  const l = s => s.split(',').map(x => x.trim());
  const n = (name, m, w, nach) => ({ name, m: l(m), w: l(w), nach: l(nach) });

  const HERKUNFT = {
    // Menschenvölker
    chondathan: n('Mensch: Chondathaner',
      'Darvin, Dorn, Evendur, Gorstag, Grim, Helm, Malark, Morn, Randal, Stedd', 'Arveene, Esvele, Jhessail, Kerri, Lureene, Miri, Rowan, Shandri, Tessele', 'Amblecrone, Buckman, Dundragon, Abendwald, Graukastell, Tallstag, Sturmwind, Brightwood'),
    calishit: n('Mensch: Calishit',
      'Aseir, Bardeid, Haseid, Khemed, Mehmen, Sudeiman, Zasheir, Nadim, Faruk', 'Atala, Ceidil, Hama, Jasmal, Meilil, Seipora, Yasheira, Zasheida', 'Basha, Dumein, Jassan, Khalid, Mostana, Pashar, Rein'),
    damarer: n('Mensch: Damarer',
      'Bor, Fodel, Glar, Grigor, Igan, Ivor, Kosef, Mival, Orel, Pavel, Sergor', 'Alethra, Kara, Katernin, Mara, Natali, Olma, Tana, Zora', 'Bersk, Chernin, Dotsk, Kulenov, Marsk, Nemetsk, Shemov, Starag'),
    illusker: n('Mensch: Illusker (Nordländer)',
      'Ander, Blath, Bran, Frath, Geth, Lander, Luth, Malcer, Stor, Taman, Urth', 'Amafrey, Betha, Cefrey, Kethra, Mara, Olga, Silifrey, Westra', 'Brightwood, Helder, Hornraven, Lackman, Stormwind, Windrivver, Eisfaust'),
    tethyrer: n('Mensch: Tethyrer',
      'Alandro, Corvin, Diero, Marcon, Piron, Rimardo, Romero, Salazar, Umbero', 'Balama, Dona, Faila, Jalana, Luisa, Marta, Quara, Selise, Vonda', 'Agosto, Astorio, Calabra, Domine, Falone, Marivaldi, Pisacar, Ramondo'),
    turami: n('Mensch: Turami',
      'Anton, Diero, Marcon, Pieron, Rimardo, Romero, Salazar, Umbero', 'Balama, Dona, Faila, Jalana, Luisa, Marta, Quara, Selise', 'Agosto, Astorio, Calabra, Domine, Falone, Marivaldi, Pisacar'),
    shou: n('Mensch: Shou',
      'An, Chen, Chi, Fai, Jiang, Jun, Lian, Long, Meng, On, Shan, Shui, Wen', 'Bai, Chao, Jia, Lei, Mei, Qiao, Shui, Tai', 'Chien, Huang, Kao, Kung, Lao, Ling, Mei, Pin, Shin, Sum, Tan, Wan'),
    // Weitere Spezies
    zwerg: n('Zwerg',
      'Adrik, Baern, Brottor, Darrak, Eberk, Fargrim, Gardain, Harbek, Kildrak, Morgran, Orsik, Rurik, Thoradin, Traubon', 'Amber, Artin, Bardryn, Diesa, Eldeth, Gunnloda, Helja, Kathra, Kristryd, Mardred, Riswynn, Vistra',
      'Hammerfaust, Eisenfaust, Kampfhammer, Starkamboss, Feuerschmiede, Frostbart, Goldsucher, Steinschild, Tiefhaber'),
    elf: n('Elf',
      'Adran, Aelar, Arannis, Berrian, Carric, Erevan, Galinndan, Hadarai, Immeral, Laucian, Peren, Soveliss, Thamior, Varis', 'Adrie, Althaea, Anastrianna, Bethrynna, Caelynn, Drusilia, Enna, Keyleth, Leshanna, Meriele, Naivara, Quelenna, Sariel, Valanthe',
      'Amakiir (Edelsteinblume), Amastacia (Sternenblüte), Galanodel (Mondflüstern), Holimion (Diamanttau), Liadon (Silberwedel), Meliamne (Eichenferse), Naïlo (Nachtwind), Siannodel (Mondbach), Xiloscient (Goldblüte)'),
    halbling: n('Halbling',
      'Alton, Ander, Cade, Corrin, Eldon, Errich, Finnan, Garret, Lindal, Merric, Milo, Osborn, Perrin, Reed, Roscoe', 'Andry, Bree, Callie, Cora, Euphemia, Jillian, Kithri, Lavinia, Lidda, Merla, Nedda, Paela, Seraphina, Verna',
      'Teeblatt, Gutfass, Hochhügel, Leichtfuß, Dornstrauch, Unterbusch, Warmwasser, Guthafen, Kleingrub'),
    gnom: n('Gnom',
      'Alston, Boddynock, Brocc, Dimble, Eldon, Erky, Fonkin, Gerbo, Gimble, Namfoodle, Orryn, Seebo, Warryn, Zook', 'Bimpnottin, Breena, Caramip, Carlin, Donella, Duvamil, Ella, Loopmottin, Nissa, Nyx, Roywyn, Shamil, Tana, Zanna',
      'Beren, Daergel, Folkor, Garrick, Nackle, Murnig, Ningel, Raulnor, Scheppen, Timbers, Turen'),
    drachenbluetig: n('Drachenblütiger',
      'Arjhan, Balasar, Bharash, Donaar, Ghesh, Heskan, Kriv, Medrash, Mehen, Nadarr, Pandjed, Patrin, Rhogar, Torinn', 'Akra, Biri, Daar, Farideh, Harann, Havilar, Jheri, Kava, Korinn, Mishann, Nala, Perra, Sora, Surina, Thava',
      'Clethtinthiallor, Daardendrian, Delmirev, Kepeshkmolik, Kerrhylon, Myastan, Nemmonis, Norixius, Shestendeliath, Yarjerit'),
    tiefling: n('Tiefling',
      'Akmenos, Amnon, Barakas, Damakos, Ekemon, Kairon, Leucis, Melech, Mordai, Morthos, Pelaios, Skamos, Therai', 'Akta, Anakis, Bryseis, Criella, Damaia, Ea, Kallista, Lerissa, Makaria, Nemeia, Orianna, Phelaia, Rieta',
      'Glut, Hoffnung, Sorge, Ruhm, Rätsel, Kummer, Zuversicht, Aschenherz'),
    ork: n('Ork',
      'Dench, Feng, Gell, Henk, Holg, Imsh, Keth, Krusk, Mhurren, Ront, Shump, Thokk, Grash', 'Baggi, Emen, Engong, Kansif, Myev, Neega, Ovak, Ownka, Shautha, Sutha, Vola, Volen, Yevelda',
      'Schädelspalter, Eisenhauer, Blutfaust, Sturmrufer, Knochenbrecher, Graumähne, Wolfszahn'),
    goliath: n('Goliath',
      'Aukan, Eglath, Gauthak, Ilikan, Keothi, Lo-Kag, Manneo, Maveith, Nalla, Orilo, Paavu, Thalai, Vimak', 'Gae-Al, Kuori, Manneo, Nalla, Orilo, Paavu, Pethani, Thalai, Uthal, Vaunea',
      'Anakalathai, Elanithino, Gathakanathi, Kalagiano, Katho-Olavi, Kolae-Gileana, Ogolakanu, Thuliaga, Thunukalathi'),
    aasimar: n('Aasimar',
      'Aritian, Balthazar, Cassiel, Ilmar, Lucan, Seraf, Tavian, Uriel, Valerian', 'Ariella, Celestine, Elyra, Liora, Mirael, Seraphine, Talia, Vaela',
      'Lichtbringer, Morgenstern, Silberschwinge, Dämmerwacht, Sonnenschwur'),
    kalashtar: n('Kalashtar',
      'Ashad, Haruspash, Khashem, Lanhareth, Minharath, Nevitash, Parmitan, Tamakhan, Thinhareth', 'Ahtari, Ganitari, Kanatash, Laratash, Mishtari, Nevitari, Panitari, Shanatari, Vakatari',
      'Ashara, Hareth, Lanhar, Kashtai, Tarhai, Vakri'),
    warforged: n('Kriegsgeschmiedeter',
      'Amboss, Anker, Bolzen, Eiche, Funke, Grau, Klinge, Niete, Sieben, Wacht, Zahnrad', 'Amsel, Feder, Glocke, Hoffnung, Kerze, Lied, Nadel, Perle, Stille, Zunder',
      'der Wächter, der Schild, Nummer Neun, aus Cannith, ohne Banner'),
    wechselbalg: n('Wechselbalg',
      'Aun, Bin, Cas, Dox, Fie, Hars, Jin, Lam, Paik, Ruz, Sim, Vil', 'Aun, Bin, Cas, Dox, Fie, Jin, Koi, Lam, Mas, Nix, Ot, Yug',
      'Vielgesicht, Niemand, Spiegel, Schleier'),
    wandler: n('Wandler',
      'Asche, Bär, Falk, Grimm, Jäger, Luchs, Rabe, Schatten, Sturm, Wolf', 'Birke, Distel, Eule, Fährte, Flocke, Hasel, Kralle, Morgentau, Weide',
      'Rotpelz, Schnellpfote, Nachtauge, Wildlauf, Dornenfell')
  };
  // Spezies (Name auf dem Bogen) → Herkünfte, aus denen gewürfelt wird.
  const MENSCHEN = ['chondathan', 'calishit', 'damarer', 'illusker', 'tethyrer', 'turami', 'shou'];
  const PASSEND = {
    'Mensch': MENSCHEN, 'Zwerg': ['zwerg'], 'Elf': ['elf'], 'Halbling': ['halbling'], 'Gnom': ['gnom'], 'Drachenblütiger': ['drachenbluetig'],
    'Tiefling': ['tiefling'], 'Ork': ['ork'], 'Goliath': ['goliath'], 'Aasimar': ['aasimar', ...MENSCHEN], 'Kalashtar': ['kalashtar'],
    'Kriegsgeschmiedeter': ['warforged'], 'Wechselbalg': ['wechselbalg'], 'Wandler': ['wandler'], 'Khoravar': ['elf', ...MENSCHEN]
  };

  const eins = x => x[Math.floor(Math.random() * x.length)];
  // herkunft: '' = passend zur Spezies; geschlecht: 'm', 'w' oder ''; umfang: 'beide' oder 'vor'.
  function wuerfle({ spezies = '', herkunft = '', geschlecht = '', umfang = 'beide' } = {}) {
    const h = HERKUNFT[herkunft || eins(PASSEND[spezies] || MENSCHEN)];
    const vor = eins(h[geschlecht || eins(['m', 'w'])]);
    return umfang === 'vor' ? vor : `${vor} ${eins(h.nach)}`;
  }

  window.NAMEN = { wuerfle, herkuenfte: Object.entries(HERKUNFT).map(([id, h]) => [id, h.name]) };
})();
