//=============================================================================
// AequoriaKampf.js
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v1.1 Aequoria – Schmiede mit zwei Linien, Waagekünste, Ansagen vor schweren Schlägen, späte Wut, Tipp nach einer Niederlage.
 * @author F. Heyne, mit KI-Unterstützung
 * @base AequoriaMath
 * @orderAfter AequoriaMath
 *
 * @param preise
 * @text Preise je Ausbaustufe
 * @desc Kristalle für Stufe 1, 2 und 3 von Waffe und Rüstung, durch Komma getrennt.
 * @default 14,22,32
 *
 * @param zubehoerPreis
 * @text Preis für Zubehör
 * @type number
 * @default 14
 *
 * @command schmiede
 * @text Ferrums Schmiede
 * @desc Öffnet Ferrums Menü: Waffe und Rüstung ausbauen (zwei Linien je Stufe), Zubehör kaufen.
 *
 * @command niederlage
 * @text Niederlage merken und Tipp geben
 * @desc Zählt die Niederlage gegen diesen Gegner und lässt Libra einen passenden Tipp geben.
 * @arg gegner
 * @text Gegner-Nummer
 * @type enemy
 * @default 1
 *
 * @help
 * Braucht AequoriaMath (Textausgabe, Kristalle, Lohn je Auftrag).
 *
 * Alle Werte stehen in der Datenbank, das Plugin liest sie über Notizen:
 *
 *   Waffe/Rüstung   <linie:klinge> <stufe:1>   (klinge, stab, panzer, mantel)
 *   Zubehör         <zubehoer:1>
 *   Waagekunst      <kunst:1> <preis:8> <kapitel:1>
 *   Gegner-Skill    <ansage:%1 holt weit aus!>   wird vor der Runde angesagt
 *   Gegner          <wut:11>    ab dieser Runde Zorn, fünf Runden später Raserei
 *   Zustand         <wut:1> Zorn, <wut:2> Raserei, <ausholen:1> Zeichen am Gegner
 *
 * Kapitel: 1 zu Beginn, 2 mit dem ersten Gewicht (Schalter 5), 3 mit dem
 * zweiten (Schalter 8). Stufe 2 und 3 der Ausrüstung, das Zubehör und ein
 * Teil der Künste hängen daran.
 *
 * Ferrum: Jede Stufe kostet ihren Preis, das alte Stück geht in Zahlung.
 * Beim Ausbau darf man die Linie wechseln.
 *
 * Tipp nach einer Niederlage: Libra nennt eine Kunst, die gegen genau diesen
 * Gegner hilft. Ab der dritten Niederlage gegen denselben Gegner sagt sie
 * dazu, wie viele Aufträge dafür noch fehlen. Geschenkt wird nichts. Der
 * Zähler je Gegner liegt im Spielstand.
 *
 * Ansagen: Hat ein Gegner für die kommende Runde einen Skill mit <ansage:…>
 * gewählt, erscheint der Text, bevor die Spielerin ihren Befehl wählt.
 * Runden zählen wie in der Engine: Game_Battler.turnCount() ist
 * $gameTroop.turnCount() + 1.
 */
(() => {
  "use strict";
  const PLUGIN = "AequoriaKampf";
  const P = PluginManager.parameters(PLUGIN);
  const PREIS = [0].concat(String(P.preise || "14,22,32").split(",").map(Number));
  const ZUBEHOER_PREIS = Number(P.zubehoerPreis || 14);
  const S_GEWICHT1 = 5, S_GEWICHT2 = 8;
  const SLOT_WAFFE = 0, SLOT_KOERPER = 3, SLOT_ZUBEHOER = 4;
  const M = () => window.AeqMath;

  const FERRUM = { face: ["People2", 4], name: "Ferrum" };
  const LIBRA = { face: ["People1", 7], name: "Libra" };
  const ferrum = blocks => M().say(blocks, FERRUM);
  const libra = blocks => M().say(blocks, LIBRA);
  const still = blocks => M().say(blocks);
  const kim = () => $gameActors.actor(1);
  const kapitel = () => 1 + ($gameSwitches.value(S_GEWICHT1) ? 1 : 0) + ($gameSwitches.value(S_GEWICHT2) ? 1 : 0);
  const stufeVon = it => (it && it.meta && it.meta.stufe ? Number(it.meta.stufe) : 0);
  const kr = n => `${n} Kristall${n === 1 ? "" : "e"}`;

  function waehle(opts, acts) {
    $gameMessage.setChoices(opts, 0, opts.length - 1);
    $gameMessage.setChoiceCallback(n => M().defer(acts[n]));
  }

  // ---------- Ausrüstung ----------
  const liste = slot => (slot === SLOT_WAFFE ? $dataWeapons : $dataArmors.filter(a => a && a.etypeId === 4));

  // bestes Stück dieses Platzes, angelegt oder im Beutel
  function bestes(slot) {
    let b = kim().equips()[slot] || null;
    for (const it of liste(slot)) {
      if (it && $gameParty.hasItem(it, true) && stufeVon(it) > stufeVon(b)) b = it;
    }
    return b;
  }

  const PARAM = ["HP", "MP", "Angriff", "Abwehr", "Magie", "Magieabwehr"];
  function werte(it) {
    const t = [];
    for (const i of [2, 3, 4, 5, 1, 0]) if (it.params[i]) t.push(`${PARAM[i]} ${it.params[i]}`);
    return t.join(", ");
  }

  function lege(slot, neu) {
    const a = kim();
    $gameParty.gainItem(neu, 1);
    a.changeEquip(slot, neu);
    if (slot !== SLOT_ZUBEHOER) {
      // das alte Stück geht in Zahlung
      for (const it of liste(slot)) {
        if (it && it !== neu) $gameParty.loseItem(it, $gameParty.numItems(it), false);
      }
    }
  }

  function fertig(name) {
    AudioManager.playSe({ name: "Sword2", volume: 90, pitch: 100, pan: 0 });
    $gameScreen.startFlash([255, 255, 255, 170], 30);
    still([`Ferrum hämmert, feilt, poliert – fertig!\n\\C[14]${name}\\C[0] angelegt!`]);
  }

  function zuWenig(preis) {
    const f = preis - M().kristalle();
    still([`Du brauchst ${kr(preis)} – dir ${f === 1 ? "fehlt" : "fehlen"} noch ${f}.\nLöse Aufträge bei Libra oder brich Malus' Siegel!`]);
  }

  function ausbau(slot) {
    const alt = bestes(slot);
    const st = stufeVon(alt);
    if (st >= 3) {
      ferrum([`Dein Stück ist mein Meisterwerk. Besser wird es nicht, \\N[1]!`]);
      M().defer(() => schmiedeMenue(false));
      return;
    }
    const neu = st + 1;
    if (neu > kapitel()) {
      ferrum([`Für Stufe ${neu} fehlt mir das Feuer. Komm wieder, wenn du das ${neu === 2 ? "erste" : "zweite"} Gewicht trägst!`]);
      M().defer(() => schmiedeMenue(false));
      return;
    }
    const preis = PREIS[neu];
    const wahl = liste(slot).filter(it => it && it.meta.linie && stufeVon(it) === neu);
    const opts = wahl.map(it => `${it.name}: ${werte(it)}`);
    const acts = wahl.map(it => () => {
      if (M().kristalle() < preis) {
        zuWenig(preis);
      } else {
        M().zahle(preis);
        lege(slot, it);
        fertig(it.name);
      }
      M().defer(() => schmiedeMenue(false));
    });
    opts.push("Lieber nicht");
    acts.push(() => {
      ferrum(["Sag Bescheid."]);
      M().defer(() => schmiedeMenue(false));
    });
    ferrum([
      `Du trägst: ${alt ? `${alt.name}.\n${werte(alt)}` : "nichts"}.\n` +
      `Stufe ${neu} kostet ${kr(preis)}. Dein altes Stück nehme ich in Zahlung.`,
    ]);
    waehle(opts, acts);
  }

  function zubehoerMenue() {
    const a = kim();
    const wahl = $dataArmors.filter(it => it && it.meta.zubehoer);
    const an = a.equips()[SLOT_ZUBEHOER];
    const opts = [], acts = [];
    for (const it of wahl) {
      if (it === an) {
        opts.push(`${it.name} (angelegt)`);
        acts.push(() => {
          ferrum([`${it.name}: ${it.description.replace(/\n/g, " ")}\nTrägst du schon.`]);
          M().defer(zubehoerMenue);
        });
      } else if ($gameParty.hasItem(it, false)) {
        opts.push(`${it.name} (anlegen)`);
        acts.push(() => {
          a.changeEquip(SLOT_ZUBEHOER, it);
          AudioManager.playSe({ name: "Equip1", volume: 90, pitch: 100, pan: 0 });
          still([`\\C[14]${it.name}\\C[0] angelegt!`]);
          M().defer(zubehoerMenue);
        });
      } else {
        opts.push(`${it.name} (${kr(ZUBEHOER_PREIS)})`);
        acts.push(() => {
          ferrum([`\\C[6]${it.name}\\C[0]: ${it.description.replace(/\n/g, " ")}\nDas kostet ${kr(ZUBEHOER_PREIS)}. Du hast ${M().kristalle()}.`]);
          waehle(["Kaufen!", "Lieber nicht"], [
            () => {
              if (M().kristalle() < ZUBEHOER_PREIS) {
                zuWenig(ZUBEHOER_PREIS);
              } else {
                M().zahle(ZUBEHOER_PREIS);
                lege(SLOT_ZUBEHOER, it);
                fertig(it.name);
              }
              M().defer(zubehoerMenue);
            },
            zubehoerMenue,
          ]);
        });
      }
    }
    opts.push("Zurück");
    acts.push(() => schmiedeMenue(false));
    ferrum(["Kleine Helfer für den Kampf. Tragen kannst du immer nur einen – wechseln geht bei mir oder im Menü."]);
    waehle(opts, acts);
  }

  function schmiedeMenue(erstes) {
    const opts = ["Waffe ausbauen", "Rüstung ausbauen"];
    const acts = [() => ausbau(SLOT_WAFFE), () => ausbau(SLOT_KOERPER)];
    if (kapitel() >= 2) {
      opts.push("Zubehör");
      acts.push(zubehoerMenue);
    }
    opts.push("Was ist der Unterschied?");
    acts.push(() => {
      ferrum([
        "Die \\C[6]Klinge\\C[0] schlägt am härtesten zu. Der \\C[6]Stab\\C[0] schlägt schwächer, stärkt aber deine Magie und gibt dir mehr MP für Waagekünste.",
        "Der \\C[6]Panzer\\C[0] hält Hiebe am besten ab. Der \\C[6]Mantel\\C[0] schützt besser vor Zaubern und gibt dir ebenfalls MP.",
        "Bei jedem Ausbau darfst du die Linie wechseln. Dein altes Stück nehme ich in Zahlung.",
      ]);
      M().defer(() => schmiedeMenue(false));
    });
    opts.push("Nur schauen");
    acts.push(() => ferrum(["Gutes Werkzeug ist halbe Arbeit –\ngutes Rechnen die andere Hälfte!"]));
    ferrum([erstes
      ? "Ausrüstung gegen Kristalle – so läuft das bei mir. Womit kann ich dienen?"
      : "Sonst noch etwas?"]);
    waehle(opts, acts);
  }

  // ---------- Waagekünste (Libra) ----------
  const kuenste = () => $dataSkills.filter(s => s && s.meta.kunst);
  const kannLernen = s => Number(s.meta.kapitel) <= kapitel() && !kim().isLearnedSkill(s.id);

  function kuensteMenue(zurueck) {
    const alle = kuenste();
    const offen = alle.filter(kannLernen);
    const spaeter = alle.some(s => Number(s.meta.kapitel) > kapitel());
    const wann = `das ${kapitel() === 1 ? "erste" : "zweite"} Gewicht`;
    if (!offen.length) {
      libra([spaeter
        ? `Im Moment kann ich dir nichts Neues zeigen. Weitere Künste gibt es, sobald du ${wann} trägst.`
        : "Du kennst alle Künste, die ich lehren kann. Jetzt kommt es auf dich an!"]);
      M().defer(zurueck);
      return;
    }
    const opts = offen.map(s => `${s.name} (${kr(Number(s.meta.preis))})`);
    const acts = offen.map(s => () => kunstZeigen(s, zurueck));
    opts.push("Zurück");
    acts.push(zurueck);
    libra(["Waagekünste setzt du im Kampf ein, sie kosten MP. Welche soll ich dir zeigen?" +
      (spaeter ? `\n(Weitere gibt es mit dem ${kapitel() === 1 ? "ersten" : "zweiten"} Gewicht.)` : "")]);
    waehle(opts, acts);
  }

  function kunstZeigen(s, zurueck) {
    const preis = Number(s.meta.preis);
    libra([`\\C[6]${s.name}\\C[0] (${s.mpCost} MP): ${s.description.replace(/\n/g, " ")}\nDas kostet ${kr(preis)}. Du hast ${M().kristalle()}.`]);
    waehle(["Lernen!", "Lieber nicht"], [
      () => {
        if (M().kristalle() < preis) {
          const f = preis - M().kristalle();
          libra([`Dafür ${f === 1 ? "fehlt" : "fehlen"} dir noch ${kr(f)}. Ein paar Aufträge, und du hast sie beisammen!`]);
        } else {
          M().zahle(preis);
          kim().learnSkill(s.id);
          AudioManager.playSe({ name: "Skill2", volume: 90, pitch: 100, pan: 0 });
          still([`\\C[14]${s.name}\\C[0] gelernt!\nIm Kampf findest du die Kunst unter „${$dataSystem.skillTypes[s.stypeId]}“.`]);
        }
        M().defer(() => kuensteMenue(zurueck));
      },
      () => kuensteMenue(zurueck),
    ]);
  }

  // ---------- Tipp nach einer Niederlage ----------
  // Je Gegner die Künste, die gegen genau ihn helfen, in der Reihenfolge des Nutzens.
  // stufe = Stufe, mit der die Rechnung (scripts/balance) an diesem Gegner rechnet; wer
  // Nebenkämpfe und Aufträge auslässt und darunter liegt, bekommt zuerst diesen Hinweis.
  // neben = Nebenkämpfe bis zu diesem Gegner: [Karte, Ereignis, Gegner].
  const WOLF1 = [5, 5, 1], WOLF2 = [5, 6, 1];
  const KRIECHER1 = [6, 5, 3], KRIECHER2 = [6, 6, 3], SCHEMEN = [7, 5, 5];
  const TIPPS = {
    2: {
      akk: "die Knurrwurzel", stufe: 2, neben: [WOLF1, WOLF2],
      kuenste: [
        [245, "Die Knurrwurzel schlägt hart. Mit „Verstimmen“ trifft sie fünf Runden lang schwächer."],
        [244, "Die Knurrwurzel hält viel aus. Der „Doppelhieb“ trifft sie zweimal in einer Runde."],
        [243, "Der „Waagschlag“ geht durch jede Rinde, egal wie dick sie ist."],
      ],
    },
    4: {
      akk: "den Steinwächter", stufe: 3, neben: [WOLF1, WOLF2, KRIECHER1, KRIECHER2],
      kuenste: [
        [243, "Am Stein prallen Hiebe fast ab. Der „Waagschlag“ kümmert sich nicht um die Abwehr."],
        [245, "Mit „Verstimmen“ verlieren die Schläge des Wächters fünf Runden lang ein Viertel ihrer Wucht."],
        [246, "Wenn der Wächter ausholt, stell dein „Gegengewicht“ dagegen: Der Schlag geht ins Leere und du triffst."],
      ],
    },
    7: {
      akk: "den Großen Schemen", stufe: 4, neben: [WOLF1, WOLF2, KRIECHER1, KRIECHER2, SCHEMEN],
      kuenste: [
        [245, "Der Große Schemen zaubert stark. „Verstimmen“ schwächt auch seine Zauber."],
        [248, "Mit dem „Ruhepol“ hältst du Hiebe und Zauber des Schemens viel besser aus."],
        [244, "Der Schemen ist nicht hart gepanzert. Der „Doppelhieb“ trifft ihn zweimal."],
        [247, "Der Kampf dauert lang. „Schwung holen“ macht sieben Runden lang jeden Treffer stärker."],
      ],
    },
    6: {
      akk: "Malus", stufe: 4, neben: [WOLF1, WOLF2, KRIECHER1, KRIECHER2, SCHEMEN],
      kuenste: [
        [246, "Wenn Malus zum Hieb ausholt, stell dein „Gegengewicht“ dagegen. Gegen den Fluch hilft Schutz."],
        [245, "„Verstimmen“ schwächt Malus' Hiebe und Flüche. Erneuere es, sobald es nachlässt."],
        [243, "Der „Waagschlag“ geht an Malus' Abwehr vorbei."],
        [248, "Mit dem „Ruhepol“ hältst du Hiebe und Flüche viel besser aus."],
      ],
    },
  };
  const ZAHL = ["null", "einen", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"];

  function niederlagen(id) {
    const n = $gameSystem._aeqNiederlagen;
    return (n && n[id]) || 0;
  }

  // „Löse noch zwei Aufträge der Stufe 2 …“: gerechnet mit der bestbezahlten offenen Stufe
  function wegZu(preis, ziel) {
    const hat = M().kristalle();
    if (hat >= preis) return `Kristalle hast du schon genug. ${ziel}`;
    let stufe = 1, lohn = 0;
    for (const t of M().offeneStufen()) {
      if (M().lohn(t) > lohn) {
        lohn = M().lohn(t);
        stufe = t;
      }
    }
    const n = Math.ceil((preis - hat) / lohn);
    const wort = n < ZAHL.length ? ZAHL[n] : String(n);
    return `Dir ${preis - hat === 1 ? "fehlt" : "fehlen"} ${kr(preis - hat)}. Löse noch ${wort} ${n === 1 ? "Auftrag" : "Aufträge"} der Stufe ${stufe} bei mir. ${ziel}`;
  }

  function ausbauTipp(genau) {
    for (const slot of [SLOT_WAFFE, SLOT_KOERPER]) {
      const st = stufeVon(bestes(slot));
      if (st < 3 && st + 1 <= kapitel()) {
        const was = slot === SLOT_WAFFE ? "deine Waffe" : "deine Rüstung";
        const b = [`Lass bei Ferrum ${was} ausbauen. Stufe ${st + 1} kostet ${kr(PREIS[st + 1])}.`];
        if (genau) b.push(wegZu(PREIS[st + 1], "Dann geh zu Ferrum in die Schmiede."));
        return b;
      }
    }
    return null;
  }

  const anzahl = n => (n < ZAHL.length ? ZAHL[n] : String(n));

  // „Löse noch drei Aufträge bei mir oder gewinne einen Nebenkampf …“: was bis zur Stufe des Gegners fehlt
  function erfahrungsTipp(t) {
    const fehlt = kim().expForLevel(t.stufe) - kim().currentExp();
    const ep = Math.max(1, ...M().offeneStufen().map(s => M().erfahrung(s)));
    const auftraege = Math.ceil(fehlt / ep);
    let summe = 0, kaempfe = 0;
    for (const [karte, ereignis, gegner] of t.neben.slice().reverse()) {
      if (summe >= fehlt) break;
      if ($gameSelfSwitches.value([karte, ereignis, "A"])) continue;       // schon besiegt
      summe += $dataEnemies[gegner].exp;
      kaempfe++;
    }
    const a = `${anzahl(auftraege)} ${auftraege === 1 ? "Auftrag" : "Aufträge"} bei mir`;
    const k = summe >= fehlt ? ` oder gewinne ${anzahl(kaempfe)} ${kaempfe === 1 ? "Nebenkampf" : "Nebenkämpfe"}` : "";
    return `Dir fehlt noch Erfahrung: Du bist erst auf Stufe ${kim().level}. Löse noch ${a}${k}, dann bist du auf Stufe ${t.stufe}.`;
  }

  function tippBloecke(id) {
    id = id || $gameSystem._aeqTipp || 0;
    const genau = niederlagen(id) >= 3;
    const t = TIPPS[id];
    if (id === 2 && !hatSchmiedewaffe()) {
      const b = ["Gegen die Steinrinde hilft nur eine Waffe aus Ferrums Schmiede – Klinge oder Stab."];
      if (genau) b.push(wegZu(PREIS[1], "Dann geh zu Ferrum in die Schmiede."));
      return b;
    }
    if (t && kim().level < t.stufe) {
      return [erfahrungsTipp(t)];
    }
    if (t) {
      for (const [sid, text] of t.kuenste) {
        const s = $dataSkills[sid];
        if (!s || !kannLernen(s)) continue;
        const preis = Number(s.meta.preis);
        const b = [`${text} Die Kunst lernst du bei mir (${kr(preis)}).`];
        if (genau) b.push(wegZu(preis, `Dann lerne „${s.name}“.`));
        return b;
      }
    }
    const b = ausbauTipp(genau);
    if (b) return b;
    return ["Du hast, was du brauchst. Achte auf die Ansagen: Holt der Gegner aus, dann wähle Schutz. Und heile, bevor deine HP unter die Hälfte fallen."];
  }

  function hatSchmiedewaffe() {
    const w = bestes(SLOT_WAFFE);
    return !!(w && w.meta.linie);
  }

  // ---------- Kampf: späte Wut und Ansagen ----------
  const zustand = (key, wert) => $dataStates.find(s => s && s.meta[key] === wert);

  function wutPruefen(pages) {
    const zorn = zustand("wut", "1"), rasen = zustand("wut", "2");
    if (!zorn || !rasen) return;
    const runde = $gameTroop.turnCount() + 1;
    for (const e of $gameTroop.aliveMembers()) {
      const ab = Number(e.enemy().meta.wut || 0);
      if (!ab) continue;
      if (runde >= ab + 5 && !e.isStateAffected(rasen.id)) {
        e.removeState(zorn.id);
        e.addState(rasen.id);
        e.clearResult();
        pages.push(`\\C[2]${e.name()} rast vor Wut!\\C[0]\nJeder Schlag trifft jetzt um die Hälfte härter.`);
      } else if (runde >= ab && runde < ab + 5 && !e.isStateAffected(zorn.id)) {
        e.addState(zorn.id);
        e.clearResult();
        pages.push(`\\C[2]${e.name()} gerät in Zorn!\\C[0]\nAb jetzt trifft jeder Schlag ein Viertel härter.`);
      }
    }
  }

  function ansagen(pages) {
    const holtAus = zustand("ausholen", "1");
    for (const e of $gameTroop.aliveMembers()) {
      const act = e.currentAction();
      const it = act && act.item();
      if (!it || !it.meta.ansage) continue;
      if (holtAus) {
        e.addState(holtAus.id);
        e.clearResult();
      }
      const rat = it.hitType === 2
        ? "Schutz halbiert den Zauber."
        : "Schutz halbiert den Schlag, Gegengewicht wehrt ihn ab.";
      pages.push(`\\C[6]${String(it.meta.ansage).replace("%1", e.name())}\\C[0]\n${rat}`);
    }
  }

  const _startInput = BattleManager.startInput;
  BattleManager.startInput = function () {
    const pages = [];
    wutPruefen(pages);
    _startInput.call(this);
    ansagen(pages);
    if (pages.length) {
      $gameMessage.setPositionType(0);
      M().say(pages);
    }
  };

  const _processVictory = BattleManager.processVictory;
  BattleManager.processVictory = function () {
    const t = $gameSystem._aeqTipp;
    if (t && $gameTroop.members().some(e => e.enemyId() === t)) $gameSystem._aeqTipp = 0;
    _processVictory.call(this);
  };

  // ---------- Befehle ----------
  PluginManager.registerCommand(PLUGIN, "schmiede", function () {
    schmiedeMenue(true);
    this.setWaitMode("message");
  });

  PluginManager.registerCommand(PLUGIN, "niederlage", function (args) {
    const id = Number(args.gegner || 0);
    if (!$gameSystem._aeqNiederlagen) $gameSystem._aeqNiederlagen = {};
    $gameSystem._aeqNiederlagen[id] = niederlagen(id) + 1;
    $gameSystem._aeqTipp = id;
    libra(["Das war knapp, \\N[1]! Ich bringe dich heim."].concat(tippBloecke(id)));
    this.setWaitMode("message");
  });

  window.AeqKampf = {
    kapitel, PREIS, ZUBEHOER_PREIS, kuensteMenue, schmiedeMenue, tippBloecke, hatSchmiedewaffe,
    niederlagen, bestes, lege,
    // liegt Kim unter der Stufe, mit der an diesem Gegner gerechnet ist?
    zuSchwach: id => !!(TIPPS[id] && kim().level < TIPPS[id].stufe),
    // für Rechnung und Tests: späte Wut zu Rundenbeginn setzen, ohne Kampfszene
    rundenbeginn: () => {
      const pages = [];
      wutPruefen(pages);
      return pages;
    },
    offenerTipp: () => {
      const t = TIPPS[$gameSystem._aeqTipp || 0];
      return t ? t.akk : "";
    },
  };
})();
