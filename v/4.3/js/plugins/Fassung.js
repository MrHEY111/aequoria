//=============================================================================
// Fassung.js
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v2.2 Webspiel in Versionsordnern: neue Version greift beim nächsten Start (ohne Neuladen, Hinweis nur auf Wunsch), Umstellschritte für alte Spielstände, „Neu seit deinem letzten Spiel“, Titelbefehl „Lizenz und Datenschutz“.
 * @author F. Heyne, mit KI-Unterstützung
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
 * @text Eigene Fassungsdatei
 * @desc Liegt neben index.html des Spiels (im Versionsordner); aus ihr kommen die Neuigkeiten.
 * @default fassung.json
 *
 * @param zeiger
 * @text Zeiger auf die aktuelle Version
 * @desc Liegt im Wurzelordner neben der Startseite. Läuft das Spiel nicht in einem Versionsordner v/X.Y/, fragt das Plugin stattdessen die eigene Fassungsdatei.
 * @default version.json
 *
 * @param intervall
 * @text Höchstens so oft nachfragen (Sekunden)
 * @desc Nachgefragt wird nur auf dem Titelbild und bei Kartenwechseln, frühestens nach dieser Zeit erneut (mindestens 60).
 * @type number
 * @default 180
 *
 * @param hinweis
 * @text Hinweis auf eine neue Version
 * @desc Leer (Vorgabe) = kein Hinweis und keine Abfrage. Sonst erscheint der Text einmal oben im Bild, etwa „Neue Version verfügbar – sie startet beim nächsten Neuladen.\nVorher speichern.“ \n trennt Zeilen.
 * @default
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
 * @param lizenzBefehl
 * @text Titelbefehl für Lizenz und Datenschutz
 * @desc Letzter Befehl im Titelbild; öffnet die Seite mit Lizenz und Datenschutz in einem neuen Tab. Leer = kein Befehl.
 * @default Lizenz und Datenschutz
 *
 * @param lizenzDatei
 * @text Lizenzseite
 * @desc Liegt im Wurzelordner neben der Startseite (bei einem Spiel ohne Versionsordner neben index.html).
 * @default lizenz.html
 *
 * @help
 * Für Spiele, die als Webseite laufen und geändert werden, während schon
 * jemand spielt. Seit v2.0 (Entscheidung des Nutzers vom 15.12.2026) greift
 * eine neue Version wie bei gekauften Spielen erst beim nächsten Start: Das
 * Plugin lädt nie selbst neu.
 *
 * Aufbau der Webfassung (scripts/fassung.py veroeffentlichen baut ihn):
 *
 *   index.html     Startseite: liest version.json ohne Zwischenspeicher
 *                  und zeigt das Spiel aus dem aktuellen Ordner (iframe)
 *   version.json   { "fassung": 6, "version": "3.1", "ordner": "v/3.1", … }
 *   lizenz.html, LICENSE.md, icon/
 *   v/3.0/         vorige Version, vollständig (läuft für alte Sitzungen weiter)
 *   v/3.1/         aktuelle Version, vollständig, mit eigener fassung.json
 *
 * „fassung“ ist ein Zähler, der bei jeder Veröffentlichung um 1 steigt; an
 * ihm erkennen Spielstände und laufende Sitzungen das Neue. „version“ ist die
 * Angabe für Menschen (vX.Y): vorn zählt bei großen Umbauten hoch, hinten bei
 * jeder anderen Änderung, die live geht. Beide stehen auch in den Parametern
 * dieses Plugins und werden von scripts/fassung.py gesetzt:
 *
 *   python scripts/fassung.py . neu "Text für die Spieler"
 *   python scripts/fassung.py . neu --gross "Text für die Spieler"
 *
 * Was das Plugin tut:
 *
 * 1. Die Sitzung lädt alles aus ihrem eigenen Ordner; das Plugin lädt nie
 *    neu. Spieler erfahren vom Update nichts (Entscheidung des Nutzers vom
 *    15.12.2026). Nur wenn der Parameter „hinweis“ einen Text hat, fragt es
 *    auf dem Titelbild und bei Kartenwechseln höchstens alle drei Minuten den
 *    Zeiger ab und zeigt bei einer neueren Fassung einmal oben im Bild den
 *    Text (verschwindet nach einigen Sekunden oder auf Antippen). Abgefragt
 *    wird dann nur die eigene Datei auf dem eigenen Server.
 * 2. Jeder Spielstand merkt sich seine Fassung. Wird ein älterer Stand
 *    geladen, laufen die Umstellschritte, die seither dazugekommen sind, und
 *    auf der Karte erscheint einmal ein Fenster mit den Neuigkeiten aus der
 *    eigenen fassung.json. Spielstände liegen im Speicher des Browsers für die
 *    ganze Adresse (nicht für den Ordner) und gelten in jeder Version.
 * 3. Titelbild: unten rechts die Version und der Zusatz (Lizenzhinweis), als
 *    letzter Befehl „Lizenz und Datenschutz“. Der Befehl öffnet lizenz.html
 *    aus dem Wurzelordner in einem neuen Tab, direkt im Tasten- oder
 *    Klick-Ereignis (kein Pop-up-Blocker). Ohne Versionsordner (Original,
 *    heruntergeladene Kopie ohne v/) liegt lizenz.html neben index.html.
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
 * Ohne Server (Editor-Probelauf, Datei geöffnet) und mit Fassung 0 fragt
 * das Plugin nichts ab. Kein Plugin-Befehl. Reihenfolge: hinter
 * SpielstandDatei (der Lizenzbefehl kommt sonst nicht ans Ende), Plugins
 * mit Umstellschritten danach.
 *
 * Zum Nachsehen in der Konsole: Fassung.eigene, Fassung.version,
 * Fassung.wurzel, Fassung.zustand; Fassung.pruefen(true) fragt sofort.
 */

var Fassung = (() => {
  "use strict";

  const P = PluginManager.parameters("Fassung");
  const EIGENE = Math.max(0, Number(P.fassung || 0));
  const VERSION = String(P.version || "").trim();
  const DATEI = String(P.datei || "fassung.json");
  const ZEIGER = String(P.zeiger || "version.json");
  const INTERVALL = Math.max(60, Number(P.intervall || 180)) * 1000;
  const HINWEIS = String(P.hinweis || "").trim().replace(/\\n/g, "\n"); // leer = kein Hinweis
  const KOPF = String(P.ueberschrift || "Neu seit deinem letzten Spiel:");
  const HOECHSTENS = Math.max(1, Number(P.hoechstens || 5));
  const TITEL = String(P.titel || "true") === "true";
  const ZUSATZ = String(P.zusatz || "").trim();
  const LIZENZ_BEFEHL = String(P.lizenzBefehl === undefined ? "Lizenz und Datenschutz" : P.lizenzBefehl).trim();
  const LIZENZ_DATEI = String(P.lizenzDatei || "lizenz.html");
  const NETZ = EIGENE > 0 && !Utils.isNwjs() && /^https?:$/.test(location.protocol);

  // Läuft das Spiel in einem Versionsordner …/v/<Version>/? Dann liegen
  // Zeiger und Lizenzseite zwei Ordner höher.
  const IM_ORDNER = /\/v\/[^/]+\/(index\.html)?$/.test(location.pathname);
  const WURZEL = IM_ORDNER ? "../../" : "";
  const ZEIGER_DATEI = IM_ORDNER ? WURZEL + ZEIGER : DATEI;

  const ANZEIGE = 12000; // so lange steht der Hinweis

  const zustand = {
    server: null, // Inhalt des Zeigers bei der letzten gelungenen Abfrage
    versucht: 0, // Zeitpunkt der letzten Abfrage
    neue: 0, // Fassung auf dem Server, wenn sie neuer ist als die eigene
    gezeigt: false, // Hinweis in dieser Sitzung schon gezeigt
    daten: undefined, // eigene fassung.json (null: nicht da), undefined: Abfrage läuft
    protokoll: [] // gelaufene Umstellschritte dieser Sitzung
  };
  const schritte = [];

  // ---------- Abfragen ----------
  function json(datei, frist) {
    const abbruch = new AbortController();
    const uhr = setTimeout(() => abbruch.abort(), frist);
    return fetch(datei + "?t=" + Date.now(), { cache: "no-store", signal: abbruch.signal })
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null)
      .then(j => {
        clearTimeout(uhr);
        return j;
      });
  }

  // Eigene fassung.json (Neuigkeiten); im Versionsordner ändert sie sich nie.
  if (NETZ) {
    json(DATEI, 8000).then(j => (zustand.daten = j && Array.isArray(j.neu) ? j : null));
  } else {
    zustand.daten = null;
  }

  // Zeiger abfragen: Gibt es eine neuere Fassung als die eigene?
  function hole(frist) {
    if (!NETZ) return Promise.resolve(null);
    zustand.versucht = Date.now();
    return json(ZEIGER_DATEI, frist || 4000).then(j => {
      const n = j ? Number(j.fassung) : 0;
      if (!(n > 0)) return null;
      zustand.server = j;
      if (n > EIGENE) zustand.neue = n;
      return j;
    });
  }

  function pruefen(sofort) {
    if (!NETZ || !HINWEIS || zustand.gezeigt) return Promise.resolve(null);
    if (!sofort && Date.now() - zustand.versucht < INTERVALL) return Promise.resolve(null);
    return hole(4000).then(j => {
      if (zustand.neue > EIGENE && !zustand.gezeigt) zeigeHinweis();
      return j;
    });
  }

  // ---------- Kasten oben im Bild ----------
  function kasten(id) {
    const alt = document.getElementById(id);
    if (alt) alt.remove();
    const k = document.createElement("div");
    k.id = id;
    k.style.cssText =
      "position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:100;width:max-content;" +
      "max-width:90vw;box-sizing:border-box;padding:10px 18px;background:rgba(10,14,40,0.9);" +
      "color:#fff;border:1px solid rgba(255,255,255,0.8);border-radius:8px;text-align:center;" +
      "white-space:pre-line;font:18px/1.45 rmmz-mainfont,sans-serif;cursor:pointer;" +
      "transition:opacity 0.6s;opacity:0;";
    // Antippen schließt den Kasten und kommt nicht im Spiel an.
    for (const art of ["mousedown", "mouseup", "touchstart", "touchend", "pointerdown", "pointerup"]) {
      k.addEventListener(art, e => e.stopPropagation());
    }
    k.addEventListener("click", e => {
      e.stopPropagation();
      k.remove();
    });
    document.body.appendChild(k);
    requestAnimationFrame(() => (k.style.opacity = "1"));
    return k;
  }

  function zeigeHinweis() {
    zustand.gezeigt = true;
    const k = kasten("fassungHinweis");
    k.textContent = HINWEIS;
    setTimeout(() => {
      k.style.opacity = "0";
      setTimeout(() => k.remove(), 700);
    }, ANZEIGE);
  }

  // ---------- Wann nachgefragt wird ----------
  const _Scene_Title_start = Scene_Title.prototype.start;
  Scene_Title.prototype.start = function() {
    _Scene_Title_start.call(this);
    pruefen(false);
  };

  // Scene_Map startet nach jedem Kartenwechsel und nach dem Laden neu.
  const _Scene_Map_start = Scene_Map.prototype.start;
  Scene_Map.prototype.start = function() {
    _Scene_Map_start.call(this);
    pruefen(false);
  };

  // Daten mit der eigenen Fassung in der Adresse: Wird ein Ordner doch einmal
  // neu bespielt, kommen nie alte Daten aus dem Zwischenspeicher.
  const _DataManager_loadDataFile = DataManager.loadDataFile;
  DataManager.loadDataFile = function(name, src) {
    _DataManager_loadDataFile.call(this, name, NETZ && !src.includes("?") ? src + "?v=" + EIGENE : src);
  };

  // ---------- Spielstände: Fassung merken, umstellen, Neuigkeiten ----------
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
    if ($gameSystem._fassungNeuSeit !== undefined && zustand.daten !== undefined && ruhig(this)) {
      zeigeNeu(this);
    }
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
    const j = zustand.daten;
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

  // ---------- Titelbefehl „Lizenz und Datenschutz“ ----------
  const lizenz = { geoeffnet: 0 };

  function lizenzAdresse() {
    return new URL(WURZEL + LIZENZ_DATEI, location.href).href;
  }

  function oeffneLizenz() {
    const w = window.open(lizenzAdresse(), "_blank");
    if (!w) return false;
    try {
      w.opener = null;
    } catch (e) {
      // gleichgültig
    }
    lizenz.geoeffnet = Date.now();
    return true;
  }

  // Ausweg, falls der Browser das Öffnen doch blockiert (etwa mit dem Gamepad):
  // ein echter Link zum Antippen.
  function zeigeLink() {
    const k = kasten("fassungLizenz");
    const a = document.createElement("a");
    a.href = lizenzAdresse();
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = LIZENZ_BEFEHL + " öffnen";
    a.style.cssText = "color:#fff;text-decoration:underline;";
    a.addEventListener("click", e => {
      e.stopPropagation();
      setTimeout(() => k.remove(), 0);
    });
    k.appendChild(a);
    setTimeout(() => k.remove(), ANZEIGE);
  }

  // Ist im Titelbild gerade der Lizenzbefehl das Ziel dieser Eingabe?
  function titelFenster() {
    const s = SceneManager._scene;
    if (!(s instanceof Scene_Title) || !s.isActive() || s.isBusy()) return null;
    const w = s._commandWindow;
    return w && w.isOpenAndActive() ? w : null;
  }

  function trifftLizenz(seiteX, seiteY) {
    const w = titelFenster();
    if (!w) return false;
    const punkt = new Point(Graphics.pageToCanvasX(seiteX), Graphics.pageToCanvasY(seiteY));
    const lokal = w.worldTransform.applyInverse(punkt);
    const i = w.hitTest(lokal.x, lokal.y);
    return i >= 0 && w.commandSymbol(i) === "lizenz";
  }

  // Im Ereignis selbst öffnen: Nur dann lassen Browser (auch Safari auf dem
  // iPad) einen neuen Tab ohne Pop-up-Blocker zu. Die Engine verarbeitet die
  // Eingabe erst im nächsten Bild und ruft dann commandLizenz auf.
  if (LIZENZ_BEFEHL) {
    document.addEventListener(
      "keydown",
      e => {
        if (e.repeat || Input.keyMapper[e.keyCode] !== "ok") return;
        const w = titelFenster();
        if (w && w.currentSymbol() === "lizenz") oeffneLizenz();
      },
      true
    );
    document.addEventListener(
      "mouseup",
      e => {
        if (e.button === 0 && Date.now() - lizenz.geoeffnet > 1500 && trifftLizenz(e.pageX, e.pageY)) oeffneLizenz();
      },
      true
    );
    document.addEventListener(
      "touchend",
      e => {
        const t = e.changedTouches && e.changedTouches[0];
        if (t && Date.now() - lizenz.geoeffnet > 1500 && trifftLizenz(t.pageX, t.pageY)) oeffneLizenz();
      },
      true
    );

    const _Window_TitleCommand_makeCommandList = Window_TitleCommand.prototype.makeCommandList;
    Window_TitleCommand.prototype.makeCommandList = function() {
      _Window_TitleCommand_makeCommandList.call(this);
      this.addCommand(LIZENZ_BEFEHL, "lizenz");
    };

    const _Scene_Title_commandWindowRect = Scene_Title.prototype.commandWindowRect;
    Scene_Title.prototype.commandWindowRect = function() {
      const rect = _Scene_Title_commandWindowRect.call(this);
      const extra = this.calcWindowHeight(1, true) - this.calcWindowHeight(0, true);
      rect.y -= extra;
      rect.height += extra;
      // breit genug für den Befehl, damit die Engine den Text nicht zusammenstaucht
      const mass = new Bitmap(1, 1);
      mass.fontFace = $gameSystem.mainFontFace();
      mass.fontSize = $gameSystem.mainFontSize();
      const noetig = Math.ceil(mass.measureTextWidth(LIZENZ_BEFEHL)) + 2 * ($gameSystem.windowPadding() + 8) + 8;
      mass.destroy();
      if (noetig > rect.width) {
        rect.x -= Math.floor((noetig - rect.width) / 2);
        rect.width = noetig;
      }
      return rect;
    };

    const _Scene_Title_createCommandWindow = Scene_Title.prototype.createCommandWindow;
    Scene_Title.prototype.createCommandWindow = function() {
      _Scene_Title_createCommandWindow.call(this);
      this._commandWindow.setHandler("lizenz", this.commandLizenz.bind(this));
    };

    Scene_Title.prototype.commandLizenz = function() {
      if (Date.now() - lizenz.geoeffnet > 1500 && !oeffneLizenz()) zeigeLink();
      this._commandWindow.activate();
    };
  }

  return {
    eigene: EIGENE,
    version: VERSION,
    netz: NETZ,
    wurzel: WURZEL,
    zeiger: ZEIGER_DATEI,
    zustand,
    lizenz,
    schritt,
    schritte,
    hole,
    pruefen,
    umstellen,
    neuigkeiten,
    lizenzAdresse
  };
})();
