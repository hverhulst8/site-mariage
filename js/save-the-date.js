/* =========================================================
   Logique de la page « Save the date » : changement de langue + formulaire de coordonnées

   1. l'invité écrit ses noms, son e-mail et son portable (plus un deuxième e-mail et un deuxième
      portable facultatifs, pour l'autre personne du couple, et l'adresse postale facultative)
   2. les numéros sont vérifiés et enregistrés au format international (+32470123456)
   3. envoi au Google Sheet (onglet « Contacts »), ou faux envoi en mode test
   4. « Merci » avec le récapitulatif de ce qui a été enregistré ; les données restent aussi dans
      ce navigateur, pour qu'à la visite suivante on voie le récapitulatif et qu'on puisse le corriger
   Le formulaire se remplit une fois par invitation (personne seule, couple ou famille).
   ========================================================= */

(function () {
  "use strict";

  var T = window.STD_TRANSLATIONS;
  var CFG = window.RSVP_CONFIG || {};
  var LANGS = ["fr", "en"];
  var DEFAULT_LANG = "fr";
  var current = DEFAULT_LANG;

  var $ = function (id) { return document.getElementById(id); };

  /* =========================================================
     Langue (même logique que le site complet)
     ========================================================= */

  function t(key) {
    return (T[current] || {})[key] || T[DEFAULT_LANG][key] || key;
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
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    document.querySelectorAll(".langs button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
    });
    try { localStorage.setItem("lang", lang); } catch (e) {}

    fillCountries();
    followLang();
    updateMeals();
    render();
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

  document.querySelectorAll(".langs button").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.dataset.lang); });
  });

  /* =========================================================
     Indicatifs et vérification des numéros
     ========================================================= */

  // trunk = chiffre national à retirer devant le numéro (0 en Belgique, en France… ; 1 aux États-Unis).
  // re = forme attendue du numéro national, sans l'indicatif international.
  var COUNTRIES = [
    { id: "IT", flag: "🇮🇹", dial: "39", trunk: "",  re: /^(3\d{8,9}|0\d{5,10})$/ }, // en Italie, le 0 reste
    { id: "BE", flag: "🇧🇪", dial: "32", trunk: "0", re: /^(4\d{8}|[1-9]\d{7})$/ },
    { id: "FR", flag: "🇫🇷", dial: "33", trunk: "0", re: /^[1-9]\d{8}$/ },
    { id: "UK", flag: "🇬🇧", dial: "44", trunk: "0", re: /^[1-9]\d{8,9}$/ },
    { id: "US", flag: "🇺🇸", dial: "1",  trunk: "1", re: /^[2-9]\d{2}[2-9]\d{6}$/ },
    { id: "PL", flag: "🇵🇱", dial: "48", trunk: "",  re: /^[1-9]\d{8}$/ },
    { id: "NL", flag: "🇳🇱", dial: "31", trunk: "0", re: /^[1-9]\d{8}$/ },
    { id: "CH", flag: "🇨🇭", dial: "41", trunk: "0", re: /^[1-9]\d{8}$/ }
  ];
  var BY_ID = {};
  COUNTRIES.forEach(function (c) { BY_ID[c.id] = c; });

  // Indicatif de départ selon la langue de la page
  var LANG_COUNTRY = { fr: "BE", en: "UK" };
  function startCountry() { return LANG_COUNTRY[current] || LANG_COUNTRY[DEFAULT_LANG]; }

  // Renvoie { empty } | { error, country } | { value: "+32470123456", country }.
  // country est le pays lu dans un numéro qui commence par + ou 00 (pour mettre le menu à jour).
  function parsePhone(raw, countryId) {
    var s = String(raw || "").replace(/[\s\-.()\/]/g, "");
    if (!s) return { empty: true };
    var c = BY_ID[countryId] || BY_ID.IT;
    var fromNumber = null;
    if (/^(\+|00)/.test(s)) {
      s = s.replace(/^(\+|00)/, "");
      if (!/^\d+$/.test(s)) return { error: "errPhone" };
      c = COUNTRIES.filter(function (x) { return s.indexOf(x.dial) === 0; })[0];
      if (!c) return { error: "errPhoneCountry" };
      s = s.slice(c.dial.length);
      fromNumber = c.id;
    }
    if (!/^\d+$/.test(s)) return { error: "errPhone", country: fromNumber };
    if (c.trunk && s.charAt(0) === c.trunk) s = s.slice(1);
    if (!c.re.test(s)) return { error: "errPhone", country: fromNumber };
    return { value: "+" + c.dial + s, country: fromNumber };
  }

  /* ---------- Menus des indicatifs ---------- */

  var PHONES = ["1", "2"];
  // menus choisis par l'invité (ou par le +… d'un numéro) : tant qu'il n'est pas choisi, le deuxième
  // suit le premier, et le premier suit la langue de la page
  var touched = { "1": false, "2": false };

  function fillSelects() {
    PHONES.forEach(function (n) {
      var sel = $("cc" + n);
      COUNTRIES.forEach(function (c) {
        var opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.flag + " +" + c.dial;
        sel.appendChild(opt);
      });
    });
  }

  function resetSelects() {
    touched = { "1": false, "2": false };
    PHONES.forEach(function (n) { $("cc" + n).value = startCountry(); });
    countryTouched = false;
    $("country").value = LANG_HOME[current];
  }

  // quand on change de langue, l'indicatif ne change que si l'invité ne l'a pas choisi et n'a pas encore écrit
  // son numéro (pareil pour le pays de l'adresse)
  function followLang() {
    if (!countryTouched && !addressStarted()) $("country").value = LANG_HOME[current];
    if (touched["1"] || $("phone1").value.trim() || !$("cc1").options.length) return;
    $("cc1").value = startCountry();
    followFirst();
  }

  function setCountry(n, id) {
    $("cc" + n).value = id;
    touched[n] = true;
    if (n === "1") followFirst();
  }

  function followFirst() {
    if (!touched["2"]) $("cc2").value = $("cc1").value;
  }

  PHONES.forEach(function (n) {
    $("cc" + n).addEventListener("change", function () {
      touched[n] = true;
      if (n === "1") followFirst();
      // si un numéro est déjà écrit, on le revérifie avec le nouvel indicatif
      PHONES.forEach(function (m) { if ($("phone" + m).value.trim()) check("phone" + m); });
    });
  });

  /* =========================================================
     Adresse postale (facultative) : pays européens + Royaume-Uni
     ========================================================= */

  // Format du code postal de chaque pays (en majuscules, espaces réduits à un seul).
  // Les codes sont les codes ISO : les mêmes que COUNTRY_NAMES_FR dans apps-script/Code.gs.
  var ZIP_FORMATS = {
    AD: /^AD ?\d{3}$/, AT: /^\d{4}$/, BE: /^\d{4}$/, BG: /^\d{4}$/, CH: /^\d{4}$/, CY: /^\d{4}$/,
    CZ: /^\d{3} ?\d{2}$/, DE: /^\d{5}$/, DK: /^\d{4}$/, EE: /^\d{5}$/, ES: /^\d{5}$/, FI: /^\d{5}$/,
    FR: /^\d{5}$/, GB: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/, GR: /^\d{3} ?\d{2}$/, HR: /^\d{5}$/,
    HU: /^\d{4}$/, IE: /^[A-Z]\d[\dW] ?[A-Z\d]{4}$/, IS: /^\d{3}$/, IT: /^\d{5}$/, LI: /^94\d{2}$/,
    LT: /^(LT-)?\d{5}$/, LU: /^(L-)?\d{4}$/, LV: /^(LV-)?\d{4}$/, MC: /^980\d{2}$/, MT: /^[A-Z]{3} ?\d{2,4}$/,
    NL: /^\d{4} ?[A-Z]{2}$/, NO: /^\d{4}$/, PL: /^\d{2}-\d{3}$/, PT: /^\d{4}-\d{3}$/, RO: /^\d{6}$/,
    SE: /^\d{3} ?\d{2}$/, SI: /^(SI-)?\d{4}$/, SK: /^\d{3} ?\d{2}$/, SM: /^4789\d$/, VA: /^00120$/
  };
  var ZIP_OPTIONAL = { IE: true }; // en Irlande, tout le monde ne connaît pas son Eircode
  var LANG_HOME = { fr: "BE", en: "GB" };
  var ADDRESS_FIELDS = ["street", "street2", "zip", "city"];
  var countryTouched = false;

  function normZip(s) { return String(s || "").trim().toUpperCase().replace(/\s+/g, " "); }

  function countryName(code) {
    try { return new Intl.DisplayNames([current], { type: "region" }).of(code) || code; } catch (e) { return code; }
  }

  // le menu des pays, par ordre alphabétique dans la langue de la page (garde le pays choisi)
  function fillCountries() {
    var sel = $("country");
    var keep = sel.value;
    var codes = Object.keys(ZIP_FORMATS).sort(function (a, b) { return countryName(a).localeCompare(countryName(b), current); });
    sel.textContent = "";
    codes.forEach(function (code) {
      var opt = document.createElement("option");
      opt.value = code;
      opt.textContent = countryName(code);
      sel.appendChild(opt);
    });
    sel.value = keep || LANG_HOME[current];
  }

  function addressStarted() {
    return ADDRESS_FIELDS.some(function (id) { return $(id).value.trim(); });
  }

  $("country").addEventListener("change", function () {
    countryTouched = true;
    if ($("zip").value.trim()) check("zip");
  });

  /* =========================================================
     Vérification des champs
     ========================================================= */

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var FIELDS = ["name", "email", "phone1", "name2", "email2", "phone2", "street", "zip", "city"];

  var DAYS = ["sat", "sun"]; // présence : samedi et dimanche, une réponse oui / non obligatoire par jour

  function setError(id, key) {
    var input = $(id), err = $(id + "-error");
    if (key) {
      err.dataset.i18n = key;
      err.textContent = t(key);
      err.hidden = false;
      input.setAttribute("aria-invalid", "true");
    } else {
      err.hidden = true;
      input.removeAttribute("aria-invalid");
    }
  }

  // true si le champ est correct ; sinon, affiche l'erreur sous le champ
  function check(id) {
    var value = $(id).value.trim();
    var key = null;
    if (id === "name") {
      key = value ? null : "errName";
    } else if (id === "email") {
      key = !value ? "errEmailEmpty" : EMAIL_RE.test(value) ? null : "errEmail";
    } else if (id === "name2") {
      // facultatif, mais il faut le nom si l'e-mail ou le téléphone de cette personne est rempli : il sert à compter les présents
      key = value || !($("email2").value.trim() || $("phone2").value.trim()) ? null : "errName";
    } else if (id === "email2") {
      key = !value || EMAIL_RE.test(value) ? null : "errEmail"; // facultatif
    } else if (id === "street" || id === "city") {
      // l'adresse est facultative : on ne la vérifie que si l'invité a commencé à l'écrire
      key = value || !addressStarted() ? null : id === "street" ? "errStreet" : "errCity";
    } else if (id === "zip") {
      var country = $("country").value;
      key = !value ? (addressStarted() && !ZIP_OPTIONAL[country] ? "errZip" : null)
        : ZIP_FORMATS[country] && !ZIP_FORMATS[country].test(normZip(value)) ? "errZipFormat" : null;
    } else {
      var n = id.slice(-1);
      var r = parsePhone(value, $("cc" + n).value);
      if (r.country) setCountry(n, r.country);
      key = r.empty ? (n === "1" ? "errPhoneEmpty" : null) : r.error || null;
    }
    setError(id, key);
    return !key;
  }

  // réponse pour un jour : true (oui), false (non) ou null (pas encore répondu)
  function answer(day) {
    var picked = document.querySelector('input[name="' + day + '"]:checked');
    return picked ? picked.value === "yes" : null;
  }

  DAYS.forEach(function (day) {
    $(day).addEventListener("change", function () { setError(day, null); updateMeals(); });
  });

  /* ---------- Repas : menu du dîner du samedi (par adulte) ----------
     Le bloc n'apparaît que si l'invitation vient le samedi. Le menu est alors obligatoire :
     pour la première personne, et pour la deuxième si son nom est écrit.
     Cases à cocher : chacun peut en choisir plusieurs (par ex. viande et poisson), au moins une.
     Les enfants n'ont pas de choix de menu. */

  var MEALS = { meat: "mealMeat", fish: "mealFish", veg: "mealVeg" }; // valeur envoyée → clé du texte (dans cet ordre)
  var MEAL_PEOPLE = ["1", "2"];

  // les menus cochés par une personne, dans l'ordre de MEALS (["meat", "fish"]) ; [] si aucun
  function mealAnswer(n) {
    return Object.keys(MEALS).filter(function (m) {
      return document.querySelector('input[name="meal' + n + '"][value="' + m + '"]').checked;
    });
  }

  // les groupes de menu à remplir en ce moment ("1", et "2" si la personne qui accompagne a un nom)
  function mealsAsked() {
    if (answer("sat") !== true) return [];
    return $("name2").value.trim() ? MEAL_PEOPLE : ["1"];
  }

  // montre ou cache le bloc et les menus, et met les prénoms dans les titres (textContent : jamais du HTML)
  function updateMeals() {
    var asked = mealsAsked();
    $("meal-box").hidden = answer("sat") !== true;
    MEAL_PEOPLE.forEach(function (n) {
      var group = $("meal" + n);
      group.hidden = asked.indexOf(n) === -1;
      if (group.hidden) setError("meal" + n, null);
      var who = $(n === "1" ? "name" : "name2").value.trim();
      $("meal" + n + "-who").textContent = who ? fill(t("mealFor"), { name: who }) : t(n === "1" ? "mealYou" : "mealOther");
    });
  }

  MEAL_PEOPLE.forEach(function (n) {
    $("meal" + n).addEventListener("change", function () { setError("meal" + n, null); });
  });
  ["name", "name2"].forEach(function (id) { $(id).addEventListener("input", updateMeals); });

  // enfants : la case des prénoms n'apparaît que s'il y en a
  function showKidsNames() { $("kids-names-field").hidden = $("kids").value === "0"; }
  $("kids").addEventListener("change", showKidsNames);

  FIELDS.forEach(function (id) {
    // en quittant un champ, on ne vérifie que s'il est rempli : les champs vides sont signalés à l'envoi
    $(id).addEventListener("blur", function () { if (this.value.trim()) check(id); });
    $(id).addEventListener("input", function () { setError(id, null); });
  });

  /* =========================================================
     Envoi : Google Sheet ou mode test
     ========================================================= */

  function remoteApi(url) {
    // le script Google s'endort après quelques minutes : une requête de « réveil » envoyée à l'avance
    // (au plus une toutes les 3 minutes) évite à l'invité 5 à 10 secondes d'attente à l'envoi
    var lastWarm = 0;
    return {
      warm: function () {
        if (Date.now() - lastWarm < 180000) return;
        lastWarm = Date.now();
        fetch(url).catch(function () {});
      },
      save: function (payload) {
        // pas d'en-tête Content-Type : ainsi le navigateur ne fait pas de requête « preflight »,
        // que Google Apps Script ne gère pas
        return fetch(url, { method: "POST", body: JSON.stringify(payload) }).then(function (r) { return r.json(); });
      }
    };
  }

  function demoApi() {
    return {
      save: function () {
        return new Promise(function (res) { setTimeout(function () { res({ ok: true }); }, 350); });
      }
    };
  }

  var isDemo = !CFG.endpoint;
  var api = isDemo ? demoApi() : remoteApi(CFG.endpoint);
  if (api.warm) {
    api.warm();
    ["focusin", "click"].forEach(function (ev) { $("contact-form").addEventListener(ev, api.warm); });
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

  function showSendError(key) {
    var el = $("send-error");
    el.dataset.i18n = key;
    el.textContent = t(key);
    el.hidden = false;
  }

  /* ---------- Mémoire sur cet appareil ----------
     Après un envoi réussi, les données restent aussi dans le navigateur (localStorage) : en revenant
     depuis le même appareil, l'invité voit ce qu'il a déjà envoyé et peut le corriger.
     Sur un autre appareil, ou si le navigateur efface ses données, le formulaire repart vide. */

  var STORE_KEY = "stdContact";

  function loadSaved() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      return s && s.name && s.email && Array.isArray(s.phones) ? s : null;
    } catch (e) { return null; }
  }

  function storeSaved(s) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) {}
  }

  var saved = loadSaved(); // { attendance: { sat, sun } (true = oui), name, name2, kids (nombre), kidsNames, meals: [["meat", "fish"], ["veg"]] (une liste par personne, dans l'ordre des noms), email, email2, phones: [{ cc, number, value }], address: { street, street2, zip, city, country } | null, savedAt }
  var view = "form";       // "form" | "thanks" (tout juste envoyé) | "saved" (visite suivante)

  function show(next) {
    view = next;
    $("std-form-box").hidden = view !== "form";
    $("std-thanks").hidden = view === "form";
    $("cancel-btn").hidden = !saved;
    render();
  }

  // remplit le formulaire avec les données enregistrées, pour les corriger
  function fillForm() {
    $("contact-form").reset();
    resetSelects();
    $("kids").value = String((saved && saved.kids) || 0);
    $("kids-names").value = (saved && saved.kidsNames) || "";
    showKidsNames();
    DAYS.concat(FIELDS).forEach(function (id) { setError(id, null); });
    $("send-error").hidden = true;
    if (!saved) { updateMeals(); return; }
    DAYS.forEach(function (day) {
      if (!saved.attendance) return; // envoyé avant que la présence soit demandée : à remplir
      document.querySelector('input[name="' + day + '"][value="' + (saved.attendance[day] ? "yes" : "no") + '"]').checked = true;
    });
    $("name").value = saved.name;
    $("name2").value = saved.name2 || "";
    $("email").value = saved.email;
    $("email2").value = saved.email2 || "";
    saved.phones.forEach(function (p, i) {
      var n = PHONES[i];
      if (!n) return;
      if (BY_ID[p.cc]) setCountry(n, p.cc);
      $("phone" + n).value = p.number;
    });
    var a = saved.address;
    if (a) {
      $("street").value = a.street;
      $("street2").value = a.street2 || "";
      $("zip").value = a.zip;
      $("city").value = a.city;
      if (ZIP_FORMATS[a.country]) { $("country").value = a.country; countryTouched = true; }
    }
    (saved.meals || []).forEach(function (list, i) {
      [].concat(list).forEach(function (m) { // [].concat : une réponse d'avant les cases à cocher était un seul menu
        var input = MEAL_PEOPLE[i] && document.querySelector('input[name="meal' + MEAL_PEOPLE[i] + '"][value="' + m + '"]');
        if (input) input.checked = true;
      });
    });
    updateMeals();
  }

  // Donne le curseur à un élément et l'amène au milieu de l'écran : laissé tout en haut,
  // il finirait sous la barre fixe des langues
  function focusInView(el) {
    el.focus({ preventScroll: true });
    el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  }

  $("edit-btn").addEventListener("click", function () {
    fillForm();
    show("form");
    focusInView($("name"));
  });

  $("cancel-btn").addEventListener("click", function () {
    show("saved");
    focusInView($("thanks-title"));
  });

  $("contact-form").addEventListener("submit", function (e) {
    e.preventDefault();
    $("send-error").hidden = true;

    var firstBad = null;
    DAYS.forEach(function (day) {
      if (answer(day) !== null) return;
      setError(day, "errAttend");
      if (!firstBad) firstBad = day;
    });
    FIELDS.forEach(function (id) {
      // les menus sont entre les personnes et l'adresse : on les vérifie dans cet ordre, pour que le curseur aille au premier problème
      if (id === "street") {
        mealsAsked().forEach(function (n) {
          if (mealAnswer(n).length) return;
          setError("meal" + n, "errMeal");
          if (!firstBad) firstBad = "meal" + n;
        });
      }
      if (!check(id) && !firstBad) firstBad = id;
    });
    if (firstBad) { focusInView($(firstBad).tagName === "FIELDSET" ? $(firstBad).querySelector("input") : $(firstBad)); return; }

    var phones = [], entered = [];
    PHONES.forEach(function (n) {
      var r = parsePhone($("phone" + n).value, $("cc" + n).value);
      if (!r.value || phones.indexOf(r.value) > -1) return;
      phones.push(r.value);
      entered.push({ cc: $("cc" + n).value, number: $("phone" + n).value.trim(), value: r.value });
    });
    var attendance = { sat: answer("sat"), sun: answer("sun") };
    var name = $("name").value.trim();
    var name2 = $("name2").value.trim(); // la personne qui accompagne, facultative
    var kids = Number($("kids").value);
    var kidsNames = kids ? $("kids-names").value.trim() : "";
    // menus dans l'ordre des noms (vide si personne ne vient le samedi)
    var meals = mealsAsked().map(mealAnswer);
    var email = $("email").value.trim();
    var email2 = $("email2").value.trim();
    if (email2.toLowerCase() === email.toLowerCase()) email2 = ""; // le même e-mail deux fois : un seul suffit
    var address = addressStarted() ? {
      street: $("street").value.trim(), street2: $("street2").value.trim(),
      zip: normZip($("zip").value), city: $("city").value.trim(), country: $("country").value
    } : null;
    // les deux noms partent ensemble, comme avant (colonne « Noms » du Sheet) : « Nom 1 & Nom 2 »
    var payload = { action: "contact", name: allNames(name, name2), names: name2 ? [name, name2] : [name], people: name2 ? 2 : 1, kids: kids, kidsNames: kidsNames, attendance: attendance, meals: meals, email: email, email2: email2, phones: phones, address: address, lang: current, website: $("website").value };
    // si un autre e-mail avait déjà été envoyé depuis cet appareil, le Sheet met à jour cette ligne-là
    if (saved && saved.email.toLowerCase() !== email.toLowerCase()) payload.previousEmail = saved.email;

    var btn = $("send-btn");
    setBusy(btn, true, "sending");
    var hideWait = slowNote($("send-wait"));

    api.save(payload)
      .then(function (res) {
        if (res && res.ok) {
          saved = { attendance: attendance, name: name, name2: name2, kids: kids, kidsNames: kidsNames, meals: meals, email: email, email2: email2, phones: entered, address: address, savedAt: new Date().toISOString() };
          storeSaved(saved);
          show("thanks");
          focusInView($("thanks-title"));
          return;
        }
        showSendError(res && res.error === "busy" ? "errBusy" : "errSend");
      })
      .catch(function () { showSendError("errNetwork"); })
      .then(function () { hideWait(); setBusy(btn, false, "send"); });
  });

  /* ---------- Textes qui dépendent des données enregistrées ---------- */

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleDateString(current, { day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return String(iso).slice(0, 10); }
  }

  // "+32470123456" → "+32 470123456"
  function prettyPhone(v) {
    var c = COUNTRIES.filter(function (x) { return v.indexOf("+" + x.dial) === 0; })[0];
    return c ? "+" + c.dial + " " + v.slice(c.dial.length + 1) : v;
  }

  function savedEmails() { return saved.email2 ? [saved.email, saved.email2] : [saved.email]; }
  function allNames(a, b) { return b ? a + " & " + b : a; }

  // lignes les unes sous les autres (e-mails, portables) dans le récapitulatif
  function fillLines(box, lines) {
    box.textContent = "";
    lines.forEach(function (text) {
      var line = document.createElement("span");
      line.textContent = text;
      box.appendChild(line);
    });
  }

  function render() {
    if (view === "form" || !saved) return;
    // textContent : noms, e-mails et numéros ne sont jamais interprétés comme du HTML
    if (view === "thanks") {
      $("thanks-title").textContent = fill(t("thanksTitle"), { name: allNames(saved.name, saved.name2) });
      $("thanks-body").textContent = fill(t(!saved.attendance || saved.attendance.sat || saved.attendance.sun ? "thanksBody" : "thanksBodyNo"), { email: savedEmails().join(" " + t("and") + " ") });
    } else {
      $("thanks-title").textContent = t("savedTitle");
      $("thanks-body").textContent = fill(t("savedBody"), { date: formatDate(saved.savedAt) });
    }
    DAYS.forEach(function (day) {
      $("sum-" + day + "-row").hidden = !saved.attendance;
      if (saved.attendance) $("sum-" + day).textContent = t(saved.attendance[day] ? "yes" : "no");
    });
    $("sum-names").textContent = allNames(saved.name, saved.name2);
    $("sum-kids-row").hidden = !saved.kids;
    $("sum-kids").textContent = saved.kids ? saved.kids + (saved.kidsNames ? " (" + saved.kidsNames + ")" : "") : "";
    // menu : « Viande, Poisson », ou une ligne par personne si elles sont deux (« Vanessa Rossi : Viande, Poisson »)
    var meals = saved.meals || [];
    $("sum-meals-row").hidden = !meals.length;
    var names = [saved.name, saved.name2];
    fillLines($("sum-meals"), meals.map(function (list, i) {
      var text = [].concat(list).map(function (m) { return t(MEALS[m]); }).join(", ");
      return meals.length > 1 ? names[i] + (current === "fr" ? " : " : ": ") + text : text;
    }));
    fillLines($("sum-email"), savedEmails());
    fillLines($("sum-phones"), saved.phones.map(function (p) { return prettyPhone(p.value); }));
    var a = saved.address;
    $("sum-address-row").hidden = !a;
    if (a) fillLines($("sum-address"), [a.street, a.street2, (a.zip + " " + a.city).trim(), countryName(a.country)].filter(Boolean));
  }

  /* =========================================================
     Démarrage
     ========================================================= */

  fillSelects();
  setLang(initialLang());
  resetSelects();
  if (saved) show("saved"); // déjà rempli depuis cet appareil : on montre ce qui a été enregistré
})();
