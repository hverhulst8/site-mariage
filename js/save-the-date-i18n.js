/* =========================================================
   TEXTES DE LA PAGE « SAVE THE DATE » en français et en anglais.

   - Chaque clé correspond à un élément avec data-i18n="clé" dans index.html
     (ou est utilisée par js/save-the-date.js).
   - data-i18n-alt → texte alternatif d'une image,
     data-i18n-aria → aria-label (par ex. le menu de l'indicatif).
   - Une nouvelle clé doit être ajoutée dans LES DEUX langues.
   - {name}, {email} et {date} sont remplacés automatiquement
     ({email} peut valoir « a@x.fr et b@y.fr » : les deux e-mails reliés par le texte de la clé « and »).
   - Le formulaire se remplit une fois par invitation (personne seule, couple ou famille).
   ========================================================= */

window.STD_TRANSLATIONS = {
  fr: {
    /* Ouverture */
    kicker: "Save the date",
    place: "Sébeville · Normandie",
    joyText: "Nous serions ravis de vous avoir avec nous pour célébrer ce jour, nous avons hâte !",
    altPhoto: "Selfie de Margaux et Henri, souriants, dans un belvédère au-dessus de montagnes karstiques couvertes de forêt",
    altPhotoMasque: "Margaux, une moustache dessinée, et Henri, en chapeau melon, masque argenté et écharpe bleue, souriants dans un musée devant une sculpture",

    /* Programme : l'aquarelle du château, puis un bloc par jour (le jour en titre, puis une ligne par moment : l'heure (…Time) — ce qui se passe) */
    eventsTitle: "Programme",
    altVenue: "Aquarelle du Château de Sébeville, sa façade se reflétant dans l’étang",
    satTitle: "Samedi 10 juillet – Château\u00a0de\u00a0Sébeville",
    satWelcomeTime: "13h",
    satWelcome: "Accueil des invités",
    satCeremonyTime: "15h",
    satCeremony: "Cérémonie laïque & Mariage civil",
    satDinnerTime: "17h",
    satDinner: "Cocktail & Dîner du soir",
    sunTitle: "Dimanche 11 juillet – Château\u00a0de\u00a0Sébeville",
    sunBrunchTime: "À partir de 10h",
    sunBrunch: "Brunch",

    /* Formulaire */
    formTitle: "Confirmez votre présence",
    intro: "Le faire-part officiel arrivera plus tard. En attendant, laissez-nous vos coordonnées pour que nous sachions où vous l'envoyer et confirmer votre présence.",
    nameLabel: "Nom & Prénom",
    emailLabel: "E-mail",
    phoneLabel: "Numéro de téléphone (WhatsApp)",
    ccLabel: "Indicatif du pays",
    optLegend: "Si vous venez accompagné (facultatif)",
    addrLegend: "Adresse postale",
    streetLabel: "Rue et numéro",
    street2Label: "Bâtiment, appartement, chez… (facultatif)",
    zipLabel: "Code postal",
    cityLabel: "Ville",
    countryLabel: "Pays",
    privacy: "Nous utiliserons ces données uniquement pour organiser le mariage.",
    send: "Envoyer",
    sending: "Envoi en cours…",
    cancelEdit: "Annuler",
    slowWait: "Un instant, cela peut prendre quelques secondes…",

    /* Erreurs */
    errName: "Indiquez au moins un prénom et un nom.",
    errEmailEmpty: "Indiquez une adresse e-mail.",
    errEmail: "Cette adresse e-mail ne semble pas correcte.",
    errPhoneEmpty: "Indiquez un numéro de portable.",
    errStreet: "Indiquez la rue et le numéro.",
    errZip: "Indiquez le code postal.",
    errZipFormat: "Ce code postal ne semble pas correct pour le pays choisi.",
    errCity: "Indiquez la ville.",
    errPhone: "Ce numéro ne semble pas valide pour l'indicatif choisi. Vérifiez les chiffres et le pays.",
    errPhoneCountry: "Nous ne reconnaissons pas cet indicatif. Choisissez le pays dans le menu ou écrivez-nous directement.",
    errNetwork: "Problème de connexion. Réessayez dans un instant.",
    errSend: "Une erreur est survenue. Réessayez dans un instant.",
    errBusy: "Nous recevons trop de demandes en ce moment. Réessayez dans quelques minutes.",

    /* Merci / coordonnées déjà enregistrées */
    thanksTitle: "Merci, {name} !",
    thanksBody: "Nous avons bien enregistré vos coordonnées. Plus tard, nous vous écrirons à {email} avec le lien pour confirmer votre présence.",
    mailHint: "Nous vous avons envoyé un e-mail de confirmation. Vous ne le trouvez pas ? Regardez dans les spams ou les promotions et marquez-le comme « Non spam » : ainsi, vous recevrez aussi l'invitation.",
    savedTitle: "Rebonjour !",
    savedBody: "Depuis cet appareil, vous nous avez déjà laissé vos coordonnées le {date}.",
    summaryIntro: "Voici ce que nous avons enregistré :",
    sumNames: "Noms",
    sumEmail: "E-mail",
    sumPhones: "Portables",
    sumAddress: "Adresse",
    and: "et",
    editHint: "Quelque chose ne va pas ? Vous pouvez corriger vos données quand vous le souhaitez.",
    editBtn: "Modifier les coordonnées",

    /* Pied de page */
    footer: "Avec amour, Margaux & Henri",
    credits: "Réalisé par Margaux et Henri avec l'aide de Claude",
    sourceLink: "Le code sur GitHub"
  },

  en: {
    kicker: "Save the date",
    place: "Sébeville · Normandy",
    joyText: "We would be delighted to have you with us to celebrate this day, we can't wait!",
    altPhoto: "Selfie of Margaux and Henri, smiling, in a lookout above forested karst mountains",
    altPhotoMasque: "Margaux, with a drawn-on moustache, and Henri, in a bowler hat, silver mask and blue scarf, smiling in a museum in front of a sculpture",

    eventsTitle: "Schedule",
    altVenue: "Watercolour of the Château de Sébeville, its façade reflected in the pond",
    satTitle: "Saturday, 10 July – Château\u00a0de\u00a0Sébeville",
    satWelcomeTime: "1 pm",
    satWelcome: "Guests welcome",
    satCeremonyTime: "3 pm",
    satCeremony: "Secular ceremony & Civil wedding",
    satDinnerTime: "5 pm",
    satDinner: "Cocktails & Dinner",
    sunTitle: "Sunday, 11 July – Château\u00a0de\u00a0Sébeville",
    sunBrunchTime: "From 10 am",
    sunBrunch: "Brunch",

    formTitle: "Confirm your attendance",
    intro: "The proper invitation will follow later. In the meantime, leave us your details so we know where to send it and confirm your attendance.",
    nameLabel: "Full name",
    emailLabel: "Email",
    phoneLabel: "Phone number (WhatsApp)",
    ccLabel: "Country code",
    optLegend: "If someone is coming with you (optional)",
    addrLegend: "Postal address",
    streetLabel: "Street and number",
    street2Label: "Flat, building, c/o… (optional)",
    zipLabel: "Postcode",
    cityLabel: "Town / City",
    countryLabel: "Country",
    privacy: "We'll only use these details to organise the wedding.",
    send: "Send",
    sending: "Sending…",
    cancelEdit: "Cancel",
    slowWait: "Just a moment, this can take a few seconds…",

    errName: "Please enter at least one first and last name.",
    errEmailEmpty: "Please enter an email address.",
    errEmail: "This email address doesn't look right.",
    errPhoneEmpty: "Please enter a mobile number.",
    errStreet: "Please enter the street and number.",
    errZip: "Please enter the postcode.",
    errZipFormat: "This postcode doesn't look right for the selected country.",
    errCity: "Please enter the town or city.",
    errPhone: "This number doesn't look valid for the selected country code. Please check the digits and the country.",
    errPhoneCountry: "We don't recognise this country code. Please pick the country from the menu or write to us directly.",
    errNetwork: "Connection problem. Please try again shortly.",
    errSend: "Something went wrong. Please try again shortly.",
    errBusy: "We're receiving too many requests right now. Please try again in a few minutes.",

    thanksTitle: "Thank you, {name}!",
    thanksBody: "We've saved your details. Later on we'll write to {email} with the link to RSVP.",
    mailHint: "We've sent you a confirmation email. Can't find it? Check your spam or promotions folder and mark it as \"Not spam\": that way the invitation will reach you too.",
    savedTitle: "Welcome back!",
    savedBody: "You already left us your details from this device on {date}.",
    summaryIntro: "Here's what we saved:",
    sumNames: "Names",
    sumEmail: "Email",
    sumPhones: "Mobiles",
    sumAddress: "Address",
    and: "and",
    editHint: "Something not right? You can correct your details whenever you like.",
    editBtn: "Edit details",

    footer: "With love, Margaux & Henri",
    credits: "Made by Margaux and Henri with help from Claude",
    sourceLink: "The code on GitHub"
  }
};
