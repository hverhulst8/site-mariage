/* =========================================================
   Henri & Margaux · Sébeville 2027 — RSVP
   Script à coller dans le Google Sheet (Extensions → Apps Script).
   Guide pas à pas : apps-script/GUIDE.md
   ========================================================= */

/* ---------- Réglages ---------- */

// Date limite pour répondre (format AAAA-MM-JJ). Vide = toujours ouvert.
// Après cette date, le formulaire n'accepte plus ni réponses ni modifications.
var RSVP_DEADLINE = '';

// Protection contre ceux qui essaient des codes au hasard : après trop de codes faux
// en peu de temps, le formulaire se bloque pendant quelques minutes.
var MAX_FAILED_ATTEMPTS = 50;
var BLOCK_WINDOW_SECONDS = 600;

var SHEET_GUESTS = 'Invités';
var SHEET_ANSWERS = 'Réponses';
var SHEET_LOG = 'Historique';
var SHEET_SUMMARY = 'Récapitulatif';

// Save the date : onglet des coordonnées (toujours le premier du fichier).
// « Notes (privées) » est à vous : le script n'y écrit jamais. « Code invitation » : rempli s'il est vide, jamais changé ensuite.
var SHEET_CONTACTS = 'Contacts';
// Une ligne par invitation (personne seule, couple ou famille).
var CONTACT_HEADERS = ['Date', 'Noms', 'E-mail', 'E-mail 2', 'Portable (WhatsApp)', 'Portable 2', 'Langue', 'Code invitation', 'Notes (privées)', 'E-mail de confirmation',
  'Rue et numéro', 'Bâtiment / appartement', 'Code postal', 'Ville', 'Pays',
  'Samedi 10/7', 'Dimanche 11/7', 'Adultes', 'Enfants', 'Prénoms des enfants',
  'Menu (personne 1)', 'Menu (personne 2)'];
var CONTACT_SCRIPT_COLUMNS = 7; // de « Date » à « Langue »
var CONFIRM_COLUMN = 10;        // J, « E-mail de confirmation » : à qui il est parti (✓), ou ⏳ s'il manque encore
var ADDRESS_COLUMN = 11;        // K–O, adresse postale (facultative)
var ATTENDANCE_COLUMN = 16;     // P–T, présence : samedi (Oui / Non), dimanche (Oui / Non), adultes (1 ou 2), enfants (nombre), prénoms des enfants
var MEAL_COLUMN = 21;           // U–V, repas : menu(s) du dîner du samedi de chaque adulte
var MAX_KIDS = 10;              // comme le menu « Nombre d'enfants » du site

// Menus du dîner du samedi : valeur envoyée par le site → nom écrit dans le Sheet (en français) et dans l'e-mail.
// Chaque adulte peut en cocher plusieurs : ils sont écrits dans cet ordre, séparés par « , » (« Viande, Poisson »).
var MEAL_NAMES = {
  meat: { fr: 'Viande', en: 'Meat' },
  fish: { fr: 'Poisson', en: 'Fish' },
  veg: { fr: 'Végétarien', en: 'Vegetarian' }
};

// Pays acceptés pour l'adresse (Europe + Royaume-Uni), avec le nom écrit dans le Sheet.
// Les codes sont les mêmes que ZIP_FORMATS dans js/save-the-date.js.
var COUNTRY_NAMES_FR = {
  AD: 'Andorre', AT: 'Autriche', BE: 'Belgique', BG: 'Bulgarie', CH: 'Suisse', CY: 'Chypre', CZ: 'Tchéquie',
  DE: 'Allemagne', DK: 'Danemark', EE: 'Estonie', ES: 'Espagne', FI: 'Finlande', FR: 'France', GB: 'Royaume-Uni',
  GR: 'Grèce', HR: 'Croatie', HU: 'Hongrie', IE: 'Irlande', IS: 'Islande', IT: 'Italie', LI: 'Liechtenstein',
  LT: 'Lituanie', LU: 'Luxembourg', LV: 'Lettonie', MC: 'Monaco', MT: 'Malte', NL: 'Pays-Bas', NO: 'Norvège',
  PL: 'Pologne', PT: 'Portugal', RO: 'Roumanie', SE: 'Suède', SI: 'Slovénie', SK: 'Slovaquie', SM: 'Saint-Marin',
  VA: 'Vatican'
};
// Protection : au maximum ce nombre d'envois de coordonnées toutes les 10 minutes, au total.
var MAX_CONTACTS_PER_WINDOW = 150;
var CONTACT_WINDOW_SECONDS = 600;

// E-mail de confirmation de la save the date : il part du Gmail de la personne qui a publié le script.
// CONFIRM_CC = une adresse toujours en copie (par ex. celle de votre partenaire), ou '' pour aucune copie.
// Gmail permet environ 100 destinataires par jour, et la copie compte : ceux qui ne partent pas
// restent « ⏳ » et s'envoient avec 💍 Mariage → Envoyer les e-mails de confirmation manquants.
var CONFIRM_SENDER_NAME = 'Margaux & Henri';
var CONFIRM_CC = '';
var CONFIRM_PENDING = '⏳ à envoyer';
var SITE_URL = 'https://margauxethenri2027.fr';

// Cagnotte : le compte en banque n'est JAMAIS écrit ici (ce code est dans le dépôt GitHub).
// Il est dans les « Propriétés du script » (Apps Script → ⚙️ Paramètres du projet), avec ces trois noms :
// GIFT_HOLDER (titulaire), GIFT_IBAN, GIFT_BIC. Sans GIFT_IBAN, l'e-mail ne parle pas de cagnotte.
var GIFT_PROPERTIES = ['GIFT_HOLDER', 'GIFT_IBAN', 'GIFT_BIC'];

var GUEST_HEADERS = ['Code', 'Noms (séparés par ;)', 'Langue (fr / en)', 'Invités le dimanche (oui / non)', 'Notes (privées)'];
// Réponses : une ligne par personne, écrite par la save the date (et plus tard par le RSVP du site complet).
// Dans le code du RSVP, « sunday » est la première question (colonne D, samedi) et « monday » la deuxième (colonne E, dimanche) :
// noms restés du site d'origine, à ne pas renommer (format échangé entre le site et le Sheet).
var ANSWER_HEADERS = ['Date de réponse', 'Code', 'Nom', 'Samedi 10/7 – cérémonie, cocktail et dîner', 'Dimanche 11/7 – brunch', 'Langue', '+1 (accompagnant)', 'Enfant', 'Menu (samedi soir)'];
var LOG_HEADERS = ['Date', 'Code', 'Action', 'Détail (JSON)'];

// Note des anciens invités de test (versions précédentes du script) : « Préparer le Sheet » les retire.
var TEST_NOTE = 'TEST – à supprimer';
// Note des invitations créées par le formulaire du site. Tant qu'elle est là, le script tient les noms à jour.
var AUTO_NOTE = 'Ajouté par le site';

var CODE_WORDS = ['CITRON', 'VAGUE', 'VOILE', 'PHARE', 'SOLEIL', 'ROCHER', 'MOUETTE', 'CHATEAU', 'PORT', 'BATEAU', 'OLIVIER', 'MER'];
var CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans 0/O, 1/I/L pour éviter les confusions
var LANGS = ['fr', 'en'];
var DEFAULT_LANG = 'fr';


/* =========================================================
   Menu dans le Sheet
   ========================================================= */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('💍 Mariage')
    .addItem('Préparer le Sheet (seulement la première fois)', 'setupSheets')
    .addItem('Générer les codes manquants', 'generateMissingCodes')
    .addItem('Vérifier les contacts', 'checkContacts')
    .addItem('Envoyer les e-mails de confirmation manquants', 'sendMissingConfirmations')
    .addItem("M'envoyer les e-mails de confirmation de test", 'sendTestConfirmations')
    .addToUi();
}

function setupSheets() {
  var ss = SpreadsheetApp.getActive();

  getOrCreateContactsSheet_(ss);

  var guests = getOrCreateSheet_(ss, SHEET_GUESTS, GUEST_HEADERS);
  for (var g = guests.getLastRow(); g >= 2; g--) {
    if (String(guests.getRange(g, 5).getValue()) === TEST_NOTE) guests.deleteRow(g);
  }
  guests.setColumnWidth(1, 130).setColumnWidth(2, 260).setColumnWidth(3, 140).setColumnWidth(4, 200).setColumnWidth(5, 240);

  var answers = getOrCreateSheet_(ss, SHEET_ANSWERS, ANSWER_HEADERS);
  answers.setColumnWidth(1, 150).setColumnWidth(3, 160).setColumnWidth(4, 260).setColumnWidth(5, 240).setColumnWidth(7, 160);

  getOrCreateSheet_(ss, SHEET_LOG, LOG_HEADERS).setColumnWidth(4, 500);

  // Les noms d'onglets avec des accents doivent être entre apostrophes dans les formules : 'Invités'!A2:A
  var G = "'" + SHEET_GUESTS + "'!", A = "'" + SHEET_ANSWERS + "'!", C = "'" + SHEET_CONTACTS + "'!";
  var summary = getOrCreateSheet_(ss, SHEET_SUMMARY, ['Élément', 'Nombre']);
  var rows = [
    ['Invitations (foyers)', '=COUNTA(' + G + 'A2:A)'],
    ['Adultes invités', '=SUMPRODUCT((LEN(TRIM(' + G + 'B2:B))>0)*(LEN(' + G + 'B2:B)-LEN(SUBSTITUTE(' + G + 'B2:B;";";""))+1))'],
    ['Invitations qui ont répondu', '=COUNTUNIQUEIFS(' + A + 'B2:B;' + A + 'B2:B;"<>")'],
    ['Samedi 10/7 – adultes présents', '=COUNTIFS(' + A + 'D2:D;"Oui";' + A + 'H2:H;"<>Oui")'],
    ['Samedi 10/7 – enfants présents', '=COUNTIFS(' + A + 'D2:D;"Oui";' + A + 'H2:H;"Oui")'],
    ['Samedi 10/7 – adultes absents', '=COUNTIFS(' + A + 'D2:D;"Non";' + A + 'H2:H;"<>Oui")'],
    ['Dimanche 11/7 – adultes présents', '=COUNTIFS(' + A + 'E2:E;"Oui";' + A + 'H2:H;"<>Oui")'],
    ['Dimanche 11/7 – enfants présents', '=COUNTIFS(' + A + 'E2:E;"Oui";' + A + 'H2:H;"Oui")'],
    ['Dimanche 11/7 – adultes absents', '=COUNTIFS(' + A + 'E2:E;"Non";' + A + 'H2:H;"<>Oui")'],
    ['Formulaires reçus (save the date)', '=COUNTA(' + C + 'C2:C)'],
    ['E-mails de confirmation à envoyer', '=COUNTIF(' + C + 'J2:J;"*⏳*")'],
    ['Adresses postales reçues', '=COUNTA(' + C + 'K2:K)'],
    // plusieurs menus possibles par personne (« Viande, Poisson ») : on compte les cellules qui contiennent le mot
    ['Adultes qui ont coché viande (samedi soir)', '=COUNTIF(' + A + 'I2:I;"*' + MEAL_NAMES.meat.fr + '*")'],
    ['Adultes qui ont coché poisson (samedi soir)', '=COUNTIF(' + A + 'I2:I;"*' + MEAL_NAMES.fish.fr + '*")'],
    ['Adultes qui ont coché végétarien (samedi soir)', '=COUNTIF(' + A + 'I2:I;"*' + MEAL_NAMES.veg.fr + '*")']
  ];
  while (rows.length < 20) rows.push(['', '']); // efface les lignes en trop d'une version précédente
  // Formules avec « ; » comme séparateur, comme dans un Sheet en français.
  // Si un jour le Sheet passe à une langue avec la virgule (par ex. l'anglais), il faut les remplacer par « , ».
  summary.getRange(2, 1, rows.length, 2).setValues(rows);
  summary.setColumnWidth(1, 360);

  SpreadsheetApp.getUi().alert('C\'est fait ! Le Sheet est prêt.\n\n' +
    'Si ce n\'est pas encore fait, publiez le script comme « Application Web » (voir le guide, étape 4).');
}

function generateMissingCodes() {
  var sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_GUESTS);
  if (!sheet || sheet.getLastRow() < 2) return;
  var created = fillMissingCodes_(sheet);
  SpreadsheetApp.getUi().alert(created ? created + ' nouveau(x) code(s) créé(s).' : 'Toutes les invitations ont déjà un code.');
}

// Donne un code aléatoire (et jamais répété) aux invitations qui n'en ont pas ; renvoie combien il en a créé
function fillMissingCodes_(sheet) {
  var range = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2);
  var values = range.getValues();
  var used = {};
  values.forEach(function (r) { if (r[0]) used[normalizeCode_(r[0])] = true; });

  var created = 0;
  values.forEach(function (r) {
    if (!r[0] && String(r[1]).trim()) {
      var code;
      do { code = randomCode_(); } while (used[normalizeCode_(code)]);
      used[normalizeCode_(code)] = true;
      r[0] = code;
      created++;
    }
  });
  range.setValues(values);
  return created;
}


/* =========================================================
   Application Web : le site appelle ces deux points d'entrée
   ========================================================= */

// GET ?action=lookup&code=XXX → données de l'invitation et réponses déjà données
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'lookup') return json_(lookup_(p.code));
  return json_({ ok: true, service: 'rsvp' });
}

// POST (corps JSON) → enregistre les réponses d'une invitation
function doPost(e) {
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'bad_request' });
  }
  if (data && data.website) return json_({ ok: true }); // champ piège rempli : c'est un robot
  if (data && data.action === 'contact') return json_(saveContact_(data)); // page « save the date »
  return json_(save_(data || {}));
}


/* ---------- Logique ---------- */

function lookup_(rawCode) {
  if (isBlocked_()) return { ok: false, error: 'busy' };
  var guest = findGuest_(rawCode);
  if (!guest) {
    registerFailure_();
    return { ok: false, error: 'not_found' };
  }
  if (isClosed_()) return { ok: false, error: 'closed' };
  return {
    ok: true,
    guest: { code: guest.code, names: guest.names, lang: guest.lang, civil: guest.civil },
    previous: readAnswers_(guest.code)
  };
}

function save_(data) {
  if (isBlocked_()) return { ok: false, error: 'busy' };
  var guest = findGuest_(data.code);
  if (!guest) {
    registerFailure_();
    return { ok: false, error: 'not_found' };
  }
  if (isClosed_()) return { ok: false, error: 'closed' };

  // Vérifie que les personnes correspondent à l'invitation et que chaque réponse est valide.
  // Une personne invitée seule peut ajouter un accompagnant (+1), avec son nom.
  var people = Array.isArray(data.people) ? data.people : [];
  var byName = {}, plus = null, listed = 0;
  for (var i = 0; i < people.length; i++) {
    var person = people[i] || {};
    if (typeof person.sunday !== 'boolean') return { ok: false, error: 'invalid' };
    if (guest.civil && typeof person.monday !== 'boolean') return { ok: false, error: 'invalid' };
    if (person.plusOne) {
      if (plus || guest.names.length !== 1) return { ok: false, error: 'invalid' };
      var plusName = String(person.name || '').trim().slice(0, 100);
      if (!plusName) return { ok: false, error: 'invalid' };
      plus = { name: plusName, sunday: person.sunday, monday: person.monday };
      continue;
    }
    if (guest.names.indexOf(person.name) === -1 || byName[person.name]) return { ok: false, error: 'invalid' };
    byName[person.name] = person;
    listed++;
  }
  if (listed !== guest.names.length) return { ok: false, error: 'invalid' };

  var lang = LANGS.indexOf(data.lang) > -1 ? data.lang : guest.lang;
  var now = new Date();

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActive();
    var sheet = ss.getSheetByName(SHEET_ANSWERS);
    var hadAnswers = deleteAnswerRows_(sheet, guest.code);

    var row = function (name, p, isPlus) {
      return [
        now,
        guest.code,
        name,
        p.sunday ? 'Oui' : 'Non',
        guest.civil ? (p.monday ? 'Oui' : 'Non') : '—',
        lang,
        isPlus ? 'Oui' : ''
      ];
    };
    var rows = guest.names.map(function (name) { return row(name, byName[name], false); });
    if (plus) rows.push(row(safeText_(plus.name), plus, true));
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);

    ss.getSheetByName(SHEET_LOG).appendRow([
      now, guest.code, hadAnswers ? 'Modification' : 'Nouvelle réponse',
      safeText_(JSON.stringify({ people: people, lang: lang }))
    ]);
  } finally {
    lock.releaseLock();
  }
  return { ok: true, updatedAt: now.toISOString() };
}


/* ---------- Save the date : présence et coordonnées ---------- */

// Enregistre la présence (samedi, dimanche), les noms, l'e-mail (plus un deuxième facultatif) et les portables dans l'onglet « Contacts ».
// Si l'e-mail principal existe déjà (majuscules et minuscules ne comptent pas), cette ligne est mise à jour.
// Si l'invité corrige son e-mail depuis le même appareil, le site envoie aussi
// previousEmail : dans ce cas, c'est la ligne de l'ancien e-mail qui est mise à jour.
function saveContact_(data) {
  if (contactLimitReached_()) return { ok: false, error: 'busy' };

  var name = String(data.name || '').trim().slice(0, 150);
  var email = String(data.email || '').trim().slice(0, 200);
  var email2 = String(data.email2 || '').trim().slice(0, 200);
  var previousEmail = String(data.previousEmail || '').trim().toLowerCase();
  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!name || !emailRe.test(email)) return { ok: false, error: 'invalid' };
  if (email2 && !emailRe.test(email2)) return { ok: false, error: 'invalid' };
  if (email2.toLowerCase() === email.toLowerCase()) email2 = '';

  // présence : une réponse oui / non par jour, valable pour toutes les personnes du formulaire
  var att = data.attendance || {};
  if (typeof att.sat !== 'boolean' || typeof att.sun !== 'boolean') return { ok: false, error: 'invalid' };
  var attendance = { sat: att.sat, sun: att.sun };
  // les noms un par un (le site les envoie aussi ensemble dans « name »)
  var names = (Array.isArray(data.names) ? data.names : []).slice(0, 2).map(cleanName_).filter(String);
  if (!names.length) names = [cleanName_(name)];
  var people = names.length;
  var kids = Number(data.kids || 0);
  if (kids !== Math.floor(kids) || kids < 0 || kids > MAX_KIDS) return { ok: false, error: 'invalid' };
  var kidsNames = kids ? String(data.kidsNames || '').trim().slice(0, 200) : '';
  // menus seulement si l'invitation vient le samedi : une liste par adulte, dans l'ordre des noms (["meat", "fish"]).
  // Une valeur inconnue est refusée ; une liste absente reste vide (par ex. une ancienne version du site encore dans le cache).
  var meals = [];
  if (attendance.sat) {
    var givenMeals = Array.isArray(data.meals) ? data.meals : [];
    for (var m = 0; m < people; m++) {
      var picked = givenMeals[m] == null ? [] : [].concat(givenMeals[m]).map(String);
      if (picked.some(function (v) { return !MEAL_NAMES[v]; })) return { ok: false, error: 'invalid' };
      // sans doublons, et toujours dans l'ordre de MEAL_NAMES
      meals.push(Object.keys(MEAL_NAMES).filter(function (k) { return picked.indexOf(k) > -1; }));
    }
  }

  var phones = [];
  var given = Array.isArray(data.phones) ? data.phones : [];
  for (var i = 0; i < given.length; i++) {
    var phone = String(given[i] || '').trim();
    if (!phone) continue;
    if (!/^\+\d{7,15}$/.test(phone)) return { ok: false, error: 'invalid' };
    if (phones.indexOf(phone) === -1) phones.push(phone);
  }
  if (!phones.length || phones.length > 2) return { ok: false, error: 'invalid' };

  // adresse postale, facultative : si elle est là, il faut la rue, la ville, un pays de la liste et le code postal
  // (le format exact du code postal est vérifié par le site, pays par pays)
  var address = null;
  if (data.address) {
    var a = data.address;
    var clip = function (v, n) { return String(v || '').trim().slice(0, n); };
    address = {
      street: clip(a.street, 150), street2: clip(a.street2, 150),
      zip: clip(a.zip, 12).toUpperCase().replace(/\s+/g, ' '), city: clip(a.city, 100),
      country: String(a.country || '').toUpperCase()
    };
    if (!address.street || !address.city || !COUNTRY_NAMES_FR[address.country]) return { ok: false, error: 'invalid' };
    if (address.zip ? !/^[A-Z0-9][A-Z0-9 \-]{1,11}$/.test(address.zip) : address.country !== 'IE') return { ok: false, error: 'invalid' };
  }

  var lang = LANGS.indexOf(data.lang) > -1 ? data.lang : DEFAULT_LANG;
  var now = new Date();
  var mail;
  var values = [
    now,
    safeText_(name),
    safeText_(email),
    safeText_(email2),
    safeText_(phones[0]), // safeText_ évite que « +39… » soit lu comme une formule
    safeText_(phones[1] || ''),
    lang
  ];

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActive();
    var sheet = getOrCreateContactsSheet_(ss);

    var row = 0, previousRow = 0;
    var last = sheet.getLastRow();
    if (last >= 2) {
      var emails = sheet.getRange(2, 3, last - 1, 1).getValues();
      var wanted = email.toLowerCase();
      for (var r = 0; r < emails.length; r++) {
        var cell = String(emails[r][0]).replace(/^'/, '').trim().toLowerCase();
        if (cell === wanted) { row = r + 2; break; }
        if (previousEmail && cell === previousEmail && !previousRow) previousRow = r + 2;
      }
    }
    row = row || previousRow;
    // seulement les colonnes du script : « Notes (privées) » et un « Code invitation » déjà écrit restent tels quels
    sheet.getRange(row || last + 1, 1, 1, CONTACT_SCRIPT_COLUMNS).setValues([values]);
    // adresse : le code postal toujours en texte, sinon « 01000 » deviendrait 1000
    sheet.getRange(row || last + 1, ADDRESS_COLUMN, 1, 5).setValues([address ? [
      safeText_(address.street), safeText_(address.street2), address.zip ? "'" + address.zip : '',
      safeText_(address.city), COUNTRY_NAMES_FR[address.country]
    ] : ['', '', '', '', '']]);
    sheet.getRange(row || last + 1, ATTENDANCE_COLUMN, 1, 5).setValues([[yesNo_(attendance.sat), yesNo_(attendance.sun), people, kids, safeText_(kidsNames)]]);
    sheet.getRange(row || last + 1, MEAL_COLUMN, 1, 2).setValues([[mealName_(meals[0], 'fr'), mealName_(meals[1], 'fr')]]);

    var log = ss.getSheetByName(SHEET_LOG) || getOrCreateSheet_(ss, SHEET_LOG, LOG_HEADERS);
    log.appendRow([
      now, '', row ? 'Coordonnées mises à jour' : 'Nouvelles coordonnées',
      safeText_(JSON.stringify({ attendance: attendance, people: people, kids: kids, kidsNames: kidsNames, meals: meals, name: name, email: email, email2: email2, phones: phones, address: address, lang: lang }))
    ]);
    // Invités et Réponses ; en cas d'erreur, le contact reste enregistré et la raison va dans l'Historique
    try {
      recordAnswers_(ss, sheet, row || last + 1, { names: names, kids: kids, kidsNames: kidsNames, attendance: attendance, meals: meals, lang: lang, date: now });
    } catch (err) {
      log.appendRow([now, '', 'Invités / Réponses non mis à jour', safeText_(email + ' – ' + err)]);
    }
    // e-mail de confirmation seulement aux nouvelles adresses : qui change seulement son portable ne le reçoit pas une deuxième fois
    mail = confirmContact_(sheet, row || last + 1, { attendance: attendance, kids: kids, kidsNames: kidsNames, names: names, meals: meals, name: name, email: email, email2: email2, phones: phones, address: address, lang: lang }, log);
  } finally {
    lock.releaseLock();
  }
  return { ok: true, mail: mail };
}

function yesNo_(v) { return v ? 'Oui' : 'Non'; }

// ['meat', 'fish'] → 'Viande, Poisson' (ou 'Meat, Fish' en anglais) ; vide si pas de menu
function mealName_(meals, lang) {
  return [].concat(meals || []).map(function (k) {
    var m = MEAL_NAMES[k];
    return m ? m[lang] || m[DEFAULT_LANG] : '';
  }).filter(String).join(', ');
}

// Un nom pour l'onglet Invités, où « ; » sépare les personnes
function cleanName_(s) { return String(s || '').replace(/[;\n]+/g, ',').trim().slice(0, 150); }

// Met à jour Invités (une ligne par invitation) et Réponses (une ligne par personne) d'après un contact.
// Le lien est le code : celui déjà écrit dans Contacts, sinon celui d'une invitation de votre liste avec les mêmes noms,
// sinon une nouvelle invitation est créée. Les noms que vous avez écrits vous-même dans Invités ne changent jamais.
function recordAnswers_(ss, contactsSheet, row, c) {
  var guests = getOrCreateSheet_(ss, SHEET_GUESTS, GUEST_HEADERS);
  var answers = getOrCreateSheet_(ss, SHEET_ANSWERS, ANSWER_HEADERS);
  var count = lastDataRow_(guests, GUEST_HEADERS.length) - 1;
  var list = count > 0 ? guests.getRange(2, 1, count, GUEST_HEADERS.length).getValues() : [];
  var codeCell = contactsSheet.getRange(row, 8);
  var code = String(codeCell.getValue()).trim();
  var nameText = safeText_(c.names.join('; '));

  if (!code) {
    var rows = contactsSheet.getRange(2, 1, row - 1, 8).getValues();
    var match = linkContacts_(
      list.map(function (r) {
        var skip = !String(r[0]).trim() || String(r[4]) === TEST_NOTE;
        return { code: String(r[0]).trim(), names: skip ? [] : String(r[1]).split(/[;\n]/).map(function (x) { return x.trim(); }).filter(String) };
      }),
      rows.map(function (r) { return { name: String(r[1]), emails: [r[2], r[3]], phones: [r[4], r[5]], code: String(r[7]).trim() }; })
    );
    code = match.contacts[row - 2].newCode;
    if (!code) {
      var used = {};
      list.forEach(function (r) { used[normalizeCode_(r[0])] = true; });
      do { code = randomCode_(); } while (used[normalizeCode_(code)]);
      guests.getRange(count + 2, 1, 1, GUEST_HEADERS.length).setValues([[code, nameText, c.lang, 'oui', AUTO_NOTE]]);
    }
    codeCell.setValue(code);
  } else {
    list.forEach(function (r, i) {
      if (normalizeCode_(r[0]) !== normalizeCode_(code)) return;
      code = String(r[0]).trim();
      if (String(r[4]).indexOf(AUTO_NOTE) === 0) guests.getRange(i + 2, 2, 1, 2).setValues([[nameText, c.lang]]);
    });
  }

  deleteAnswerRows_(answers, code);
  var line = function (name, isKid, meal) {
    return [c.date, code, safeText_(name), yesNo_(c.attendance.sat), yesNo_(c.attendance.sun), c.lang, '', isKid ? 'Oui' : '', mealName_(meal, 'fr')];
  };
  var out = c.names.map(function (n, i) { return line(n, false, (c.meals || [])[i]); })
    .concat(kidNames_(c.kids, c.kidsNames, c.names[0]).map(function (n) { return line(n, true, ''); }));
  answers.getRange(answers.getLastRow() + 1, 1, out.length, ANSWER_HEADERS.length).setValues(out);
}

// « Léo, Mia » et 3 enfants → ['Léo', 'Mia', 'Enfant 3 de Julie'] : toujours autant de lignes que d'enfants
function kidNames_(kids, text, parent) {
  var given = String(text || '').split(/\s*[,;&\/\n]\s*|\s+(?:et|and)\s+/).map(function (x) { return x.trim(); }).filter(String);
  var out = [];
  for (var i = 0; i < kids; i++) out.push(given[i] || 'Enfant ' + (i + 1) + ' de ' + parent);
  if (given.length > kids && kids) out[kids - 1] = given.slice(kids - 1).join(', ');
  return out;
}

// L'onglet « Contacts », créé s'il manque et toujours remis en première position
function getOrCreateContactsSheet_(ss) {
  var sheet = ss.getSheetByName(SHEET_CONTACTS);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_CONTACTS, 0);
    sheet.getRange(1, 1, 1, CONTACT_HEADERS.length).setValues([CONTACT_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 150).setColumnWidth(2, 200).setColumnWidth(3, 240).setColumnWidth(4, 240)
      .setColumnWidth(5, 170).setColumnWidth(6, 150)
      .setColumnWidth(8, 130).setColumnWidth(9, 240);
  } else if (String(sheet.getRange(1, 4).getValue()) === 'Portable (WhatsApp)') {
    // onglet créé avec une version sans « E-mail 2 » : on insère la colonne après « E-mail »,
    // pour que les données déjà présentes (et vos colonnes) se décalent à droite sans se mélanger
    sheet.insertColumnAfter(3);
    sheet.getRange(1, 4).setValue('E-mail 2').setFontWeight('bold');
    sheet.setColumnWidth(4, 240);
  }
  // colonnes ajoutées plus tard (e-mail de confirmation, adresse, présence, repas) : si elles manquent, on les ajoute à la fin
  for (var c = CONFIRM_COLUMN; c <= CONTACT_HEADERS.length; c++) {
    if (String(sheet.getRange(1, c).getValue()) !== '') continue;
    sheet.getRange(1, c).setValue(CONTACT_HEADERS[c - 1]).setFontWeight('bold');
    sheet.setColumnWidth(c, c === CONFIRM_COLUMN ? 300 : c === ADDRESS_COLUMN + 2 ? 90 : c >= ATTENDANCE_COLUMN ? 120 : 180);
  }
  if (sheet.getIndex() !== 1) {
    var active = ss.getActiveSheet();
    ss.setActiveSheet(sheet);
    ss.moveActiveSheet(1);
    if (active) ss.setActiveSheet(active);
  }
  return sheet;
}

// true si trop d'envois de coordonnées sont déjà arrivés dans les 10 dernières minutes
function contactLimitReached_() {
  var cache = CacheService.getScriptCache();
  var n = Number(cache.get('contacts') || 0);
  if (n >= MAX_CONTACTS_PER_WINDOW) return true;
  cache.put('contacts', String(n + 1), CONTACT_WINDOW_SECONDS);
  return false;
}



/* ---------- Save the date : e-mail de confirmation ---------- */

// Textes de l'e-mail, dans la langue choisie sur le site. {name} = les noms écrits dans le formulaire.
var CONFIRM_TEXTS = {
  fr: {
    subject: 'Margaux & Henri · Nous avons bien reçu votre réponse',
    hello: 'Bonjour {name},',
    intro: 'merci ! Nous avons bien reçu votre réponse :',
    sat: 'Samedi 10 juillet', sun: 'Dimanche 11 juillet', yes: 'Oui', no: 'Non',
    kids: 'Enfants', meals: 'Menu (samedi soir)', names: 'Noms', email: 'E-mail', phones: 'Portables', address: 'Adresse',
    date: 'Rendez-vous au Château de Sébeville (Normandie), les 10 et 11 juillet 2027 !',
    dateSat: 'Rendez-vous le samedi 10 juillet 2027 au Château de Sébeville (Normandie) !',
    dateSun: 'Rendez-vous le dimanche 11 juillet 2027 au Château de Sébeville (Normandie) !',
    dateNo: 'Vous allez nous manquer !',
    later: 'Le faire-part officiel arrivera plus tard.',
    spam: 'Pour être sûrs de recevoir nos prochains messages, ajoutez cette adresse à vos contacts. Si vous avez trouvé cet e-mail dans les spams ou les promotions, marquez-le comme « Non spam » ou déplacez-le dans votre boîte de réception.',
    fix: 'Vos plans changent, ou quelque chose ne va pas ? Vous pouvez modifier votre réponse sur le site, depuis le même appareil, ou répondre à cet e-mail :',
    giftTitle: 'Liste de mariage',
    gift: 'Votre présence est le plus beau des cadeaux. Si vous souhaitez malgré tout nous faire plaisir, vous pouvez participer à notre cagnotte par virement :',
    holder: 'Titulaire', iban: 'IBAN', bic: 'BIC',
    bye: 'À bientôt !'
  },
  en: {
    subject: "Margaux & Henri · We've received your reply",
    hello: 'Hi {name},',
    intro: "thank you! We've received your reply:",
    sat: 'Saturday, 10 July', sun: 'Sunday, 11 July', yes: 'Yes', no: 'No',
    kids: 'Children', meals: 'Menu (Saturday dinner)', names: 'Names', email: 'Email', phones: 'Mobiles', address: 'Address',
    date: 'See you at the Château de Sébeville (Normandy) on 10 and 11 July 2027!',
    dateSat: 'See you on Saturday 10 July 2027 at the Château de Sébeville (Normandy)!',
    dateSun: 'See you on Sunday 11 July 2027 at the Château de Sébeville (Normandy)!',
    dateNo: "We'll miss you!",
    later: 'The proper invitation will follow later.',
    spam: "To make sure you get our next messages, add this address to your contacts. If you found this email in spam or promotions, mark it as \"Not spam\" or move it to your inbox.",
    fix: 'Change of plans, or something not right? You can change your answer on the website, from the same device, or just reply to this email:',
    giftTitle: 'Wedding gifts',
    gift: "Your presence is the best gift of all. If you would still like to give us something, you can contribute to our wedding fund by bank transfer:",
    holder: 'Account holder', iban: 'IBAN', bic: 'BIC',
    bye: 'See you soon!'
  }
};

// Envoie l'e-mail de confirmation aux adresses du contact qui ne l'ont pas encore reçu, et écrit
// dans la colonne « E-mail de confirmation » à qui il est parti. Ne lève jamais d'erreur : si Gmail ne peut pas
// (limite quotidienne ou autre), la cellule indique « ⏳ à envoyer » et le menu s'en chargera.
// Renvoie 'sent', 'pending' ou 'none' (rien à envoyer).
function confirmContact_(sheet, row, contact, log) {
  var cell = sheet.getRange(row, CONFIRM_COLUMN);
  var before = String(cell.getValue());
  var already = confirmedEmails_(before);
  var current = [contact.email, contact.email2].filter(String);
  var done = current.filter(function (e) { return already.indexOf(e.toLowerCase()) > -1; });
  var missing = current.filter(function (e) { return already.indexOf(e.toLowerCase()) === -1; });

  var result = 'none';
  if (missing.length) {
    result = 'pending';
    var cc = missing.some(function (e) { return e.toLowerCase() === CONFIRM_CC.toLowerCase(); }) ? '' : CONFIRM_CC;
    try {
      // la copie (CONFIRM_CC) compte dans la limite quotidienne
      if (MailApp.getRemainingDailyQuota() >= missing.length + (cc ? 1 : 0)) {
        MailApp.sendEmail(confirmMessage_(missing, cc, contact));
        done = done.concat(missing);
        result = 'sent';
        if (log) log.appendRow([new Date(), '', 'E-mail de confirmation', safeText_(missing.join(', '))]);
      } else if (log) {
        log.appendRow([new Date(), '', 'E-mail de confirmation reporté', 'Limite quotidienne de Gmail : ' + safeText_(missing.join(', '))]);
      }
    } catch (err) {
      if (log) log.appendRow([new Date(), '', 'E-mail de confirmation non parti', safeText_(missing.join(', ') + ' – ' + err)]);
    }
  }
  // dans l'ordre du formulaire : d'abord l'e-mail principal
  done = current.filter(function (e) { return done.indexOf(e) > -1; });
  var text = (done.length ? '✓ ' + done.join(', ') : '') + (result === 'pending' ? (done.length ? ' · ' : '') + CONFIRM_PENDING : '');
  if (text !== before) cell.setValue(safeText_(text));
  return result;
}

// Les adresses qui ont déjà reçu l'e-mail, lues dans la cellule « E-mail de confirmation »
function confirmedEmails_(text) {
  var sent = String(text || '').split('⏳')[0];
  return (sent.match(/[^\s,·✓']+@[^\s,·]+/g) || []).map(function (e) { return e.toLowerCase(); });
}

// L'e-mail, en texte brut et en HTML (les données des invités toujours « échappées »)
function confirmMessage_(to, cc, contact) {
  var T = CONFIRM_TEXTS[contact.lang] || CONFIRM_TEXTS[DEFAULT_LANG];
  var emails = [contact.email, contact.email2].filter(String).join(', ');
  var phones = contact.phones.join(', ');
  var hello = T.hello.replace('{name}', contact.name);
  // présence (absente seulement si la ligne a été ajoutée à la main dans le Sheet) : elle change aussi la phrase sur la date
  var att = contact.attendance;
  var date = !att || (att.sat && att.sun) ? T.date : att.sat ? T.dateSat : att.sun ? T.dateSun : T.dateNo;
  var coming = !att || att.sat || att.sun;
  var rows = att ? [[T.sat, att.sat ? T.yes : T.no], [T.sun, att.sun ? T.yes : T.no]] : [];
  rows.push([T.names, contact.name]);
  if (contact.kids) rows.push([T.kids, contact.kids + (contact.kidsNames ? ' (' + contact.kidsNames + ')' : '')]);
  // menus : « Viande, Poisson », ou « Léa : Viande, Poisson ; Tom : Végétarien » quand ils sont deux
  var mealLabels = (contact.meals || []).map(function (list) { return mealName_(list, contact.lang); });
  if (mealLabels.some(String)) {
    var mealNames = contact.names || [];
    rows.push([T.meals, mealLabels.map(function (label, i) {
      if (!label || mealLabels.length < 2) return label;
      return (mealNames[i] || '') + (contact.lang === 'fr' ? ' : ' : ': ') + label;
    }).filter(String).join(' ; ')]);
  }
  rows.push([T.email, emails], [T.phones, phones]);
  var a = contact.address;
  if (a) {
    rows.push([T.address, [a.street, a.street2, (a.zip + ' ' + a.city).trim(), countryName_(a.country, contact.lang)]
      .filter(String).join(', ')]);
  }

  // cagnotte : seulement si le compte est rempli dans les Propriétés du script
  var g = giftAccount_();
  var giftRows = g ? [[T.holder, g.holder], [T.iban, g.iban], [T.bic, g.bic]].filter(function (r) { return r[1]; }) : [];

  var body = [
    hello, '', T.intro, ''
  ].concat(rows.map(function (r) { return r[0] + ': ' + r[1]; })).concat(['',
    date, ''], coming ? [T.later, ''] : [],
    g ? [T.giftTitle.toUpperCase(), T.gift].concat(giftRows.map(function (r) { return r[0] + ': ' + r[1]; }), ['']) : [], [T.spam, '', T.fix, SITE_URL, '', T.bye, 'Margaux & Henri'
  ]).join('\n');

  var p = function (s) { return '<p style="margin:0 0 14px">' + s + '</p>'; };
  var html = '<div style="font-family:Georgia,serif;font-size:16px;line-height:1.5;color:#1f3a5f;max-width:560px">' +
    p(escapeHtml_(hello)) + p(escapeHtml_(T.intro)) +
    '<table style="margin:0 0 14px;border-collapse:collapse">' +
    rows.map(function (r) {
      return '<tr><td style="padding:2px 16px 2px 0;color:#5b6b80">' + escapeHtml_(r[0]) + '</td><td style="color:#1f3a5f">' + escapeHtml_(r[1]) + '</td></tr>';
    }).join('') + '</table>' +
    p('<strong>' + escapeHtml_(date) + '</strong>') + (coming ? p(escapeHtml_(T.later)) : '') +
    (g ? p('<strong>' + escapeHtml_(T.giftTitle) + '</strong><br>' + escapeHtml_(T.gift)) +
      '<table style="margin:0 0 14px;border-collapse:collapse">' + giftRows.map(function (r) {
        return '<tr><td style="padding:2px 16px 2px 0;color:#5b6b80">' + escapeHtml_(r[0]) + '</td><td style="color:#1f3a5f;font-family:monospace;font-size:15px">' + escapeHtml_(r[1]) + '</td></tr>';
      }).join('') + '</table>' : '') +
    p(escapeHtml_(T.spam)) +
    p(escapeHtml_(T.fix) + ' <a href="' + SITE_URL + '">' + SITE_URL.replace('https://', '') + '</a>') +
    p(escapeHtml_(T.bye) + '<br>Margaux &amp; Henri') + '</div>';

  var message = { to: to.join(','), name: CONFIRM_SENDER_NAME, subject: T.subject, body: body, htmlBody: html };
  if (cc) message.cc = cc;
  return message;
}

// Le compte de la cagnotte, lu dans les Propriétés du script ; null s'il n'y a pas d'IBAN.
// L'IBAN est remis en groupes de 4 (« XX00 0000 0000 … ») pour qu'il soit facile à recopier.
function giftAccount_() {
  var props = PropertiesService.getScriptProperties();
  var get = function (k) { return String(props.getProperty(k) || '').trim(); };
  var iban = get('GIFT_IBAN').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!iban) return null;
  return { holder: get('GIFT_HOLDER'), iban: iban.replace(/(.{4})(?=.)/g, '$1 '), bic: get('GIFT_BIC').toUpperCase().replace(/\s+/g, '') };
}

// Le nom du pays dans la langue de l'e-mail (si Google ne sait pas le traduire, en français)
function countryName_(code, lang) {
  try {
    var name = new Intl.DisplayNames([lang], { type: 'region' }).of(code);
    if (name && name !== code) return name;
  } catch (err) {}
  return COUNTRY_NAMES_FR[code] || code;
}

function escapeHtml_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Menu : envoie les e-mails de confirmation manquants (lignes avec ⏳ ou vides dans la colonne J),
// tant que la limite quotidienne de Gmail le permet
function sendMissingConfirmations() {
  var message;
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    message = runMissingConfirmations_(SpreadsheetApp.getActive());
  } finally {
    lock.releaseLock();
  }
  SpreadsheetApp.getUi().alert(message);
}

function runMissingConfirmations_(ss) {
  var sheet = getOrCreateContactsSheet_(ss);
  var log = ss.getSheetByName(SHEET_LOG) || getOrCreateSheet_(ss, SHEET_LOG, LOG_HEADERS);
  var count = lastDataRow_(sheet, CONTACT_SCRIPT_COLUMNS) - 1;
  var rows = count > 0 ? sheet.getRange(2, 1, count, CONTACT_HEADERS.length).getValues() : [];
  var codeOf = {};
  Object.keys(COUNTRY_NAMES_FR).forEach(function (k) { codeOf[COUNTRY_NAMES_FR[k]] = k; });
  var mealOf = {};
  Object.keys(MEAL_NAMES).forEach(function (k) { mealOf[MEAL_NAMES[k].fr] = k; });
  var sent = 0, pending = 0;
  rows.forEach(function (r, i) {
    var clean = function (v) { return String(v).replace(/^'/, '').trim(); };
    var email = clean(r[2]);
    if (!email) return;
    var lang = clean(r[6]);
    var result = confirmContact_(sheet, i + 2, {
      name: clean(r[1]), email: email, email2: clean(r[3]),
      phones: [clean(r[4]), clean(r[5])].filter(String), lang: LANGS.indexOf(lang) > -1 ? lang : DEFAULT_LANG,
      address: clean(r[10]) ? {
        street: clean(r[10]), street2: clean(r[11]), zip: clean(r[12]), city: clean(r[13]), country: codeOf[clean(r[14])] || clean(r[14])
      } : null,
      attendance: clean(r[ATTENDANCE_COLUMN - 1]) ? {
        sat: clean(r[ATTENDANCE_COLUMN - 1]) === 'Oui', sun: clean(r[ATTENDANCE_COLUMN]) === 'Oui'
      } : null,
      kids: Number(clean(r[ATTENDANCE_COLUMN + 2])) || 0, kidsNames: clean(r[ATTENDANCE_COLUMN + 3]),
      // menus : les noms écrits dans le Sheet (« Viande, Poisson ») redeviennent les valeurs du site (['meat', 'fish'])
      meals: [clean(r[MEAL_COLUMN - 1]), clean(r[MEAL_COLUMN])].filter(String).map(function (v) {
        return v.split(/\s*,\s*/).map(function (x) { return mealOf[x]; }).filter(Boolean);
      }),
      names: clean(r[1]).split(' & ')
    }, log);
    if (result === 'sent') sent++;
    if (result === 'pending') pending++;
  });
  return (sent ? sent + ' e-mail(s) de confirmation envoyé(s).' : 'Aucun e-mail de confirmation à envoyer.') +
    (pending ? '\n\n⏳ Il en reste ' + pending + ' : Gmail a atteint sa limite du jour (ou il y a eu une erreur, voir l\'Historique). ' +
      'Réessayez demain avec le même menu.' : '');
}

// Menu : vous envoie (à la personne qui a publié le script) l'e-mail de confirmation dans chaque langue,
// sans copie, pour voir à quoi il ressemble. Sert aussi à donner à Google l'autorisation d'envoyer des e-mails.
function sendTestConfirmations() {
  var me = Session.getEffectiveUser().getEmail();
  LANGS.forEach(function (lang) {
    MailApp.sendEmail(confirmMessage_([me], '', {
      attendance: { sat: true, sun: true }, kids: 2, kidsNames: 'Léo, Mia',
      names: ['Vanessa Rossi', 'Marco Rossi'], meals: [['meat', 'fish'], ['veg']],
      name: 'Vanessa et Marco Rossi', email: me, email2: '', phones: ['+33612345678'], lang: lang,
      address: { street: '1 rue des Citrons', street2: '', zip: '75011', city: 'Paris', country: 'FR' }
    }));
  });
  SpreadsheetApp.getUi().alert(LANGS.length + ' e-mails de test (français, anglais) envoyés à ' + me + '.\n\n' +
    'Aucune ligne n\'a été ajoutée aux Contacts.');
}


/* =========================================================
   Vérifier les contacts : relie l'onglet Contacts aux Invités
   (menu 💍 Mariage → Vérifier les contacts). On peut le relancer autant de fois que nécessaire.

   - 🟢 vert : le contact est relié à une seule invitation, et cette invitation à un seul contact.
     Le lien est le code dans la colonne « Code invitation » de Contacts.
   - 🟡 jaune : à regarder à la main. La raison est dans la note sur la cellule du nom
     (passez la souris dessus) : doublon, code faux, plusieurs invitations possibles…
   - pas de couleur : aucune invitation correspondante.

   Un contact se relie tout seul quand ses noms contiennent TOUS les noms d'une invitation
   (« Veronica et Matteo Rossi » → invitation « Veronica; Matteo ») ; si plusieurs correspondent,
   celle qui a le plus de noms gagne. Un code déjà écrit à la main dans Contacts n'est jamais modifié.
   Dans Invités, à partir de la colonne F, apparaissent les e-mails et portables lus dans Contacts grâce au code.
   ========================================================= */

var CHECK_GREEN = '#d9ead3';
var CHECK_YELLOW = '#fff2cc';
var CHECK_NOTE = '🔎 ';                                  // les notes qui commencent ainsi viennent de la vérification
var NAME_JOINERS = ['e', 'ed', 'et', 'and', 'y', 'und']; // « Veronica et Matteo » : le « et » n'est pas un nom
var INVITE_LINK_HEADERS = ['E-mail', 'E-mail 2', 'Portable (WhatsApp)', 'Portable 2'];
var INVITE_LINK_FIRST_COLUMN = 6;                        // F, juste après « Notes (privées) »

function checkContacts() {
  var message;
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    message = runContactCheck_(SpreadsheetApp.getActive());
  } finally {
    lock.releaseLock();
  }
  SpreadsheetApp.getUi().alert(message);
}

function runContactCheck_(ss) {
  var guestsSheet = ss.getSheetByName(SHEET_GUESTS);
  var contactsSheet = getOrCreateContactsSheet_(ss);
  var linkColumns = INVITE_LINK_FIRST_COLUMN + INVITE_LINK_HEADERS.length - 1;

  // D'abord on retire tout ce qu'avait marqué la vérification précédente (couleurs et notes 🔎),
  // même sur les lignes désormais vides : si vous avez supprimé des lignes, le Sheet redevient propre.
  clearCheckMarks_(contactsSheet, CONTACT_HEADERS.length, 2);
  if (guestsSheet) clearCheckMarks_(guestsSheet, linkColumns, 0);

  if (!guestsSheet || lastDataRow_(guestsSheet, 2) < 2) {
    if (guestsSheet) writeInviteLinks_(guestsSheet, 0);
    return 'L\'onglet Invités est vide : j\'ai seulement retiré les couleurs et les notes de la vérification précédente.\n\n' +
      'Saisissez la liste des invitations et relancez la vérification.';
  }

  var newCodes = fillMissingCodes_(guestsSheet);
  var inviteCount = lastDataRow_(guestsSheet, 2) - 1;
  var guestRows = guestsSheet.getRange(2, 1, inviteCount, 2).getValues();
  var invites = guestRows.map(function (r) {
    return { code: String(r[0]).trim(), names: String(r[1]).split(/[;\n]/).map(function (x) { return x.trim(); }).filter(String) };
  });

  var contactCount = lastDataRow_(contactsSheet, CONTACT_HEADERS.length) - 1;
  var contactRows = contactCount > 0 ? contactsSheet.getRange(2, 1, contactCount, CONTACT_HEADERS.length).getValues() : [];
  var contacts = contactRows.map(function (r) {
    return { name: String(r[1]), emails: [r[2], r[3]], phones: [r[4], r[5]], code: String(r[7]).trim() };
  });

  var result = linkContacts_(invites, contacts);

  // Contacts : nouveaux codes, couleurs et notes (vos notes sur la cellule du nom restent)
  if (contacts.length) {
    var codeRange = contactsSheet.getRange(2, 8, contacts.length, 1);
    var codes = codeRange.getValues();
    result.contacts.forEach(function (c, i) { if (c.newCode) codes[i][0] = c.newCode; });
    codeRange.setValues(codes);

    contactsSheet.getRange(2, 1, contacts.length, CONTACT_HEADERS.length).setBackgrounds(
      result.contacts.map(function (c) { return CONTACT_HEADERS.map(function () { return checkColor_(c.status); }); }));

    var noteRange = contactsSheet.getRange(2, 2, contacts.length, 1);
    var notes = noteRange.getNotes();
    result.contacts.forEach(function (c, i) {
      if (notes[i][0] || !c.notes.length) return;
      notes[i][0] = CHECK_NOTE + c.notes.join('\n');
    });
    noteRange.setNotes(notes);
  }

  // Invités : couleurs et colonnes avec les e-mails et portables pris dans Contacts
  guestsSheet.getRange(2, 1, inviteCount, linkColumns).setBackgrounds(
    result.invites.map(function (inv) {
      var row = [];
      for (var k = 0; k < linkColumns; k++) row.push(checkColor_(inv.status));
      return row;
    }));
  var linksWritten = writeInviteLinks_(guestsSheet, inviteCount);

  var t = result.totals;
  return 'Vérification terminée.\n\n' +
    '🟢 Contacts reliés à une invitation : ' + t.linked + (t.newLinks ? ' (dont ' + t.newLinks + ' reliés maintenant)' : '') + '\n' +
    '🟡 Contacts à vérifier : ' + t.check + '\n' +
    '⚪ Contacts sans invitation correspondante : ' + t.unmatched + '\n' +
    '⚪ Invitations sans contact : ' + t.invitesWithout + '\n' +
    (newCodes ? '\nNouveaux codes générés dans Invités : ' + newCodes + '\n' : '') +
    (t.check ? '\nLa raison des jaunes est dans la note sur la cellule du nom (dans Contacts) : passez la souris dessus.' : '') +
    (linksWritten ? '' : '\n\n⚠️ Dans Invités, les colonnes F–I ne sont pas vides : je n\'ai pas ajouté les e-mails et les portables. Videz-les et relancez.');
}

// Retire les couleurs et les notes 🔎 d'une vérification précédente sur toutes les lignes sous l'en-tête,
// y compris celles désormais vides. Les notes écrites par vous restent.
function clearCheckMarks_(sheet, columns, noteColumn) {
  var rows = sheet.getMaxRows() - 1;
  if (rows < 1) return;
  sheet.getRange(2, 1, rows, columns).setBackground(null);
  if (!noteColumn) return;
  var range = sheet.getRange(2, noteColumn, rows, 1);
  var notes = range.getNotes();
  var changed = false;
  notes.forEach(function (r) {
    if (r[0] && r[0].indexOf(CHECK_NOTE) === 0) { r[0] = ''; changed = true; }
  });
  if (changed) range.setNotes(notes);
}

// La dernière ligne avec quelque chose d'écrit dans les premières colonnes (les formules plus à droite ne comptent pas)
function lastDataRow_(sheet, columns) {
  var last = sheet.getLastRow();
  if (last < 2) return 1;
  var values = sheet.getRange(2, 1, last - 1, columns).getValues();
  for (var i = values.length - 1; i >= 0; i--) {
    if (values[i].some(function (v) { return String(v).trim() !== ''; })) return i + 2;
  }
  return 1;
}

/* Le cœur de la vérification, sans lire ni écrire le Sheet (pour pouvoir le tester ailleurs aussi).
   invites:  [{ code, names: ['Veronica', 'Matteo'] }]
   contacts: [{ name, emails: [..], phones: [..], code }]
   Renvoie pour chaque contact { status: 'green'|'yellow'|'', notes: [], newCode }
   et pour chaque invitation { status }. */
function linkContacts_(invites, contacts) {
  var byCode = {};
  var inv = invites.map(function (x, i) {
    var item = { code: x.code, key: normalizeCode_(x.code), row: i + 2, names: x.names,
      words: x.names.map(nameWords_).filter(function (w) { return w.length; }), contacts: [], maybe: false };
    if (item.key && item.words.length && !byCode[item.key]) byCode[item.key] = item;
    return item;
  });
  var usable = inv.filter(function (x) { return x.key && x.words.length; });

  var con = contacts.map(function (x, i) {
    return {
      row: i + 2, words: nameWords_(x.name), code: String(x.code || '').trim(),
      emails: x.emails.map(function (e) { return String(e || '').replace(/^'/, '').trim().toLowerCase(); }).filter(String),
      phones: x.phones.map(function (p) { return String(p || '').replace(/^'/, '').replace(/[^\d+]/g, ''); }).filter(String),
      empty: !String(x.name || '').trim() && !String(x.emails[0] || '').trim(),
      notes: [], invite: null, newCode: '', status: ''
    };
  });

  // 1. e-mails ou portables répétés sur plusieurs lignes
  var seen = {};
  con.forEach(function (c) {
    c.emails.concat(c.phones).forEach(function (v) { (seen[v] = seen[v] || []).push(c); });
  });
  Object.keys(seen).forEach(function (v) {
    var list = seen[v].filter(function (c, k, all) { return all.indexOf(c) === k; });
    if (list.length < 2) return;
    list.forEach(function (c) {
      var others = list.filter(function (o) { return o !== c; }).map(function (o) { return o.row; });
      c.notes.push(v + ' apparaît aussi à la ligne ' + others.join(', ') + ' : doublon ?');
    });
  });

  // 2. codes déjà écrits dans Contacts (à la main ou par une vérification précédente) : on se contente de les vérifier
  con.forEach(function (c) {
    if (!c.code) return;
    var target = byCode[normalizeCode_(c.code)];
    if (!target) { c.notes.push('Le code ' + c.code + ' n\'existe pas dans Invités.'); return; }
    c.invite = target;
    target.contacts.push(c);
    // aucun nom de l'invitation dans le contact : le code a peut-être été copié sur la mauvaise ligne
    var similar = target.words.some(function (ws) { return containsAll_(c.words, ws); });
    if (!similar) c.notes.push('Le code ' + target.code + ' est celui de ' + target.names.join(', ') + ' : est-ce la bonne ligne ?');
  });

  // 3. pour chaque contact, l'invitation la plus précise dont tous les noms sont présents :
  //    d'abord celle qui a le plus de noms, puis celle qui a le plus de mots (par ex. avec le nom de famille)
  var score = function (x) { return x.words.length * 100 + [].concat.apply([], x.words).length; };
  var claims = [];
  con.forEach(function (c) {
    if (c.empty) return;
    var full = usable.filter(function (x) {
      return x.words.every(function (ws) { return containsAll_(c.words, ws); });
    });
    var best = 0;
    full.forEach(function (x) { best = Math.max(best, score(x)); });
    full = full.filter(function (x) { return score(x) === best; });

    // code déjà écrit : si ce n'est pas celui que suggèrent les noms, on le signale, sans plus
    if (c.code) {
      if (c.invite && full.length && full.indexOf(c.invite) === -1) {
        c.notes.push('D\'après les noms, ce serait plutôt ' + full.map(describeInvite_).join(' / ') + '.');
        full.forEach(function (x) { x.maybe = true; });
      }
      return;
    }

    var taken = full.filter(function (x) { return x.contacts.length; });
    if (full.length === 1 && !taken.length) { claims.push({ contact: c, invite: full[0] }); return; }
    if (full.length > 1) {
      c.notes.push('Plusieurs invitations possibles : ' + full.map(describeInvite_).join(' / '));
      full.forEach(function (x) { x.maybe = true; });
      return;
    }
    if (taken.length) {
      taken.forEach(function (x) {
        c.notes.push('Correspond à ' + describeInvite_(x) + ', qui est pourtant déjà reliée à la ligne ' +
          x.contacts.map(function (o) { return o.row; }).join(', ') + '.');
        x.maybe = true;
      });
      return;
    }
    var partial = usable.filter(function (x) {
      return x.words.some(function (ws) { return containsAll_(c.words, ws); });
    });
    if (partial.length) {
      c.notes.push('En partie semblable à : ' + partial.map(describeInvite_).join(' / ') + ' (inscrits séparément ?)');
      partial.forEach(function (x) { x.maybe = true; });
    }
  });

  // une invitation réclamée par un seul contact est reliée ; par plusieurs contacts, non
  claims.forEach(function (cl) {
    var rivals = claims.filter(function (o) { return o.invite === cl.invite && o !== cl; });
    if (rivals.length) {
      cl.contact.notes.push('La ligne ' + rivals.map(function (o) { return o.contact.row; }).join(', ') +
        ' correspond aussi à ' + describeInvite_(cl.invite) + ' : doublon ?');
      cl.invite.maybe = true;
      return;
    }
    cl.contact.invite = cl.invite;
    cl.contact.newCode = cl.invite.code;
    cl.invite.contacts.push(cl.contact);
  });

  // 4. une invitation avec plusieurs contacts reliés
  inv.forEach(function (x) {
    if (x.contacts.length < 2) return;
    x.contacts.forEach(function (c) {
      var others = x.contacts.filter(function (o) { return o !== c; }).map(function (o) { return o.row; });
      c.notes.push('Le code ' + x.code + ' est aussi à la ligne ' + others.join(', ') + '.');
    });
  });

  // couleurs et totaux
  var totals = { linked: 0, newLinks: 0, check: 0, unmatched: 0, invitesWithout: 0 };
  con.forEach(function (c) {
    if (c.empty) return;
    c.status = c.notes.length ? 'yellow' : c.invite ? 'green' : '';
    // un lien automatique n'est écrit que si la ligne est vraiment en ordre
    if (c.status === 'yellow' && c.newCode) {
      c.invite.contacts.splice(c.invite.contacts.indexOf(c), 1);
      c.invite.maybe = true;
      c.invite = null;
      c.newCode = '';
    }
    if (c.status === 'green') { totals.linked++; if (c.newCode) totals.newLinks++; }
    else if (c.status === 'yellow') totals.check++;
    else totals.unmatched++;
  });
  inv.forEach(function (x) {
    var ok = x.contacts.length === 1 && x.contacts[0].status === 'green';
    x.status = ok ? 'green' : (x.contacts.length || x.maybe) ? 'yellow' : '';
    if (x.words.length && !x.contacts.length) totals.invitesWithout++;
  });

  return {
    contacts: con.map(function (c) { return { status: c.status, notes: c.notes, newCode: c.newCode }; }),
    invites: inv.map(function (x) { return { status: x.status }; }),
    totals: totals
  };
}

// « Véronica et Matteo D'Amico » → ['veronica', 'matteo', 'd', 'amico']
function nameWords_(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z]+/g, ' ').trim().split(' ')
    .filter(function (w) { return w && NAME_JOINERS.indexOf(w) === -1; });
}

function containsAll_(words, wanted) {
  return wanted.every(function (w) { return words.indexOf(w) > -1; });
}

function describeInvite_(x) {
  return x.code + ' (' + x.names.join(', ') + ')';
}

function checkColor_(status) {
  return status === 'green' ? CHECK_GREEN : status === 'yellow' ? CHECK_YELLOW : null;
}

// Dans Invités, colonnes F–I : e-mails et portables lus dans Contacts grâce au code (des formules,
// donc toujours à jour). Si ces colonnes contiennent autre chose, rien n'est touché et la fonction renvoie false.
function writeInviteLinks_(sheet, count) {
  var headerRange = sheet.getRange(1, INVITE_LINK_FIRST_COLUMN, 1, INVITE_LINK_HEADERS.length);
  var headers = headerRange.getValues()[0];
  var free = headers.every(function (h, i) { return h === '' || h === INVITE_LINK_HEADERS[i]; });
  if (!free) return false;
  headerRange.setValues([INVITE_LINK_HEADERS]).setFontWeight('bold');

  var sourceColumns = ['C', 'D', 'E', 'F']; // E-mail, E-mail 2, Portable, Portable 2 dans Contacts
  var formulas = [];
  for (var r = 2; r < count + 2; r++) {
    formulas.push(sourceColumns.map(function (col) {
      return '=IF($A' + r + '="";"";IFERROR(INDEX(' + SHEET_CONTACTS + '!$' + col + ':$' + col + ';MATCH($A' + r + ';' +
        SHEET_CONTACTS + '!$H:$H;0))&"";""))';
    }));
  }
  if (count) sheet.getRange(2, INVITE_LINK_FIRST_COLUMN, count, INVITE_LINK_HEADERS.length).setFormulas(formulas);
  // sous la dernière invitation, pas de formules restées de lignes supprimées
  var below = sheet.getMaxRows() - count - 1;
  if (below > 0) sheet.getRange(count + 2, INVITE_LINK_FIRST_COLUMN, below, INVITE_LINK_HEADERS.length).clearContent();
  for (var c = 0; c < INVITE_LINK_HEADERS.length; c++) sheet.setColumnWidth(INVITE_LINK_FIRST_COLUMN + c, c < 2 ? 220 : 160);
  return true;
}


/* ---------- Lecture et écriture du Sheet ---------- */

function findGuest_(rawCode) {
  var wanted = normalizeCode_(rawCode);
  if (!wanted) return null;
  var sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_GUESTS);
  if (!sheet || sheet.getLastRow() < 2) return null;
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
  for (var i = 0; i < values.length; i++) {
    var r = values[i];
    if (r[0] && normalizeCode_(r[0]) === wanted) {
      var names = String(r[1]).split(/[;\n]/).map(function (s) { return s.trim(); }).filter(String);
      if (!names.length) return null;
      var lang = String(r[2]).trim().toLowerCase();
      return {
        code: String(r[0]).trim(),
        names: names,
        lang: LANGS.indexOf(lang) > -1 ? lang : DEFAULT_LANG,
        civil: /^(s[iì]|si|yes|y|oui|x|1|true|vero)$/i.test(String(r[3]).trim())
      };
    }
  }
  return null;
}

function readAnswers_(code) {
  var sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_ANSWERS);
  if (!sheet || sheet.getLastRow() < 2) return null;
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, ANSWER_HEADERS.length).getValues();
  var people = [], updatedAt = null;
  values.forEach(function (r) {
    if (String(r[1]) !== code || r[7] === 'Oui') return; // les enfants n'ont pas de question à eux dans le RSVP
    var person = {
      name: String(r[2]).replace(/^'/, ''),
      sunday: r[3] === 'Oui' ? true : r[3] === 'Non' ? false : null,
      monday: r[4] === 'Oui' ? true : r[4] === 'Non' ? false : null
    };
    if (r[6] === 'Oui') person.plusOne = true;
    people.push(person);
    if (r[0] instanceof Date) updatedAt = r[0].toISOString();
  });
  return people.length ? { updatedAt: updatedAt, people: people } : null;
}

function deleteAnswerRows_(sheet, code) {
  var last = sheet.getLastRow();
  if (last < 2) return false;
  var codes = sheet.getRange(2, 2, last - 1, 1).getValues();
  var found = false;
  for (var i = codes.length - 1; i >= 0; i--) {
    if (String(codes[i][0]) === code) {
      sheet.deleteRow(i + 2);
      found = true;
    }
  }
  return found;
}

function getOrCreateSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  return sheet;
}


/* ---------- Utilitaires ---------- */

function normalizeCode_(s) {
  return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function randomCode_() {
  var word = CODE_WORDS[Math.floor(Math.random() * CODE_WORDS.length)];
  var tail = '';
  for (var i = 0; i < 3; i++) tail += CODE_CHARS.charAt(Math.floor(Math.random() * CODE_CHARS.length));
  return word + '-' + tail;
}

// Évite qu'un texte qui commence par = + - @ soit interprété comme une formule
function safeText_(s) {
  s = String(s || '');
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function isClosed_() {
  if (!RSVP_DEADLINE) return false;
  var end = new Date(RSVP_DEADLINE + 'T23:59:59');
  return new Date() > end;
}

function isBlocked_() {
  var n = Number(CacheService.getScriptCache().get('failed') || 0);
  return n >= MAX_FAILED_ATTEMPTS;
}

function registerFailure_() {
  var cache = CacheService.getScriptCache();
  var n = Number(cache.get('failed') || 0) + 1;
  cache.put('failed', String(n), BLOCK_WINDOW_SECONDS);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
