//=============================================================================
// SpielstandDatei.js
//=============================================================================
/*:
 * @target MZ
 * @plugindesc v1.2 Spielstand als Datei sichern, aus einer Datei laden und alle Spielstände löschen – für Webspiele ohne Konto und ohne Server.
 * @author F. Heyne, mit KI-Unterstützung
 *
 * @param menuText
 * @text Menüpunkt (im Spiel)
 * @desc Beschriftung des Menüpunkts, der den Spielstand als Datei sichert.
 * @default Als Datei sichern
 *
 * @param titleText
 * @text Menüpunkt (Titelbild)
 * @desc Beschriftung des Titelbefehls, der einen Spielstand aus einer Datei lädt.
 * @default Aus Datei laden
 *
 * @param filePrefix
 * @text Dateiname (Anfang)
 * @desc Der Dateiname lautet <Anfang>-<Figur>-<Datum>.<Endung>.
 * @default Spielstand
 *
 * @param fileExt
 * @text Dateiendung
 * @desc txt lässt sich überall speichern, verschicken und hochladen.
 * @default txt
 *
 * @param deleteText
 * @text Eintrag in den Optionen (Titelbild)
 * @desc Löscht nach einer Sicherheitsfrage alle Spielstände dieses Spiels in diesem Browser. Leer = kein Eintrag.
 * @default Spielstände löschen
 *
 * @help
 * Im Browser liegen Spielstände nur im Speicher dieses einen Browsers auf
 * diesem einen Gerät. Wer das Gerät wechselt, im privaten Fenster spielt oder
 * an einem Schul-Tablet sitzt, das sich zurücksetzt, verliert sie.
 *
 * Dieses Plugin ergänzt drei Befehle:
 *  - im Spielmenü „Als Datei sichern“: lädt den aktuellen Stand als kleine
 *    Datei herunter (Download-Ordner);
 *  - im Titelbild „Aus Datei laden“: liest eine solche Datei wieder ein und
 *    setzt das Spiel dort fort. Der Stand wird dabei auch lokal gespeichert,
 *    damit „Fortsetzen“ auf dem neuen Gerät sofort geht;
 *  - in den Optionen, wenn sie vom Titelbild aus geöffnet sind,
 *    „Spielstände löschen“: entfernt nach einer Sicherheitsfrage alle
 *    Spielstände dieses Spiels (auch den automatischen) aus diesem Browser.
 *    Einstellungen, andere Spiele unter derselben Adresse und die Anmeldung
 *    der Seite (etwa in Moodle) bleiben unberührt. Während eines laufenden
 *    Spiels fehlt der Eintrag, weil das Spiel sonst gleich wieder speichert.
 *
 * Es werden keine Daten an einen Server geschickt. Die Datei enthält nur den
 * Spielstand (samt dem im Spiel gewählten Namen der Figur) und bleibt bei der
 * Spielerin oder dem Spieler.
 *
 * Die Datei passt nur zu dem Spiel, aus dem sie stammt (Vergleich der
 * Spiel-ID aus System.json). Nach Änderungen an Karten die versionId in
 * System.json ändern – dann lädt MZ beim Fortsetzen die Karte neu.
 *
 * Sicherer Punkt: MZ stellt die Figur nach so einer Aktualisierung auf ihre
 * alten Koordinaten. Wurde die Karte umgebaut, kann dort eine Wand sein.
 * Steht in der Notiz der Karte <sicher:x,y>, setzt das Plugin die Figur beim
 * ersten Laden nach einer Aktualisierung an diesen Punkt (meist der Eingang).
 * Das gilt für „Fortsetzen“ und für „Aus Datei laden“. Karten ohne die Notiz
 * verhalten sich wie bisher.
 *
 * Alle Dialoge sind echte HTML-Schaltflächen über dem Spiel: Dateiauswahl
 * und Download brauchen in Browsern (vor allem auf Tablets) einen direkten
 * Tipp oder Klick und gehen aus dem Spiel heraus nicht zuverlässig.
 *
 * Kein Plugin-Befehl nötig. Reihenfolge in der Plugin-Liste: beliebig.
 */

(() => {
  "use strict";

  const PLUGIN = "SpielstandDatei";
  const P = PluginManager.parameters(PLUGIN);
  const MENU_TEXT = String(P.menuText || "Als Datei sichern");
  const TITLE_TEXT = String(P.titleText || "Aus Datei laden");
  const FILE_PREFIX = String(P.filePrefix || "Spielstand");
  const FILE_EXT = String(P.fileExt || "txt").replace(/^\./, "");
  const DELETE_TEXT = String(P.deleteText === undefined ? "Spielstände löschen" : P.deleteText).trim();
  const FORMAT = "rmmz-spielstand";

  // Texte der Dialoge
  const T = {
    exportTitle: "Spielstand als Datei sichern",
    exportText: "Die Datei landet in deinem Download-Ordner. Bewahre sie gut auf – " +
      "mit ihr kannst du an jedem Gerät weiterspielen.",
    exportButton: "Datei speichern",
    exportDone: "Gesichert als „%1“.",
    importTitle: "Spielstand aus Datei laden",
    importText: "Wähle die Datei, die du beim letzten Mal gesichert hast.",
    importButton: "Datei auswählen",
    deleteTitle: "Alle Spielstände löschen?",
    deleteText: "Alle Spielstände dieses Spiels in diesem Browser werden gelöscht, auch der " +
      "automatische. Das lässt sich nicht rückgängig machen. Stände, die du als Datei " +
      "gesichert hast, behältst du.",
    deleteButton: "Alle löschen",
    deleteDone: "Alle Spielstände sind gelöscht.",
    errDelete: "Das Löschen hat nicht geklappt. Lade die Seite neu und versuche es noch einmal.",
    cancel: "Abbrechen",
    done: "Fertig",
    errNoSave: "Das ist keine Spielstand-Datei.",
    errOtherGame: "Diese Datei gehört zu einem anderen Spiel.",
    errBroken: "Die Datei ist beschädigt und lässt sich nicht laden.",
  };

  // ---------- Datei-Inhalt ----------
  const pad = n => String(n).padStart(2, "0");

  async function makeFileText() {
    $gameSystem.onBeforeSave();
    const json = await StorageManager.objectToJson(DataManager.makeSaveContents());
    const zip = await StorageManager.jsonToZip(json);
    const hero = $gameParty.leader();
    const d = new Date();
    return JSON.stringify({
      format: FORMAT,
      version: 1,
      gameId: $dataSystem.advanced.gameId,
      spiel: $dataSystem.gameTitle,
      gesichert: `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ` +
        `${pad(d.getHours())}:${pad(d.getMinutes())}`,
      figur: hero ? hero.name() : "",
      stufe: hero ? hero.level : 0,
      spielzeit: $gameSystem.playtimeText(),
      daten: btoa(zip),
    });
  }

  function fileName() {
    const hero = $gameParty.leader();
    const name = (hero ? hero.name() : "").replace(/[^A-Za-z0-9ÄÖÜäöüß_-]/g, "");
    const d = new Date();
    const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    return [FILE_PREFIX, name, day].filter(s => s).join("-") + "." + FILE_EXT;
  }

  async function parseFileText(text) {
    let info;
    try {
      info = JSON.parse(String(text).replace(/^﻿/, ""));
    } catch (e) {
      throw new Error(T.errNoSave);
    }
    if (!info || info.format !== FORMAT || typeof info.daten !== "string") {
      throw new Error(T.errNoSave);
    }
    if (info.gameId !== $dataSystem.advanced.gameId) {
      throw new Error(T.errOtherGame);
    }
    let contents;
    try {
      const json = await StorageManager.zipToJson(atob(info.daten));
      contents = await StorageManager.jsonToObject(json);
    } catch (e) {
      throw new Error(T.errBroken);
    }
    if (!contents || !contents.system || !contents.party || !contents.map || !contents.player) {
      throw new Error(T.errBroken);
    }
    return { info, contents };
  }

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error(T.errBroken));
      reader.readAsText(file);
    });
  }

  // ---------- HTML-Dialog über dem Spiel ----------
  const BUTTON_CSS = "display:inline-block;margin:8px;padding:10px 22px;border-radius:8px;" +
    "border:2px solid #8fb8e8;background:#2a4a7a;color:#fff;font:inherit;cursor:pointer;" +
    "text-decoration:none;";
  // Diese Ereignisse dürfen das Spiel nicht erreichen (MZ hört am document mit und
  // unterdrückt dort z. B. Tipp und Tab).
  const SHIELDED = ["mousedown", "mouseup", "mousemove", "click", "wheel", "touchstart", "touchend",
    "touchmove", "touchcancel", "pointerdown", "pointerup", "keydown", "keyup"];

  let current = null;

  function openDialog(title, text) {
    if (current) current.close();
    // Das Loslassen der Taste oder Maus, die den Dialog öffnet, kommt beim Spiel nicht mehr an.
    Input.clear();
    TouchInput.clear();
    const back = document.createElement("div");
    back.id = "spielstand-datei-dialog";
    back.style.cssText = "position:fixed;left:0;top:0;right:0;bottom:0;z-index:1000;display:flex;" +
      "align-items:center;justify-content:center;background:rgba(0,0,0,0.6);";
    const box = document.createElement("div");
    box.style.cssText = "box-sizing:border-box;width:520px;max-width:92vw;padding:22px 26px;" +
      "border-radius:10px;border:2px solid #8fb8e8;background:rgba(16,24,48,0.97);color:#fff;" +
      "font-family:rmmz-mainfont,sans-serif;font-size:20px;line-height:1.4;text-align:center;" +
      "box-shadow:0 8px 30px rgba(0,0,0,0.6);";
    const head = document.createElement("div");
    head.textContent = title;
    head.style.cssText = "font-size:24px;color:#ffd866;margin-bottom:10px;";
    const body = document.createElement("div");
    body.textContent = text;
    const note = document.createElement("div");
    note.style.cssText = "min-height:28px;margin-top:10px;";
    const row = document.createElement("div");
    row.style.cssText = "margin-top:6px;";
    box.append(head, body, note, row);
    back.append(box);
    for (const type of SHIELDED) {
      back.addEventListener(type, event => event.stopPropagation());
    }

    const dialog = {
      root: back,
      onClose: null,
      setNote(message, good) {
        note.textContent = message;
        note.style.color = good ? "#9be89b" : "#ff9c9c";
      },
      addButton(label, onClick) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.style.cssText = BUTTON_CSS;
        button.addEventListener("click", onClick);
        row.append(button);
        return button;
      },
      addDownload(label, url, name) {
        const link = document.createElement("a");
        link.textContent = label;
        link.href = url;
        link.download = name;
        link.style.cssText = BUTTON_CSS;
        row.append(link);
        return link;
      },
      addFilePicker(label) {
        const wrap = document.createElement("label");
        wrap.textContent = label;
        wrap.tabIndex = 0;
        wrap.style.cssText = BUTTON_CSS;
        const input = document.createElement("input");
        input.type = "file";
        input.style.display = "none";
        wrap.append(input);
        wrap.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") input.click();
        });
        row.append(wrap);
        return input;
      },
      close(result) {
        if (current !== dialog) return;
        current = null;
        back.remove();
        if (dialog.onClose) dialog.onClose(result);
      },
    };
    back.addEventListener("keydown", event => {
      if (event.key === "Escape") dialog.close();
      // Eine noch gehaltene Eingabetaste drückt nicht gleich die erste Schaltfläche.
      if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
    });
    document.body.append(back);
    current = dialog;
    return dialog;
  }

  // ---------- Spielmenü: als Datei sichern ----------
  const _Window_MenuCommand_addSaveCommand = Window_MenuCommand.prototype.addSaveCommand;
  Window_MenuCommand.prototype.addSaveCommand = function () {
    _Window_MenuCommand_addSaveCommand.call(this);
    if (this.needsCommand("save")) {
      this.addCommand(MENU_TEXT, "sdfExport", this.isSaveEnabled());
    }
  };

  const _Scene_Menu_createCommandWindow = Scene_Menu.prototype.createCommandWindow;
  Scene_Menu.prototype.createCommandWindow = function () {
    _Scene_Menu_createCommandWindow.call(this);
    this._commandWindow.setHandler("sdfExport", this.commandSdfExport.bind(this));
  };

  Scene_Menu.prototype.commandSdfExport = function () {
    makeFileText().then(text => {
      const name = fileName();
      const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
      const dialog = openDialog(T.exportTitle, T.exportText);
      const link = dialog.addDownload(T.exportButton, url, name);
      const closeButton = dialog.addButton(T.cancel, () => dialog.close());
      link.addEventListener("click", () => {
        SoundManager.playSave();
        dialog.setNote(T.exportDone.replace("%1", name), true);
        closeButton.textContent = T.done;
      });
      dialog.onClose = () => {
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        this._commandWindow.activate();
      };
      link.focus();
    }).catch(() => {
      SoundManager.playBuzzer();
      this._commandWindow.activate();
    });
  };

  // ---------- Titelbild: aus Datei laden ----------
  const _Window_TitleCommand_makeCommandList = Window_TitleCommand.prototype.makeCommandList;
  Window_TitleCommand.prototype.makeCommandList = function () {
    _Window_TitleCommand_makeCommandList.call(this);
    const index = this._list.findIndex(command => command.symbol === "continue");
    const entry = { name: TITLE_TEXT, symbol: "sdfImport", enabled: true, ext: null };
    this._list.splice(index >= 0 ? index + 1 : this._list.length, 0, entry);
  };

  const _Scene_Title_commandWindowRect = Scene_Title.prototype.commandWindowRect;
  Scene_Title.prototype.commandWindowRect = function () {
    const rect = _Scene_Title_commandWindowRect.call(this);
    const extra = this.calcWindowHeight(1, true) - this.calcWindowHeight(0, true);
    rect.y -= extra;
    rect.height += extra;
    return rect;
  };

  const _Scene_Title_createCommandWindow = Scene_Title.prototype.createCommandWindow;
  Scene_Title.prototype.createCommandWindow = function () {
    _Scene_Title_createCommandWindow.call(this);
    this._commandWindow.setHandler("sdfImport", this.commandSdfImport.bind(this));
  };

  Scene_Title.prototype.commandSdfImport = function () {
    const dialog = openDialog(T.importTitle, T.importText);
    const input = dialog.addFilePicker(T.importButton);
    dialog.addButton(T.cancel, () => dialog.close());
    input.addEventListener("change", () => {
      const file = input.files && input.files[0];
      if (!file) return;
      readFile(file).then(parseFileText).then(({ contents }) => {
        dialog.close(true);
        this.sdfStartLoadedGame(contents);
      }).catch(error => {
        SoundManager.playBuzzer();
        dialog.setNote(error.message, false);
        input.value = "";
      });
    });
    dialog.onClose = loaded => {
      if (!loaded) this._commandWindow.activate();
    };
  };

  // Entspricht Scene_Load.onLoadSuccess, nur mit Inhalt aus der Datei.
  Scene_Title.prototype.sdfStartLoadedGame = function (contents) {
    DataManager.createGameObjects();
    DataManager.extractSaveContents(contents);
    DataManager.correctDataErrors();
    $gameTemp._sdfStoreLocally = true;
    this._commandWindow.close();
    SoundManager.playLoad();
    this.fadeOutAll();
    Scene_Load.prototype.reloadMapIfUpdated.call(this);
    SceneManager.goto(Scene_Map);
    this._sdfLoaded = true;
  };

  const _Scene_Title_terminate = Scene_Title.prototype.terminate;
  Scene_Title.prototype.terminate = function () {
    _Scene_Title_terminate.call(this);
    if (this._sdfLoaded) {
      $gameSystem.onAfterLoad();
    }
  };

  // Nach dem Laden aus der Datei einmal lokal speichern, damit „Fortsetzen“ geht.
  const _Scene_Map_start = Scene_Map.prototype.start;
  Scene_Map.prototype.start = function () {
    _Scene_Map_start.call(this);
    if ($gameTemp._sdfStoreLocally) {
      $gameTemp._sdfStoreLocally = false;
      if (this.isAutosaveEnabled()) {
        this.executeAutosave();
      } else if ($gameSystem.isSaveEnabled()) {
        const id = DataManager.emptySavefileId();
        if (id > 0) {
          $gameSystem.setSavefileId(id);
          $gameSystem.onBeforeSave();
          DataManager.saveGame(id).catch(() => 0);
        }
      }
    }
  };

  // ---------- Optionen (vom Titelbild aus): alle Spielstände löschen ----------
  async function deleteAllSaves() {
    const count = Math.max(DataManager.maxSavefiles(), (DataManager._globalInfo || []).length);
    for (let id = 0; id < count; id++) {
      if (DataManager.savefileExists(id)) await StorageManager.remove(DataManager.makeSavename(id));
    }
    if (StorageManager.exists("global")) await StorageManager.remove("global");
    DataManager._globalInfo = [];
    for (let id = 0; id < count; id++) {
      if (DataManager.savefileExists(id)) throw new Error(T.errDelete);
    }
  }

  const offersDelete = () => !!DELETE_TEXT && SceneManager.isPreviousScene(Scene_Title);

  const _Window_Options_makeCommandList = Window_Options.prototype.makeCommandList;
  Window_Options.prototype.makeCommandList = function () {
    _Window_Options_makeCommandList.call(this);
    if (offersDelete()) this.addCommand(DELETE_TEXT, "sdfDelete", DataManager.isAnySavefileExists());
  };

  const _Window_Options_statusText = Window_Options.prototype.statusText;
  Window_Options.prototype.statusText = function (index) {
    return this.commandSymbol(index) === "sdfDelete" ? "" : _Window_Options_statusText.call(this, index);
  };

  const _Window_Options_processOk = Window_Options.prototype.processOk;
  Window_Options.prototype.processOk = function () {
    if (this.currentSymbol() !== "sdfDelete") {
      _Window_Options_processOk.call(this);
    } else if (this.isCurrentItemEnabled()) {
      this.playOkSound();
      this.deactivate();
      this.callHandler("sdfDelete");
    } else {
      this.playBuzzerSound();
    }
  };

  // Links und rechts ändern Werte; bei diesem Eintrag gibt es keinen.
  for (const name of ["cursorRight", "cursorLeft"]) {
    const original = Window_Options.prototype[name];
    Window_Options.prototype[name] = function (wrap) {
      if (this.currentSymbol() !== "sdfDelete") original.call(this, wrap);
    };
  }

  const _Scene_Options_maxCommands = Scene_Options.prototype.maxCommands;
  Scene_Options.prototype.maxCommands = function () {
    return _Scene_Options_maxCommands.call(this) + (offersDelete() ? 1 : 0);
  };

  const _Scene_Options_createOptionsWindow = Scene_Options.prototype.createOptionsWindow;
  Scene_Options.prototype.createOptionsWindow = function () {
    _Scene_Options_createOptionsWindow.call(this);
    this._optionsWindow.setHandler("sdfDelete", this.commandSdfDelete.bind(this));
  };

  Scene_Options.prototype.commandSdfDelete = function () {
    const dialog = openDialog(T.deleteTitle, T.deleteText);
    const closeButton = dialog.addButton(T.cancel, () => dialog.close());
    const button = dialog.addButton(T.deleteButton, () => {
      button.disabled = true;
      deleteAllSaves().then(() => {
        dialog.setNote(T.deleteDone, true);
        button.remove();
        closeButton.textContent = T.done;
        closeButton.focus();
      }).catch(() => {
        SoundManager.playBuzzer();
        dialog.setNote(T.errDelete, false);
        button.disabled = false;
      });
    });
    button.style.background = "#8a2b2b";
    button.style.borderColor = "#e89a9a";
    dialog.onClose = () => {
      this._optionsWindow.refresh();
      this._optionsWindow.activate();
    };
    closeButton.focus();
  };

  // ---------- Sicherer Punkt nach einer Spielaktualisierung ----------
  const _Scene_Load_reloadMapIfUpdated = Scene_Load.prototype.reloadMapIfUpdated;
  Scene_Load.prototype.reloadMapIfUpdated = function () {
    const updated = $gameSystem.versionId() !== $dataSystem.versionId;
    _Scene_Load_reloadMapIfUpdated.call(this);
    if (updated) $gameTemp._sdfSafePoint = true;
  };

  const _Game_Player_performTransfer = Game_Player.prototype.performTransfer;
  Game_Player.prototype.performTransfer = function () {
    _Game_Player_performTransfer.call(this);
    if ($gameTemp._sdfSafePoint) {
      $gameTemp._sdfSafePoint = false;
      const note = ($dataMap && $dataMap.meta && $dataMap.meta.sicher) || "";
      const m = /^\s*(\d+)\s*,\s*(\d+)\s*$/.exec(String(note));
      if (m && $gameMap.isValid(Number(m[1]), Number(m[2]))) {
        this.locate(Number(m[1]), Number(m[2]));
      }
    }
  };

  // ---------- Für Tests (Konsole) ----------
  window.SpielstandDatei = { makeFileText, parseFileText, fileName, deleteAllSaves };
})();
