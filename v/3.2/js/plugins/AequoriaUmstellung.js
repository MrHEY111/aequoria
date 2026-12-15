//=============================================================================
// AequoriaUmstellung.js
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v1.0 Aequoria – Umstellschritte für Spielstände aus älteren Fassungen (braucht Fassung.js davor).
 * @author F. Heyne, mit KI-Unterstützung (Claude Code)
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
})();
