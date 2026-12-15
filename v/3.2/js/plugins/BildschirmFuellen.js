//=============================================================================
// BildschirmFuellen.js
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v1.0 Das Spielbild füllt das Browserfenster, statt klein in der Mitte zu stehen.
 * @author F. Heyne, mit KI-Unterstützung (Claude Code)
 *
 * @help
 * Im Browser am Computer zeigt MZ das Spiel ab Werk in seiner festen Größe
 * (816 × 624 Punkte), egal wie groß das Fenster ist. Nur auf Tablets und in
 * der Desktop-Fassung wird das Bild von selbst eingepasst.
 *
 * Dieses Plugin passt das Bild immer ins Fenster ein: so groß wie möglich,
 * Seitenverhältnis bleibt, nichts wird abgeschnitten. Die Auflösung des
 * Spiels ändert sich nicht, Karten und Fenster bleiben, wie sie gebaut sind.
 *
 * F3 schaltet das Einpassen aus und wieder ein, F4 schaltet den Vollbildmodus
 * des Browsers um (beides ab Werk in MZ).
 *
 * Keine Parameter, keine Plugin-Befehle. Die Reihenfolge ist egal.
 */

(() => {
    "use strict";

    // Wird von Graphics.initialize gelesen, also nach dem Laden der Plugins.
    Graphics._defaultStretchMode = function() {
        return true;
    };
})();
