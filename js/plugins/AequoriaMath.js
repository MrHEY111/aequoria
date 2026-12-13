/*:
 * @target MZ
 * @plugindesc v1.3 Aequoria – Gleichungs-Lernsystem (Kl. 7): Waage-Aufgaben mit gestuften Hilfen (Zech), Schrittwahl, Kristall-Lohn, Energie, Waage-Anzeige.
 * @author Claude & F. Heyne
 *
 * @help
 * Zwei Plugin-Commands:
 *
 *   mathTask  – Rechenstube (Vendor): zahlt Gleichgewichts-Kristalle nach
 *               Stufe (T1=2, T2=3, T3=5, T4=8), degressiver Lohn gegen
 *               Grinding, Streak-Bonus (+Stufe alle 3 in Folge).
 *               Bei Energie 0 verweigert Libra die Aufgabe.
 *
 *   mathGate  – Ungleichgewichts-Siegel (Gate): setzt bei Erfolg einen
 *               Schalter. Läuft auch bei Energie 0 weiter (kein Soft-Lock),
 *               Fehler kosten Energie nur solange welche da ist.
 *
 * Didaktik (gestufte Hilfen nach Zech, am SELBEN Item):
 *   1. Fehler  -> strategischer Impuls, gleiche Zahlen, keine Energie.
 *   2. Fehler  -> konkrete inhaltliche Hilfe, gleiche Zahlen, -1 Energie.
 *   3. Fehler  -> Lösungsweg wird gezeigt, NEUE Zahlen, -1 Energie.
 * Ab Stufe 3 zusätzlich Schrittwahl vor der Eingabe:
 *   "Was tust du zuerst auf BEIDEN Seiten?" (Auswahlmenü).
 *
 * Stufen/Formen:
 *   1: x+a=b bzw. x-a=b        2: ax=b
 *   3: ax+b=c bzw. ax-b=c      35: ax=cx+d (Zwischenstufe T3b)
 *   4: ax+b=cx+d               5: a(x+b)=c (Klammer, Boss)
 * Alle Aufgaben werden lösungs-zuerst erzeugt: erst x (1-12) gewürfelt,
 * dann Koeffizienten – alles bleibt positiv und ganzzahlig.
 * Bei Stufe 1/3 werden in ~30% der Fälle die Seiten getauscht (b = ax+c),
 * damit kein Oberflächenschema ("die Zahl hinten") gelernt wird.
 *
 * Waage-Anzeige: Jede Aufgabe zeigt die Gleichung als Balkenwaage
 * (Säckchen = x, Gewichte = Zahlen; Seiten mit Minus oder Klammer als
 * Term-Schild). Bei falscher Eingabe kippt die Waage zur schwereren Seite
 * (Probe mit dem eingegebenen Wert), bei richtiger pendelt sie aus.
 * Für Erklär-Dialoge gibt es showScale / hideScale.
 *
 * Anzeige: Auf der Karte zeigt eine Leiste oben rechts Energie (zehn
 * Segmente) und Kristalle; im Menü steht statt Gold die Kristallzahl.
 *
 * Kampf und Figur: Skill-Arten ohne gelernten Skill erscheinen nicht im
 * Kampfmenü (kein leeres „Magie“ vor Stufe 3). Dialoge mit dem Gesicht
 * Actor1/0 zeigen das Gesicht, das die Spielfigur gerade trägt (Figurenwahl
 * im Intro per „Actor-Bilder ändern“).
 *
 * Feste IDs (mit Datenbank abgestimmt):
 *   Variablen: 5=Lösung intern, 6=Eingabe, 7=Energie, 8=Kristalle gesamt,
 *              9=gelöst, 10=Erster-Versuch-Treffer, 11=Fehler gesamt,
 *              12=Streak, 13-16=gelöst je Stufe 1-4
 *   Item 3 = Gleichgewichts-Kristall
 *
 * @command mathTask
 * @text Rechenstube-Aufgabe
 * @desc Zufallsgleichung der gewählten Stufe, zahlt Kristalle.
 *
 * @arg tier
 * @text Stufe
 * @type select
 * @option 1: x+a=b @value 1
 * @option 2: ax=b @value 2
 * @option 3: ax+b=c @value 3
 * @option 3b: ax=cx+d @value 35
 * @option 4: ax+b=cx+d @value 4
 * @option 5: a(x+b)=c @value 5
 * @default 1
 *
 * @arg kontext
 * @text Sachkontext-Zeile (optional)
 * @type string
 * @default
 *
 * @command mathGate
 * @text Ungleichgewichts-Siegel
 * @desc Gate-Gleichung; setzt bei Erfolg den Schalter.
 *
 * @arg tier
 * @text Stufe
 * @type select
 * @option 1 @value 1
 * @option 2 @value 2
 * @option 3 @value 3
 * @option 3b @value 35
 * @option 4 @value 4
 * @option 5 @value 5
 * @default 1
 *
 * @arg successSwitchId
 * @text Erfolgsschalter
 * @type switch
 * @default 16
 *
 * @arg kontext
 * @text Siegel-Zeile (optional)
 * @type string
 * @default Das Siegel kippt zur Seite. Bring es ins Gleichgewicht!
 *
 * @command showScale
 * @text Waage zeigen
 * @desc Zeigt eine Gleichung als Balkenwaage (für Erklär-Dialoge).
 *
 * @arg gleichung
 * @text Gleichung
 * @type string
 * @default x + 3 = 8
 *
 * @arg hinweis
 * @text Hinweiszeile (optional)
 * @type string
 * @default
 *
 * @arg kippen
 * @text Kippen
 * @type select
 * @option nein @value
 * @option links schwerer @value links
 * @option rechts schwerer @value rechts
 * @default
 *
 * @command hideScale
 * @text Waage ausblenden
 * @desc Blendet die Balkenwaage wieder aus.
 */
(() => {
  "use strict";
  const PLUGIN = "AequoriaMath";

  // ---- feste IDs (Registry) ----
  const V = {
    SOLUTION: 5, INPUT: 6, ENERGY: 7, CRYSTALS_EARNED: 8,
    SOLVED: 9, FIRST_TRY: 10, ERRORS: 11, STREAK: 12,
    TIER_BASE: 12, // 12+tier => 13..16
  };
  const CRYSTAL_ITEM = 3;
  const MAX_ENERGY = 10;
  const PAY = { 1: 2, 2: 3, 3: 5, 35: 6, 4: 8, 5: 8 };

  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const gv = id => Number($gameVariables.value(id));
  const sv = (id, v) => $gameVariables.setValue(id, v);

  // ---------- Gleichungs-Generatoren (lösungs-zuerst) ----------
  function generate(tier) {
    for (let i = 0; i < 100; i++) {
      const eq = tryGenerate(tier);
      if (eq && eq.rhsMax <= 72) return eq;
    }
    // sicherer Fallback
    return { text: "x + 3 = 8", x: 5, tier: 1,
      h1: "Denk an die Waage: Nimm auf BEIDEN Seiten dasselbe weg.",
      h2: "Rechne auf beiden Seiten − 3.",
      h3: "x + 3 = 8  | −3\nx = 5",
      step: null, rhsMax: 8 };
  }

  // Koeffizienten-Schreibweise der Kl. 7: 1x -> x
  const co = n => (n === 1 ? "x" : `${n}x`);

  function tryGenerate(tier) {
    const x = rand(1, 12);
    const swap = Math.random() < 0.3;
    if (tier === 1) {
      if (Math.random() < 0.5) {
        const a = rand(2, 20), b = x + a;
        const lhs = `x + ${a}`, rhs = `${b}`;
        const drehen = swap ? `Drehe die Gleichung um: ${lhs} = ${rhs}\n` : "";
        return {
          x, tier, rhsMax: b,
          text: swap ? `${rhs} = ${lhs}` : `${lhs} = ${rhs}`,
          h1: "Denk an die Waage: Was liegt bei x noch mit auf der Schale?\nNimm es auf BEIDEN Seiten weg.",
          h2: `Rechne auf beiden Seiten − ${a}.`,
          h3: `${drehen}x + ${a} = ${b}  | −${a}\nx = ${b} − ${a} = ${b - a}`,
          step: null,
        };
      } else {
        if (x < 3) return null;
        const a = rand(1, x - 1), b = x - a;
        return {
          x, tier, rhsMax: b,
          text: `x − ${a} = ${b}`,
          h1: "Hier wurde etwas von x WEGgenommen.\nWie machst du das rückgängig – auf beiden Seiten?",
          h2: `Rechne auf beiden Seiten + ${a}.`,
          h3: `x − ${a} = ${b}  | +${a}\nx = ${b} + ${a} = ${b + a}`,
          step: null,
        };
      }
    }
    if (tier === 2) {
      const a = rand(2, 9), b = a * x;
      if (b > 60) return null;
      return {
        x, tier, rhsMax: b,
        text: `${a}x = ${b}`,
        h1: `x liegt ${a}-mal auf der Schale.\nWelche Rechnung macht das rückgängig?`,
        h2: `Teile beide Seiten durch ${a}.`,
        h3: `${a}x = ${b}  | :${a}\nx = ${b} : ${a} = ${x}`,
        step: null,
      };
    }
    if (tier === 3) {
      const a = rand(2, 7), plus = Math.random() < 0.6;
      const b = rand(1, 10);
      const c = plus ? a * x + b : a * x - b;
      if (c < 1 || c > 60) return null;
      const op = plus ? "+" : "−";
      const lhs = `${a}x ${op} ${b}`, rhs = `${c}`;
      const fix = plus ? `− ${b}` : `+ ${b}`;
      const drehen = swap ? `Drehe die Gleichung um: ${lhs} = ${rhs}\n` : "";
      return {
        x, tier, rhsMax: c,
        text: swap ? `${rhs} = ${lhs}` : `${lhs} = ${rhs}`,
        h1: "Zwei Schritte: Erst die einzelne Zahl von der x-Seite\nschaffen, DANN teilen. Immer auf beiden Seiten.",
        h2: `Rechne zuerst auf beiden Seiten ${fix}.\nDann steht da ${a}x = ${a * x}. Jetzt :${a}.`,
        h2b: `Teile beide Seiten durch ${a}.`,
        h3: `${drehen}${a}x ${op} ${b} = ${c}  | ${fix}\n${a}x = ${a * x}  | :${a}\nx = ${x}`,
        step: {
          frage: "Was tust du ZUERST auf beiden Seiten?",
          optionen: [`${fix}`, plus ? `+ ${b}` : `− ${b}`, `:${a}`, `·${a}`],
          richtig: 0,
          zwischen: `${a}x = ${a * x}`,
        },
      };
    }
    if (tier === 35) {
      const c = rand(1, 5), diff = rand(1, 4), a = c + diff;
      const d = diff * x;
      const rest = diff === 1 ? `x = ${d}` : `${co(diff)} = ${d}  | :${diff}\nx = ${x}`;
      return {
        x, tier, rhsMax: d,
        text: `${a}x = ${co(c)} + ${d}`,
        h1: "Auf BEIDEN Seiten liegen x-Gewichte.\nBring erst alle x auf EINE Seite der Waage.",
        h2: `Rechne auf beiden Seiten − ${co(c)}.\nDann steht da ${co(diff)} = ${d}.`,
        h2b: diff === 1 ? "x steht jetzt allein – lies den Wert ab." : `Teile beide Seiten durch ${diff}.`,
        h3: `${a}x = ${co(c)} + ${d}  | −${co(c)}\n${rest}`,
        step: {
          frage: "Womit bringst du ZUERST alle x auf EINE Seite?",
          optionen: [`− ${co(c)}`, `+ ${co(c)}`, `− ${d}`, `:${a}`],
          richtig: 0,
          zwischen: `${co(diff)} = ${d}`,
        },
      };
    }
    if (tier === 4) {
      const c = rand(1, 5), diff = rand(1, 4), a = c + diff;
      const b = rand(1, 6), d = b + diff * x;
      if (d > 60) return null;
      const rest = diff === 1
        ? `x + ${b} = ${d}  | −${b}\nx = ${d - b}`
        : `${co(diff)} + ${b} = ${d}  | −${b}\n${co(diff)} = ${d - b}  | :${diff}\nx = ${x}`;
      return {
        x, tier, rhsMax: d,
        text: `${a}x + ${b} = ${co(c)} + ${d}`,
        h1: "x steht auf beiden Seiten. Erster Schritt: alle x auf EINE\nSeite bringen – auf beiden Seiten dasselbe tun!",
        h2: `Rechne − ${co(c)} auf beiden Seiten: ${co(diff)} + ${b} = ${d}.\nDann − ${b}${diff === 1 ? "" : `, dann :${diff}`}.`,
        h2b: `Rechne auf beiden Seiten − ${b}${diff === 1 ? "" : `, dann :${diff}`}.`,
        h3: `${a}x + ${b} = ${co(c)} + ${d}  | −${co(c)}\n${rest}`,
        step: {
          // Praezise Frage: so ist NUR "− cx" richtig ("− b" waere sonst ein
          // gleichwertiger Standardweg und darf nicht als falsch gelten)
          frage: "Womit bringst du ZUERST alle x auf EINE Seite?",
          optionen: [`− ${co(c)}`, `+ ${co(c)}`, `:${a}`, `+ ${d}`],
          richtig: 0,
          zwischen: `${co(diff)} + ${b} = ${d}`,
        },
      };
    }
    if (tier === 5) {
      const a = rand(2, 6), b = rand(1, 6);
      const c = a * (x + b);
      if (c > 72) return null;
      return {
        x, tier, rhsMax: c,
        text: `${a}(x + ${b}) = ${c}`,
        h1: `x versteckt sich in der Klammer.\nDie ganze Klammer ist ${a}-mal da. Wie holst du sie heraus?`,
        h2: `Teile beide Seiten durch ${a}: x + ${b} = ${c / a}.\nDann − ${b}.`,
        h2b: `Rechne auf beiden Seiten − ${b}.`,
        h3: `${a}(x + ${b}) = ${c}  | :${a}\nx + ${b} = ${c / a}  | −${b}\nx = ${x}`,
        step: {
          frage: "Was tust du ZUERST auf beiden Seiten?",
          // "+ b" statt "− a": bei a === b waeren sonst zwei Optionen identisch
          optionen: [`:${a}`, `− ${b}`, `+ ${b}`, `·${a}`],
          richtig: 0,
          zwischen: `x + ${b} = ${c / a}`,
        },
      };
    }
    return null;
  }

  // ---------- Lohn (mit Degression + Streak) ----------
  function payReward(tier) {
    let pay = PAY[tier] || 1;
    const tierIdx = tier === 35 ? 3 : tier; // 3b zählt zur Stufe 3
    if (tierIdx >= 1 && tierIdx <= 4) {
      const cnt = gv(V.TIER_BASE + Math.min(tierIdx, 4));
      if (tierIdx < 4) {
        if (cnt >= 12) pay = 1;
        else if (cnt >= 6) pay = Math.max(1, Math.floor(pay / 2));
      }
    }
    let bonus = 0;
    if (gv(V.STREAK) > 0 && gv(V.STREAK) % 3 === 0) {
      bonus = Math.max(1, Math.min(tierIdx, 4));
    }
    const total = pay + bonus;
    $gameParty.gainItem($dataItems[CRYSTAL_ITEM], total);
    sv(V.CRYSTALS_EARNED, gv(V.CRYSTALS_EARNED) + total);
    return { pay, bonus, total };
  }

  function registerSuccess(st) {
    sv(V.SOLVED, gv(V.SOLVED) + 1);
    if (st.attempt === 1) sv(V.FIRST_TRY, gv(V.FIRST_TRY) + 1);
    sv(V.STREAK, gv(V.STREAK) + 1);
    const tierIdx = st.eq.tier === 35 ? 3 : st.eq.tier;
    if (tierIdx >= 1 && tierIdx <= 4) {
      sv(V.TIER_BASE + tierIdx, gv(V.TIER_BASE + tierIdx) + 1);
    }
  }

  function loseEnergy() {
    const e = gv(V.ENERGY);
    if (e > 0) sv(V.ENERGY, e - 1);
    return gv(V.ENERGY);
  }

  // ---------- Waage-Anzeige ----------
  // Zeichnet die Gleichung als Balkenwaage über dem Nachrichtenfenster:
  // Säckchen = x, Gewichte = Zahlen. Seiten mit Minus oder Klammer werden als
  // Term-Schild gezeigt. Falsche Antwort: die Waage kippt zur schwereren Seite
  // (eingesetzter Wert), richtige Antwort: sie pendelt aus.
  const SCALE_W = 520, SCALE_H = 252;

  // "5x + 3" -> { sacks: 5, num: 3 }; null bei Minus/Klammer (Textanzeige)
  function sideBlocks(str) {
    if (/[−()·:-]/.test(str)) return null;
    let sacks = 0, num = 0;
    for (const part of String(str).split("+").map(s => s.trim())) {
      const m = /^(\d*)x$/.exec(part);
      if (m) sacks += m[1] ? Number(m[1]) : 1;
      else if (/^\d+$/.test(part)) num += Number(part);
      else return null;
    }
    if (sacks > 10) return null;
    return { sacks, num, units: num > 0 && num <= 10 && sacks <= 2 };
  }

  // Wert einer Gleichungsseite für x = v (nur interne Texte des Generators)
  function evalSide(str, v) {
    const expr = String(str).replace(/(\d)\(/g, "$1*(").replace(/(\d)x/g, "$1*x")
      .replace(/x/g, `(${v})`).replace(/−/g, "-").replace(/·/g, "*");
    try {
      return Number(Function(`"use strict";return (${expr});`)());
    } catch (e) {
      return NaN;
    }
  }

  const fmtNum = n => (n < 0 ? `−${-n}` : `${n}`);

  function Sprite_AeqScale() {
    this.initialize(...arguments);
  }
  Sprite_AeqScale.prototype = Object.create(Sprite.prototype);
  Sprite_AeqScale.prototype.constructor = Sprite_AeqScale;

  Sprite_AeqScale.prototype.initialize = function () {
    Sprite.prototype.initialize.call(this);
    this.bitmap = new Bitmap(SCALE_W, SCALE_H);
    this.x = Math.floor((Graphics.width - SCALE_W) / 2);
    this.y = 40;
    this.opacity = 0;
    this._shown = false;
    this._left = "";
    this._right = "";
    this._caption = "";
    this._angle = 0;
    this._target = 0;
    this._hold = 0;
    this._settle = 0;
    this._glow = 0;
    this._dirty = true;
  };

  Sprite_AeqScale.prototype.setEquation = function (text, caption) {
    const parts = String(text).split("=");
    this._left = (parts[0] || "").trim();
    this._right = (parts[1] || "").trim();
    this._caption = caption || "";
    this._shown = true;
    this._dirty = true;
  };

  // dir: -1 = links schwerer, +1 = rechts schwerer; hold = Frames bis zur
  // Rückkehr in die Waagerechte (0 = bleibt gekippt bis level()).
  Sprite_AeqScale.prototype.tilt = function (dir, hold) {
    this._settle = 0;
    this._glow = 0;
    this._target = dir * 0.17;
    this._hold = hold || 0;
  };

  Sprite_AeqScale.prototype.level = function () {
    this._target = 0;
    this._hold = 0;
  };

  Sprite_AeqScale.prototype.celebrate = function () {
    this._target = 0;
    this._hold = 0;
    this._settle = 90;
    this._glow = 150;
  };

  Sprite_AeqScale.prototype.close = function () {
    this._shown = false;
  };

  Sprite_AeqScale.prototype.update = function () {
    Sprite.prototype.update.call(this);
    const goal = this._shown ? 255 : 0;
    if (this.opacity !== goal) {
      this.opacity = Math.max(0, Math.min(255, this.opacity + (this._shown ? 26 : -26)));
    }
    if (this.opacity === 0 && !this._shown) return;
    let angle = this._angle;
    if (this._settle > 0) {
      this._settle--;
      const t = 90 - this._settle;
      angle = this._settle === 0 ? 0 : 0.07 * Math.sin(t * 0.35) * Math.exp(-t / 28);
    } else {
      if (this._hold > 0 && Math.abs(this._target - angle) < 0.01) {
        this._hold--;
        if (this._hold === 0) this._target = 0;
      }
      angle += (this._target - angle) * 0.14;
      if (Math.abs(this._target - angle) < 0.0008) angle = this._target;
    }
    if (this._glow > 0) {
      this._glow--;
      if (this._glow === 0) this._dirty = true;
    }
    if (angle !== this._angle || this._dirty) {
      this._angle = angle;
      this._dirty = false;
      this.redraw();
    }
  };

  Sprite_AeqScale.prototype.redraw = function () {
    const b = this.bitmap, c = b.context;
    const W = SCALE_W, H = SCALE_H, cx = W / 2, pivotY = 58, arm = 170;
    const font = $gameSystem.mainFontFace();
    b.clear();
    c.save();
    // Tafel
    c.beginPath();
    c.moveTo(14, 1);
    c.arcTo(W - 1, 1, W - 1, H - 1, 14);
    c.arcTo(W - 1, H - 1, 1, H - 1, 14);
    c.arcTo(1, H - 1, 1, 1, 14);
    c.arcTo(1, 1, W - 1, 1, 14);
    c.closePath();
    c.fillStyle = "rgba(12, 22, 44, 0.78)";
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = "rgba(150, 190, 255, 0.85)";
    c.stroke();
    // Hinweiszeile
    if (this._caption) {
      c.font = `20px ${font}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = this._target !== 0 ? "#ff9d8a" : "#ffe08a";
      c.fillText(this._caption, cx, 20, W - 24);
    }
    // Ständer
    c.fillStyle = "#8a6a3a";
    c.fillRect(cx - 5, pivotY, 10, 166);
    c.beginPath();
    c.moveTo(cx - 48, 224);
    c.lineTo(cx + 48, 224);
    c.lineTo(cx + 66, 240);
    c.lineTo(cx - 66, 240);
    c.closePath();
    c.fill();
    // Balken
    const a = this._angle;
    const dx = Math.cos(a) * arm, dy = Math.sin(a) * arm;
    c.strokeStyle = this._glow > 0 ? "#8dffa6" : "#e0bb62";
    c.lineWidth = 8;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(cx - dx, pivotY - dy);
    c.lineTo(cx + dx, pivotY + dy);
    c.stroke();
    c.fillStyle = "#f5e3a8";
    c.beginPath();
    c.arc(cx, pivotY, 9, 0, Math.PI * 2);
    c.fill();
    // Schalen
    this.drawPan(c, font, cx - dx, pivotY - dy, this._left);
    this.drawPan(c, font, cx + dx, pivotY + dy, this._right);
    c.restore();
    b.baseTexture.update();
  };

  Sprite_AeqScale.prototype.drawPan = function (c, font, px, py, side) {
    const panY = py + 96, half = 88;
    // Aufhängung
    c.strokeStyle = "rgba(235, 235, 235, 0.9)";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px - half, panY);
    c.moveTo(px, py);
    c.lineTo(px + half, panY);
    c.stroke();
    // Schale
    c.fillStyle = "#c9ccd6";
    c.beginPath();
    c.moveTo(px - half - 4, panY);
    c.lineTo(px + half + 4, panY);
    c.quadraticCurveTo(px, panY + 22, px - half - 4, panY);
    c.closePath();
    c.fill();
    // Inhalt
    const info = sideBlocks(side);
    if (!info) {
      // Term-Schild (Minus, Klammer)
      c.font = `bold 24px ${font}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      const w = Math.min(half * 2 - 8, c.measureText(side).width + 22);
      c.fillStyle = "#f3ead2";
      c.fillRect(px - w / 2, panY - 40, w, 36);
      c.strokeStyle = "#8a6a3a";
      c.lineWidth = 2;
      c.strokeRect(px - w / 2, panY - 40, w, 36);
      c.fillStyle = "#2a1f10";
      c.fillText(side, px, panY - 21, w - 10);
      return;
    }
    const SW = 22, SH = 28, SG = 3, UW = 12, UG = 3, BW = 46, BH = 30;
    const sackCols = Math.min(info.sacks, 5);
    const sacksW = sackCols ? sackCols * SW + (sackCols - 1) * SG : 0;
    const unitCols = Math.min(info.num, 5);
    const numW = info.num > 0 ? (info.units ? unitCols * UW + (unitCols - 1) * UG : BW) : 0;
    const gap = sacksW && numW ? 8 : 0;
    let x = px - (sacksW + gap + numW) / 2;
    const base = panY - 1;
    for (let i = 0; i < info.sacks; i++) {
      const col = i % 5, row = Math.floor(i / 5);
      this.drawSack(c, font, x + col * (SW + SG), base - (row + 1) * SH - row * 2, SW, SH);
    }
    x += sacksW + gap;
    if (info.num > 0) {
      if (info.units) {
        for (let i = 0; i < info.num; i++) {
          const col = i % 5, row = Math.floor(i / 5);
          this.drawUnit(c, x + col * (UW + UG), base - (row + 1) * (UW + 3), UW);
        }
      } else {
        this.drawWeight(c, font, x, base - BH, BW, BH, info.num);
      }
    }
    // Term unter der Schale
    c.font = `18px ${font}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#ffffff";
    c.fillText(side, px, panY + 26, half * 2);
  };

  Sprite_AeqScale.prototype.drawSack = function (c, font, x, y, w, h) {
    c.fillStyle = "#b07a3c";
    c.strokeStyle = "#5e3d18";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x + w * 0.32, y + 7);
    c.quadraticCurveTo(x - 2, y + h * 0.6, x + 3, y + h - 1);
    c.lineTo(x + w - 3, y + h - 1);
    c.quadraticCurveTo(x + w + 2, y + h * 0.6, x + w * 0.68, y + 7);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillRect(x + w * 0.3, y + 1, w * 0.4, 6);
    c.strokeRect(x + w * 0.3, y + 1, w * 0.4, 6);
    c.font = `bold 15px ${font}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#ffffff";
    c.fillText("x", x + w / 2, y + h * 0.62);
  };

  Sprite_AeqScale.prototype.drawUnit = function (c, x, y, s) {
    c.fillStyle = "#b9c2cf";
    c.strokeStyle = "#4f5a69";
    c.lineWidth = 1.5;
    c.fillRect(x, y + 2, s, s);
    c.strokeRect(x, y + 2, s, s);
    c.fillRect(x + s / 2 - 2, y - 1, 4, 3);
  };

  Sprite_AeqScale.prototype.drawWeight = function (c, font, x, y, w, h, n) {
    c.fillStyle = "#b9c2cf";
    c.strokeStyle = "#4f5a69";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x + 8, y + 4);
    c.lineTo(x + w - 8, y + 4);
    c.lineTo(x + w, y + h);
    c.lineTo(x, y + h);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillRect(x + w / 2 - 5, y, 10, 4);
    c.font = `bold 17px ${font}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#1c2430";
    c.fillText(String(n), x + w / 2, y + h / 2 + 3);
  };

  // Waage der aktuellen Szene (wird bei Bedarf angelegt, liegt unter den Fenstern)
  function scaleSprite() {
    const scene = SceneManager._scene;
    if (!scene || !scene._windowLayer) return null;
    if (!scene._aeqScale) {
      const sp = new Sprite_AeqScale();
      const idx = scene.children.indexOf(scene._windowLayer);
      scene.addChildAt(sp, Math.max(idx, 0));
      scene._aeqScale = sp;
    }
    return scene._aeqScale;
  }

  // ---------- Textausgabe: Umbruch + Seiten ----------
  // Das Nachrichtenfenster bricht nicht selbst um: zu lange Zeilen laufen
  // rechts aus dem Fenster. wrapLine() bricht an Wortgrenzen nach gemessener
  // Breite um (Sicherheitsnetz, die Hilfetexte tragen eigene Umbrüche).
  // say() verteilt Textblöcke auf Seiten zu je 4 Zeilen: ein Block bleibt
  // zusammen; passt er nicht mehr auf die Seite, beginnt eine neue (\f).
  const PAGE_LINES = 4;
  let _measureWin = null;

  function textWidth(text) {
    try {
      if (!_measureWin) {
        _measureWin = new Window_Base(new Rectangle(0, 0, Graphics.boxWidth, 96));
      }
      return _measureWin.textSizeEx(text).width;
    } catch (e) {
      return text.replace(/\\[A-Za-z]+\[\d+\]/g, "").length * 13;
    }
  }

  function wrapLine(line) {
    const max = Graphics.boxWidth - $gameSystem.windowPadding() * 2 - 8;
    if (textWidth(line) <= max) return [line];
    // Gedankenstrich nie an den Zeilenanfang: er bleibt am vorigen Wort
    const words = [];
    for (const w of line.split(" ")) {
      if (w === "–" && words.length) words[words.length - 1] += " –";
      else words.push(w);
    }
    const out = [];
    let cur = "";
    for (const word of words) {
      const probe = cur ? cur + " " + word : word;
      if (cur && textWidth(probe) > max) {
        out.push(cur);
        cur = word;
      } else {
        cur = probe;
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  const toLines = text => String(text).split("\n").flatMap(wrapLine);

  function say(blocks) {
    const pages = [];
    let page = [];
    for (const block of blocks) {
      if (!block) continue;
      const lines = toLines(block);
      if (page.length && page.length + lines.length > PAGE_LINES) {
        pages.push(page);
        page = [];
      }
      for (const l of lines) {
        if (page.length >= PAGE_LINES) {
          pages.push(page);
          page = [];
        }
        page.push(l);
      }
    }
    if (page.length) pages.push(page);
    if (pages.length) {
      $gameMessage.add(pages.map(p => p.join("\n")).join("\f"));
    }
  }

  // ---------- Ablauf-Steuerung ----------
  // Nach der Schrittwahl wird mit der Zwischengleichung weitergerechnet.
  const stepIsDone = st => !!(st.eq.step && st.stepDone);
  const currentEq = st => (stepIsDone(st) ? st.eq.step.zwischen : st.eq.text);

  // Zeigt Gleichung + Frage und öffnet die passende Eingabe.
  //   pre  = vorangestellte Blöcke (Rückmeldung, Lösungsweg)
  //   hint = Hilfe/Kontext; bleibt, wenn es passt, mit Gleichung und Frage
  //          auf EINER Seite, damit beim Eingeben alles sichtbar ist.
  function showEquation(st, pre, hint) {
    const stepOpen = !!(st.eq.step && !st.stepDone);
    if (stepOpen && !st.stepShuffled) {
      st.stepShuffled = true;
      st.eq.step = shuffledStep(st.eq.step);
    }
    const frage = stepOpen ? `\\C[4]${st.eq.step.frage}\\C[0]` : "Was ist x?";
    const tail = `\\C[6]${currentEq(st)}\\C[0]\n${frage}`;
    const blocks = pre ? pre.slice() : [];
    if (hint) {
      const joined = `${hint}\n${tail}`;
      if (toLines(joined).length <= PAGE_LINES) blocks.push(joined);
      else blocks.push(hint, tail);
    } else {
      blocks.push(tail);
    }
    say(blocks);
    const sp = scaleSprite();
    if (sp) sp.setEquation(currentEq(st), st.scaleCaption || "");
    st.scaleCaption = "";
    if (stepOpen) askStep(st);
    else askNumber(st);
  }

  // Aus einem Choice-Callback darf NICHT direkt eine neue Message/Input
  // gestartet werden: terminateMessage() der Choice-Message leert $gameMessage
  // direkt danach wieder. Lösung: Fortsetzung deferren und nach dem
  // terminateMessage der laufenden Message ausführen.
  function defer(fn) {
    $gameTemp._aeqPending = fn;
  }
  if (!Window_Message.prototype._aeqTermPatched) {
    Window_Message.prototype._aeqTermPatched = true;
    const _term = Window_Message.prototype.terminateMessage;
    Window_Message.prototype.terminateMessage = function () {
      _term.call(this);
      const fn = $gameTemp._aeqPending;
      if (fn) {
        $gameTemp._aeqPending = null;
        fn();
      } else if ($gameTemp._aeqScaleTask && !$gameTemp._aeqState) {
        // Aufgabe beendet (gelöst oder abgebrochen): Waage ausblenden
        $gameTemp._aeqScaleTask = false;
        const sp = scaleSprite();
        if (sp) sp.close();
      }
    };
  }

  function shuffledStep(step) {
    // Optionen mischen, damit die richtige Antwort nicht immer vorn steht
    const idx = step.optionen.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return {
      frage: step.frage,
      optionen: idx.map(i => step.optionen[i]),
      richtig: idx.indexOf(step.richtig),
      zwischen: step.zwischen,
    };
  }

  // Zwischengleichung nach der Schrittwahl: Text + Waage + Zahleneingabe
  function showAfterStep(st, lead) {
    const s = st.eq.step;
    say([`${lead}\n\\C[6]${s.zwischen}\\C[0]\nWas ist x?`]);
    const sp = scaleSprite();
    if (sp) {
      sp.setEquation(s.zwischen, `auf beiden Seiten ${s.optionen[s.richtig]}`);
      sp.level();
    }
    askNumber(st);
  }

  // Öffnet nur die Auswahl; den Text dazu setzt showEquation().
  function askStep(st) {
    const s = st.eq.step;
    $gameMessage.setChoices(s.optionen.slice(), 0, -2);
    $gameMessage.setChoiceCallback(n => {
      if (n === s.richtig) {
        st.stepDone = true;
        defer(() => {
          showAfterStep(st, `Genau! Auf beiden Seiten ${s.optionen[s.richtig]} –\ndie Waage bleibt im Gleichgewicht:`);
        });
      } else {
        st.stepTries = (st.stepTries || 0) + 1;
        if (st.stepTries >= 2) {
          st.stepDone = true;
          defer(() => {
            showAfterStep(st, `Der richtige Schritt ist: auf beiden Seiten ${s.optionen[s.richtig]}.\nDann steht da:`);
          });
        } else {
          defer(() => {
            // Didaktik: alle Optionen sind erlaubte beidseitige Umformungen –
            // die falschen sind nur unzweckmaessig, sie "kippen" nichts.
            showEquation(st,
              ["Das ist erlaubt (beide Seiten!),\naber es bringt dich nicht näher an x."],
              st.eq.h1);
          });
        }
      }
    });
    $gameTemp._aeqState = st;
  }

  // Öffnet nur die Zahleneingabe; den Text dazu setzt der Aufrufer.
  function askNumber(st) {
    sv(V.SOLUTION, st.eq.x);
    $gameMessage.setNumberInput(V.INPUT, 2);
    $gameTemp._aeqState = st;
  }

  // Probe mit der eingegebenen Zahl: Textzeile + Kipprichtung der Waage
  function probe(st, input) {
    const [ls, rs] = currentEq(st).split("=").map(s => s.trim());
    const l = evalSide(ls, input), r = evalSide(rs, input);
    if (!Number.isFinite(l) || !Number.isFinite(r) || l === r) return { line: "", dir: 0 };
    return {
      line: `Probe mit x = ${input}: links ${fmtNum(l)}, rechts ${fmtNum(r)}.`,
      dir: l > r ? -1 : 1,
    };
  }

  function handleWrong(st, input) {
    sv(V.ERRORS, gv(V.ERRORS) + 1);
    const pr = probe(st, input);
    const sp = scaleSprite();
    const probeLine = pr.line ? `\n${pr.line}` : "";
    if (st.attempt <= 2) {
      // Waage kippt zur schwereren Seite und pendelt dann zurück
      if (sp && pr.dir) sp.tilt(pr.dir, 170);
      st.scaleCaption = `x = ${input} passt nicht`;
    }
    if (st.attempt === 1) {
      st.attempt = 2;
      const hint = stepIsDone(st)
        ? "Der erste Schritt ist geschafft.\nWas fehlt jetzt noch, damit x allein steht?"
        : st.eq.h1;
      showEquation(st, [`\\C[2]Die Waage kippt – das war nicht x.\\C[0]${probeLine}`], hint);
      return;
    }
    if (st.attempt === 2) {
      st.attempt = 3;
      const e = loseEnergy();
      showEquation(st,
        [`\\C[2]Noch nicht im Gleichgewicht.\\C[0] (Energie: ${e}/${MAX_ENERGY})${probeLine}`],
        `\\C[4]Hilfe:\\C[0] ${stepIsDone(st) && st.eq.h2b ? st.eq.h2b : st.eq.h2}`);
      return;
    }
    // 3. Fehlversuch: Lösungsweg zeigen, neue Zahlen
    const e = loseEnergy();
    sv(V.STREAK, 0);
    const weg = ["\\C[2]Schau dir den Weg in Ruhe an:\\C[0]", st.eq.h3];
    if (sp) {
      // Zum Lösungsweg zeigt die Waage das Ergebnis im Gleichgewicht
      sp.setEquation(`x = ${st.eq.x}`, "So steht die Waage still");
      sp.level();
    }
    if (st.mode === "vendor" && e <= 0) {
      say(weg.concat([`Du bist erschöpft. Schlaf dich zu Hause aus,\ndann rechnen wir weiter. (Energie: 0/${MAX_ENERGY})`]));
      $gameTemp._aeqState = null;
      return;
    }
    const neu = "Neue Aufgabe, neue Zahlen – du schaffst das:";
    st.eq = generate(st.tier);
    st.attempt = 1;
    st.stepDone = false;
    st.stepTries = 0;
    st.stepShuffled = false;
    sv(V.INPUT, 0); // neue Aufgabe: Zahleneingabe beginnt wieder bei 00
    // Die neue Aufgabe folgt erst nach dem Lösungsweg (defer): Schrittwahl-
    // Choices dürfen nicht direkt aus processOk starten, und die Waage soll
    // die neue Gleichung erst zeigen, wenn der Text dazu erscheint.
    say(weg);
    defer(() => showEquation(st, null, neu));
  }

  function handleRight(st) {
    registerSuccess(st);
    // Positive Verstaerkung: fehlerfreie Loesung gibt 1 Energie zurueck
    if (st.attempt === 1) {
      sv(V.ENERGY, Math.min(MAX_ENERGY, gv(V.ENERGY) + 1));
    }
    const sp = scaleSprite();
    if (sp) {
      sp.setEquation(`x = ${st.eq.x}`, "Gleichgewicht!");
      sp.celebrate();
    }
    if (st.mode === "vendor") {
      const r = payReward(st.eq.tier);
      let txt = `\\C[3]Die Waage steht im Gleichgewicht!\\C[0] x = ${st.eq.x}\n`;
      txt += `Libra zahlt dir \\C[14]${r.pay} Kristall${r.pay === 1 ? "" : "e"}\\C[0].`;
      if (r.bonus > 0) txt += `\n\\C[14]Serien-Bonus: +${r.bonus}!\\C[0] (${gv(V.STREAK)} richtige in Folge)`;
      say([txt]);
    } else {
      if (st.successSwitchId > 0) $gameSwitches.setValue(st.successSwitchId, true);
      // Neutrale Zeile: mathGate wird auch in Pruefungen/Boss-Duell genutzt,
      // wo kein "Weg" frei wird.
      say([`\\C[3]Die Waage ruht.\\C[0] x = ${st.eq.x}`]);
    }
    $gameTemp._aeqState = null;
  }

  // ---------- Number-Input-Hook (bewährtes Muster) ----------
  if (!Window_NumberInput.prototype._aeqPatched) {
    Window_NumberInput.prototype._aeqPatched = true;
    const _processOk = Window_NumberInput.prototype.processOk;
    Window_NumberInput.prototype.processOk = function () {
      _processOk.call(this);
      const st = $gameTemp._aeqState;
      if (!st) return;
      const input = gv(V.INPUT);
      if (input === Number(st.eq.x)) handleRight(st);
      else handleWrong(st, input);
    };
  }

  // ---------- Commands ----------
  function startTask(mode, args, interpreter) {
    const tier = Number(args.tier || 1);
    const st = {
      mode, tier,
      eq: generate(tier),
      attempt: 1,
      stepDone: false,
      stepTries: 0,
      stepShuffled: false,
      scaleCaption: "",
      successSwitchId: Number(args.successSwitchId || 0),
    };
    const kontext = String(args.kontext || "").trim();
    if (mode === "vendor" && gv(V.ENERGY) <= 0) {
      say(["Libra: \"Deine Augen fallen ja fast zu!\nSchlaf dich erst aus – die Waage braucht einen klaren Kopf.\""]);
      interpreter.setWaitMode("message");
      return;
    }
    sv(V.INPUT, 0); // Zahleneingabe beginnt bei 00, nicht bei der letzten Antwort
    $gameTemp._aeqScaleTask = true;
    const sp = scaleSprite();
    if (sp) sp.level();
    showEquation(st, null, kontext || null);
    interpreter.setWaitMode("message");
  }

  PluginManager.registerCommand(PLUGIN, "showScale", function (args) {
    const sp = scaleSprite();
    if (!sp) return;
    sp.setEquation(String(args.gleichung || ""), String(args.hinweis || ""));
    const kippen = String(args.kippen || "");
    if (kippen === "links") sp.tilt(-1, 0);
    else if (kippen === "rechts") sp.tilt(1, 0);
    else sp.level();
  });
  PluginManager.registerCommand(PLUGIN, "hideScale", function () {
    const sp = scaleSprite();
    if (sp) sp.close();
  });

  PluginManager.registerCommand(PLUGIN, "mathTask", function (args) {
    startTask("vendor", args, this);
  });
  PluginManager.registerCommand(PLUGIN, "mathGate", function (args) {
    startTask("gate", args, this);
  });

  // ---------- Anzeige: Energie + Kristalle ----------
  // Kleine Leiste oben rechts auf der Karte (links neben dem Menüknopf):
  // zehn Energie-Segmente und die Zahl der Kristalle. Sie erscheint, sobald
  // das Intro die Energie gesetzt hat. Im Menü zeigt das Geldfenster die
  // Kristalle – Gold kommt im Spiel nicht vor.
  const HUD_W = 236, HUD_H = 34;

  function Sprite_AeqHud() {
    this.initialize(...arguments);
  }
  Sprite_AeqHud.prototype = Object.create(Sprite.prototype);
  Sprite_AeqHud.prototype.constructor = Sprite_AeqHud;

  Sprite_AeqHud.prototype.initialize = function () {
    Sprite.prototype.initialize.call(this);
    this.bitmap = new Bitmap(HUD_W, HUD_H);
    this.x = Graphics.width - HUD_W - 66;
    this.y = 4;
    this._energy = -1;
    this._crystals = -1;
    this.visible = false;
  };

  Sprite_AeqHud.prototype.update = function () {
    Sprite.prototype.update.call(this);
    const started = gv(V.ENERGY) + gv(V.CRYSTALS_EARNED) + gv(V.SOLVED) + gv(V.ERRORS) > 0;
    this.visible = started;
    if (!started) return;
    const energy = Math.max(0, Math.min(MAX_ENERGY, gv(V.ENERGY)));
    const crystals = $gameParty.numItems($dataItems[CRYSTAL_ITEM]);
    if (energy !== this._energy || crystals !== this._crystals) {
      this._energy = energy;
      this._crystals = crystals;
      this.redraw();
    }
  };

  Sprite_AeqHud.prototype.redraw = function () {
    const b = this.bitmap, c = b.context;
    const font = $gameSystem.mainFontFace();
    b.clear();
    c.save();
    c.beginPath();
    c.moveTo(10, 1);
    c.arcTo(HUD_W - 1, 1, HUD_W - 1, HUD_H - 1, 10);
    c.arcTo(HUD_W - 1, HUD_H - 1, 1, HUD_H - 1, 10);
    c.arcTo(1, HUD_H - 1, 1, 1, 10);
    c.arcTo(1, 1, HUD_W - 1, 1, 10);
    c.closePath();
    c.fillStyle = "rgba(12, 22, 44, 0.72)";
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = "rgba(150, 190, 255, 0.7)";
    c.stroke();
    // Energie: Blitz + zehn Segmente
    const low = this._energy <= 2;
    c.fillStyle = low ? "#ff8a70" : "#ffe08a";
    c.beginPath();
    c.moveTo(19, 5);
    c.lineTo(10, 19);
    c.lineTo(16, 19);
    c.lineTo(13, 29);
    c.lineTo(23, 14);
    c.lineTo(17, 14);
    c.closePath();
    c.fill();
    for (let i = 0; i < MAX_ENERGY; i++) {
      c.fillStyle = i < this._energy ? (low ? "#ff8a70" : "#8ddc7a") : "rgba(255, 255, 255, 0.18)";
      c.fillRect(30 + i * 11, 10, 8, 14);
    }
    // Kristalle: Raute + Anzahl
    const kx = 158;
    c.fillStyle = "#7fd4ff";
    c.strokeStyle = "#e8f8ff";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(kx, 6);
    c.lineTo(kx + 8, 17);
    c.lineTo(kx, 28);
    c.lineTo(kx - 8, 17);
    c.closePath();
    c.fill();
    c.stroke();
    c.font = `20px ${font}`;
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillStyle = "#ffffff";
    c.fillText(String(this._crystals), kx + 15, 18, HUD_W - kx - 22);
    c.restore();
    b.baseTexture.update();
  };

  const _Scene_Map_createDisplayObjects = Scene_Map.prototype.createDisplayObjects;
  Scene_Map.prototype.createDisplayObjects = function () {
    _Scene_Map_createDisplayObjects.call(this);
    this._aeqHud = new Sprite_AeqHud();
    const idx = this.children.indexOf(this._windowLayer);
    this.addChildAt(this._aeqHud, Math.max(idx, 0));
  };

  // Menü: Kristalle statt Gold
  Window_Gold.prototype.refresh = function () {
    const rect = this.itemLineRect(0);
    const item = $dataItems[CRYSTAL_ITEM];
    this.contents.clear();
    this.drawIcon(item.iconIndex, rect.x, rect.y + 2);
    this.changeTextColor(ColorManager.systemColor());
    this.drawText("Kristalle", rect.x + 36, rect.y, rect.width - 36);
    this.resetTextColor();
    this.drawText($gameParty.numItems(item), rect.x, rect.y, rect.width, "right");
  };

  // ---------- Kampfmenü: keine leeren Skill-Arten ----------
  // „Magie“ erscheint erst, wenn ein Skill dieser Art gelernt ist (Stufe 3).
  Window_ActorCommand.prototype.addSkillCommands = function () {
    for (const stypeId of this._actor.skillTypes()) {
      if (!this._actor.skills().some(s => s.stypeId === stypeId)) continue;
      this.addCommand($dataSystem.skillTypes[stypeId], "skill", true, stypeId);
    }
  };

  // ---------- Heldengesicht folgt der Figurenwahl ----------
  // Dialoge sind mit dem Gesicht Actor1/0 angelegt; gezeigt wird das Gesicht,
  // das die Spielfigur (Actor 1) gerade trägt.
  const _Game_Message_setFaceImage = Game_Message.prototype.setFaceImage;
  Game_Message.prototype.setFaceImage = function (faceName, faceIndex) {
    const hero = $gameActors.actor(1);
    if (hero && faceName === "Actor1" && faceIndex === 0) {
      _Game_Message_setFaceImage.call(this, hero.faceName(), hero.faceIndex());
    } else {
      _Game_Message_setFaceImage.call(this, faceName, faceIndex);
    }
  };

  // ---------- Debug-Helfer (F8-Konsole) ----------
  window.AeqTest = function (n = 200) {
    const tiers = [1, 2, 3, 35, 4, 5];
    let ok = 0, fail = [];
    for (let i = 0; i < n; i++) {
      const t = tiers[i % tiers.length];
      const eq = generate(t);
      // Probe: Lösung in den Gleichungstext einsetzen und beide Seiten vergleichen
      const expr = eq.text.replace(/(\d)\(/g, "$1*(")
        .replace(/(\d)x/g, "$1*x").replace(/x/g, `(${eq.x})`)
        .replace(/−/g, "-").replace(/·/g, "*");
      const [l, r] = expr.split("=");
      try {
        if (Math.abs(eval(l) - eval(r)) < 1e-9) ok++;
        else fail.push(eq.text + " x=" + eq.x);
      } catch (e) { fail.push(eq.text + " EVALFEHLER"); }
    }
    console.log(`AeqTest: ${ok}/${n} korrekt`, fail.slice(0, 5));
    return { ok, n, fail };
  };
})();
