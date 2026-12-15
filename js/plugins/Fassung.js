//=============================================================================
// Fassung.js
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v1.2 Webspiel übersteht Aktualisierungen: Fassungsprüfung, Neuladen mit gesichertem Spielstand, Umstellschritte für alte Spielstände, „Neu seit deinem letzten Spiel“.
 * @author F. Heyne, mit KI-Unterstützung (Claude Code)
 *
 * @param fassung
 * @text Fassung dieser Dateien
 * @desc Nicht von Hand ändern: scripts/fassung.py setzt die Zahl hier und in fassung.json gleich.
 * @type number
 * @default 0
 *
 * @param version
 * @text Version für die Spieler
 * @desc Nicht von Hand ändern: scripts/fassung.py setzt sie (vorn große Umbauten, hinten jede andere Änderung, die live geht). Steht als „v3.0“ im Titelbild.
 * @default
 *
 * @param datei
 * @text Datei mit der Fassung auf dem Server
 * @default fassung.json
 *
 * @param intervall
 * @text Abstand der Prüfungen in Sekunden
 * @desc So oft fragt ein laufendes Spiel nach einer neuen Fassung (mindestens 30).
 * @type number
 * @default 120
 *
 * @param hinweis
 * @text Hinweis vor dem Neuladen
 * @desc \n trennt Zeilen.
 * @default Das Spiel wurde aktualisiert.\nDein Spielstand ist gesichert.\nEs lädt jetzt neu.
 *
 * @param ueberschrift
 * @text Überschrift der Neuigkeiten
 * @default Neu seit deinem letzten Spiel:
 *
 * @param hoechstens
 * @text Höchstens so viele Neuigkeiten zeigen
 * @type number
 * @min 1
 * @default 5
 *
 * @param weiter
 * @text Nach dem Neuladen gleich weiterspielen
 * @desc Lädt nach einer Aktualisierung mitten im Spiel den eben gesicherten Stand, statt das Titelbild zu zeigen.
 * @type boolean
 * @default true
 *
 * @param titel
 * @text Version auf dem Titelbild zeigen
 * @desc Kleine Zeile unten rechts („v3.0“), ohne Tagesdatum.
 * @type boolean
 * @default true
 *
 * @param zusatz
 * @text Zusatz in der Titelzeile
 * @desc Steht in derselben Zeile hinter der Version, etwa der Lizenzhinweis („© 2026 F. Heyne · CC BY-NC-SA 4.0“). Leer = kein Zusatz.
 * @default
 *
 * @help
 * Für Spiele, die als Webseite laufen und geändert werden, während schon
 * jemand spielt. Neben index.html liegt eine kleine Datei fassung.json:
 *
 *   { "fassung": 5, "version": "3.0", "datum": "15.12.2026",
 *     "neu": [ { "fassung": 3, "text": "Kleine Gegner laufen dir nach." } ] }
 *
 * „fassung“ ist ein Zähler, der bei jeder Veröffentlichung um 1 steigt; an
 * ihm erkennen laufende Spiele und Spielstände, dass es etwas Neues gibt.
 * „version“ ist die Angabe für Menschen (vX.Y): vorn zählt bei großen
 * Umbauten hoch, hinten bei jeder anderen Änderung, die live geht. Beide
 * stehen auch in den Parametern dieses Plugins und werden von
 * scripts/fassung.py bei jeder Veröffentlichung gesetzt:
 *
 *   python scripts/fassung.py . neu "Text für die Spieler"
 *   python scripts/fassung.py . neu --gross "Text für die Spieler"
 *
 * Im Titelbild steht nur die Version (kein Tagesdatum).
 *
 * Was das Plugin tut:
 *
 * 1. Beim Start fragt es fassung.json ohne Zwischenspeicher ab. Gehören die
 *    geladenen Skripte zu einer älteren Fassung (der Browser hat sie noch im
 *    Zwischenspeicher), holt es sie neu und lädt die Seite einmal neu.
 *    Daten (data/*.json) lädt es mit der Fassung in der Adresse, damit nie
 *    alte Daten zu neuen Skripten kommen.
 * 2. Im laufenden Spiel fragt es regelmäßig und vor jedem Kartenwechsel
 *    nach. Gibt es eine neue Fassung, sichert es den Spielstand (Autosave),
 *    zeigt den Hinweis, lädt neu und spielt am gesicherten Stand weiter.
 *    Auf der Karte wartet es dafür, bis kein Ereignis und kein Text läuft.
 * 3. Jeder Spielstand merkt sich seine Fassung. Wird ein älterer Stand
 *    geladen, laufen die Umstellschritte, die seither dazugekommen sind,
 *    und auf der Karte erscheint einmal ein Fenster mit den Neuigkeiten.
 *
 * Umstellschritte gehören zum Spiel und stehen in einem eigenen Plugin
 * hinter diesem:
 *
 *   Fassung.schritt(3, "Wächter steht wieder", info => {
 *     $gameSelfSwitches.setValue([7, 6, "A"], false);
 *   });
 *
 * Die Zahl ist die Fassung, mit der der Schritt dazukam; er läuft bei
 * Ständen aus älteren Fassungen genau einmal. info.alt ist die Fassung
 * des Stands (0 = aus der Zeit vor diesem Plugin), info.versionId die
 * versionId aus System.json, mit der er gespeichert wurde. Die Karte ist
 * zu diesem Zeitpunkt noch nicht geladen: nur Schalter, Variablen,
 * Selbstschalter, Gruppe und Figuren ändern.
 *
 * Ohne Server (Editor-Probelauf, Datei geöffnet) und mit Fassung 0 prüft
 * das Plugin nichts. Kein Plugin-Befehl. Reihenfolge: beliebig, Plugins
 * mit Umstellschritten danach.
 *
 * Zum Nachsehen in der Konsole: Fassung.eigene, Fassung.version,
 * Fassung.zustand.
 */

var Fassung = (() => {
  "use strict";

  const P = PluginManager.parameters("Fassung");
  const EIGENE = Math.max(0, Number(P.fassung || 0));
  const VERSION = String(P.version || "").trim();
  const DATEI = String(P.datei || "fassung.json");
  const INTERVALL = Math.max(30, Number(P.intervall || 120)) * 1000;
  const HINWEIS = String(
    P.hinweis || "Das Spiel wurde aktualisiert.\\nDein Spielstand ist gesichert.\\nEs lädt jetzt neu."
  ).replace(/\\n/g, "\n");
  const KOPF = String(P.ueberschrift || "Neu seit deinem letzten Spiel:");
  const HOECHSTENS = Math.max(1, Number(P.hoechstens || 5));
  const WEITER = String(P.weiter || "true") === "true";
  const TITEL = String(P.titel || "true") === "true";
  const ZUSATZ = String(P.zusatz || "").trim();
  const NETZ = EIGENE > 0 && !Utils.isNwjs() && /^https?:$/.test(location.protocol);

  const FRISCH = 20000; // so lange gilt eine Abfrage vor einem Kartenwechsel als frisch
  const LESEZEIT = 2200; // so lange steht der Hinweis vor dem Neuladen
  const NOCHMAL = 600000; // Abstand zwischen zwei Versuchen für dieselbe Fassung
  const VERSUCHE = 3; // so oft wird für dieselbe Fassung höchstens neu geladen

  const zustand = {
    server: null, // Inhalt von fassung.json bei der letzten gelungenen Abfrage
    versucht: 0, // Zeitpunkt der letzten Abfrage
    neue: 0, // Fassung auf dem Server, wenn sie neuer ist als die eigene
    beschaeftigt: false, // Sichern und Neuladen läuft
    pause: 0, // nach gescheitertem Sichern bis dahin nicht erneut versuchen
    protokoll: [] // gelaufene Umstellschritte dieser Sitzung
  };
  const schritte = [];

  // ---------- Merkzettel über das Neuladen hinweg ----------
  const SCHLUESSEL = "fassung:" + location.pathname + ":";
  function merke(name, wert) {
    try {
      sessionStorage.setItem(SCHLUESSEL + name, String(wert));
    } catch (e) {
      // kein Speicher: dann ohne Merkzettel
    }
  }
  function lies(name) {
    try {
      return sessionStorage.getItem(SCHLUESSEL + name);
    } catch (e) {
      return null;
    }
  }
  function vergiss(name) {
    try {
      sessionStorage.removeItem(SCHLUESSEL + name);
    } catch (e) {
      // siehe oben
    }
  }

  // ---------- Abfrage der Fassung auf dem Server ----------
  function hole(frist) {
    if (!NETZ) return Promise.resolve(null);
    zustand.versucht = Date.now();
    const abbruch = new AbortController();
    const uhr = setTimeout(() => abbruch.abort(), frist);
    return fetch(DATEI + "?t=" + Date.now(), { cache: "no-store", signal: abbruch.signal })
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        clearTimeout(uhr);
        const n = j ? Number(j.fassung) : 0;
        if (!(n > 0)) return null;
        j.fassung = n;
        zustand.server = j;
        if (n > EIGENE) zustand.neue = n;
        return j;
      })
      .catch(() => {
        clearTimeout(uhr);
        return null;
      });
  }

  // Merkzettel „versuch“: Fassung, Zahl der Versuche, Zeitpunkt des letzten.
  function versuche() {
    const m = /^(\d+):(\d+):(\d+)$/.exec(lies("versuch") || "");
    return m ? { n: Number(m[1]), zahl: Number(m[2]), zeit: Number(m[3]) } : { n: 0, zahl: 0, zeit: 0 };
  }

  // Neue Fassung bekannt, und für sie wurde noch nicht neu geladen. Kam nach dem
  // Neuladen wieder die alte Fassung (der Server liefert sie noch aus), gibt es
  // frühestens nach zehn Minuten einen weiteren Versuch, höchstens drei.
  function faellig() {
    if (!(zustand.neue > EIGENE) || Date.now() < zustand.pause) return false;
    const v = versuche();
    if (v.n !== zustand.neue) return true;
    return v.zahl < VERSUCHE && Date.now() - v.zeit > NOCHMAL;
  }

  // Skripte am Zwischenspeicher vorbei neu holen, dann die Seite neu laden.
  function frischLaden(n) {
    zustand.beschaeftigt = true;
    const v = versuche();
    merke("versuch", n + ":" + (v.n === n ? v.zahl + 1 : 1) + ":" + Date.now());
    const eigene = location.origin + "/";
    const adressen = Array.from(document.scripts)
      .map(s => s.src)
      .filter(u => u && u.startsWith(eigene) && !/\/js\/libs\//.test(u));
    const alle = Promise.all(
      adressen.map(u =>
        fetch(u, { cache: "reload" })
          .then(r => r.arrayBuffer())
          .catch(() => null)
      )
    );
    const frist = new Promise(fertig => setTimeout(fertig, 15000));
    return Promise.race([alle, frist]).then(() => {
      location.reload();
      return new Promise(() => {}); // die Seite lädt neu, hier geht es nicht weiter
    });
  }

  // ---------- 1. Beim Start ----------
  const ersteAbfrage = hole(3000);
  const _SceneManager_run = SceneManager.run;
  SceneManager.run = function(sceneClass) {
    const los = () => _SceneManager_run.call(this, sceneClass);
    if (!NETZ) return los();
    ersteAbfrage.then(j => {
      if (j && faellig()) return frischLaden(j.fassung);
      if (j && j.fassung > EIGENE) {
        console.warn("Fassung: Server meldet " + j.fassung + ", geladen ist " + EIGENE + " (auch nach dem Neuladen).");
      }
      los();
    }, los);
  };

  const _DataManager_loadDataFile = DataManager.loadDataFile;
  DataManager.loadDataFile = function(name, src) {
    const v = NETZ ? Math.max(EIGENE, zustand.server ? zustand.server.fassung : 0) : 0;
    _DataManager_loadDataFile.call(this, name, v > 0 && !src.includes("?") ? src + "?v=" + v : src);
  };

  // ---------- 2. Im laufenden Spiel ----------
  function darfSichern() {
    return (
      !DataManager.isBattleTest() &&
      !DataManager.isEventTest() &&
      $gameSystem.isSaveEnabled() &&
      speicherplatz() >= 0
    );
  }

  function speicherplatz() {
    if ($gameSystem.isAutosaveEnabled()) return 0;
    if ($gameSystem.savefileId() > 0) return $gameSystem.savefileId();
    return DataManager.emptySavefileId();
  }

  function zeigeHinweis() {
    const kasten = document.createElement("div");
    kasten.id = "fassungHinweis";
    kasten.textContent = HINWEIS;
    kasten.style.cssText =
      "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:100;" +
      "max-width:80vw;padding:18px 28px;background:rgba(10,14,40,0.94);color:#fff;" +
      "border:2px solid #fff;border-radius:8px;text-align:center;white-space:pre-line;" +
      "font:22px/1.5 rmmz-mainfont,sans-serif;";
    document.body.appendChild(kasten);
  }

  // Sichern, Hinweis, neu laden. Scheitert das Sichern, bleibt das Spiel, wie es ist.
  function aktualisieren() {
    zustand.beschaeftigt = true;
    const platz = speicherplatz();
    $gameSystem.onBeforeSave();
    return DataManager.saveGame(platz).then(
      () => {
        if (WEITER) merke("weiter", platz);
        SceneManager.stop();
        zeigeHinweis();
        return new Promise(fertig => setTimeout(fertig, LESEZEIT)).then(() => frischLaden(zustand.neue));
      },
      fehler => {
        zustand.beschaeftigt = false;
        zustand.pause = Date.now() + 60000;
        console.warn("Fassung: Sichern vor dem Neuladen ist gescheitert.", fehler);
        throw fehler;
      }
    );
  }

  function ruhig(scene) {
    return (
      scene.isActive() &&
      !scene.isBusy() &&
      !SceneManager.isSceneChanging() &&
      !$gameMap.isEventRunning() &&
      !$gameMessage.isBusy() &&
      !$gamePlayer.isTransferring()
    );
  }

  const _Scene_Map_update = Scene_Map.prototype.update;
  Scene_Map.prototype.update = function() {
    _Scene_Map_update.call(this);
    if (zustand.beschaeftigt) return;
    if (NETZ && Date.now() - zustand.versucht > INTERVALL) hole(4000);
    if (!ruhig(this)) return;
    if (faellig() && darfSichern()) {
      aktualisieren().catch(() => 0);
    } else if ($gameSystem._fassungNeuSeit !== undefined) {
      zeigeNeu(this);
    }
  };

  // Vor einem Kartenwechsel: Die neue Karte käme sonst zur alten Datenbank.
  const _DataManager_loadMapData = DataManager.loadMapData;
  DataManager.loadMapData = function(mapId) {
    const wechsel =
      NETZ &&
      mapId > 0 &&
      !zustand.beschaeftigt &&
      $gamePlayer &&
      $gamePlayer.isTransferring() &&
      $gameMap &&
      $gameMap.mapId() > 0 &&
      Date.now() - zustand.versucht > FRISCH;
    if (!wechsel) return _DataManager_loadMapData.call(this, mapId);
    $dataMap = null; // die Szene wartet, bis die Karte da ist
    const weiter = () => _DataManager_loadMapData.call(this, mapId);
    hole(1500).then(() => {
      if (faellig() && darfSichern()) return aktualisieren().catch(weiter);
      weiter();
    }, weiter);
  };

  // Auf dem Titelbild gibt es nichts zu sichern: gleich neu laden.
  const _Scene_Title_update = Scene_Title.prototype.update;
  Scene_Title.prototype.update = function() {
    _Scene_Title_update.call(this);
    if (!NETZ || zustand.beschaeftigt) return;
    if (Date.now() - zustand.versucht > INTERVALL) hole(4000);
    if (faellig() && this.isActive() && !this.isBusy() && this._commandWindow && this._commandWindow.isOpenAndActive()) {
      frischLaden(zustand.neue);
    }
  };

  // Nach dem Neuladen mitten im Spiel: am gesicherten Stand weiter.
  const _Scene_Boot_startNormalGame = Scene_Boot.prototype.startNormalGame;
  Scene_Boot.prototype.startNormalGame = function() {
    const zettel = lies("weiter");
    vergiss("weiter");
    const platz = zettel === null ? -1 : Number(zettel);
    if (platz >= 0 && DataManager.savefileExists(platz)) {
      this.checkPlayerLocation();
      DataManager.loadGame(platz)
        .then(() => {
          Scene_Load.prototype.reloadMapIfUpdated.call(this);
          SceneManager.goto(Scene_Map);
          $gameSystem.onAfterLoad();
        })
        .catch(() => _Scene_Boot_startNormalGame.call(this));
      return;
    }
    _Scene_Boot_startNormalGame.call(this);
  };

  // ---------- 3. Spielstände: Fassung merken, umstellen, Neuigkeiten ----------
  function schritt(nr, name, fn) {
    schritte.push({ nr: Number(nr), name: String(name), fn });
    schritte.sort((a, b) => a.nr - b.nr);
  }

  function umstellen() {
    if (EIGENE <= 0) return;
    const alt = Number($gameSystem._fassung) || 0;
    if (alt >= EIGENE) return;
    const info = { alt, neu: EIGENE, versionId: $gameSystem.versionId() };
    for (const s of schritte) {
      if (s.nr <= alt || s.nr > EIGENE) continue;
      const eintrag = { nr: s.nr, name: s.name, ergebnis: null };
      try {
        const r = s.fn(info);
        eintrag.ergebnis = r === undefined ? "ok" : r;
      } catch (e) {
        eintrag.ergebnis = "Fehler: " + e.message;
        console.error("Fassung: Umstellschritt " + s.nr + " „" + s.name + "“ ist gescheitert.", e);
      }
      zustand.protokoll.push(eintrag);
    }
    $gameSystem._fassung = EIGENE;
    if ($gameSystem._fassungNeuSeit === undefined) $gameSystem._fassungNeuSeit = alt;
  }

  const _DataManager_setupNewGame = DataManager.setupNewGame;
  DataManager.setupNewGame = function() {
    _DataManager_setupNewGame.call(this);
    if (EIGENE > 0) $gameSystem._fassung = EIGENE;
  };

  const _DataManager_extractSaveContents = DataManager.extractSaveContents;
  DataManager.extractSaveContents = function(contents) {
    _DataManager_extractSaveContents.call(this, contents);
    umstellen();
  };

  // Text auf die Breite des Nachrichtenfensters umbrechen; Folgezeilen eingerückt.
  function umbrich(fenster, text, breite) {
    const zeilen = [];
    let zeile = "– ";
    let leer = true;
    for (const wort of text.split(/\s+/).filter(Boolean)) {
      const probe = leer ? zeile + wort : zeile + " " + wort;
      if (!leer && fenster.textWidth(probe) > breite) {
        zeilen.push(zeile);
        zeile = "  " + wort;
      } else {
        zeile = probe;
      }
      leer = false;
    }
    zeilen.push(zeile);
    return zeilen;
  }

  function neuigkeiten(seit) {
    const j = zustand.server;
    if (!j || !Array.isArray(j.neu)) return [];
    return j.neu
      .filter(e => e && e.text && Number(e.fassung) > seit && Number(e.fassung) <= EIGENE)
      .map(e => String(e.text).replace(/\\/g, ""))
      .slice(-HOECHSTENS);
  }

  function zeigeNeu(scene) {
    const seit = Number($gameSystem._fassungNeuSeit) || 0;
    delete $gameSystem._fassungNeuSeit;
    const texte = neuigkeiten(seit);
    const fenster = scene._messageWindow;
    if (!texte.length || !fenster) return;
    fenster.resetFontSettings();
    const breite = fenster.innerWidth - 8;
    const seiten = [[KOPF]];
    for (const text of texte) {
      const zeilen = umbrich(fenster, text, breite);
      let seite = seiten[seiten.length - 1];
      // Ein Eintrag bleibt zusammen, wenn er auf eine Seite passt.
      const eintraege = seite.length - (seiten.length === 1 ? 1 : 0);
      if (seite.length + zeilen.length > 4 && eintraege > 0) {
        seite = [];
        seiten.push(seite);
      }
      for (const z of zeilen) {
        if (seite.length >= 4) {
          seite = [];
          seiten.push(seite);
        }
        seite.push(z);
      }
    }
    $gameMessage.setFaceImage("", 0);
    $gameMessage.setSpeakerName("");
    $gameMessage.setBackground(0);
    $gameMessage.setPositionType(1);
    seiten.forEach((seite, i) => {
      if (i > 0) $gameMessage.newPage();
      seite.forEach(z => $gameMessage.add(z));
    });
  }

  // ---------- Version und Zusatz (Lizenzhinweis) auf dem Titelbild ----------
  const _Scene_Title_createForeground = Scene_Title.prototype.createForeground;
  Scene_Title.prototype.createForeground = function() {
    _Scene_Title_createForeground.call(this);
    const teile = [];
    // nur die Version, kein Tagesdatum; ohne Version (ältere Projekte) der Zähler
    if (TITEL && VERSION) teile.push("v" + VERSION);
    else if (TITEL && EIGENE > 0) teile.push("Fassung " + EIGENE);
    if (ZUSATZ) teile.push(ZUSATZ);
    if (!teile.length) return;
    const bild = new Bitmap(Graphics.width, 24);
    bild.fontFace = $gameSystem.mainFontFace();
    bild.fontSize = 15;
    bild.textColor = "rgba(255,255,255,0.92)";
    bild.outlineColor = "rgba(0,0,0,0.8)";
    bild.outlineWidth = 4;
    bild.drawText(teile.join(" · "), 0, 0, Graphics.width - 10, 24, "right");
    const zeile = new Sprite(bild);
    zeile.y = Graphics.height - 26;
    this.addChild(zeile);
  };

  return { eigene: EIGENE, version: VERSION, netz: NETZ, zustand, schritt, schritte, hole, faellig, umstellen, neuigkeiten };
})();
