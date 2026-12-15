//=============================================================================
// GrafikOhneBeschleunigung.js
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v1.0 Startet das Spiel auch in Browsern ohne Grafikbeschleunigung (statt „Failed to initialize graphics.“).
 * @author F. Heyne, mit KI-Unterstützung (Claude Code)
 *
 * @help
 * Ist im Browser die Grafikbeschleunigung ausgeschaltet oder gesperrt (zum
 * Beispiel auf manchen Schulrechnern), rechnet er WebGL über den Prozessor.
 * PIXI lehnt das ab Werk ab, und das Spiel bricht beim Start mit
 * „Failed to initialize graphics.“ ab.
 *
 * Dieses Plugin erlaubt auch diesen langsameren Weg. Damit Kämpfe und Menü
 * dort flüssig bleiben, wird der unscharfe Hintergrund nur einmal berechnet
 * statt in jedem Bild. Geräte mit Grafikbeschleunigung merken davon nichts.
 * Kann der Browser gar kein WebGL, bleibt es bei der Fehlermeldung.
 *
 * Keine Parameter, keine Plugin-Befehle. Die Reihenfolge ist egal.
 */

(() => {
    "use strict";

    PIXI.settings.FAIL_IF_MAJOR_PERFORMANCE_CAVEAT = false;

    // Rechnet der Browser WebGL über den Prozessor? Nur dann greift der Rest.
    function isSoftwareRendering() {
        const strict = { stencil: true, failIfMajorPerformanceCaveat: true };
        const gl = document.createElement("canvas").getContext("webgl", strict);
        if (!gl) return true;
        const ext = gl.getExtension("WEBGL_lose_context");
        if (ext) ext.loseContext();
        return false;
    }
    if (!isSoftwareRendering()) return;

    // Der Weichzeichner hinter Kampf und Menü wird sonst in jedem Bild neu
    // gerechnet (Kampf: etwa 15 Bilder je Sekunde). Hier einmal je Schnappschuss.
    let source = null;
    let blurred = null;

    function blurredCopy(bitmap) {
        if (source === bitmap) return blurred;
        if (blurred) blurred.destroy();
        const w = bitmap.width;
        const h = bitmap.height;
        const sw = Math.ceil(w / 8);
        const sh = Math.ceil(h / 8);
        const small = document.createElement("canvas");
        small.width = sw;
        small.height = sh;
        const sc = small.getContext("2d");
        sc.imageSmoothingQuality = "high";
        sc.drawImage(bitmap.canvas, 0, 0, sw, sh);
        blurred = new Bitmap(w, h);
        blurred.context.imageSmoothingQuality = "high";
        blurred.context.drawImage(small, 0, 0, sw, sh, 0, 0, w, h);
        blurred.baseTexture.update();
        source = bitmap;
        return blurred;
    }

    function useBlurredCopy(sprite) {
        if (!sprite.bitmap) return;
        sprite.bitmap = blurredCopy(sprite.bitmap);
        sprite.filters = null;
    }

    const _Spriteset_Battle_createBackground = Spriteset_Battle.prototype.createBackground;
    Spriteset_Battle.prototype.createBackground = function() {
        _Spriteset_Battle_createBackground.call(this);
        useBlurredCopy(this._backgroundSprite);
    };

    const _Scene_MenuBase_createBackground = Scene_MenuBase.prototype.createBackground;
    Scene_MenuBase.prototype.createBackground = function() {
        _Scene_MenuBase_createBackground.call(this);
        useBlurredCopy(this._backgroundSprite);
    };
})();
