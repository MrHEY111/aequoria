//=============================================================================
// AequoriaUmstellung.js
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v1.1 Aequoria – Umstellschritte für Spielstände aus älteren Fassungen (braucht Fassung.js davor).
 * @author F. Heyne, mit KI-Unterstützung
 * @base Fassung
 * @orderAfter Fassung
 *
 * @help
 * Jeder Schritt gehört zu der Fassung, mit der er dazukam, und läuft bei
 * Spielständen aus älteren Fassungen genau einmal beim Laden. Die Karte ist
 * dann noch nicht geladen: nur Schalter, Variablen, Selbstschalter, Gruppe
 * und Figuren ändern. Neue Schritte unten anhängen, alte nie ändern.
 */

(() => {
  "use strict";
  if (typeof Fassung === "undefined") return;

  // Fassung 1 (15.12.2026). Der Große Schemen (Wolkenturm, Karte 7, Ereignis 6)
  // hat die Nummer des früheren zweiten Turmschemens geerbt. Wer den kleinen
  // besiegt hatte, fand den Pflichtgegner als besiegt vor. Stände, die schon
  // mit der Kartenfassung 39835201 gespeichert wurden, kennen den Großen
  // Schemen und bleiben, wie sie sind.
  Fassung.schritt(1, "Großer Schemen steht wieder", info => {
    if (info.versionId === 39835201) return "Stand kennt den Großen Schemen schon";
    if (!$gameSelfSwitches.value([7, 6, "A"])) return "war nicht besiegt";
    $gameSelfSwitches.setValue([7, 6, "A"], false);
    $gameSelfSwitches.setValue([7, 6, "B"], false);
    return "zurückgestellt";
  });

  // Fassung 13 (16.12.2026). Der Wolkenturm hat drei Etagen: Großer Schemen und
  // Turmtruhe stehen jetzt auf eigenen Karten (10 Windgalerie, 9 Bibliothek).
  // Ihr Zustand zieht mit um. Wer im alten Turm gespeichert hat und den Großen
  // Schemen schon besiegt hatte, kommt auf der Windgalerie heraus, alle anderen
  // in der Eingangshalle (genauer Ort: Notiz <sicher:x,y> der Karte).
  Fassung.schritt(13, "Wolkenturm mit drei Etagen", () => {
    const umzug = [[[7, 6], [10, 1]], [[7, 7], [9, 1]]];
    const getan = [];
    for (const [alt, neu] of umzug) {
      for (const ch of ["A", "B"]) {
        if (!$gameSelfSwitches.value([...alt, ch])) continue;
        $gameSelfSwitches.setValue([...neu, ch], true);
        $gameSelfSwitches.setValue([...alt, ch], false);
        getan.push(alt.join(",") + ch + " nach " + neu.join(",") + ch);
      }
    }
    if ($gameMap.mapId() === 7 && ($gameSelfSwitches.value([10, 1, "A"]) || $gameSwitches.value(11))) {
      $gameMap._mapId = 10; // Scene_Load lädt die Karte danach neu und setzt die Figur an den sicheren Punkt
      getan.push("Figur auf der Windgalerie");
    }
    return getan.join("; ") || "nichts umzuziehen";
  });
})();
