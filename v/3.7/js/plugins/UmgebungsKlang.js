/*:
 * @target MZ
 * @plugindesc v1.0 Umgebungsklänge an Kacheln: nur in der Nähe hörbar, weich ein- und ausgeblendet, mit Richtung.
 * @author F. Heyne, mit KI-Unterstützung
 *
 * @param weich
 * @text Glättung
 * @desc Anteil, um den sich die Lautstärke je Bild dem Ziel nähert (0.01 bis 0.5). Kleiner = weichere Übergänge.
 * @type number
 * @decimals 3
 * @min 0.01
 * @max 0.5
 * @default 0.05
 *
 * @param richtung
 * @text Richtungsstärke
 * @desc Wie stark der Klang zur Seite der Quelle wandert (0 = gar nicht, 1 = ganz).
 * @type number
 * @decimals 2
 * @min 0
 * @max 1
 * @default 0.5
 *
 * @help
 * Umgebungsklänge (Ordner audio/bgs) gehören zu Kacheln einer Karte, nicht zur
 * ganzen Karte: Ein Fluss rauscht nur in seiner Nähe, eine Esse knistert nur
 * neben der Esse. Die Lautstärke hängt vom Abstand der Spielfigur zur nächsten
 * Quellkachel ab und folgt ihr gleitend; der Klang kommt leicht aus der
 * Richtung der Quelle. Beim Kartenwechsel läuft ein Klang, den auch die neue
 * Karte hat, ohne Unterbrechung weiter (Fluss im Dorf und im Wald); andere
 * blenden aus. Im Kampf, auf dem Titelbild und beim Spielende blenden alle
 * Klänge aus und kehren danach zurück.
 *
 * Der Kanal für Hintergrundgeräusche von MZ (BGS) bleibt frei: Jeder Klang hat
 * einen eigenen Puffer. Lautstärke-Einstellung „BGS“ in den Optionen gilt.
 *
 * Kartennotiz, je Klang eine Zeile:
 *   <klang:River a1=0 laut=55 weite=6>
 *   <klang:Waterfall1 a1=9 laut=60 weite=5>
 *   <klang:People1 rect=13,9,23,15 laut=30 weite=4>
 *   <klang:Fire1 punkte=10,1;10,2 laut=50 weite=4>
 *
 *   Name   Datei in audio/bgs ohne Endung
 *   a1     Arten der A1-Kacheln (Wasser), Komma-getrennt: 0 Wasser,
 *          1 tiefes Wasser, ungerade ab 5 Wasserfälle (Art = (Kachel-2048)/48)
 *   rect   Rechteck x1,y1,x2,y2 (Kacheln, beide Ecken eingeschlossen)
 *   punkte einzelne Kacheln x,y;x,y
 *   laut   Lautstärke direkt an der Quelle (0 bis 100), Vorgabe 60
 *   weite  Abstand in Kacheln, ab dem nichts mehr zu hören ist, Vorgabe 6
 *   tonhoehe  Tonhöhe in Prozent, Vorgabe 100
 * a1, rect und punkte lassen sich kombinieren.
 *
 * Abfrage zum Prüfen: UmgebungsKlang.zustand() liefert je Klang Name,
 * Ziel- und aktuelle Lautstärke und Richtung; UmgebungsKlang.quellen() die
 * Quellen der aktuellen Karte.
 *
 * Speichert nichts im Spielstand.
 */

(() => {
  "use strict";
  const NAME = "UmgebungsKlang";
  const P = PluginManager.parameters(NAME);
  const WEICH = Math.min(0.5, Math.max(0.01, Number(P.weich || 0.05)));
  const RICHTUNG = Math.min(1, Math.max(0, Number(P.richtung === undefined ? 0.5 : P.richtung)));
  const AUS_WEICH = 0.12;     // schnelleres Ausblenden bei Kampf und Titel
  const STILL = 0.002;        // darunter wird ein ausgeblendeter Klang beendet

  const laufend = new Map();  // Name -> { puffer, vol, ziel, pan, zielPan }
  let karte = null;           // $dataMap, für die die Quellen gelten
  let quellen = [];           // [{ name, laut, weite, tonhoehe, kacheln: [[x,y], ...] }]

  function zahl(s, v) {
    const n = Number(s);
    return Number.isFinite(n) ? n : v;
  }

  function lies(dataMap) {
    const liste = [];
    if (!dataMap || !dataMap.note) return liste;
    const w = dataMap.width, h = dataMap.height, d = dataMap.data;
    const muster = /<klang:\s*([^\s>]+)([^>]*)>/gi;
    let m;
    while ((m = muster.exec(dataMap.note))) {
      const q = { name: m[1], laut: 60, weite: 6, tonhoehe: 100, kacheln: [] };
      const gesehen = new Set();
      const dazu = (x, y) => {
        if (x < 0 || y < 0 || x >= w || y >= h) return;
        const k = y * w + x;
        if (!gesehen.has(k)) {
          gesehen.add(k);
          q.kacheln.push([x, y]);
        }
      };
      for (const teil of m[2].trim().split(/\s+/)) {
        const [schluessel, wert] = teil.split("=");
        if (!wert) continue;
        switch (schluessel.toLowerCase()) {
          case "laut": q.laut = zahl(wert, 60); break;
          case "weite": q.weite = Math.max(1, zahl(wert, 6)); break;
          case "tonhoehe": q.tonhoehe = zahl(wert, 100); break;
          case "a1": {
            const arten = new Set(wert.split(",").map(Number));
            for (let y = 0; y < h; y++) {
              for (let x = 0; x < w; x++) {
                for (let z = 0; z < 4; z++) {
                  const t = d[(z * h + y) * w + x];
                  if (t >= 2048 && t < 2816 && arten.has(Math.floor((t - 2048) / 48))) {
                    dazu(x, y);
                    break;
                  }
                }
              }
            }
            break;
          }
          case "rect": {
            const [x1, y1, x2, y2] = wert.split(",").map(Number);
            for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
              for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) dazu(x, y);
            }
            break;
          }
          case "punkte":
            for (const p of wert.split(";")) {
              const [x, y] = p.split(",").map(Number);
              if (Number.isFinite(x) && Number.isFinite(y)) dazu(x, y);
            }
            break;
        }
      }
      if (q.kacheln.length) liste.push(q);
    }
    return liste;
  }

  // Abstand der Figur zur nächsten Quellkachel (Kachel als Quadrat) und Richtung dorthin
  function naechste(q, px, py) {
    let best = Infinity, bx = 0;
    for (const [x, y] of q.kacheln) {
      const dx = Math.max(0, Math.abs(x - px) - 0.5);
      const dy = Math.max(0, Math.abs(y - py) - 0.5);
      const dist = Math.hypot(dx, dy);
      if (dist < best) {
        best = dist;
        bx = x - px;
      }
    }
    return { dist: best, dx: bx };
  }

  function starte(name, tonhoehe) {
    const puffer = AudioManager.createBuffer("bgs/", name);
    puffer.volume = 0;
    puffer.pitch = tonhoehe / 100;
    puffer.pan = 0;
    puffer.play(true, 0);
    return { puffer, vol: 0, ziel: 0, pan: 0, zielPan: 0 };
  }

  function update(scene) {
    const aufKarte = scene instanceof Scene_Map && $gameMap && $dataMap;
    const still = scene instanceof Scene_Battle || scene instanceof Scene_Title ||
      scene instanceof Scene_Gameover || scene instanceof Scene_Boot;
    const regler = AudioManager.bgsVolume / 100;
    if (!aufKarte && !still) {
      // Menü, Namenseingabe, Laden während der Kartenwechsel: Klänge bleiben, wie sie sind
      for (const k of laufend.values()) k.puffer.volume = k.vol * regler;
      return;
    }
    if (aufKarte && $dataMap !== karte) {
      karte = $dataMap;
      quellen = lies($dataMap);
    }
    const ziele = new Map();
    if (!still && karte && $gamePlayer) {
      const px = $gamePlayer._realX, py = $gamePlayer._realY;
      for (const q of quellen) {
        const { dist, dx } = naechste(q, px, py);
        const anteil = dist >= q.weite ? 0 : Math.pow(1 - dist / q.weite, 2);
        const vol = (q.laut / 100) * anteil;
        const alt = ziele.get(q.name);
        if (!alt || vol > alt.vol) {
          ziele.set(q.name, { vol, pan: Math.max(-1, Math.min(1, dx / q.weite)) * RICHTUNG, tonhoehe: q.tonhoehe });
        }
      }
    }
    for (const [name, z] of ziele) {
      if (!laufend.has(name) && z.vol > STILL) laufend.set(name, starte(name, z.tonhoehe));
    }
    const faktor = still ? AUS_WEICH : WEICH;
    for (const [name, k] of laufend) {
      const z = ziele.get(name);
      k.ziel = z ? z.vol : 0;
      k.zielPan = z ? z.pan : k.zielPan;
      k.vol += (k.ziel - k.vol) * faktor;
      k.pan += (k.zielPan - k.pan) * WEICH;
      if (k.ziel === 0 && k.vol < STILL) {
        k.puffer.stop();
        laufend.delete(name);
        continue;
      }
      k.puffer.volume = k.vol * regler;
      k.puffer.pan = k.pan;
    }
  }

  const _Scene_Base_update = Scene_Base.prototype.update;
  Scene_Base.prototype.update = function() {
    _Scene_Base_update.apply(this, arguments);
    try {
      update(this);
    } catch (e) {
      console.warn(NAME, e);
    }
  };

  window.UmgebungsKlang = {
    zustand() {
      return [...laufend].map(([name, k]) => ({
        name, ziel: +k.ziel.toFixed(3), vol: +k.vol.toFixed(3), pan: +k.pan.toFixed(2)
      }));
    },
    quellen() {
      return quellen.map(q => ({ name: q.name, laut: q.laut, weite: q.weite, kacheln: q.kacheln.length }));
    }
  };
})();
