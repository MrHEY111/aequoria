//=============================================================================
// ZonenStimmung.js
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v1.1 Stimmung je Zone einer Karte: Bildschirmtönung, Nebel mit eigener Deckkraft, einmaliges Ereignis beim Betreten, Aufklaren nach einem Sieg; dazu eingeblendetes Flüstern ohne Textfenster.
 * @author F. Heyne, mit KI-Unterstützung
 *
 * @param dauer
 * @text Übergang der Tönung in Bildern
 * @desc So lange dauert der Wechsel der Tönung beim Betreten einer Zone (60 Bilder = 1 Sekunde).
 * @type number
 * @default 60
 *
 * @param nebelDeckkraft
 * @text Deckkraft des Nebels (0 bis 255)
 * @desc Gilt für jede Zone mit Nebel, die in der Kartennotiz keine eigene Deckkraft nennt.
 * @type number
 * @default 110
 *
 * @param aufklarDauer
 * @text Aufklaren in Bildern
 * @desc So lange dauert das Aufklaren, wenn der Schalter aus <aufklaren:…> auf der Karte angeht (180 Bilder = 3 Sekunden).
 * @type number
 * @default 180
 *
 * @param kampfAnteil
 * @text Anteil der Tönung im Kampf (Prozent)
 * @desc Der Kampf übernimmt die Tönung der Zone. 100 = unverändert, 0 = Kampf ohne Tönung der Zone.
 * @type number
 * @min 0
 * @max 100
 * @default 50
 *
 * @command fluestern
 * @text Flüstern einblenden
 * @desc Blendet einen Satz kursiv und blass ein, ohne Fenster und ohne das Spiel anzuhalten.
 *
 * @arg text
 * @text Satz
 * @default … …
 *
 * @arg klang
 * @text Geräusch (audio/se), leer = keines
 * @default Wind7
 *
 * @arg lautstaerke
 * @text Lautstärke des Geräuschs
 * @type number
 * @default 35
 *
 * @arg dauer
 * @text Standzeit in Bildern
 * @type number
 * @default 170
 *
 * @help
 * Zonen sind Regionen (im Editor mit dem Regionen-Pinsel gemalt, in der
 * Kartendatei Ebene 5). In der Notiz der Karte steht je Zone eine Zeile:
 *
 *   <zone3:-34,-22,-10,20,7,Nebel,60>
 *
 * Zone 3: Tönung Rot, Grün, Blau, Grau (wie im Befehl „Bildschirm tönen“),
 * dann die Nummer eines Common Events, das beim ersten Betreten der Zone
 * einmal läuft (0 oder weglassen = keines), dann der Name eines Bildes aus
 * img/pictures, das als Nebel langsam über die Karte zieht (weglassen =
 * kein Nebel), dann die Deckkraft des Nebels in dieser Zone von 0 bis 255
 * (weglassen = Parameter „Deckkraft des Nebels“). Betritt die Spielfigur
 * eine Zone, wechseln Tönung und Nebel weich. Verlässt sie die Karte auf
 * eine Karte ohne Zonen, wird die Tönung zurückgesetzt. Welche Zonen schon
 * betreten wurden, steht im Spielstand.
 *
 * Aufklaren: Eine weitere Zeile in der Notiz der Karte nennt, woran das
 * Spiel erkennt, dass die Karte hell bleibt (etwa nach dem Sieg über den
 * Pflichtgegner):
 *
 *   <aufklaren:12>     Schalter 12
 *   <aufklaren:7A>     Selbstschalter A von Ereignis 7 dieser Karte
 *   <aufklarenSatz:Der Nebel lichtet sich …>
 *
 * Ist der Schalter an, gelten auf dieser Karte keine Tönung und kein
 * Nebel. Geht er an, während die Spielfigur auf der Karte steht, hellt
 * sich das Bild weich auf (Parameter „Aufklaren in Bildern“), der Nebel
 * blendet aus, und der Satz aus <aufklarenSatz:…> erscheint wie ein
 * Flüstern (ohne Geräusch; weglassen = kein Satz). Beim nächsten Betreten
 * und nach dem Laden eines Spielstands ist die Karte sofort hell. Der
 * Zustand steht nicht eigens im Spielstand, sondern wird am Schalter
 * abgelesen; alte Spielstände brauchen deshalb keinen Umstellschritt.
 * Die Common Events der Zonen laufen auch auf der hellen Karte; soll dort
 * nicht mehr geflüstert werden, prüft das Common Event denselben Schalter.
 *
 * Kampf: Die Engine übernimmt die Bildschirmtönung in den Kampf
 * (Hintergrund und Gegner, nicht die Fenster). Damit Gegner in dunklen
 * Zonen gut zu erkennen bleiben, gilt dort nur der Anteil aus dem
 * Parameter „Anteil der Tönung im Kampf“.
 *
 * Der Befehl „Flüstern einblenden“ zeigt einen Satz als Schrift auf dem
 * Bild (kursiv, blass, ohne Namen), spielt ein leises Geräusch und hält
 * das Spiel nicht an. Ist der Satz zu breit, wird die Schrift kleiner.
 * Ein Common Event kann vor dem Befehl prüfen, ob noch geflüstert werden
 * soll (Bedingung mit Skript oder Schalter).
 *
 * Felder ohne Region (0) ändern nichts: Die letzte Zone gilt weiter.
 */

(() => {
  "use strict";
  const PLUGIN = "ZonenStimmung";
  const P = PluginManager.parameters(PLUGIN);
  const zahlOder = (wert, vorgabe) => (wert === undefined || wert === "" || isNaN(Number(wert))) ? vorgabe : Number(wert);
  const grenze = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const DAUER = Math.max(1, zahlOder(P.dauer, 60));
  const NEBEL = grenze(zahlOder(P.nebelDeckkraft, 110), 0, 255);
  const KLAR_DAUER = Math.max(1, zahlOder(P.aufklarDauer, 180));
  const KAMPF = grenze(zahlOder(P.kampfAnteil, 50), 0, 100) / 100;
  const NEBEL_SCHRITT = 2; // Deckkraft je Bild beim Zonenwechsel

  // Notiz der Karte lesen: { 3: { ton: [r, g, b, grau], ce: 7, nebel: "Nebel", deck: 60 }, ... }
  function zonenDerKarte() {
    const meta = ($dataMap && $dataMap.meta) || {};
    const zonen = {};
    let gefunden = false;
    for (const key of Object.keys(meta)) {
      const m = /^zone(\d+)$/.exec(key);
      if (!m) continue;
      const teile = String(meta[key]).split(",").map(s => s.trim());
      const zahl = i => Number(teile[i]) || 0;
      const nebel = teile[5] || "";
      zonen[Number(m[1])] = {
        ton: [zahl(0), zahl(1), zahl(2), zahl(3)],
        ce: zahl(4),
        nebel: nebel,
        deck: nebel ? grenze(zahlOder(teile[6], NEBEL), 0, 255) : 0
      };
      gefunden = true;
    }
    return gefunden ? zonen : null;
  }

  // <aufklaren:12> = Schalter 12, <aufklaren:7A> = Selbstschalter A von Ereignis 7 dieser Karte
  function aufklarenDerKarte() {
    const meta = ($dataMap && $dataMap.meta) || {};
    const m = /^\s*(\d+)\s*([A-Da-d])?\s*$/.exec(String(meta.aufklaren === undefined ? "" : meta.aufklaren));
    if (!m || Number(m[1]) < 1) return null;
    return m[2] ? { ereignis: Number(m[1]), buchstabe: m[2].toUpperCase() } : { schalter: Number(m[1]) };
  }

  // Die Notiz wird je geladener Karte einmal gelesen und nie im Spielstand abgelegt:
  // So gelten nach einer neuen Fassung sofort die neuen Werte, auch in alten Spielständen.
  let gelesen = { daten: null, zonen: null, klar: null, satz: "" };
  function karte() {
    if (gelesen.daten !== $dataMap) {
      const meta = ($dataMap && $dataMap.meta) || {};
      gelesen = {
        daten: $dataMap,
        zonen: zonenDerKarte(),
        klar: aufklarenDerKarte(),
        satz: typeof meta.aufklarenSatz === "string" ? meta.aufklarenSatz.trim() : ""
      };
    }
    return gelesen;
  }

  // Was in dieser Sitzung zuletzt gezeigt wurde (nicht im Spielstand).
  let angewandt = null;   // { map, zone, klar }: zuletzt gesetzte Tönung
  let nebelStand = null;  // { map, wert }: zuletzt gezeigte Deckkraft des Nebels
  let nebelSchritt = NEBEL_SCHRITT;

  const gesehen = () => {
    if (!$gameSystem._zonenGesehen) $gameSystem._zonenGesehen = {};
    return $gameSystem._zonenGesehen;
  };

  const _Game_Map_setup = Game_Map.prototype.setup;
  Game_Map.prototype.setup = function(mapId) {
    _Game_Map_setup.call(this, mapId);
    delete this._zonen; // bis v1.0 lag die gelesene Notiz hier und damit im Spielstand
    this._zone = 0;
    this._zoneFrisch = true; // erste Tönung nach dem Kartenwechsel sofort
    if (!this.zonen() && $gameSystem._zonenTon) {
      $gameScreen.startTint([0, 0, 0, 0], 1);
      $gameSystem._zonenTon = false;
    }
  };

  // Nach dem Laden eines Spielstands gilt, was Notiz und Schalter jetzt sagen, und zwar sofort.
  // (extractSaveContents läuft auf jedem Ladeweg, auch beim Laden aus einer Datei.)
  const _DataManager_extractSaveContents = DataManager.extractSaveContents;
  DataManager.extractSaveContents = function(contents) {
    _DataManager_extractSaveContents.call(this, contents);
    angewandt = null;
    nebelStand = null;
    nebelSchritt = NEBEL_SCHRITT;
    if ($gameMap) delete $gameMap._zonen;
  };

  Game_Map.prototype.zonen = function() {
    return karte().zonen;
  };

  Game_Map.prototype.zone = function() {
    return this._zone || 0;
  };

  Game_Map.prototype.zonenAufgeklart = function() {
    const k = karte().klar;
    if (!k) return false;
    if (k.schalter) return $gameSwitches.value(k.schalter);
    return $gameSelfSwitches.value([this.mapId(), k.ereignis, k.buchstabe]);
  };

  Game_Map.prototype.zonenNebel = function() {
    const z = this.zonen();
    const e = z && z[this.zone()];
    return e && !this.zonenAufgeklart() ? e.nebel : "";
  };

  Game_Map.prototype.zonenNebelDeckkraft = function() {
    const z = this.zonen();
    const e = z && z[this.zone()];
    return e && e.nebel && !this.zonenAufgeklart() ? e.deck : 0;
  };

  const _Game_Map_update = Game_Map.prototype.update;
  Game_Map.prototype.update = function(sceneActive) {
    _Game_Map_update.call(this, sceneActive);
    const zonen = this.zonen();
    if (!zonen || !sceneActive) return;
    const nr = this.regionId($gamePlayer.x, $gamePlayer.y);
    let betreten = false;
    if (nr && nr !== this._zone && zonen[nr]) {
      this._zone = nr;
      betreten = true;
    }
    const e = zonen[this._zone];
    if (!e) return;
    const klar = this.zonenAufgeklart();
    const a = angewandt;
    const frisch = this._zoneFrisch || !a || a.map !== this.mapId();
    if (frisch || a.zone !== this._zone || a.klar !== klar) {
      const klart = !frisch && klar && !a.klar; // der Schalter ist eben angegangen
      const dauer = frisch ? 1 : (a.klar !== klar ? KLAR_DAUER : DAUER);
      $gameScreen.startTint(klar ? [0, 0, 0, 0] : e.ton.slice(), dauer);
      this._zoneFrisch = false;
      $gameSystem._zonenTon = true;
      angewandt = { map: this.mapId(), zone: this._zone, klar: klar };
      if (klart) {
        // Nebel in derselben Zeit ausblenden wie die Tönung
        const jetzt = nebelStand && nebelStand.map === this.mapId() ? nebelStand.wert : 0;
        nebelSchritt = Math.max(0.2, jetzt / KLAR_DAUER);
        if (karte().satz) fluestere(karte().satz, 170, "", 0);
      } else {
        nebelSchritt = NEBEL_SCHRITT;
      }
    }
    const key = this.mapId() + ":" + this._zone;
    if (betreten && e.ce > 0 && !gesehen()[key]) {
      gesehen()[key] = true;
      $gameTemp.reserveCommonEvent(e.ce);
    }
  };

  // ---------- Kampf: Tönung der Zone nur anteilig ----------
  const _Spriteset_Battle_updateBaseFilters = Spriteset_Battle.prototype.updateBaseFilters;
  Spriteset_Battle.prototype.updateBaseFilters = function() {
    if (KAMPF < 1 && $gameSystem._zonenTon) {
      this._baseColorFilter.setColorTone($gameScreen.tone().map(v => v * KAMPF));
    } else {
      _Spriteset_Battle_updateBaseFilters.call(this);
    }
  };

  // ---------- Nebel ----------
  const _Spriteset_Map_createWeather = Spriteset_Map.prototype.createWeather;
  Spriteset_Map.prototype.createWeather = function() {
    this._zonenNebel = new TilingSprite();
    this._zonenNebel.move(0, 0, Graphics.width, Graphics.height);
    this._zonenNebel.opacity = 0;
    this._zonenNebel.visible = false;
    this._zonenNebelName = "";
    this._zonenNebelZug = 0;
    // Nach Menü oder Kampf dort weitermachen, wo der Nebel stand; sonst gilt beim ersten Bild sofort das Ziel.
    this._zonenNebelWert = nebelStand && nebelStand.map === $gameMap.mapId() ? nebelStand.wert : null;
    // Nebelbild schon mit der Karte laden, damit der erste Zonenwechsel nicht stockt.
    const zonen = $gameMap.zonen();
    if (zonen && !$gameMap.zonenAufgeklart()) {
      const mit = Object.keys(zonen).map(nr => zonen[nr]).find(e => e.nebel && e.deck > 0);
      if (mit) {
        this._zonenNebelName = mit.nebel;
        this._zonenNebel.bitmap = ImageManager.loadPicture(mit.nebel);
      }
    }
    this.addChild(this._zonenNebel);
    _Spriteset_Map_createWeather.call(this);
  };

  const _Spriteset_Map_update = Spriteset_Map.prototype.update;
  Spriteset_Map.prototype.update = function() {
    _Spriteset_Map_update.call(this);
    const s = this._zonenNebel;
    if (!s) return;
    const name = $gameMap.zonenNebel();
    if (name && name !== this._zonenNebelName) {
      this._zonenNebelName = name;
      s.bitmap = ImageManager.loadPicture(name);
    }
    const ziel = $gameMap.zonenNebelDeckkraft();
    let wert = this._zonenNebelWert;
    if (wert === null) wert = ziel;
    else if (wert < ziel) wert = Math.min(ziel, wert + nebelSchritt);
    else if (wert > ziel) wert = Math.max(ziel, wert - nebelSchritt);
    if (wert === ziel) nebelSchritt = NEBEL_SCHRITT;
    this._zonenNebelWert = wert;
    nebelStand = { map: $gameMap.mapId(), wert: wert };
    s.opacity = wert;
    s.visible = wert > 0;
    if (wert > 0) {
      this._zonenNebelZug += 0.25;
      s.origin.x = $gameMap.displayX() * $gameMap.tileWidth() + this._zonenNebelZug;
      s.origin.y = $gameMap.displayY() * $gameMap.tileHeight() + this._zonenNebelZug * 0.4;
    }
  };

  // ---------- Flüstern ----------
  const fluester = { text: "", zeit: 0, dauer: 0, neu: false };

  function fluestere(text, dauer, klang, lautstaerke) {
    fluester.text = String(text || "");
    fluester.dauer = Math.max(30, Number(dauer || 170));
    fluester.zeit = 0;
    fluester.neu = true;
    if (klang) {
      AudioManager.playSe({ name: klang, volume: Number(lautstaerke || 35), pitch: 80, pan: 0 });
    }
  }

  PluginManager.registerCommand(PLUGIN, "fluestern", args => {
    fluestere(args.text, args.dauer, String(args.klang || ""), args.lautstaerke);
  });

  const EIN = 40, AUS = 50;

  const _Scene_Map_createDisplayObjects = Scene_Map.prototype.createDisplayObjects;
  Scene_Map.prototype.createDisplayObjects = function() {
    _Scene_Map_createDisplayObjects.call(this);
    const sprite = new Sprite(new Bitmap(Graphics.width, 64));
    sprite.y = Math.round(Graphics.height * 0.7);
    sprite.opacity = 0;
    this._fluesterSprite = sprite;
    // unter den Fenstern, über Karte und Tönung
    this.addChildAt(sprite, this.children.indexOf(this._windowLayer));
    if (fluester.text && fluester.zeit < fluester.dauer + EIN + AUS) fluester.neu = true;
  };

  function zeichne(bitmap, satz) {
    bitmap.clear();
    bitmap.fontFace = $gameSystem.mainFontFace();
    bitmap.fontItalic = true;
    bitmap.textColor = "#dfe6f5";
    bitmap.outlineColor = "rgba(12, 16, 32, 0.75)";
    bitmap.outlineWidth = 4;
    let groesse = 26;
    bitmap.fontSize = groesse;
    while (groesse > 14 && bitmap.measureTextWidth(satz) > bitmap.width - 48) {
      groesse--;
      bitmap.fontSize = groesse;
    }
    bitmap.drawText(satz, 0, 0, bitmap.width, bitmap.height, "center");
  }

  const _Scene_Map_update = Scene_Map.prototype.update;
  Scene_Map.prototype.update = function() {
    _Scene_Map_update.call(this);
    const s = this._fluesterSprite;
    if (!s) return;
    if (fluester.neu) {
      fluester.neu = false;
      zeichne(s.bitmap, fluester.text);
    }
    if (!fluester.text) {
      s.opacity = 0;
      return;
    }
    const t = fluester.zeit++;
    const ende = EIN + fluester.dauer + AUS;
    if (t < EIN) s.opacity = Math.round(210 * t / EIN);
    else if (t < EIN + fluester.dauer) s.opacity = 210;
    else if (t < ende) s.opacity = Math.round(210 * (ende - t) / AUS);
    else {
      s.opacity = 0;
      fluester.text = "";
    }
  };

  // für Tests
  window.ZonenStimmung = {
    zonenDerKarte, aufklarenDerKarte, fluester, DAUER, NEBEL, KLAR_DAUER, KAMPF,
    zustand: () => ({
      map: $gameMap.mapId(),
      zone: $gameMap.zone(),
      aufgeklart: $gameMap.zonenAufgeklart(),
      ton: $gameScreen.tone().map(v => Math.round(v)),
      nebelZiel: $gameMap.zonenNebelDeckkraft(),
      nebel: nebelStand && nebelStand.map === $gameMap.mapId() ? Math.round(nebelStand.wert) : 0,
      fluestern: fluester.text
    })
  };
})();
