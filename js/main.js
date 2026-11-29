/* =========================================================
   Logique du site : changement de langue + RSVP personnalisé

   Déroulé du RSVP (reprend le formulaire Tally d'origine) :
   1. l'invité saisit le code de son invitation (ou arrive avec ?code=…)
   2. Partie 1 – dimanche (cérémonie symbolique + réception) : une réponse par personne ;
      sous chaque personne apparaît un message (« Youpi ! » ou « Pourquoi ?? 🤌🏼 »)
   3. Partie 2 – mariage civil (samedi 18/9), seulement si l'invitation le prévoit ;
      dans le code, « mon »/« monday » désigne le civil (nom resté de l'époque où il avait lieu un lundi) ;
      sous chaque personne, un message selon la combinaison de ses réponses
   4. page de remerciement avec les symboles de Lerici
   ========================================================= */

(function () {
  "use strict";

  var T = window.TRANSLATIONS;
  var CFG = window.RSVP_CONFIG || {};
  var LANGS = ["fr", "en"];
  var DEFAULT_LANG = "fr";
  var current = DEFAULT_LANG;

  var $ = function (id) { return document.getElementById(id); };

  /* =========================================================
     Langue
     ========================================================= */

  // t("q1", 1) utilise "q1_one" s'il existe (version pour une seule personne)
  function t(key, count) {
    var dict = T[current] || {};
    var base = T[DEFAULT_LANG];
    if (count === 1 && (dict[key + "_one"] || (!dict[key] && base[key + "_one"]))) key = key + "_one";
    return dict[key] || base[key] || key;
  }

  function fill(text, vars) {
    return text.replace(/\{(\w+)\}/g, function (m, k) { return vars && k in vars ? vars[k] : m; });
  }

  function setLang(lang) {
    if (LANGS.indexOf(lang) === -1) lang = DEFAULT_LANG;
    current = lang;
    document.documentElement.lang = lang;

    document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-alt]").forEach(function (el) { el.alt = t(el.dataset.i18nAlt); });
    document.querySelectorAll(".langs button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
    });
    try { localStorage.setItem("lang", lang); } catch (e) {}

    render();
  }

  // Le choix manuel ne vaut que pour cette visite : à la visite suivante,
  // c'est de nouveau le code de l'invitation qui décide de la langue.
  var langClicked = false;

  function langChosenByUser() {
    return langClicked || !!new URLSearchParams(location.search).get("lang");
  }

  function initialLang() {
    // 1) ?lang=en dans l'adresse  2) choix précédent  3) langue du navigateur  4) français
    var fromUrl = new URLSearchParams(location.search).get("lang");
    if (fromUrl && LANGS.indexOf(fromUrl) !== -1) return fromUrl;
    try {
      var saved = localStorage.getItem("lang");
      if (saved && LANGS.indexOf(saved) !== -1) return saved;
    } catch (e) {}
    var browser = (navigator.language || "").slice(0, 2).toLowerCase();
    return LANGS.indexOf(browser) !== -1 ? browser : DEFAULT_LANG;
  }

  try { localStorage.removeItem("langChosen"); } catch (e) {} // reste des versions précédentes

  document.querySelectorAll(".langs button").forEach(function (b) {
    b.addEventListener("click", function () {
      langClicked = true;
      setLang(b.dataset.lang);
    });
  });

  /* =========================================================
     Accès aux données : Google Sheet ou mode test
     ========================================================= */

  function normalizeCode(s) { return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }

  function remoteApi(url) {
    // Google endort le script après quelques minutes d'inactivité, et le réveil
    // peut prendre 5 à 10 secondes : une requête de « réveil » envoyée à l'avance (au plus
    // une toutes les 3 minutes) fait qu'il est déjà prêt quand l'invité appuie sur le bouton.
    var lastWarm = 0;
    return {
      warm: function () {
        if (Date.now() - lastWarm < 180000) return;
        lastWarm = Date.now();
        fetch(url).catch(function () {});
      },
      lookup: function (code) {
        return fetch(url + "?action=lookup&code=" + encodeURIComponent(code)).then(function (r) { return r.json(); });
      },
      save: function (payload) {
        // pas d'en-tête Content-Type : ainsi le navigateur ne fait pas de requête « preflight »,
        // que Google Apps Script ne gère pas
        return fetch(url, { method: "POST", body: JSON.stringify(payload) }).then(function (r) { return r.json(); });
      }
    };
  }

  // Les mêmes invités de test que ceux créés dans le Google Sheet par « Préparer le Sheet »
  // (plus VILLA-2G3, une personne seule non invitée au civil, pour essayer le +1 sans Partie 2)
  var DEMO_GUESTS = [
    { code: "CITRON-4K7", names: ["Giulia", "Marco"], lang: "fr", civil: true },
    { code: "VAGUE-9RT", names: ["Claire"], lang: "fr", civil: true },
    { code: "VILLA-2G3", names: ["Alice"], lang: "en", civil: false },
    { code: "VOILE-3MX", names: ["Luca", "Sara", "Tommaso"], lang: "fr", civil: true },
    { code: "SOLEIL-8PW", names: ["Emma", "James"], lang: "en", civil: true }
  ];

  function demoApi() {
    var memory = {};
    function load() {
      try { return JSON.parse(localStorage.getItem("demoAnswers") || "{}"); } catch (e) { return memory; }
    }
    function store(all) {
      memory = all;
      try { localStorage.setItem("demoAnswers", JSON.stringify(all)); } catch (e) {}
    }
    function find(code) {
      var n = normalizeCode(code);
      return DEMO_GUESTS.filter(function (g) { return normalizeCode(g.code) === n; })[0];
    }
    function later(value) { return new Promise(function (res) { setTimeout(function () { res(value); }, 350); }); }
    return {
      lookup: function (code) {
        var g = find(code);
        if (!g) return later({ ok: false, error: "not_found" });
        return later({ ok: true, guest: g, previous: load()[g.code] || null });
      },
      save: function (payload) {
        var g = find(payload.code);
        if (!g) return later({ ok: false, error: "not_found" });
        var all = load();
        var now = new Date().toISOString();
        all[g.code] = { updatedAt: now, people: payload.people };
        store(all);
        return later({ ok: true, updatedAt: now });
      }
    };
  }

  var isDemo = !CFG.endpoint;
  var api = isDemo ? demoApi() : remoteApi(CFG.endpoint);
  if (api.warm) {
    api.warm();
    // pendant que l'invité remplit le formulaire (même longtemps), le script reste éveillé
    ["code-form", "rsvp-form"].forEach(function (id) {
      ["focusin", "click"].forEach(function (ev) { $(id).addEventListener(ev, api.warm); });
    });
  }

  /* =========================================================
     RSVP
     ========================================================= */

  var state = {
    guest: null,      // { code, names[], lang, civil }
    previous: null,   // réponses déjà données
    ans: [],          // par personne : { sun: true/false/null, mon: true/false/null }
    // accompagnant (+1), seulement pour les invitations d'une seule personne :
    // where "sun" = coché dans la Partie 1 → vient dimanche ; pour le civil, il répond avec sa propre ligne (mon)
    // where "mon" = coché seulement dans la Partie 2 → vient seulement au civil
    plus: { where: null, name: "", mon: null },
    step: "code"      // "code" | "part1" | "part2" | "thanks"
  };

  var panel = $("rsvp-panel");
  var stepCode = $("step-code");
  var codeForm = $("code-form");
  var codeInput = $("code");
  var codeErr = $("code-error");
  var codeBtn = $("code-btn");
  var form = $("rsvp-form");
  var thanks = $("thanks");

  function showError(el, key) {
    el.dataset.i18n = key;
    el.textContent = t(key);
    el.hidden = false;
  }

  // Affiche « Un instant… » si la réponse tarde plus de 1,5 seconde ; renvoie la fonction qui le cache
  function slowNote(el) {
    var timer = setTimeout(function () { el.hidden = false; }, 1500);
    return function () { clearTimeout(timer); el.hidden = true; };
  }

  function setBusy(btn, busy, key) {
    btn.disabled = busy;
    btn.dataset.i18n = key;
    btn.textContent = t(key);
  }

  function count() { return state.guest ? state.guest.names.length : 0; }

  function listNames(names) {
    try {
      return new Intl.ListFormat(current, { style: "long", type: "conjunction" }).format(names);
    } catch (e) {
      return names.join(", ");
    }
  }

  function formatDate(iso) {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleDateString(current, { day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return iso.slice(0, 10); }
  }

  /* ---------- Étape 1 : code ---------- */

  codeForm.addEventListener("submit", function (e) {
    e.preventDefault();
    checkCode(codeInput.value);
  });
  codeInput.addEventListener("input", function () { codeErr.hidden = true; });

  function checkCode(raw) {
    var code = String(raw || "").trim();
    if (!code) { showError(codeErr, "errCodeEmpty"); codeInput.focus(); return; }
    codeErr.hidden = true;
    setBusy(codeBtn, true, "codeChecking");
    var hideWait = slowNote($("code-wait"));

    api.lookup(code)
      .then(function (res) {
        if (res && res.ok) { openGuest(res); return; }
        var err = res && res.error;
        showError(codeErr, err === "busy" ? "errBusy" : err === "closed" ? "errClosed" : "errCodeWrong");
        codeInput.focus();
      })
      .catch(function () { showError(codeErr, "errNetwork"); })
      .then(function () { hideWait(); setBusy(codeBtn, false, "codeBtn"); });
  }

  function openGuest(res) {
    state.guest = res.guest;
    state.previous = res.previous || null;
    state.ans = res.guest.names.map(function () { return { sun: null, mon: null }; });
    state.plus = { where: null, name: "", mon: null };

    if (state.previous && state.previous.people) {
      state.previous.people.forEach(function (p) {
        if (p.plusOne) {
          if (p.sunday) state.plus = { where: "sun", name: p.name, mon: p.monday };
          else if (p.monday) state.plus = { where: "mon", name: p.name, mon: true };
          return;
        }
        var i = state.guest.names.indexOf(p.name);
        if (i > -1) state.ans[i] = { sun: p.sunday, mon: p.monday };
      });
    }
    if (!canBringPlus()) state.plus.where = null;
    $("website").value = "";

    buildAllRows();
    hideErrors();

    // Langue de l'invitation, si l'invité n'en a pas choisi une
    if (!langChosenByUser() && state.guest.lang && state.guest.lang !== current) setLang(state.guest.lang);

    go("part1", $("hello"));
  }

  /* ---------- Lignes par personne ---------- */

  function canBringPlus() { return state.guest.names.length === 1; }

  function plusName() { return state.plus.name.trim() || t("plusDefault"); }

  function buildAllRows() {
    buildRows("rows-sun", "sun");
    buildRows("rows-mon", "mon");
    // le +1 coché pour dimanche répond pour le civil avec sa propre ligne
    if (state.plus.where === "sun") {
      $("rows-mon").appendChild(makeRow("mon", state.ans.length, plusName(),
        function () { return state.plus.mon; },
        function (v) { state.plus.mon = v; }));
    }
    var where = state.plus.where;
    $("plus-box-sun").hidden = !canBringPlus();
    $("plus-box-mon").hidden = !canBringPlus() || where === "sun";
    ["sun", "mon"].forEach(function (part) {
      $("plus-on-" + part).checked = where === part;
      $("plus-fields-" + part).hidden = where !== part;
      $("plus-name-" + part).value = state.plus.name;
    });
  }

  function buildRows(containerId, part) {
    var box = $(containerId);
    box.textContent = "";
    state.guest.names.forEach(function (name, i) {
      box.appendChild(makeRow(part, i, name,
        function () { return state.ans[i][part]; },
        function (v) { state.ans[i][part] = v; }));
    });
  }

  function makeRow(part, i, name, get, set) {
    var row = document.createElement("div");
    row.className = "person";

    var label = document.createElement("span");
    label.className = "person-name";
    label.id = part + "-name-" + i;
    label.textContent = name; // textContent : les noms ne sont jamais interprétés comme du HTML

    var group = document.createElement("div");
    group.className = "choice";
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-labelledby", label.id);

    ["yes", "no"].forEach(function (value) {
      var opt = document.createElement("label");
      var input = document.createElement("input");
      input.type = "radio";
      input.name = part + "-" + i;
      input.value = value;
      input.checked = get() === (value === "yes");
      input.addEventListener("change", function () {
        set(value === "yes");
        $(part === "sun" ? "err-sun" : "err-mon").hidden = true;
        render();
      });
      var text = document.createElement("span");
      text.dataset.i18n = value === "yes" ? "yesOpt" : "noOpt";
      text.textContent = t(text.dataset.i18n);
      opt.appendChild(input);
      opt.appendChild(text);
      group.appendChild(opt);
    });

    // message pour cette personne, rempli par render()
    var feedback = document.createElement("p");
    feedback.className = "feedback";
    feedback.id = part + "-fb-" + i;
    feedback.setAttribute("role", "status");
    feedback.hidden = true;

    row.appendChild(label);
    row.appendChild(group);
    row.appendChild(feedback);
    return row;
  }

  /* ---------- +1 ---------- */

  ["sun", "mon"].forEach(function (part) {
    $("plus-on-" + part).addEventListener("change", function () {
      if (this.checked) {
        // coché pour dimanche : il vient dimanche ; s'il était déjà coché pour le civil, il reste « oui » au civil aussi
        state.plus.mon = part === "sun" ? (state.plus.where === "mon" ? true : null) : true;
        state.plus.where = part;
      } else {
        state.plus.where = null;
      }
      $("err-plus-" + part).hidden = true;
      buildAllRows();
      render();
      if (this.checked) $("plus-name-" + part).focus();
    });

    $("plus-name-" + part).addEventListener("input", function () {
      state.plus.name = this.value;
      $("err-plus-" + part).hidden = true;
      render();
    });
  });

  // Le +1 ne peut être coché que si l'invité vient à cet événement ; avant, la case est pâle et bloquée.
  // Si l'invité passe à « non », la case se décoche (le nom reste, au cas où il changerait d'avis).
  function syncPlus() {
    if (!canBringPlus()) return;
    var guest = state.ans[0];
    var changed = false;
    ["sun", "mon"].forEach(function (part) {
      var allowed = guest[part] === true;
      $("plus-on-" + part).disabled = !allowed;
      if (!allowed && state.plus.where === part) {
        state.plus.where = null;
        $("err-plus-" + part).hidden = true;
        changed = true;
      }
    });
    if (changed) buildAllRows();
  }

  // true (et affiche l'erreur) si le +1 est coché dans cette partie mais que son nom manque
  function plusNameMissing(part) {
    if (state.plus.where !== part || state.plus.name.trim()) return false;
    $("err-plus-" + part).hidden = false;
    $("plus-name-" + part).focus();
    return true;
  }

  function values(part) { return state.ans.map(function (a) { return a[part]; }); }
  function allAnswered(part) { return values(part).every(function (v) { return v !== null; }); }
  function any(part, v) { return values(part).some(function (x) { return x === v; }); }

  function hideErrors() {
    ["err-sun", "err-mon", "err-plus-sun", "err-plus-mon", "send-error"].forEach(function (id) { $(id).hidden = true; });
  }

  /* ---------- Navigation entre les étapes ---------- */

  function go(step, focusEl) {
    state.step = step;
    stepCode.hidden = step !== "code";
    form.hidden = step !== "part1" && step !== "part2";
    $("part1").hidden = step !== "part1";
    $("part2").hidden = step !== "part2";
    thanks.hidden = step !== "thanks";
    render();
    panel.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    if (focusEl) focusEl.focus({ preventScroll: true });
  }

  $("next-btn").addEventListener("click", function () {
    if (plusNameMissing("sun")) return;
    if (!allAnswered("sun")) { $("err-sun").hidden = false; return; }
    go("part2", $("q2"));
  });

  $("back-btn").addEventListener("click", function () { go("part1"); });

  $("not-me").addEventListener("click", function () {
    state.guest = null;
    codeInput.value = "";
    if (history.replaceState && location.search.indexOf("code=") > -1) {
      var p = new URLSearchParams(location.search);
      p.delete("code");
      history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : "") + location.hash);
    }
    go("code", codeInput);
  });

  $("edit-btn").addEventListener("click", function () { go("part1", $("hello")); });

  /* ---------- Envoi ---------- */

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    hideErrors();
    var civil = state.guest.civil;
    var where = state.plus.where;
    if (where === "sun" && !state.plus.name.trim()) { go("part1"); plusNameMissing("sun"); return; }
    if (!allAnswered("sun")) { go("part1"); $("err-sun").hidden = false; return; }
    if (civil && (!allAnswered("mon") || (where === "sun" && state.plus.mon === null))) { $("err-mon").hidden = false; return; }
    if (plusNameMissing("mon")) return;

    var people = state.guest.names.map(function (name, i) {
      return { name: name, sunday: state.ans[i].sun, monday: civil ? state.ans[i].mon : null };
    });
    if (where) {
      people.push({
        name: state.plus.name.trim(),
        sunday: where === "sun",
        monday: civil ? (where === "mon" || state.plus.mon) : null,
        plusOne: true
      });
    }
    var payload = { code: state.guest.code, lang: current, website: $("website").value, people: people };

    var buttons = [$("send-btn-1"), $("send-btn-2")];
    buttons.forEach(function (b) { setBusy(b, true, "sending"); });
    var hideWait = slowNote($("send-wait"));

    api.save(payload)
      .then(function (res) {
        if (res && res.ok) {
          state.previous = { updatedAt: res.updatedAt, people: payload.people };
          go("thanks", $("thanks-title"));
          return;
        }
        showError($("send-error"), res && res.error === "closed" ? "errClosed" : "errSend");
      })
      .catch(function () { showError($("send-error"), "errNetwork"); })
      .then(function () { hideWait(); buttons.forEach(function (b) { setBusy(b, false, "send"); }); });
  });

  /* ---------- Textes qui dépendent de l'invitation et des réponses ---------- */

  function showFeedback(el, key) {
    if (!el) return;
    el.hidden = !key;
    el.textContent = key ? t(key) : "";
  }

  function render() {
    if (!state.guest) return;
    var n = count();
    var civil = state.guest.civil;

    $("hello").textContent = fill(t("hello"), { names: listNames(state.guest.names) });
    $("hello-sub").textContent = t("helloSub", n);

    var already = $("already");
    already.hidden = !(state.previous && state.previous.updatedAt);
    if (!already.hidden) already.textContent = fill(t("already", n), { date: formatDate(state.previous.updatedAt) });

    syncPlus();

    $("q1").textContent = t("q1", n);
    // avec le +1 coché pour dimanche, la question sur le civil passe au pluriel
    $("q2").textContent = t("q2", n + (state.plus.where === "sun" ? 1 : 0));

    // nom du +1 sur sa ligne du civil, mis à jour si on le change
    var plusLabel = $("mon-name-" + state.ans.length);
    if (plusLabel) plusLabel.textContent = plusName();

    // Message sous chaque personne, selon sa réponse
    state.ans.forEach(function (a, i) {
      // Partie 1 : oui → « Youpi ! », non → « Pourquoi ?? 🤌🏼 »
      showFeedback($("sun-fb-" + i), a.sun === null ? null : a.sun ? "sunYes" : "sunNo");
      // Partie 2 : combinaison dimanche + civil (comme dans le formulaire Tally)
      var monKey = null;
      if (civil && a.mon !== null && a.sun !== null) {
        monKey = a.sun && a.mon ? "msgBoth" : a.sun ? "msgSundayOnly" : a.mon ? "msgMondayOnly" : "msgNone";
      }
      showFeedback($("mon-fb-" + i), monKey);
    });
    // le +1 coché pour dimanche vient dimanche : « génial » ou « seulement dimanche »
    if (state.plus.where === "sun") {
      var pm = state.plus.mon;
      showFeedback($("mon-fb-" + state.ans.length), pm === null ? null : pm ? "msgBoth" : "msgSundayOnly");
    }

    // Partie 1 : « Suivant » s'il y a une Partie 2, sinon « Envoyer »
    $("next-btn").hidden = !civil;
    $("send-btn-1").hidden = civil;

    // Merci
    var anyoneComing = any("sun", true) || any("mon", true);
    $("thanks-title").textContent = t("thanksTitle", n);
    $("thanks-body").textContent = t(anyoneComing ? "thanksBody" : "thanksBodyNone", n);
  }

  /* =========================================================
     Démarrage
     ========================================================= */

  if (isDemo) {
    var box = $("demo-codes");
    DEMO_GUESTS.forEach(function (g) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = g.code;
      b.addEventListener("click", function () { codeInput.value = g.code; checkCode(g.code); });
      box.appendChild(b);
    });
    $("demo-note").hidden = false;
  }

  setLang(initialLang());

  // Lien personnel : …/?code=CITRON-4K7
  var urlCode = new URLSearchParams(location.search).get("code");
  if (urlCode) {
    codeInput.value = urlCode;
    checkCode(urlCode);
  }
})();
