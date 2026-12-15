//=============================================================================
// ZonenStimmung.js
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v1.0 Stimmung je Zone einer Karte: Bildschirmtönung, Nebel, einmaliges Ereignis beim Betreten; dazu eingeblendetes Flüstern ohne Textfenster.
 * @author F. Heyne, mit KI-Unterstützung (Claude Code)
 *
 * @param dauer
 * @text Übergang der Tönung in Bildern
 * @desc So lange dauert der Wechsel der Tönung beim Betreten einer Zone (60 Bilder = 1 Sekunde).
 * @type number
 * @default 60
 *
 * @param nebelDeckkraft
 * @text Deckkraft des Nebels (0 bis 255)
 * @type number
 * @default 110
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
 *   <zone3:-34,-22,-10,20,7,Nebel>
 *
 * Zone 3: Tönung Rot, Grün, Blau, Grau (wie im Befehl „Bildschirm tönen“),
 * dann die Nummer eines Common Events, das beim ersten Betreten der Zone
 * einmal läuft (0 oder weglassen = keines), dann der Name eines Bildes aus
 * img/pictures, das als Nebel langsam über die Karte zieht (weglassen =
 * kein Nebel). Betritt die Spielfigur eine Zone, wechselt die Tönung weich.
 * Verlässt sie die Karte auf eine Karte ohne Zonen, wird die Tönung
 * zurückgesetzt. Welche Zonen schon betreten wurden, steht im Spielstand.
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
  const DAUER = Math.max(1, Number(P.dauer || 60));
  const NEBEL = Math.max(0, Math.min(255, Number(P.nebelDeckkraft || 110)));

  // Notiz der Karte lesen: { 3: { ton: [r, g, b, grau], ce: 7, nebel: "Nebel" }, ... }
  function zonenDerKarte() {
    const meta = ($dataMap && $dataMap.meta) || {};
    const zonen = {};
    let gefunden = false;
    for (const key of Object.keys(meta)) {
      const m = /^zone(\d+)$/.exec(key);
      if (!m) continue;
      const teile = String(meta[key]).split(",").map(s => s.trim());
      const zahl = i => Number(teile[i]) || 0;
      zonen[Number(m[1])] = {
        ton: [zahl(0), zahl(1), zahl(2), zahl(3)],
        ce: zahl(4),
        nebel: teile[5] || ""
      };
      gefunden = true;
    }
    return gefunden ? zonen : null;
  }

  const gesehen = () => {
    if (!$gameSystem._zonenGesehen) $gameSystem._zonenGesehen = {};
    return $gameSystem._zonenGesehen;
  };

  const _Game_Map_setup = Game_Map.prototype.setup;
  Game_Map.prototype.setup = function(mapId) {
    _Game_Map_setup.call(this, mapId);
    this._zonen = zonenDerKarte();
    this._zone = 0;
    this._zoneFrisch = true; // erste Tönung nach dem Kartenwechsel sofort
    if (!this._zonen && $gameSystem._zonenTon) {
      $gameScreen.startTint([0, 0, 0, 0], 1);
      $gameSystem._zonenTon = false;
    }
  };

  // Nach dem Laden eines Spielstands ist $dataMap schon da, setup läuft aber nicht.
  Game_Map.prototype.zonen = function() {
    if (this._zonen === undefined) this._zonen = zonenDerKarte();
    return this._zonen;
  };

  Game_Map.prototype.zone = function() {
    return this._zone || 0;
  };

  Game_Map.prototype.zonenNebel = function() {
    const z = this.zonen();
    const e = z && z[this.zone()];
    return e ? e.nebel : "";
  };

  const _Game_Map_update = Game_Map.prototype.update;
  Game_Map.prototype.update = function(sceneActive) {
    _Game_Map_update.call(this, sceneActive);
    const zonen = this.zonen();
    if (!zonen || !sceneActive) return;
    const nr = this.regionId($gamePlayer.x, $gamePlayer.y);
    if (!nr || nr === this._zone || !zonen[nr]) return;
    this._zone = nr;
    const e = zonen[nr];
    $gameScreen.startTint(e.ton.slice(), this._zoneFrisch ? 1 : DAUER);
    this._zoneFrisch = false;
    $gameSystem._zonenTon = true;
    const key = this.mapId() + ":" + nr;
    if (e.ce > 0 && !gesehen()[key]) {
      gesehen()[key] = true;
      $gameTemp.reserveCommonEvent(e.ce);
    }
  };

  // ---------- Nebel ----------
  const _Spriteset_Map_createWeather = Spriteset_Map.prototype.createWeather;
  Spriteset_Map.prototype.createWeather = function() {
    this._zonenNebel = new TilingSprite();
    this._zonenNebel.move(0, 0, Graphics.width, Graphics.height);
    this._zonenNebel.opacity = 0;
    this._zonenNebelName = "";
    this._zonenNebelZug = 0;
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
    const ziel = name ? NEBEL : 0;
    if (s.opacity < ziel) s.opacity = Math.min(ziel, s.opacity + 2);
    else if (s.opacity > ziel) s.opacity = Math.max(ziel, s.opacity - 2);
    if (s.opacity > 0) {
      this._zonenNebelZug += 0.25;
      s.origin.x = $gameMap.displayX() * $gameMap.tileWidth() + this._zonenNebelZug;
      s.origin.y = $gameMap.displayY() * $gameMap.tileHeight() + this._zonenNebelZug * 0.4;
    }
  };

  // ---------- Flüstern ----------
  const fluester = { text: "", zeit: 0, dauer: 0, neu: false };

  PluginManager.registerCommand(PLUGIN, "fluestern", args => {
    fluester.text = String(args.text || "");
    fluester.dauer = Math.max(30, Number(args.dauer || 170));
    fluester.zeit = 0;
    fluester.neu = true;
    const klang = String(args.klang || "");
    if (klang) {
      AudioManager.playSe({ name: klang, volume: Number(args.lautstaerke || 35), pitch: 80, pan: 0 });
    }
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
  window.ZonenStimmung = { zonenDerKarte, fluester, DAUER, NEBEL };
})();
