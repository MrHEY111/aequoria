/*:
 * @target MZ
 * @plugindesc v1.0 Aequoria – Gleichungs-Lernsystem (Kl. 7): Waage-Aufgaben mit gestuften Hilfen (Zech), Schrittwahl, Kristall-Lohn, Energie.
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
          h1: "Denk an die Waage: Was liegt bei x noch mit auf der Schale? Nimm es auf BEIDEN Seiten weg.",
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
          h1: "Hier wurde etwas von x WEGgenommen. Wie machst du das rückgängig – auf beiden Seiten?",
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
        h1: `x liegt ${a}-mal auf der Schale. Welche Rechnung macht das rückgängig?`,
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
        h1: "Zwei Schritte: Erst die einzelne Zahl von der x-Seite schaffen, DANN teilen. Immer auf beiden Seiten.",
        h2: `Rechne zuerst auf beiden Seiten ${fix}. Dann steht da ${a}x = ${a * x}. Jetzt :${a}.`,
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
        h1: "Auf BEIDEN Seiten liegen x-Gewichte. Bring erst alle x auf EINE Seite der Waage.",
        h2: `Rechne auf beiden Seiten − ${co(c)}. Dann steht da ${co(diff)} = ${d}.`,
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
        h1: "x steht auf beiden Seiten. Erster Schritt: alle x auf EINE Seite bringen – auf beiden Seiten dasselbe tun!",
        h2: `Rechne − ${co(c)} auf beiden Seiten: ${co(diff)} + ${b} = ${d}. Dann − ${b}${diff === 1 ? "" : `, dann :${diff}`}.`,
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
        h1: `x versteckt sich in der Klammer. Die ganze Klammer ist ${a}-mal da. Wie holst du sie heraus?`,
        h2: `Teile beide Seiten durch ${a}: x + ${b} = ${c / a}. Dann − ${b}.`,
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

  // ---------- Ablauf-Steuerung ----------
  function showEquation(st, prefixLines) {
    const lines = [];
    if (prefixLines) for (const l of prefixLines) lines.push(l);
    lines.push(`\\C[6]${st.eq.text}\\C[0]`);
    $gameMessage.add(lines.join("\n"));
    if (st.eq.step && !st.stepDone) {
      askStep(st);
    } else {
      askNumber(st);
    }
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

  function askStep(st) {
    if (!st.stepShuffled) {
      st.stepShuffled = true;
      st.eq.step = shuffledStep(st.eq.step);
    }
    const s = st.eq.step;
    $gameMessage.add(`\\C[4]${s.frage}\\C[0]`);
    $gameMessage.setChoices(s.optionen.slice(), 0, -2);
    $gameMessage.setChoiceCallback(n => {
      if (n === s.richtig) {
        st.stepDone = true;
        defer(() => {
          $gameMessage.add(`Genau! Auf beiden Seiten ${s.optionen[s.richtig]} – die Waage bleibt im Gleichgewicht:\n\\C[6]${s.zwischen}\\C[0]`);
          askNumber(st);
        });
      } else {
        st.stepTries = (st.stepTries || 0) + 1;
        if (st.stepTries >= 2) {
          st.stepDone = true;
          defer(() => {
            $gameMessage.add(`Der richtige Schritt ist: auf beiden Seiten ${s.optionen[s.richtig]}.\nDann steht da: \\C[6]${s.zwischen}\\C[0]`);
            askNumber(st);
          });
        } else {
          defer(() => {
            // Didaktik: alle Optionen sind erlaubte beidseitige Umformungen –
            // die falschen sind nur unzweckmaessig, sie "kippen" nichts.
            $gameMessage.add(`Das ist erlaubt (beide Seiten!), aber es bringt dich nicht näher an x.\n${st.eq.h1}`);
            askStep(st);
          });
        }
      }
    });
    $gameTemp._aeqState = st;
  }

  function askNumber(st) {
    $gameMessage.add("Was ist x?");
    sv(V.SOLUTION, st.eq.x);
    $gameMessage.setNumberInput(V.INPUT, 2);
    $gameTemp._aeqState = st;
  }

  function handleWrong(st) {
    sv(V.ERRORS, gv(V.ERRORS) + 1);
    if (st.attempt === 1) {
      st.attempt = 2;
      $gameMessage.add(`\\C[2]Die Waage kippt – das war nicht x.\\C[0]\n${st.eq.h1}`);
      showEquation(st);
      return;
    }
    if (st.attempt === 2) {
      st.attempt = 3;
      const e = loseEnergy();
      $gameMessage.add(`\\C[2]Noch nicht im Gleichgewicht.\\C[0] (Energie: ${e}/${MAX_ENERGY})\n\\C[4]Hilfe:\\C[0] ${st.eq.h2}`);
      showEquation(st);
      return;
    }
    // 3. Fehlversuch: Lösungsweg zeigen, neue Zahlen
    const e = loseEnergy();
    sv(V.STREAK, 0);
    $gameMessage.add(`\\C[2]Schau dir den Weg in Ruhe an:\\C[0]\n${st.eq.h3}`);
    if (st.mode === "vendor" && e <= 0) {
      $gameMessage.add(`Du bist erschöpft. Schlaf dich zu Hause aus,\ndann rechnen wir weiter. (Energie: 0/${MAX_ENERGY})`);
      $gameTemp._aeqState = null;
      return;
    }
    $gameMessage.add("Neue Aufgabe, neue Zahlen – du schaffst das:");
    st.eq = generate(st.tier);
    st.attempt = 1;
    st.stepDone = false;
    st.stepTries = 0;
    st.stepShuffled = false;
    // Schrittwahl-Choices dürfen nicht direkt aus processOk starten -> defer
    if (st.eq.step) {
      defer(() => showEquation(st));
    } else {
      showEquation(st);
    }
  }

  function handleRight(st) {
    registerSuccess(st);
    // Positive Verstaerkung: fehlerfreie Loesung gibt 1 Energie zurueck
    if (st.attempt === 1) {
      sv(V.ENERGY, Math.min(MAX_ENERGY, gv(V.ENERGY) + 1));
    }
    if (st.mode === "vendor") {
      const r = payReward(st.eq.tier);
      let txt = `\\C[3]Die Waage steht im Gleichgewicht!\\C[0] x = ${st.eq.x}\n`;
      txt += `Libra zahlt dir \\C[14]${r.pay} Kristall${r.pay === 1 ? "" : "e"}\\C[0].`;
      if (r.bonus > 0) txt += `\n\\C[14]Serien-Bonus: +${r.bonus}!\\C[0] (${gv(V.STREAK)} richtige in Folge)`;
      $gameMessage.add(txt);
    } else {
      if (st.successSwitchId > 0) $gameSwitches.setValue(st.successSwitchId, true);
      // Neutrale Zeile: mathGate wird auch in Pruefungen/Boss-Duell genutzt,
      // wo kein "Weg" frei wird.
      $gameMessage.add(`\\C[3]Die Waage ruht.\\C[0] x = ${st.eq.x}`);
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
      else handleWrong(st);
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
      successSwitchId: Number(args.successSwitchId || 0),
    };
    const prefix = [];
    const kontext = String(args.kontext || "").trim();
    if (kontext) prefix.push(kontext);
    if (mode === "vendor" && gv(V.ENERGY) <= 0) {
      $gameMessage.add("Libra: \"Deine Augen fallen ja fast zu!\nSchlaf dich erst aus – die Waage braucht einen klaren Kopf.\"");
      interpreter.setWaitMode("message");
      return;
    }
    showEquation(st, prefix.length ? prefix : null);
    interpreter.setWaitMode("message");
  }

  PluginManager.registerCommand(PLUGIN, "mathTask", function (args) {
    startTask("vendor", args, this);
  });
  PluginManager.registerCommand(PLUGIN, "mathGate", function (args) {
    startTask("gate", args, this);
  });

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
