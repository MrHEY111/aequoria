//=============================================================================
// BilderAlsJpg.js
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v1.0 Lädt ausgewählte Bilder als JPG statt PNG (kleinere Dateien, kürzere Ladezeit).
 * @author F. Heyne, mit KI-Unterstützung (Claude Code)
 *
 * @param bilder
 * @text Bilder als JPG
 * @desc Ordner/Name ohne Endung, durch Komma getrennt, z. B. titles1/Aequoria, battlebacks1/Wolken
 * @type string
 * @default
 *
 * @help
 * MZ lädt jedes Bild als PNG. Für gemalte oder gerenderte Bilder ohne
 * durchsichtige Stellen (Titelbild, Kampfhintergrund, Panorama) ist PNG
 * mehrfach so groß wie nötig; ein JPG in hoher Qualität sieht gleich aus.
 *
 * Für jedes Bild, das im Parameter steht, lädt das Spiel die Datei
 * img/<Ordner>/<Name>.jpg statt der .png. Die PNG bleibt im Original liegen,
 * weil der Editor sie in seinen Auswahllisten braucht; in die Webfassung
 * muss nur die JPG.
 *
 * Nicht für Bilder mit durchsichtigen Stellen (Figuren, Gegner, Kacheln,
 * Fenster, Symbole): JPG kennt keine Durchsichtigkeit.
 *
 * Die JPG-Dateien erzeugt scripts/ladezeit.py (Befehl „bild“).
 * Keine Plugin-Befehle. Die Reihenfolge ist egal.
 */

(() => {
    "use strict";

    const params = PluginManager.parameters("BilderAlsJpg");
    const jpg = new Set(
        String(params.bilder || "")
            .split(",")
            .map(s => s.trim().replace(/\\/g, "/").replace(/\.(png|jpe?g)$/i, ""))
            .filter(Boolean)
            .map(s => "img/" + s.replace(/^img\//, ""))
    );
    if (jpg.size === 0) return;

    const _ImageManager_loadBitmap = ImageManager.loadBitmap;
    ImageManager.loadBitmap = function(folder, filename) {
        if (filename && jpg.has(folder + filename)) {
            return this.loadBitmapFromUrl(folder + Utils.encodeURI(filename) + ".jpg");
        }
        return _ImageManager_loadBitmap.call(this, folder, filename);
    };
})();
