/*:
 * @target MZ
 * @plugindesc v1.5 Aequoria – Gleichungs-Lernsystem (Kl. 7): Waage-Aufgaben mit gestuften Hilfen (Zech), vier Auftragsarten, Schrittwahl, Kristall-Lohn und Erfahrung, Energie, Waage-Anzeige.
 * @author F. Heyne, mit KI-Unterstützung
 *
 * @help
 * Plugin-Commands:
 *
 *   libra     – Libras Menü in der Rechenstube: Aufträge, Waagekünste
 *               (Plugin AequoriaKampf), Tipp nach einer Niederlage, Erklärung.
 *               Aufträge: Stufe wählen; die Auftragsart wechselt von selbst
 *               (Rechnen, Probe, Fehlersuche, Sachaufgabe – nie zweimal
 *               hintereinander dieselbe). Lohn je Stufe 2/3/5/8 Kristalle,
 *               für alle Arten gleich; je Stufe werden die ersten 10 Aufträge
 *               voll bezahlt, danach die Hälfte. Stufe 3 öffnet mit dem
 *               ersten Gewicht (Schalter 5), Stufe 4 mit dem zweiten
 *               (Schalter 8). Gezählt werden nur Libras Aufträge, keine
 *               Siegel. Serien-Bonus: +Stufe alle 3 richtigen in Folge.
 *               Bei Energie 0 gibt Libra keinen Auftrag.
 *
 *   mathTask  – einzelne Rechenaufgabe mit Lohn (Einführung, Meisterstunde):
 *               voller Lohn der Stufe, zählt nicht als Auftrag.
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
 * Auftragsarten (gestufte Hilfen und Energie wie beim Rechnen: 1. Fehler
 * Impuls, 2. Fehler konkrete Hilfe und −1 Energie, 3. Fehler Lösung zeigen,
 * neue Aufgabe und −1 Energie):
 *   Probe        linke Seite mit dem behaupteten x ausrechnen und eingeben,
 *                dann „Stimmt“ oder „Stimmt nicht“.
 *   Fehlersuche  in Malus' Rechnung die Zeile mit dem ersten Fehler wählen,
 *                dann das richtige x eingeben. Fehlerarten: nur eine Seite
 *                gerechnet, minus statt geteilt, falsches Rechenzeichen,
 *                beim Teilen einen Teil vergessen.
 *   Sachaufgabe  zur Geschichte die passende von drei Gleichungen wählen,
 *                dann lösen.
 * In der Konsole prüft AeqTestAuftraege(200) alle Arten auf allen Stufen.
 *
 * Feste IDs (mit Datenbank abgestimmt):
 *   Variablen: 5=Lösung intern, 6=Eingabe, 7=Energie, 8=Kristalle gesamt,
 *              9=gelöst, 10=Erster-Versuch-Treffer, 11=Fehler gesamt,
 *              12=Streak, 13-16=Libras Aufträge je Stufe 1-4
 *   Schalter:  5=erstes Gewicht (öffnet Stufe 3), 8=zweites (öffnet Stufe 4)
 *   Item 3 = Gleichgewichts-Kristall
 *
 * @command libra
 * @text Libras Menü
 * @desc Aufträge (vier Arten im Wechsel), Waagekünste, Tipp, Erklärung.
 *
 * @command mathTask
 * @text Rechenstube-Aufgabe
 * @desc Zufallsgleichung der gewählten Stufe, zahlt Kristalle (kein Auftrag).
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
  // plain = true: ohne Seitentausch (für Probe, Fehlersuche, Sachaufgabe)
  function generate(tier, plain) {
    for (let i = 0; i < 100; i++) {
      const eq = tryGenerate(tier, plain);
      if (eq && eq.rhsMax <= 72) return eq;
    }
    // sicherer Fallback
    return { text: "x + 3 = 8", x: 5, tier: 1,
      h1: "Denk an die Waage: Nimm auf BEIDEN Seiten dasselbe weg.",
      h2: "Rechne auf beiden Seiten − 3.",
      h3: "x + 3 = 8  | −3\nx = 5",
      step: null, rhsMax: 8, p: { form: "plus", a: 3, b: 8 } };
  }

  // Koeffizienten-Schreibweise der Kl. 7: 1x -> x
  const co = n => (n === 1 ? "x" : `${n}x`);

  // Jede Gleichung trägt ihre Zahlen in p (Bausteine der Auftragsarten).
  function tryGenerate(tier, plain) {
    const x = rand(1, 12);
    const swap = !plain && Math.random() < 0.3;
    if (tier === 1) {
      if (Math.random() < 0.5) {
        const a = rand(2, 20), b = x + a;
        const lhs = `x + ${a}`, rhs = `${b}`;
        const drehen = swap ? `Drehe die Gleichung um: ${lhs} = ${rhs}\n` : "";
        return {
          x, tier, rhsMax: b, p: { form: "plus", a, b },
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
          x, tier, rhsMax: b, p: { form: "minus", a, b },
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
        x, tier, rhsMax: b, p: { a, b },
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
        x, tier, rhsMax: c, p: { form: plus ? "plus" : "minus", a, b, c },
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
        x, tier, rhsMax: d, p: { a, b, c, d, diff },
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

  // ---------- Lohn ----------
  // Libras Aufträge: je Stufe die ersten zehn voll, danach die Hälfte (auch
  // Stufe 4). Gezählt werden nur Aufträge – Siegel, Einführung und
  // Meisterstunde drücken den Lohn nicht. Serien-Bonus wie bisher.
  const VOLL_BEZAHLT = 10;
  const S_GEWICHT1 = 5, S_GEWICHT2 = 8;

  function offeneStufen() {
    const t = [1, 2];
    if ($gameSwitches.value(S_GEWICHT1)) t.push(3);
    if ($gameSwitches.value(S_GEWICHT2)) t.push(4);
    return t;
  }

  function auftragLohn(tier) {
    const voll = PAY[tier] || 1;
    return gv(V.TIER_BASE + tier) >= VOLL_BEZAHLT ? Math.max(1, Math.floor(voll / 2)) : voll;
  }

  // Erfahrung je Auftrag (seit v1.5): Fünf Aufträge je Kapitel bringen dieselbe
  // Stufe wie die Nebenkämpfe. Nach zehn Aufträgen einer Stufe wie beim Lohn nur
  // noch die Hälfte, sonst ließe sich mit leichten Aufgaben beliebig hochstufen.
  // Gerechnet in scripts/balance/erfahrung.js, das die Zeile hier ausliest.
  const EP = { 1: 5, 2: 7, 3: 10, 4: 12 };

  function auftragErfahrung(tier) {
    const voll = EP[tier] || 0;
    return gv(V.TIER_BASE + tier) >= VOLL_BEZAHLT ? Math.floor(voll / 2) : voll;
  }

  // Gibt die Erfahrung und liefert den Text zum Stufenaufstieg (leer = keiner)
  function gibErfahrung(ep) {
    const kim = $gameParty.leader();
    if (!kim || !ep) return "";
    const stufe = kim.level, konnte = kim.skills();
    kim.changeExp(kim.currentExp() + ep, false);
    if (kim.level <= stufe) return "";
    AudioManager.playSe({ name: "Up1", volume: 80, pitch: 100, pan: 0 });
    let txt = `\\C[3]Du bist jetzt auf Stufe ${kim.level}!\\C[0]\nAuch Rechnen macht stark.`;
    for (const s of kim.skills().filter(s => !konnte.includes(s))) txt += `\nNeue Kunst: „${s.name}“.`;
    return txt;
  }

  function payReward(st) {
    const tier = st.eq.tier;
    const tierIdx = tier === 35 ? 3 : Math.min(tier, 4);
    let pay = PAY[tier] || 1, ep = 0;
    if (st.auftrag) {
      pay = auftragLohn(tier);
      ep = auftragErfahrung(tier);
      sv(V.TIER_BASE + tier, gv(V.TIER_BASE + tier) + 1);
    }
    let bonus = 0;
    if (gv(V.STREAK) > 0 && gv(V.STREAK) % 3 === 0) {
      bonus = Math.max(1, tierIdx);
    }
    const total = pay + bonus;
    $gameParty.gainItem($dataItems[CRYSTAL_ITEM], total);
    sv(V.CRYSTALS_EARNED, gv(V.CRYSTALS_EARNED) + total);
    return { pay, bonus, total, ep, aufstieg: gibErfahrung(ep) };
  }

  function lohnText(r) {
    let txt = `Libra zahlt dir \\C[14]${r.pay} Kristall${r.pay === 1 ? "" : "e"}\\C[0]${r.ep ? `, dazu ${r.ep} Erfahrung` : ""}.`;
    if (r.bonus > 0) txt += `\n\\C[14]Serien-Bonus: +${r.bonus}!\\C[0] (${gv(V.STREAK)} richtige in Folge)`;
    return txt;
  }

  function registerSuccess(st) {
    sv(V.SOLVED, gv(V.SOLVED) + 1);
    if (st.attempt === 1) sv(V.FIRST_TRY, gv(V.FIRST_TRY) + 1);
    sv(V.STREAK, gv(V.STREAK) + 1);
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
    this._note = null;
    this._dirty = true;
  };

  // Zettel statt Waage: Behauptung, Malus' Rechnung oder eine Geschichte.
  // opts.gross = Rechenzeilen (groß, linksbündig), sonst Fließtext mit Umbruch.
  Sprite_AeqScale.prototype.setNote = function (titel, zeilen, opts) {
    this._note = { titel: titel || "", zeilen: zeilen.slice(), gross: !!(opts && opts.gross) };
    this._caption = "";
    this._target = 0;
    this._hold = 0;
    this._settle = 0;
    this._glow = 0;
    this._angle = 0;
    this._shown = true;
    this._dirty = true;
  };

  Sprite_AeqScale.prototype.setEquation = function (text, caption) {
    this._note = null;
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
    if (this._note) {
      this.drawNote(c, font);
      c.restore();
      b.baseTexture.update();
      return;
    }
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

  Sprite_AeqScale.prototype.drawNote = function (c, font) {
    const n = this._note, W = SCALE_W, H = SCALE_H;
    c.font = `20px ${font}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#ffe08a";
    c.fillText(n.titel, W / 2, 20, W - 24);
    // Papier
    const px = 34, py = 38, pw = W - 68, ph = H - 54;
    c.fillStyle = "#f3ead2";
    c.fillRect(px, py, pw, ph);
    c.strokeStyle = "#8a6a3a";
    c.lineWidth = 2;
    c.strokeRect(px, py, pw, ph);
    const size = n.gross ? 26 : 21, lh = n.gross ? 36 : 29;
    c.font = `${n.gross ? "bold " : ""}${size}px ${font}`;
    c.fillStyle = "#2a1f10";
    const maxW = pw - 36;
    const lines = [];
    for (const z of n.zeilen) {
      if (n.gross || c.measureText(z).width <= maxW) {
        lines.push(z);
        continue;
      }
      let cur = "";
      for (const word of z.split(" ")) {
        const probe = cur ? cur + " " + word : word;
        if (cur && c.measureText(probe).width > maxW) {
          lines.push(cur);
          cur = word;
        } else {
          cur = probe;
        }
      }
      if (cur) lines.push(cur);
    }
    let y = py + ph / 2 - ((lines.length - 1) * lh) / 2;
    if (n.gross) {
      const w = Math.max(...lines.map(l => c.measureText(l).width));
      c.textAlign = "left";
      const x = Math.max(px + 18, W / 2 - w / 2);
      for (const l of lines) {
        c.fillText(l, x, y, maxW);
        y += lh;
      }
    } else {
      c.textAlign = "center";
      for (const l of lines) {
        c.fillText(l, W / 2, y, maxW);
        y += lh;
      }
    }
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

  // Mit Gesichtsbild beginnt der Text weiter rechts: die Zeile ist schmaler.
  const FACE_INDENT = 164;

  function wrapLine(line, withFace) {
    const max = Graphics.boxWidth - $gameSystem.windowPadding() * 2 - 8 - (withFace ? FACE_INDENT : 0);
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

  const toLines = (text, withFace) => String(text).split("\n").flatMap(l => wrapLine(l, withFace));

  // opts: { face: [Datei, Index], name: Sprecher } – etwa für Libra und Ferrum
  function say(blocks, opts) {
    const face = opts && opts.face;
    const pages = [];
    let page = [];
    for (const block of blocks) {
      if (!block) continue;
      const lines = toLines(block, !!face);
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
      if (face) $gameMessage.setFaceImage(face[0], face[1]);
      if (opts && opts.name) $gameMessage.setSpeakerName(opts.name);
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
    return probeGl(currentEq(st), input);
  }

  function probeGl(text, input) {
    const [ls, rs] = String(text).split("=").map(s => s.trim());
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
      const r = payReward(st);
      say([`\\C[3]Die Waage steht im Gleichgewicht!\\C[0] x = ${st.eq.x}\n${lohnText(r)}`].concat(r.aufstieg || []));
      if (st.auftrag) defer(() => auftragMenue(true));
    } else {
      if (st.successSwitchId > 0) $gameSwitches.setValue(st.successSwitchId, true);
      // Neutrale Zeile: mathGate wird auch in Pruefungen/Boss-Duell genutzt,
      // wo kein "Weg" frei wird.
      say([`\\C[3]Die Waage ruht.\\C[0] x = ${st.eq.x}`]);
    }
    $gameTemp._aeqState = null;
  }

  // ---------- Auftragsarten: Probe, Fehlersuche, Sachaufgabe ----------
  // Eine Aufgabe (task) besteht aus Schritten. Schritt-Typ "zahl" fragt eine
  // Zahl ab, "wahl" eine Auswahl. Fehler zählen über alle Schritte hinweg wie
  // beim Rechnen: 1. Fehler Impuls (h1), 2. Fehler konkrete Hilfe (h2) und
  // −1 Energie, 3. Fehler Lösung zeigen, neue Aufgabe derselben Art.
  const ARTEN = ["rechnen", "probe", "fehler", "sach"];
  const KOPF = {
    probe: "Auftrag – Probe: Stimmt, was auf dem Zettel steht?",
    fehler: "Auftrag – Fehlersuche: Malus hat sich verrechnet.",
    sach: "Auftrag – Sachaufgabe: Lies die Geschichte auf dem Zettel.",
  };
  const KONTEXT = {
    1: "Auftrag: Säckchen für den Markt abwiegen.",
    2: "Auftrag: Saatgut gerecht auf Beete verteilen.",
    3: "Auftrag: Seilwinden am Brunnen austarieren.",
    4: "Auftrag: Zwei kippelnde Lastkähne ausgleichen.",
  };

  // Nie zweimal hintereinander dieselbe Art; je vier Aufträge kommt jede einmal.
  function naechsteArt() {
    if (!$gameSystem._aeqArten) $gameSystem._aeqArten = { beutel: [], letzte: "" };
    const s = $gameSystem._aeqArten;
    if (!s.beutel.length) {
      const neu = ARTEN.slice();
      for (let i = neu.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [neu[i], neu[j]] = [neu[j], neu[i]];
      }
      if (neu[0] === s.letzte) neu.push(neu.shift());
      s.beutel = neu;
    }
    s.letzte = s.beutel.shift();
    return s.letzte;
  }

  // "3x + 5" mit x = 4 -> "3 · 4 + 5"
  const eingesetzt = (str, v) => String(str).replace(/(\d+)x/g, `$1 · ${v}`).replace(/x/g, `${v}`);
  const seiten = text => String(text).split("=").map(s => s.trim());
  const wahr = (text, v) => {
    const [l, r] = seiten(text);
    const a = evalSide(l.replace(/:/g, "/"), v), b = evalSide(r.replace(/:/g, "/"), v);
    return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-9;
  };
  const pick = arr => arr[rand(0, arr.length - 1)];
  const mz = (n, ein, mehr) => `${n} ${n === 1 ? ein : mehr}`;

  // Schritt "x ausrechnen" (zweiter Schritt bei Fehlersuche und Sachaufgabe)
  function loeseSchritt(eq, frage, falschX) {
    return {
      typ: "zahl", frage, gleichung: eq.text, antwort: eq.x,
      falsch: (input, st) => {
        const pr = probeGl(eq.text, input);
        const sp = scaleSprite();
        if (sp && pr.dir) sp.tilt(pr.dir, 170);
        st.scaleCaption = `x = ${input} passt nicht`;
        if (input === falschX) return "Das ist Malus' falsches Ergebnis.";
        return pr.line;
      },
      h1: eq.h1, h2: eq.h2,
    };
  }

  // --- Probe: erst die Zahl, dann das Urteil
  function baueProbe(tier) {
    for (let i = 0; i < 300; i++) {
      const eq = tryGenerate(tier, true);
      if (!eq || eq.rhsMax > 72) continue;
      const stimmt = Math.random() < 0.5;
      const v = stimmt ? eq.x : eq.x + pick([-2, -1, 1, 2]);
      if (v < 1) continue;
      const [ls, rs] = seiten(eq.text);
      const l = evalSide(ls, v), r = evalSide(rs, v);
      if (!(l >= 0 && l <= 99 && r >= 0 && r <= 99)) continue;
      const rx = /x/.test(rs);
      const mal = /\dx/.test(ls);
      const rechts = rx ? `${eingesetzt(rs, v)} = ${r}` : `${r}`;
      return {
        art: "probe", eq,
        zettel: { titel: "Behauptung", zeilen: [`„x = ${v} löst`, `${eq.text}“`], gross: true },
        steps: [
          {
            typ: "zahl", antwort: l,
            frage: `Setze x = ${v} ein: Was ergibt die LINKE Seite?`,
            falsch: () => "Das ist nicht der Wert der linken Seite.",
            h1: `Ersetze das x durch ${v} und rechne die linke Seite aus.` +
              (mal ? "\nEine Zahl direkt vor dem x heißt MAL." : ""),
            h2: `Links steht dann: ${eingesetzt(ls, v)}.` + (mal && /[+−]/.test(ls) ? " Erst mal, dann plus oder minus." : ""),
            ok: `Richtig: Die linke Seite ergibt ${l}.`,
          },
          {
            typ: "wahl", optionen: ["Stimmt", "Stimmt nicht"], richtig: l === r ? 0 : 1,
            frage: rx
              ? `Links ${l}. Rechne auch die rechte Seite mit x = ${v} aus.\nStimmt die Behauptung?`
              : `Links ${l}, rechts steht ${r}. Stimmt die Behauptung?`,
            falsch: () => "",
            h1: "Eine Zahl löst die Gleichung nur, wenn beide Seiten\ngleich viel ergeben.",
            h2: `Links ${l}, rechts ${rechts}: ${l === r ? "gleich viel." : "nicht gleich viel."}`,
          },
        ],
        weg: [`Probe mit x = ${v}:\nlinks: ${eingesetzt(ls, v)} = ${l}\nrechts: ${rechts}\n` +
          (l === r ? "Beide Seiten sind gleich: Die Behauptung stimmt." : `${l} ≠ ${r}: Die Behauptung stimmt nicht.`)],
        fertig: l === r
          ? `Genau: Beide Seiten ergeben ${l}. x = ${v} löst die Gleichung.`
          : `Genau: ${l} ≠ ${r}. x = ${v} löst die Gleichung nicht.`,
        waage: { text: eq.text, hinweis: `x = ${v} eingesetzt: links ${l}, rechts ${r}`, dir: l === r ? 0 : l > r ? -1 : 1 },
      };
    }
    return null;
  }

  // --- Fehlersuche: Malus' Rechnung mit genau einem Fehler.
  // Liefert die Zeilen ab Zeile 2, die Nummer der falschen Zeile, Malus'
  // Ergebnis und die Erklärung – oder null, wenn die Zahlen nicht aufgehen.
  function fehlerVariante(eq) {
    const p = eq.p, x = eq.x, t = eq.tier;
    const gut = fx => Number.isInteger(fx) && fx >= 1 && fx <= 99 && fx !== x;
    if (t === 1) {
      const plus = p.form === "plus";
      const richtig = plus ? `x = ${p.b} − ${p.a}` : `x = ${p.b} + ${p.a}`;
      const verkehrt = plus ? `x = ${p.b} + ${p.a}` : `x = ${p.b} − ${p.a}`;
      const fx = plus ? p.b + p.a : p.b - p.a;
      if (!gut(fx)) return null;
      const weg = plus ? `− ${p.a}` : `+ ${p.a}`;
      if (Math.random() < 0.5) {
        return { zeilen: [verkehrt, `x = ${fx}`], fehler: 2, falschX: fx,
          erkl: `Falsches Rechenzeichen! Richtig ist:\nauf beiden Seiten ${weg}.` };
      }
      return { zeilen: [richtig, `x = ${fx}`], fehler: 3, falschX: fx,
        erkl: `${p.b} ${weg} ergibt ${x}, nicht ${fx}.\nMalus hat mit dem falschen Zeichen gerechnet.` };
    }
    if (t === 2) {
      const fx = p.b - p.a;
      if (!gut(fx)) return null;
      if (Math.random() < 0.5) {
        return { zeilen: [`x = ${p.b} − ${p.a}`, `x = ${fx}`], fehler: 2, falschX: fx,
          erkl: `${p.a}x heißt ${p.a} MAL x. Das macht nur TEILEN rückgängig:\nbeide Seiten : ${p.a}.` };
      }
      return { zeilen: [`x = ${p.b} : ${p.a}`, `x = ${fx}`], fehler: 3, falschX: fx,
        erkl: `${p.b} : ${p.a} ergibt ${x}, nicht ${fx}.\nMalus hat minus statt geteilt gerechnet.` };
    }
    if (t === 3) {
      const plus = p.form === "plus", a = p.a, b = p.b, c = p.c, ax = a * x;
      const op = plus ? "+" : "−", fix = plus ? `− ${b}` : `+ ${b}`;
      const v = pick(["seite", "zeichen", "minus", "teil"]);
      if (v === "seite") {
        const fx = c / a;
        if (!gut(fx)) return null;
        return { zeilen: [`${a}x = ${c}`, `x = ${fx}`], fehler: 2, falschX: fx,
          erkl: `Malus hat nur links ${fix} gerechnet.\nRechts muss es auch heißen: ${c} ${fix} = ${ax}.` };
      }
      if (v === "zeichen") {
        const w = plus ? c + b : c - b, fx = w / a;
        if (w < 1 || !gut(fx)) return null;
        return { zeilen: [`${a}x = ${w}`, `x = ${fx}`], fehler: 2, falschX: fx,
          erkl: `Falsches Rechenzeichen! Aus ${op} ${b} wird beim Ausgleichen ${fix}:\n${a}x = ${ax}.` };
      }
      if (v === "minus") {
        const fx = ax - a;
        if (!gut(fx)) return null;
        return { zeilen: [`${a}x = ${ax}`, `x = ${fx}`], fehler: 3, falschX: fx,
          erkl: `${a}x heißt ${a} MAL x. Das macht nur TEILEN rückgängig:\n${ax} : ${a} = ${x}.` };
      }
      const q = c / a, fx = plus ? q - b : q + b;
      if (!Number.isInteger(q) || !gut(fx)) return null;
      return { zeilen: [`x ${op} ${b} = ${q}`, `x = ${fx}`], fehler: 2, falschX: fx,
        erkl: `Wer durch ${a} teilt, muss ALLES teilen – auch die ${b}.\nEinfacher: erst ${fix}, dann : ${a}.` };
    }
    if (t === 4) {
      const a = p.a, b = p.b, c = p.c, d = p.d, diff = p.diff, rest = d - b;
      const z2 = `${co(diff)} + ${b} = ${d}`;
      const v = pick(["zeichen", "seite2", "seite3", "minus"]);
      if (v === "zeichen") {
        const s = a + c, fx = rest / s;
        if (!gut(fx)) return null;
        return { zeilen: [`${s}x + ${b} = ${d}`, `${s}x = ${rest}`, `x = ${fx}`], fehler: 2, falschX: fx,
          erkl: `Falsches Rechenzeichen! Auf BEIDEN Seiten − ${co(c)}:\nlinks bleibt ${co(diff)} + ${b}.` };
      }
      if (v === "seite2") {
        const fx = rest / a;
        if (!gut(fx)) return null;
        return { zeilen: [`${a}x + ${b} = ${d}`, `${a}x = ${rest}`, `x = ${fx}`], fehler: 2, falschX: fx,
          erkl: `Malus hat nur rechts − ${co(c)} gerechnet.\nLinks muss es auch heißen: ${a}x − ${co(c)} = ${co(diff)}.` };
      }
      if (v === "seite3") {
        const fx = d / diff;
        if (!gut(fx)) return null;
        const zeilen = diff === 1 ? [z2, `x = ${d}`] : [z2, `${diff}x = ${d}`, `x = ${fx}`];
        return { zeilen, fehler: 3, falschX: fx,
          erkl: `Malus hat nur links − ${b} gerechnet.\nRechts muss es auch heißen: ${d} − ${b} = ${rest}.` };
      }
      const fx = rest - diff;
      if (diff < 2 || !gut(fx)) return null;
      return { zeilen: [z2, `${diff}x = ${rest}`, `x = ${fx}`], fehler: 4, falschX: fx,
        erkl: `${diff}x heißt ${diff} MAL x. Das macht nur TEILEN rückgängig:\n${rest} : ${diff} = ${x}.` };
    }
    return null;
  }

  function baueFehler(tier) {
    for (let i = 0; i < 600; i++) {
      const eq = tryGenerate(tier, true);
      if (!eq || eq.rhsMax > 72) continue;
      const f = fehlerVariante(eq);
      if (!f) continue;
      const alle = [eq.text].concat(f.zeilen);
      const optionen = f.zeilen.map((z, k) => `Zeile ${k + 2}: ${z}`);
      return {
        art: "fehler", eq, fehler: f,
        zettel: { titel: "Malus rechnet:", zeilen: alle.map((z, k) => `(${k + 1})  ${z}`), gross: true },
        steps: [
          {
            typ: "wahl", optionen, richtig: f.fehler - 2,
            frage: "In welcher Zeile steckt Malus' erster Fehler?",
            falsch: n => (n + 2 < f.fehler
              ? `Zeile ${n + 2} ist richtig umgeformt. Such weiter unten!`
              : `Zeile ${n + 2} folgt richtig aus der Zeile darüber.\nDer Fehler passiert schon vorher.`),
            h1: "Prüfe Zeile für Zeile: Was wurde gerechnet –\nund wurde es auf BEIDEN Seiten gerechnet?",
            h2: `Vergleiche Zeile ${f.fehler - 1} und Zeile ${f.fehler} ganz genau.`,
            ok: `Genau, Zeile ${f.fehler}!\n${f.erkl}`,
          },
          loeseSchritt(eq, "Wie heißt x richtig?", f.falschX),
        ],
        weg: [`Der Fehler steckt in Zeile ${f.fehler}.\n${f.erkl}`, `So geht es richtig:\n${eq.h3}`],
        fertig: `Die Waage steht im Gleichgewicht! x = ${eq.x}`,
      };
    }
    return null;
  }

  // --- Sachaufgabe: Geschichte, drei Gleichungen, dann lösen
  function sachVorlage(eq) {
    const p = eq.p, t = eq.tier, a = p.a, b = p.b, c = p.c, d = p.d;
    if (t === 1 && p.form === "plus") {
      return {
        story: pick([
          `Im Korb lagen schon ${a} Äpfel. Du legst x Äpfel dazu. Jetzt sind es ${b}.`,
          `Auf der Waagschale liegt ein Säckchen mit x kg. Du legst ${a} kg dazu. Die Waage zeigt ${b} kg.`,
        ]),
        falsch: [[`x − ${a} = ${b}`, "Hier kommt etwas DAZU. Das ist plus."],
          [`${a}x = ${b}`, `${a}x hieße: ${a}-mal so viel. Hier kommt nur etwas dazu.`]],
        h2: `Erst x, dann kommen ${a} dazu, am Ende sind es ${b}.`,
      };
    }
    if (t === 1) {
      return {
        story: pick([
          `Krume hatte x Brezeln. ${a} hat sie verkauft. ${b} sind noch da.`,
          `Im Fass waren x Liter Wasser. ${a} Liter sind ausgelaufen. ${b} Liter sind noch drin.`,
        ]),
        falsch: [[`x + ${a} = ${b}`, "Hier geht etwas WEG. Das ist minus."],
          [`${a} − x = ${b}`, `Weggenommen wird von x, nicht von ${a}.`]],
        h2: `Erst x, dann gehen ${a} weg, am Ende sind es ${b}.`,
      };
    }
    if (t === 2) {
      return {
        story: pick([
          `${a} gleiche Beete brauchen zusammen ${b} Samen. Jedes Beet braucht x Samen.`,
          `${a} gleich schwere Säcke wiegen zusammen ${b} kg. Ein Sack wiegt x kg.`,
          `Ferrum schmiedet ${a} gleiche Ketten aus ${b} Ringen. Eine Kette hat x Ringe.`,
        ]),
        falsch: [[`x + ${a} = ${b}`, "Gleich große Teile heißt MAL, nicht plus."],
          [`x − ${a} = ${b}`, "Gleich große Teile heißt MAL, nicht minus."]],
        h2: `${a} gleiche Teile zu je x ergeben zusammen ${b}.`,
      };
    }
    if (t === 3 && p.form === "plus") {
      return {
        story: pick([
          `Ein leerer Karren wiegt ${b} kg. Beladen mit ${a} gleichen Säcken zu je x kg wiegt er ${c} kg.`,
          `Puteo geht ${a}-mal zur Winde und trägt jedes Mal x Eimer. Dazu kommen ${b} einzelne Eimer. Zusammen sind es ${c}.`,
        ]),
        falsch: [a !== b ? [`${b}x + ${a} = ${c}`, "Schau genau: WAS gibt es x-mal und was nur einzeln?"]
          : [`x + ${b} = ${c}`, `Es sind ${a} gleiche Teile zu je x: ${a}x.`],
        [`${a}x − ${b} = ${c}`, "Das Einzelne kommt DAZU. Das ist plus."]],
        h2: `${a}-mal x, dazu ${b} einzeln, ergibt zusammen ${c}.`,
      };
    }
    if (t === 3) {
      return {
        story: pick([
          `Krume backt ${a} Bleche mit je x Brezeln. Davon verbrennen ${b} Stück. Übrig bleiben ${c}.`,
          `Du hast ${a} Kisten mit je x Kristallen. ${b} Kristalle gibst du Ferrum. Dir bleiben ${c}.`,
        ]),
        falsch: [[`${a}x + ${b} = ${c}`, "Hier geht etwas WEG. Das ist minus."],
          a !== b ? [`${b}x − ${a} = ${c}`, "Schau genau: WAS gibt es x-mal und was geht weg?"]
            : [`x − ${b} = ${c}`, `Es sind ${a} gleiche Teile zu je x: ${a}x.`]],
        h2: `${a}-mal x, davon gehen ${b} weg, übrig sind ${c}.`,
      };
    }
    return {
      story: pick([
        `Zwei Kähne sind gleich schwer. Im ersten liegen ${mz(a, "Kiste", "Kisten")} und ${b} kg Ballast, im zweiten ${mz(c, "Kiste", "Kisten")} und ${d} kg Ballast. Jede Kiste wiegt x kg.`,
        `Die Waage ruht. Links liegen ${a} Säckchen und ${mz(b, "Gewicht", "Gewichte")}, rechts ${c} Säckchen und ${mz(d, "Gewicht", "Gewichte")}. Ein Säckchen wiegt so viel wie x Gewichte.`,
      ]),
      falsch: [[`${a}x + ${d} = ${co(c)} + ${b}`, "Schau genau, was auf WELCHER Seite liegt."],
        [`${a + c}x = ${b + d}`, "Die beiden Seiten bleiben getrennt: links = rechts."]],
      h2: `Links ${a}-mal x und ${b}, rechts ${c}-mal x und ${d}. Beide Seiten sind gleich.`,
    };
  }

  function baueSach(tier) {
    for (let i = 0; i < 400; i++) {
      const eq = tryGenerate(tier, true);
      if (!eq || eq.rhsMax > 72) continue;
      const p = eq.p;
      // Zahlen ab 2, damit die Sätze in der Mehrzahl stimmen (Stufe 4 beugt selbst)
      if (tier < 4 && [p.a, p.b, p.c].some(n => n === 1)) continue;
      const v = sachVorlage(eq);
      // Eine falsche Gleichung darf nicht zufällig dieselbe Lösung haben
      if (v.falsch.some(f => wahr(f[0], eq.x) || f[0] === eq.text)) continue;
      const roh = [[eq.text, ""]].concat(v.falsch);
      for (let k = roh.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [roh[k], roh[j]] = [roh[j], roh[k]];
      }
      return {
        art: "sach", eq,
        zettel: { titel: "Sachaufgabe", zeilen: [v.story], gross: false },
        steps: [
          {
            typ: "wahl", optionen: roh.map(o => o[0]), richtig: roh.findIndex(o => o[0] === eq.text),
            frage: "Welche Gleichung passt zur Geschichte?",
            falsch: n => roh[n][1],
            h1: "Wofür steht x in der Geschichte? Was gibt es mehrmals,\nwas kommt einzeln dazu oder geht weg?",
            h2: v.h2,
            ok: `Genau: ${eq.text} passt zur Geschichte.`,
          },
          loeseSchritt(eq, "Löse die Gleichung: Was ist x?", -1),
        ],
        weg: [`Zur Geschichte passt: ${eq.text}\n${v.h2}`, `So wird gelöst:\n${eq.h3}`],
        fertig: `Die Waage steht im Gleichgewicht! x = ${eq.x}`,
      };
    }
    return null;
  }

  function baueAufgabe(art, tier) {
    if (art === "probe") return baueProbe(tier);
    if (art === "fehler") return baueFehler(tier);
    if (art === "sach") return baueSach(tier);
    return null;
  }

  // Oben: Zettel oder Waage, je nach Schritt
  function zeigeTafel(st) {
    const sp = scaleSprite();
    if (!sp) return;
    const t = st.task, s = t.steps[t.idx];
    if (s.gleichung) sp.setEquation(s.gleichung, st.scaleCaption || "");
    else sp.setNote(t.zettel.titel, t.zettel.zeilen, t.zettel);
    st.scaleCaption = "";
  }

  // Text + Eingabe für den laufenden Schritt.
  function zeigeSchritt(st, pre, hint) {
    const t = st.task, s = t.steps[t.idx];
    const tail = (s.gleichung ? `\\C[6]${s.gleichung}\\C[0]\n` : "") + `\\C[4]${s.frage}\\C[0]`;
    const blocks = pre ? pre.filter(Boolean) : [];
    if (hint) {
      const joined = `${hint}\n${tail}`;
      if (toLines(joined).length <= PAGE_LINES) blocks.push(joined);
      else blocks.push(hint, tail);
    } else {
      blocks.push(tail);
    }
    say(blocks);
    zeigeTafel(st);
    if (s.typ === "zahl") {
      sv(V.SOLUTION, s.antwort);
      $gameMessage.setNumberInput(V.INPUT, 2);
    } else {
      $gameMessage.setChoices(s.optionen.slice(), 0, -2);
      $gameMessage.setChoiceCallback(n => {
        if (n === s.richtig) schrittRichtig(st, true);
        else schrittFalsch(st, n, true);
      });
    }
    $gameTemp._aeqState = st;
  }

  // vonWahl: Aufruf aus einem Auswahl-Callback – dort darf die Fortsetzung erst
  // nach terminateMessage laufen (defer). Nach einer Zahl folgt erst die
  // Bestätigung als eigene Nachricht, dann der nächste Schritt.
  function schrittRichtig(st, vonWahl) {
    const t = st.task, s = t.steps[t.idx];
    t.idx++;
    if (t.idx >= t.steps.length) {
      auftragFertig(st, vonWahl);
      return;
    }
    const weiter = pre => {
      sv(V.INPUT, 0);
      zeigeSchritt(st, pre, null);
    };
    if (vonWahl) {
      defer(() => weiter([s.ok]));
    } else {
      say([s.ok]);
      defer(() => weiter(null));
    }
  }

  function schrittFalsch(st, eingabe, vonWahl) {
    sv(V.ERRORS, gv(V.ERRORS) + 1);
    const t = st.task, s = t.steps[t.idx];
    const rueck = s.falsch ? s.falsch(eingabe, st) : "";
    const zeile = rueck ? `\n${rueck}` : "";
    const go = fn => (vonWahl ? defer(fn) : fn());
    if (st.attempt === 1) {
      st.attempt = 2;
      go(() => zeigeSchritt(st, [`\\C[2]Das stimmt noch nicht.\\C[0]${zeile}`], s.h1));
      return;
    }
    if (st.attempt === 2) {
      st.attempt = 3;
      const e = loseEnergy();
      go(() => zeigeSchritt(st, [`\\C[2]Noch nicht.\\C[0] (Energie: ${e}/${MAX_ENERGY})${zeile}`],
        `\\C[4]Hilfe:\\C[0] ${s.h2}`));
      return;
    }
    // 3. Fehler: Lösung zeigen, neue Aufgabe derselben Art
    const e = loseEnergy();
    sv(V.STREAK, 0);
    const weg = ["\\C[2]Schau dir die Lösung in Ruhe an:\\C[0]"].concat(t.weg);
    if (e <= 0) {
      go(() => {
        say(weg.concat([`Du bist erschöpft. Schlaf dich zu Hause aus,\ndann rechnen wir weiter. (Energie: 0/${MAX_ENERGY})`]));
        $gameTemp._aeqState = null;
      });
      return;
    }
    go(() => {
      const neu = baueAufgabe(st.art, st.tier);
      say(weg);
      if (!neu) {
        $gameTemp._aeqState = null;
        return;
      }
      st.task = neu;
      st.task.idx = 0;
      st.eq = neu.eq;
      st.attempt = 1;
      sv(V.INPUT, 0);
      defer(() => zeigeSchritt(st, null, "Neue Aufgabe, neue Zahlen – du schaffst das:"));
    });
  }

  function auftragFertig(st, vonWahl) {
    const t = st.task;
    registerSuccess(st);
    if (st.attempt === 1) sv(V.ENERGY, Math.min(MAX_ENERGY, gv(V.ENERGY) + 1));
    const r = payReward(st);
    $gameTemp._aeqState = null;
    const ende = () => {
      const sp = scaleSprite();
      if (sp && t.waage) {
        sp.setEquation(t.waage.text, t.waage.hinweis);
        if (t.waage.dir) sp.tilt(t.waage.dir, 0);
        else sp.celebrate();
      } else if (sp) {
        sp.setEquation(`x = ${st.eq.x}`, "Gleichgewicht!");
        sp.celebrate();
      }
      say([`\\C[3]${t.fertig}\\C[0]\n${lohnText(r)}`].concat(r.aufstieg || []));
      defer(() => auftragMenue(true));
    };
    if (vonWahl) defer(ende);
    else ende();
  }

  function starteAuftrag(tier) {
    let art = naechsteArt();
    const st = {
      mode: "vendor", auftrag: true, tier, art,
      attempt: 1, stepDone: false, stepTries: 0, stepShuffled: false,
      scaleCaption: "", successSwitchId: 0,
    };
    sv(V.INPUT, 0);
    $gameTemp._aeqScaleTask = true;
    const sp = scaleSprite();
    if (sp) sp.level();
    const task = baueAufgabe(art, tier);
    if (!task) {
      st.art = "rechnen";
      st.eq = generate(tier);
      showEquation(st, null, KONTEXT[tier]);
      return;
    }
    task.idx = 0;
    st.task = task;
    st.eq = task.eq;
    zeigeSchritt(st, null, KOPF[art]);
  }

  // ---------- Libras Menü ----------
  const LIBRA = { face: ["People1", 7], name: "Libra" };
  const libraSagt = blocks => say(blocks, LIBRA);
  const FORM = { 1: "x + a = b", 2: "ax = b", 3: "ax + b = c", 4: "x auf beiden Seiten" };

  function waageZu() {
    const sp = scaleSprite();
    if (sp) sp.close();
  }

  function auftragMenue(wieder) {
    waageZu();
    if (gv(V.ENERGY) <= 0) {
      libraSagt(["Deine Augen fallen ja fast zu!\nSchlaf dich erst aus – die Waage braucht einen\nklaren Kopf."]);
      return;
    }
    const tiers = offeneStufen();
    const opts = tiers.map(t => {
      const l = auftragLohn(t);
      return `Stufe ${t}: ${FORM[t]}   (${l} Kristall${l === 1 ? "" : "e"})`;
    });
    opts.push("Genug für jetzt");
    const blocks = [wieder
      ? "Noch ein Auftrag? Such dir eine Stufe aus."
      : "Such dir eine Stufe aus.\nWas zu tun ist, steht auf dem Zettel."];
    if (tiers.length < 4) {
      blocks[0] += `\n(Stufe ${tiers.length + 1} gibt es mit dem ${tiers.length === 2 ? "ersten" : "zweiten"} Gewicht.)`;
    }
    if (tiers.some(t => gv(V.TIER_BASE + t) === VOLL_BEZAHLT)) {
      blocks.push("Nach zehn Aufträgen einer Stufe zahle ich\ndafür nur noch die Hälfte.");
    }
    libraSagt(blocks);
    $gameMessage.setChoices(opts, 0, opts.length - 1);
    $gameMessage.setChoiceCallback(n => {
      if (n < tiers.length) defer(() => starteAuftrag(tiers[n]));
      else defer(() => libraMenue(false));
    });
  }

  function libraMenue(erstes) {
    waageZu();
    const K = window.AeqKampf;
    const opts = [], acts = [];
    opts.push("Einen Auftrag lösen");
    acts.push(() => auftragMenue(false));
    if (K) {
      opts.push("Eine Waagekunst lernen");
      acts.push(() => K.kuensteMenue(() => libraMenue(false)));
      const offen = K.offenerTipp();
      if (offen) {
        opts.push(`Was hilft gegen ${offen}?`);
        acts.push(() => {
          libraSagt(K.tippBloecke());
          defer(() => libraMenue(false));
        });
      }
    }
    opts.push("Wie ging das mit der Waage?");
    acts.push(() => {
      libraSagt([
        "Eine Gleichung ist eine Waage im Gleichgewicht.\nLinks und rechts vom = liegt gleich viel.",
        "Was du auf der einen Seite tust, musst du auch\nauf der anderen tun – sonst kippt sie!\nSo steht x am Ende allein da –\nSchritt für Schritt.",
      ]);
      defer(() => libraMenue(false));
    });
    opts.push("Das war's für jetzt");
    acts.push(() => libraSagt(["Komm wieder, wenn dein Kopf frisch ist!"]));
    libraSagt([erstes ? "Na, \\N[1]? Was darf es sein?" : "Sonst noch etwas?"]);
    $gameMessage.setChoices(opts, 0, opts.length - 1);
    $gameMessage.setChoiceCallback(n => defer(acts[n]));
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
      if (st.task) {
        // Auftragsarten mit Schritten (Probe, Fehlersuche, Sachaufgabe)
        const s = st.task.steps[st.task.idx];
        if (!s || s.typ !== "zahl") return;
        if (input === Number(s.antwort)) schrittRichtig(st, false);
        else schrittFalsch(st, input, false);
        return;
      }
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

  PluginManager.registerCommand(PLUGIN, "libra", function () {
    libraMenue(true);
    this.setWaitMode("message");
  });

  // Schnittstelle für AequoriaKampf (Künste, Schmiede, Tipp) und für Tests
  window.AeqMath = {
    say, defer, lohn: auftragLohn, erfahrung: auftragErfahrung, EP, offeneStufen, naechsteArt, baueAufgabe, starteAuftrag,
    libraMenue, auftragMenue, VOLL_BEZAHLT, PAY,
    kristalle: () => $gameParty.numItems($dataItems[CRYSTAL_ITEM]),
    zahle: n => $gameParty.loseItem($dataItems[CRYSTAL_ITEM], n),
  };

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

  // Prüft Probe, Fehlersuche und Sachaufgabe auf allen vier Stufen: Antworten
  // stimmen, falsche Zeile ist wirklich die erste falsche, falsche Gleichungen
  // haben eine andere Lösung, Auswahl ohne Doppelte.
  window.AeqTestAuftraege = function (n = 200) {
    const fail = [];
    const zahl = { probe: 0, fehler: 0, sach: 0 };
    for (const art of ["probe", "fehler", "sach"]) {
      for (const tier of [1, 2, 3, 4]) {
        for (let i = 0; i < n; i++) {
          const t = baueAufgabe(art, tier);
          const wo = `${art} T${tier}`;
          if (!t) { fail.push(`${wo}: keine Aufgabe`); continue; }
          zahl[art]++;
          const eq = t.eq;
          if (!wahr(eq.text, eq.x)) fail.push(`${wo}: ${eq.text} x=${eq.x}`);
          for (const s of t.steps) {
            if (s.typ === "wahl") {
              if (new Set(s.optionen).size !== s.optionen.length) fail.push(`${wo}: doppelte Auswahl ${s.optionen}`);
              if (!(s.richtig >= 0 && s.richtig < s.optionen.length)) fail.push(`${wo}: richtig=${s.richtig}`);
            } else if (!(Number.isInteger(s.antwort) && s.antwort >= 0 && s.antwort <= 99)) {
              fail.push(`${wo}: Antwort ${s.antwort}`);
            }
          }
          if (art === "probe") {
            const v = Number(/x = (\d+)/.exec(t.zettel.zeilen[0])[1]);
            const [ls, rs] = seiten(eq.text);
            if (evalSide(ls, v) !== t.steps[0].antwort) fail.push(`${wo}: links ${eq.text} v=${v}`);
            const gleich = evalSide(ls, v) === evalSide(rs, v);
            if ((t.steps[1].richtig === 0) !== gleich || gleich !== (v === eq.x)) fail.push(`${wo}: Urteil ${eq.text} v=${v}`);
          }
          if (art === "fehler") {
            const f = t.fehler, alle = [eq.text].concat(f.zeilen);
            alle.forEach((z, k) => {
              const nr = k + 1;
              if (nr < f.fehler && !wahr(z, eq.x)) fail.push(`${wo}: Zeile ${nr} sollte stimmen: ${alle.join(" | ")}`);
              if (nr === f.fehler && wahr(z, eq.x)) fail.push(`${wo}: Zeile ${nr} sollte falsch sein: ${alle.join(" | ")}`);
              if (nr >= f.fehler && !wahr(z, f.falschX)) fail.push(`${wo}: Zeile ${nr} folgt nicht: ${alle.join(" | ")}`);
            });
            if (t.steps[0].richtig !== f.fehler - 2 || f.falschX === eq.x) fail.push(`${wo}: Index ${alle.join(" | ")}`);
            if (alle[alle.length - 1] !== `x = ${f.falschX}`) fail.push(`${wo}: Ende ${alle.join(" | ")}`);
          }
          if (art === "sach") {
            const s = t.steps[0];
            if (s.optionen[s.richtig] !== eq.text) fail.push(`${wo}: richtige Gleichung`);
            s.optionen.forEach((o, k) => {
              if (k !== s.richtig && wahr(o, eq.x)) fail.push(`${wo}: ${o} hat dieselbe Lösung wie ${eq.text}`);
            });
            if (!/\bx\b/.test(t.zettel.zeilen[0])) fail.push(`${wo}: Geschichte ohne x`);
          }
        }
      }
    }
    console.log("AeqTestAuftraege:", zahl, fail.length ? fail.slice(0, 8) : "alles korrekt");
    return { zahl, fehler: fail.length, fail: fail.slice(0, 20) };
  };
})();
