//=============================================================================
// GegnerSicht.js
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v1.0 Gegner auf der Karte bemerken die Spielfigur in Sichtweite, erschrecken kurz und verfolgen sie; nach einigen Feldern geben sie auf.
 * @author F. Heyne, mit KI-Unterstützung (Claude Code)
 *
 * @param sichtweite
 * @text Sichtweite in Feldern
 * @desc Gilt für Ereignisse mit der Notiz <sicht> ohne Zahl.
 * @type number
 * @min 1
 * @default 4
 *
 * @param tempo
 * @text Tempo bei der Verfolgung
 * @desc Die Spielfigur geht mit 4 und rennt mit 5. Unter 4 kann man gehend entkommen.
 * @default 3.75
 *
 * @param schreck
 * @text Schrecksekunde in Bildern
 * @desc So lange steht der Gegner mit Ausrufezeichen, bevor er losläuft (60 Bilder = 1 Sekunde).
 * @type number
 * @default 40
 *
 * @param aufgeben
 * @text Aufgeben ab (Felder über der Sichtweite)
 * @desc Ist die Spielfigur weiter weg als Sichtweite plus diese Zahl, gibt der Gegner auf.
 * @type number
 * @default 3
 *
 * @param dauer
 * @text Längste Verfolgung in Bildern
 * @type number
 * @default 480
 *
 * @param pause
 * @text Pause nach dem Aufgeben in Bildern
 * @desc So lange bemerkt der Gegner die Spielfigur danach nicht.
 * @type number
 * @default 180
 *
 * @param sprechblase
 * @text Sprechblasen zeigen
 * @desc Ausrufezeichen beim Bemerken, Fragezeichen beim Aufgeben.
 * @type boolean
 * @default true
 *
 * @help
 * Ein Ereignis mit der Notiz <sicht> oder <sicht:5> bemerkt die Spielfigur,
 * wenn sie höchstens so viele Felder entfernt ist und keine Wand dazwischen
 * liegt. Es zeigt ein Ausrufezeichen, bleibt eine Schrecksekunde stehen und
 * läuft dann auf die Spielfigur zu (mit Wegsuche um Hindernisse). Berührt es
 * sie, startet das Ereignis wie sonst auch. Ist die Spielfigur weit genug
 * weg oder dauert es zu lang, gibt es auf, zeigt ein Fragezeichen und läuft
 * nach einer Pause wieder wie auf der Ereignisseite eingestellt.
 *
 * Das gilt nur, solange die aktive Ereignisseite den Auslöser
 * „Ereignisberührung“ und die Priorität „Gleich wie Figuren“ hat. Eine
 * Schonzeit-Seite (Auslöser Aktionstaste) verfolgt also nicht. Während ein
 * Ereignis läuft oder ein Text offen ist, steht der Gegner still.
 * Nach jedem Seitenwechsel und beim Betreten der Karte bemerkt der Gegner
 * eine Sekunde lang nichts.
 *
 * Keine Plugin-Befehle. Gegner mit fester Richtung drehen sich nicht, sehen
 * aber rundum.
 */

(() => {
  "use strict";
  const P = PluginManager.parameters("GegnerSicht");
  const zahl = (key, vorgabe) => {
    const v = parseFloat(P[key]);
    return Number.isFinite(v) ? v : vorgabe;
  };
  const WEITE = zahl("sichtweite", 4);
  const TEMPO = zahl("tempo", 3.75);
  const SCHRECK = zahl("schreck", 40);
  const MEHR = zahl("aufgeben", 3);
  const DAUER = zahl("dauer", 480);
  const PAUSE = zahl("pause", 180);
  const BLASE = String(P.sprechblase) !== "false";
  const RUHE_NACH_SEITE = 60;
  const RUHE = 0, SCHRECKEN = 1, JAGD = 2;

  // Sichtweite des Ereignisses aus der Notiz, 0 = sieht nichts
  Game_Event.prototype.sichtweite = function() {
    const ev = this.event();
    const m = ev && ev.meta ? ev.meta.sicht : undefined;
    if (m === undefined) return 0;
    const n = Number(m);
    return m !== true && n > 0 ? n : WEITE;
  };

  const niemandBeschaeftigt = () =>
    !$gameMap.isEventRunning() && !$gameMessage.isBusy() && !$gamePlayer.isTransferring();

  // Gegner, der bei Berührung kämpft (nicht die Schonzeit-Seite, nicht gelöscht, nicht mitten im Ereignis)
  const wachsam = ev => ev._trigger === 2 && ev.isNormalPriority() && !ev._erased && !ev._locked;

  const entfernung = ev => Math.hypot(ev.deltaXFrom($gamePlayer.x), ev.deltaYFrom($gamePlayer.y));

  // Freie Sicht: Auf der Linie zur Spielfigur liegt kein gesperrtes Feld.
  function sichtFrei(x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    while (x0 !== x1 || y0 !== y1) {
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
      }
      if ((x0 !== x1 || y0 !== y1) && !$gameMap.checkPassage(x0, y0, 0x0f)) return false;
    }
    return true;
  }

  const _setupPage = Game_Event.prototype.setupPage;
  Game_Event.prototype.setupPage = function() {
    // neue Seite: von vorn, das Tempo setzt die Seite selbst
    this._sicht = { phase: RUHE, zeit: 0, ruhe: RUHE_NACH_SEITE, tempo: 0 };
    _setupPage.call(this);
  };

  Game_Event.prototype.sichtEnde = function(ruhe, blase) {
    const s = this._sicht;
    if (s.phase === JAGD && s.tempo) this.setMoveSpeed(s.tempo);
    s.phase = RUHE;
    s.zeit = 0;
    s.ruhe = ruhe;
    if (blase && BLASE) $gameTemp.requestBalloon(this, 2);
  };

  Game_Event.prototype.updateSicht = function() {
    const weite = this.sichtweite();
    if (!weite) return;
    const s = this._sicht || (this._sicht = { phase: RUHE, zeit: 0, ruhe: RUHE_NACH_SEITE, tempo: 0 });
    if (!wachsam(this)) {
      if (s.phase !== RUHE) this.sichtEnde(0, false);
      return;
    }
    if (!niemandBeschaeftigt()) return;
    if (s.ruhe > 0) {
      s.ruhe--;
      return;
    }
    const d = entfernung(this);
    if (s.phase === RUHE) {
      // nur jedes sechste Bild prüfen, je Ereignis versetzt
      if (d <= weite && (Graphics.frameCount + this._eventId) % 6 === 0 &&
          sichtFrei(this.x, this.y, $gamePlayer.x, $gamePlayer.y)) {
        s.phase = SCHRECKEN;
        s.zeit = SCHRECK;
        this.turnTowardPlayer();
        if (BLASE) $gameTemp.requestBalloon(this, 1);
      }
    } else if (s.phase === SCHRECKEN) {
      if (--s.zeit <= 0) {
        s.phase = JAGD;
        s.zeit = DAUER;
        s.tempo = this.moveSpeed();
        this.setMoveSpeed(TEMPO);
      }
    } else {
      s.zeit--;
      if (d > weite + MEHR || s.zeit <= 0) this.sichtEnde(PAUSE, true);
    }
  };

  const _update = Game_Event.prototype.update;
  Game_Event.prototype.update = function() {
    this.updateSicht();
    _update.call(this);
  };

  const _updateSelfMovement = Game_Event.prototype.updateSelfMovement;
  Game_Event.prototype.updateSelfMovement = function() {
    const s = this._sicht;
    if (s && s.phase === SCHRECKEN) return;
    if (s && s.phase === JAGD) {
      if (!this._locked && niemandBeschaeftigt()) {
        const d = this.findDirectionTo($gamePlayer.x, $gamePlayer.y);
        // scheitert der Schritt an der Spielfigur, löst moveStraight die Ereignisberührung aus
        if (d > 0) this.moveStraight(d);
      }
      return;
    }
    _updateSelfMovement.call(this);
  };

  // für Tests
  window.GegnerSicht = { sichtFrei, WEITE, TEMPO, SCHRECK, MEHR, DAUER, PAUSE, RUHE_NACH_SEITE };
})();
