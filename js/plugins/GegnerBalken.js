//=============================================================================
// GegnerBalken.js
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v1.0 Gegner zeigen im Kampf einen Balken: klein unter dem Bild, für markierte Gegner breit oben mit Name und Zahl.
 * @author F. Heyne, mit KI-Unterstützung (Claude Code)
 *
 * @param notiz
 * @text Notiz für den großen Balken
 * @desc Gegner mit dieser Notiz (in spitzen Klammern) bekommen den breiten Balken oben statt des kleinen.
 * @default bossbalken
 *
 * @param notizOhne
 * @text Notiz für „kein Balken“
 * @desc Gegner mit dieser Notiz bekommen gar keinen Balken.
 * @default ohnebalken
 *
 * @param beschriftung
 * @text Beschriftung
 * @desc Steht im großen Balken vor der Zahl, etwa „Leben“ oder „Überzeugung“. Leer = keine Beschriftung.
 * @default
 *
 * @param zahlText
 * @text Aufbau der Zahl
 * @desc %1 = aktueller Wert, %2 = Höchstwert, %3 = Anteil in Prozent.
 * @default %1 / %2
 *
 * @param kleinZeigen
 * @text Kleine Balken zeigen
 * @type boolean
 * @default true
 *
 * @param kleinZahl
 * @text Kleiner Balken: Zahl zeigen
 * @desc Die Zahl steht dann klein unter dem Balken.
 * @type boolean
 * @default false
 *
 * @param kleinHoehe
 * @text Kleiner Balken: Höhe
 * @type number
 * @min 3
 * @default 8
 *
 * @param kleinAnteil
 * @text Kleiner Balken: Breite in Prozent des Bildes
 * @type number
 * @min 10
 * @default 70
 *
 * @param kleinMin
 * @text Kleiner Balken: Mindestbreite
 * @type number
 * @default 80
 *
 * @param kleinMax
 * @text Kleiner Balken: Höchstbreite
 * @type number
 * @default 200
 *
 * @param kleinVersatz
 * @text Kleiner Balken: Abstand unter dem Bild
 * @desc In Bildpunkten ab der Unterkante des Gegnerbilds. Negative Zahl = in das Bild hinein.
 * @type number
 * @min -400
 * @default 2
 *
 * @param bossZeigen
 * @text Großen Balken zeigen
 * @type boolean
 * @default true
 *
 * @param bossZahl
 * @text Großer Balken: Zahl zeigen
 * @type boolean
 * @default true
 *
 * @param bossName
 * @text Großer Balken: Name zeigen
 * @type boolean
 * @default true
 *
 * @param bossHoehe
 * @text Großer Balken: Höhe
 * @type number
 * @min 4
 * @default 14
 *
 * @param bossRand
 * @text Großer Balken: Rand links und rechts
 * @type number
 * @default 16
 *
 * @param bossOben
 * @text Großer Balken: Abstand von oben
 * @type number
 * @default 6
 *
 * @param farbeVoll
 * @text Farbe bei viel
 * @default #58c468
 *
 * @param farbeMittel
 * @text Farbe bei mittel
 * @default #e8c040
 *
 * @param farbeNiedrig
 * @text Farbe bei wenig
 * @default #e05048
 *
 * @param schwelleMittel
 * @text Ab hier „mittel“ (Prozent)
 * @desc Bei diesem Anteil und darunter wechselt die Farbe von „viel“ zu „mittel“.
 * @type number
 * @default 50
 *
 * @param schwelleNiedrig
 * @text Ab hier „wenig“ (Prozent)
 * @type number
 * @default 25
 *
 * @param farbeNachlauf
 * @text Farbe des Nachlaufs
 * @desc Der Teil, der nach einem Treffer kurz stehen bleibt und dann abläuft.
 * @default #ffffff
 *
 * @param farbeGrund
 * @text Farbe des leeren Balkens
 * @default #2c2c34
 *
 * @param farbeRahmen
 * @text Farbe des Rahmens
 * @default #000000
 *
 * @param nachlaufWarten
 * @text Nachlauf: Wartezeit in Bildern
 * @desc So lange bleibt der verlorene Teil stehen, bevor er abläuft (60 Bilder = 1 Sekunde).
 * @type number
 * @default 24
 *
 * @help
 * Jeder Gegner zeigt im Kampf, wie viel er noch aushält. Die Werte kommen aus
 * der Datenbank (HP des Gegners); das Plugin ändert nichts am Kampf.
 *
 * Kleiner Balken: unter dem Gegnerbild, so breit wie ein Teil des Bildes
 * (zwischen Mindest- und Höchstbreite), ohne Zahl. Die Farbe wechselt mit dem
 * Anteil (viel, mittel, wenig). Nach einem Treffer bleibt der verlorene Teil
 * kurz hell stehen und läuft dann ab. Ist der Gegner besiegt, verschwindet
 * der Balken.
 *
 * Großer Balken: Ein Gegner mit der Notiz <bossbalken> bekommt statt des
 * kleinen einen breiten Balken oben über den Bildschirm, links der Name,
 * rechts die Zahl („870 / 1450“). Bei mehreren Gegnern im Kampf gilt er für
 * den ersten markierten; weitere markierte Gegner bekommen den kleinen
 * Balken. Kampflog, Hilfefenster, Abbrechen-Knopf und Nachrichten, die oben
 * stehen, rücken in diesem Kampf unter den Balken.
 *
 * Kein Balken: Notiz <ohnebalken> am Gegner.
 *
 * Die Balken erscheinen mit der ersten Befehlseingabe. Was ein Kampfereignis
 * in Runde 0 an den HP ändert (etwa ein Abzug für eine Vorleistung), ist
 * dann schon eingerechnet: Der Balken beginnt beim verringerten Wert, der
 * Höchstwert bleibt der aus der Datenbank.
 *
 * Lage: Im Standardaufbau von MZ enden die Gegnerbilder genau an der
 * Oberkante des Statusfensters. Der kleine Balken liegt deshalb über dem
 * Statusfenster auf dessen dunklem Streifen. Öffnet sich dort ein anderes
 * Fenster (Skills, Gegenstände, Zielwahl), verschwindet er, bis es wieder
 * zu ist. Sollen die Balken auch bei der Zielwahl zu sehen sein, die
 * Gegner in der Truppe etwas höher setzen (Y höchstens 426 bei Höhe 8).
 *
 * Andere Wörter: „Beschriftung“ auf „Überzeugung“ setzen, dann steht im
 * großen Balken „Überzeugung 870 / 1450“. „Aufbau der Zahl“ auf „%3 %“
 * zeigt den Anteil in Prozent.
 *
 * Keine Plugin-Befehle, nichts im Spielstand. Zum Nachsehen in der Konsole:
 * GegnerBalken.zustand() nennt je Balken Art, Name, Werte, Text, Farbe,
 * Lage und Sichtbarkeit.
 */

var GegnerBalken = (() => {
  "use strict";
  const P = PluginManager.parameters("GegnerBalken");
  const zahl = (key, vorgabe) => {
    const v = parseFloat(P[key]);
    return Number.isFinite(v) ? v : vorgabe;
  };
  const wort = (key, vorgabe) => (P[key] === undefined ? vorgabe : String(P[key]));
  const schalter = (key, vorgabe) => (P[key] === undefined || P[key] === "" ? vorgabe : String(P[key]) === "true");

  const NOTIZ = wort("notiz", "bossbalken").trim() || "bossbalken";
  const NOTIZ_OHNE = wort("notizOhne", "ohnebalken").trim() || "ohnebalken";
  const BESCHRIFTUNG = wort("beschriftung", "").trim();
  const ZAHL_TEXT = wort("zahlText", "%1 / %2") || "%1 / %2";
  const KLEIN = {
    zeigen: schalter("kleinZeigen", true),
    zahl: schalter("kleinZahl", false),
    hoehe: Math.max(3, zahl("kleinHoehe", 8)),
    anteil: Math.max(10, zahl("kleinAnteil", 70)) / 100,
    min: Math.max(16, zahl("kleinMin", 80)),
    max: Math.max(16, zahl("kleinMax", 200)),
    versatz: zahl("kleinVersatz", 2),
  };
  const BOSS = {
    zeigen: schalter("bossZeigen", true),
    zahl: schalter("bossZahl", true),
    name: schalter("bossName", true),
    hoehe: Math.max(4, zahl("bossHoehe", 14)),
    rand: Math.max(0, zahl("bossRand", 16)),
    oben: Math.max(0, zahl("bossOben", 6)),
  };
  const FARBEN = [wort("farbeNiedrig", "#e05048"), wort("farbeMittel", "#e8c040"), wort("farbeVoll", "#58c468")];
  const SCHWELLE_MITTEL = zahl("schwelleMittel", 50) / 100;
  const SCHWELLE_NIEDRIG = zahl("schwelleNiedrig", 25) / 100;
  const FARBE_NACHLAUF = wort("farbeNachlauf", "#ffffff");
  const FARBE_GRUND = wort("farbeGrund", "#2c2c34");
  const FARBE_RAHMEN = wort("farbeRahmen", "#000000");
  const WARTEN = Math.max(0, zahl("nachlaufWarten", 24));

  const RAND = 2; // Rahmen um die Füllung
  const POLSTER = 6; // Abstand im großen Balken
  const ZEILE = 26; // Textzeile im großen Balken
  const SCHRIFT_GROSS = 20;
  const SCHRIFT_KLEIN = 15;
  const ZEILE_KLEIN = 20;

  // ---------- Farben ----------
  function rgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
    const n = m ? parseInt(m[1], 16) : 0xffffff;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const css = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a === undefined ? 1 : a})`;
  const heller = (c, t) => c.map(v => Math.round(v + (255 - v) * t));

  // 2 = viel, 1 = mittel, 0 = wenig
  const stufeVon = anteil => (anteil <= SCHWELLE_NIEDRIG ? 0 : anteil <= SCHWELLE_MITTEL ? 1 : 2);

  function zahlText(e) {
    const prozent = e.mhp > 0 ? Math.round((e.hp / e.mhp) * 100) : 0;
    return ZAHL_TEXT.replace("%1", e.hp).replace("%2", e.mhp).replace("%3", e.hp > 0 ? Math.max(1, prozent) : 0);
  }

  const hatNotiz = (e, name) => !!(e && e.enemy() && e.enemy().meta && e.enemy().meta[name]);
  // Bereit ist der Kampf mit der ersten Befehlseingabe: Dann sind die Kampfereignisse der
  // Runde 0 gelaufen. MZ setzt die Phase nach jeder Runde wieder kurz auf "start", deshalb
  // merkt sich die Szene, dass es einmal so weit war.
  const kampfBereit = () => {
    const sz = SceneManager._scene;
    if (!(sz instanceof Scene_Battle)) return false;
    if (!sz._gegnerBalkenBereit) {
      const ph = BattleManager._phase;
      sz._gegnerBalkenBereit = !!ph && ph !== "init" && ph !== "start";
    }
    return sz._gegnerBalkenBereit;
  };

  //---------------------------------------------------------------------------
  // Sprite_BalkenLeiste: Rahmen, Grund, Nachlauf und Füllung
  //---------------------------------------------------------------------------
  function Sprite_BalkenLeiste() {
    this.initialize(...arguments);
  }
  Sprite_BalkenLeiste.prototype = Object.create(Sprite.prototype);
  Sprite_BalkenLeiste.prototype.constructor = Sprite_BalkenLeiste;

  Sprite_BalkenLeiste.prototype.initialize = function (breite, hoehe) {
    Sprite.prototype.initialize.call(this);
    this._breite = Math.max(4, Math.round(breite));
    this._hoehe = Math.max(2, Math.round(hoehe));
    this._wert = 1; // gezeigte Füllung, 0 bis 1
    this._spur = 1; // Nachlauf, 0 bis 1
    this._warte = 0;
    this._stufe = -1;
    const w = this._breite, h = this._hoehe;
    this.bitmap = new Bitmap(w + 2 * RAND, h + 2 * RAND);
    this.bitmap.fillRect(0, 0, w + 2 * RAND, h + 2 * RAND, css(rgb(FARBE_RAHMEN), 0.8));
    this.bitmap.fillRect(RAND, RAND, w, h, css(rgb(FARBE_GRUND), 0.92));
    this._spurSprite = new Sprite(new Bitmap(w, h));
    this._spurSprite.bitmap.fillRect(0, 0, w, h, css(rgb(FARBE_NACHLAUF), 0.9));
    this._spurSprite.move(RAND, RAND);
    this.addChild(this._spurSprite);
    this._fuellSprite = new Sprite(new Bitmap(w, h));
    this._fuellSprite.move(RAND, RAND);
    this.addChild(this._fuellSprite);
    this.zeichne();
  };

  Sprite_BalkenLeiste.prototype.destroy = function () {
    for (const s of [this, this._spurSprite, this._fuellSprite]) {
      if (s && s.bitmap) s.bitmap.destroy();
    }
    Sprite.prototype.destroy.call(this);
  };

  Sprite_BalkenLeiste.prototype.gesamtBreite = function () {
    return this._breite + 2 * RAND;
  };
  Sprite_BalkenLeiste.prototype.gesamtHoehe = function () {
    return this._hoehe + 2 * RAND;
  };

  // ziel: Anteil 0 bis 1. sofort: ohne Nachlauf übernehmen.
  Sprite_BalkenLeiste.prototype.setze = function (ziel, sofort, eilig) {
    ziel = Math.min(1, Math.max(0, ziel));
    if (sofort) {
      this._wert = this._spur = ziel;
      this._warte = 0;
    } else {
      if (ziel < this._wert) {
        // Schaden: Füllung springt, der verlorene Teil bleibt kurz stehen
        this._wert = ziel;
        this._warte = WARTEN;
      } else if (ziel > this._wert) {
        // Heilung: Füllung wächst
        this._wert = Math.min(ziel, this._wert + Math.max(0.004, (ziel - this._wert) * 0.12));
      }
      if (this._spur > this._wert) {
        if (eilig) this._warte = Math.min(this._warte, 8);
        if (this._warte > 0) this._warte--;
        else this._spur = Math.max(this._wert, this._spur - Math.max(0.004, (this._spur - this._wert) * 0.09));
      } else {
        this._spur = this._wert;
      }
    }
    this.zeichne();
  };

  Sprite_BalkenLeiste.prototype.laeuftNach = function () {
    return this._spur > this._wert;
  };

  Sprite_BalkenLeiste.prototype.zeichne = function () {
    const w = this._breite, h = this._hoehe;
    const stufe = stufeVon(this._wert);
    if (stufe !== this._stufe) {
      this._stufe = stufe;
      const c = rgb(FARBEN[stufe]);
      const b = this._fuellSprite.bitmap;
      b.clear();
      b.gradientFillRect(0, 0, w, h, css(heller(c, 0.35)), css(c), true);
    }
    // auch der letzte Rest bleibt als ein Bildpunkt sichtbar
    const fw = this._wert > 0 ? Math.max(1, Math.round(w * this._wert)) : 0;
    const sw = this._spur > 0 ? Math.max(fw, Math.round(w * this._spur)) : 0;
    if (fw !== this._fw) {
      this._fw = fw;
      this._fuellSprite.setFrame(0, 0, fw, h);
    }
    if (sw !== this._sw) {
      this._sw = sw;
      this._spurSprite.setFrame(0, 0, sw, h);
    }
  };

  function schrift(bitmap, groesse) {
    bitmap.fontFace = $gameSystem.mainFontFace();
    bitmap.fontSize = groesse;
    bitmap.textColor = "#ffffff";
    bitmap.outlineColor = "rgba(0, 0, 0, 0.85)";
    bitmap.outlineWidth = 4;
  }

  //---------------------------------------------------------------------------
  // Sprite_GegnerBalkenKlein: unter dem Gegnerbild
  //---------------------------------------------------------------------------
  function Sprite_GegnerBalkenKlein() {
    this.initialize(...arguments);
  }
  Sprite_GegnerBalkenKlein.prototype = Object.create(Sprite.prototype);
  Sprite_GegnerBalkenKlein.prototype.constructor = Sprite_GegnerBalkenKlein;

  Sprite_GegnerBalkenKlein.prototype.initialize = function (szene, gegnerSprite) {
    Sprite.prototype.initialize.call(this);
    this._szene = szene;
    this._gs = gegnerSprite;
    this._gegner = gegnerSprite._enemy;
    this._leiste = null;
    this._bildBreite = 0;
    this._text = null;
    this._zahlSprite = null;
    this.opacity = 0;
    this.art = "klein";
  };

  Sprite_GegnerBalkenKlein.prototype.destroy = function () {
    if (this._zahlSprite && this._zahlSprite.bitmap) this._zahlSprite.bitmap.destroy();
    Sprite.prototype.destroy.call(this);
  };

  // Die Breite hängt am Gegnerbild; erst bauen, wenn es geladen ist (und neu, wenn sich der Gegner verwandelt).
  Sprite_GegnerBalkenKlein.prototype.baue = function () {
    const bild = this._gs.bitmap;
    if (!bild || !bild.isReady() || bild.width <= 0) return;
    if (this._leiste && this._bildBreite === bild.width) return;
    this._bildBreite = bild.width;
    const w = Math.round(Math.min(KLEIN.max, Math.max(KLEIN.min, bild.width * KLEIN.anteil)));
    const alt = this._leiste;
    this._leiste = new Sprite_BalkenLeiste(w, KLEIN.hoehe);
    if (alt) {
      this._leiste.setze(alt._wert, true);
      this.removeChild(alt);
      alt.destroy();
    } else {
      this._leiste.setze(this.anteil(), true);
    }
    this.addChild(this._leiste);
    if (KLEIN.zahl) {
      if (this._zahlSprite) {
        this.removeChild(this._zahlSprite);
        this._zahlSprite.bitmap.destroy();
        this._zahlSprite.destroy();
      }
      this._zahlSprite = new Sprite(new Bitmap(Math.max(w + 2 * RAND, 120), ZEILE_KLEIN));
      this._zahlSprite.move((w + 2 * RAND - this._zahlSprite.bitmap.width) / 2, KLEIN.hoehe + 2 * RAND);
      this.addChild(this._zahlSprite);
      this._text = null;
    }
  };

  Sprite_GegnerBalkenKlein.prototype.anteil = function () {
    const e = this._gegner;
    return e.mhp > 0 ? e.hp / e.mhp : 0;
  };

  Sprite_GegnerBalkenKlein.prototype.rechteck = function () {
    const l = this._leiste;
    const h = l ? l.gesamtHoehe() + (KLEIN.zahl ? ZEILE_KLEIN : 0) : 0;
    return new Rectangle(this.x, this.y, l ? l.gesamtBreite() : 0, h);
  };

  // Liegt ein offenes Fenster über dem Balken? Status- und Logfenster zählen nicht.
  Sprite_GegnerBalkenKlein.prototype.verdeckt = function () {
    const sz = this._szene, wl = sz._windowLayer;
    if (!wl) return false;
    const r = this.rechteck();
    for (const w of wl.children) {
      if (!w._isWindow || !w.visible || w.openness <= 0) continue;
      if (w === sz._statusWindow || w === sz._logWindow) continue;
      const wx = wl.x + w.x, wy = wl.y + w.y;
      if (r.x < wx + w.width && r.x + r.width > wx && r.y < wy + w.height && r.y + r.height > wy) return true;
    }
    return false;
  };

  Sprite_GegnerBalkenKlein.prototype.update = function () {
    Sprite.prototype.update.call(this);
    this.baue();
    const l = this._leiste;
    if (!l) return;
    const e = this._gegner;
    const feld = this._szene._spriteset._battleField;
    this.x = Math.round(feld.x + this._gs._homeX - l.gesamtBreite() / 2);
    this.y = Math.round(feld.y + this._gs._homeY + KLEIN.versatz);
    const bereit = kampfBereit();
    const lebt = e.isAlive() && e.isAppeared();
    l.setze(this.anteil(), !bereit || this.opacity === 0, !lebt);
    if (this._zahlSprite) {
      const t = zahlText(e);
      if (t !== this._text) {
        this._text = t;
        const b = this._zahlSprite.bitmap;
        b.clear();
        schrift(b, SCHRIFT_KLEIN);
        b.drawText(t, 0, 0, b.width, ZEILE_KLEIN, "center");
      }
    }
    // besiegt: erst ablaufen lassen, dann ausblenden
    const sichtbar = bereit && (lebt || (e.isDead() && l.laeuftNach()));
    if (!sichtbar) this.opacity = Math.max(0, this.opacity - 16);
    else if (this.verdeckt()) this.opacity = Math.max(0, this.opacity - 64);
    else this.opacity = Math.min(255, this.opacity + 24);
  };

  Sprite_GegnerBalkenKlein.prototype.zustand = function () {
    const e = this._gegner, l = this._leiste, r = this.rechteck();
    return {
      art: this.art, name: e.name(), hp: e.hp, mhp: e.mhp,
      gezeigt: l ? Math.round(l._wert * 1000) / 1000 : null,
      nachlauf: l ? Math.round(l._spur * 1000) / 1000 : null,
      farbe: l ? FARBEN[l._stufe] : null,
      text: this._text, sichtbar: this.opacity,
      lage: [r.x, r.y, r.width, r.height],
    };
  };

  //---------------------------------------------------------------------------
  // Sprite_GegnerBalkenBoss: oben über die Breite, mit Name und Zahl
  //---------------------------------------------------------------------------
  function Sprite_GegnerBalkenBoss() {
    this.initialize(...arguments);
  }
  Sprite_GegnerBalkenBoss.prototype = Object.create(Sprite.prototype);
  Sprite_GegnerBalkenBoss.prototype.constructor = Sprite_GegnerBalkenBoss;

  Sprite_GegnerBalkenBoss.hoehe = function () {
    const zeile = BOSS.name || BOSS.zahl || BESCHRIFTUNG ? ZEILE : 0;
    return POLSTER + zeile + BOSS.hoehe + 2 * RAND + POLSTER;
  };

  Sprite_GegnerBalkenBoss.prototype.initialize = function (szene, gegner) {
    Sprite.prototype.initialize.call(this);
    this._szene = szene;
    this._gegner = gegner;
    this.art = "boss";
    this._text = null;
    this._name = null;
    const breite = Math.max(120, Graphics.width - 2 * BOSS.rand);
    const hoehe = Sprite_GegnerBalkenBoss.hoehe();
    this._zeile = hoehe - (POLSTER + BOSS.hoehe + 2 * RAND + POLSTER);
    // Platte hinter Text und Balken, damit beides auf jedem Hintergrund lesbar ist
    this.bitmap = new Bitmap(breite, hoehe);
    this.bitmap.gradientFillRect(0, 0, breite, hoehe, "rgba(0, 0, 0, 0.6)", "rgba(0, 0, 0, 0.35)", true);
    this.move(BOSS.rand, BOSS.oben);
    this._leiste = new Sprite_BalkenLeiste(breite - 2 * POLSTER - 2 * RAND, BOSS.hoehe);
    this._leiste.move(POLSTER, POLSTER + this._zeile);
    this._leiste.setze(this.anteil(), true);
    this.addChild(this._leiste);
    if (this._zeile > 0) {
      this._textSprite = new Sprite(new Bitmap(breite - 2 * POLSTER, this._zeile));
      this._textSprite.move(POLSTER, POLSTER - 2);
      this.addChild(this._textSprite);
    }
    this.opacity = 0;
  };

  Sprite_GegnerBalkenBoss.prototype.destroy = function () {
    if (this._textSprite && this._textSprite.bitmap) this._textSprite.bitmap.destroy();
    if (this.bitmap) this.bitmap.destroy();
    Sprite.prototype.destroy.call(this);
  };

  Sprite_GegnerBalkenBoss.prototype.anteil = function () {
    const e = this._gegner;
    return e.mhp > 0 ? e.hp / e.mhp : 0;
  };

  Sprite_GegnerBalkenBoss.prototype.rechteck = function () {
    return new Rectangle(this.x, this.y, this.bitmap.width, this.bitmap.height);
  };

  Sprite_GegnerBalkenBoss.prototype.rechts = function () {
    const teile = [];
    if (BESCHRIFTUNG) teile.push(BESCHRIFTUNG);
    if (BOSS.zahl) teile.push(zahlText(this._gegner));
    return teile.join(" ");
  };

  Sprite_GegnerBalkenBoss.prototype.schreibe = function () {
    if (!this._textSprite) return;
    const name = BOSS.name ? this._gegner.name() : "";
    const t = this.rechts();
    if (t === this._text && name === this._name) return;
    this._text = t;
    this._name = name;
    const b = this._textSprite.bitmap;
    b.clear();
    schrift(b, SCHRIFT_GROSS);
    const tw = t ? Math.ceil(b.measureTextWidth(t)) : 0;
    if (t) b.drawText(t, 0, 0, b.width - 2, this._zeile, "right");
    if (name) b.drawText(name, 2, 0, Math.max(40, b.width - tw - 18), this._zeile, "left");
  };

  Sprite_GegnerBalkenBoss.prototype.update = function () {
    Sprite.prototype.update.call(this);
    const e = this._gegner;
    const bereit = kampfBereit();
    const lebt = e.isAlive() && e.isAppeared();
    this._leiste.setze(this.anteil(), !bereit || this.opacity === 0, !lebt);
    this.schreibe();
    const sichtbar = bereit && (lebt || (e.isDead() && this._leiste.laeuftNach()));
    if (sichtbar) this.opacity = Math.min(255, this.opacity + 24);
    else this.opacity = Math.max(0, this.opacity - 10);
  };

  Sprite_GegnerBalkenBoss.prototype.zustand = function () {
    const e = this._gegner, l = this._leiste, r = this.rechteck();
    return {
      art: this.art, name: e.name(), hp: e.hp, mhp: e.mhp,
      gezeigt: Math.round(l._wert * 1000) / 1000,
      nachlauf: Math.round(l._spur * 1000) / 1000,
      farbe: FARBEN[l._stufe],
      text: this._text, sichtbar: this.opacity,
      lage: [r.x, r.y, r.width, r.height],
    };
  };

  //---------------------------------------------------------------------------
  // Kampfszene
  //---------------------------------------------------------------------------
  const _createDisplayObjects = Scene_Battle.prototype.createDisplayObjects;
  Scene_Battle.prototype.createDisplayObjects = function () {
    _createDisplayObjects.call(this);
    this.erzeugeGegnerBalken();
  };

  Scene_Battle.prototype.erzeugeGegnerBalken = function () {
    this._gegnerBalken = [];
    this._gegnerBalkenVersatz = 0;
    const gegner = $gameTroop.members();
    const boss = BOSS.zeigen ? gegner.find(e => hatNotiz(e, NOTIZ) && !hatNotiz(e, NOTIZ_OHNE)) : null;
    if (boss) {
      // unter den Fenstern: Ein Fenster, das doch einmal darüber liegt, gewinnt
      const s = new Sprite_GegnerBalkenBoss(this, boss);
      this.addChildAt(s, this.children.indexOf(this._windowLayer));
      this._gegnerBalken.push(s);
      this.rueckeFensterUnterBalken(s);
    }
    if (KLEIN.zeigen) {
      // über den Fenstern, weil die Gegnerbilder an der Oberkante des Statusfensters enden
      this._gegnerBalkenEbene = new Sprite();
      this.addChild(this._gegnerBalkenEbene);
      for (const gs of this._spriteset._enemySprites) {
        const e = gs._enemy;
        if (!e || e === boss || hatNotiz(e, NOTIZ_OHNE)) continue;
        const s = new Sprite_GegnerBalkenKlein(this, gs);
        this._gegnerBalkenEbene.addChild(s);
        this._gegnerBalken.push(s);
      }
    }
  };

  // Log, Hilfe und Abbrechen-Knopf stehen sonst genau dort, wo der große Balken liegt.
  Scene_Battle.prototype.rueckeFensterUnterBalken = function (balken) {
    const unten = balken.y + balken.bitmap.height + 2;
    const v = Math.max(0, Math.round(unten - this._windowLayer.y));
    this._gegnerBalkenVersatz = v;
    if (this._logWindow) this._logWindow.y += v;
    if (this._helpWindow) this._helpWindow.y += v;
    if (this._cancelButton) this._cancelButton.y += v;
  };

  const bossVersatz = () => {
    const sz = SceneManager._scene;
    return sz instanceof Scene_Battle && sz._gegnerBalkenVersatz ? sz._gegnerBalkenVersatz : 0;
  };

  // Nachricht oben (Position 0): unter den großen Balken
  const _msgPlacement = Window_Message.prototype.updatePlacement;
  Window_Message.prototype.updatePlacement = function () {
    _msgPlacement.call(this);
    const v = bossVersatz();
    this._gegnerBalkenOben = false;
    if (v && this._positionType === 0) {
      this.y += v;
      this._gegnerBalkenOben = true;
    }
  };

  // Zustands-Icons hoher Gegnerbilder stehen sonst im großen Balken.
  const _updateStateSprite = Sprite_Enemy.prototype.updateStateSprite;
  Sprite_Enemy.prototype.updateStateSprite = function () {
    _updateStateSprite.call(this);
    const v = bossVersatz();
    if (v && this.parent) {
      const sz = SceneManager._scene;
      const oben = sz._windowLayer.y + v + ImageManager.iconHeight / 2 - this.parent.y - this.y;
      if (this._stateIconSprite.y < oben) this._stateIconSprite.y = oben;
    }
  };

  // Das Namensfeld stünde sonst über der Nachricht, also im Balken.
  const _namePlacement = Window_NameBox.prototype.updatePlacement;
  Window_NameBox.prototype.updatePlacement = function () {
    _namePlacement.call(this);
    const m = this._messageWindow;
    if (m && m._gegnerBalkenOben && bossVersatz()) this.y = m.y + m.height;
  };

  return {
    // je Balken: Art, Name, Werte, Text, Farbe, Lage [x, y, Breite, Höhe], Sichtbarkeit 0 bis 255
    zustand() {
      const sz = SceneManager._scene;
      if (!(sz instanceof Scene_Battle) || !sz._gegnerBalken) return [];
      return sz._gegnerBalken.map(s => s.zustand());
    },
    versatz: bossVersatz,
    notiz: NOTIZ,
  };
})();
