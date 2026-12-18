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
    nbLabel: "NB :",
    nbText: "remplir ce formulaire ne confirme pas officiellement votre présence : il nous sert seulement à recueillir vos coordonnées et à vous faire noter la date dans votre agenda. Vous recevrez une invitation personnalisée dans les prochains mois, vous avez encore le temps d'y réfléchir !",
    altPhoto: "Selfie de Margaux et Henri, souriants, dans un belvédère au-dessus de montagnes karstiques couvertes de forêt",

    /* Programme : la fête du samedi (civil + réception), puis le brunch du lendemain */
    eventsTitle: "Programme",
    labelWhen: "Quand",
    labelPlace: "Lieu",
    ev1Day: "Samedi 10 juillet 2027",
    ev1Title: "Cérémonie symbolique et réception",
    ev1When: "Du début d'après-midi jusque tard dans la nuit",
    civilNote: "Précédée du mariage civil, en petit comité, le matin même, à Sébeville.",
    beforeDay: "Dimanche 11 juillet 2027 · Le lendemain",
    beforeNote: "Pour ceux qui seront encore sur place : un brunch pour prolonger la fête.",
    brunchTitle: "Brunch",
    brunchWhen: "Horaire à définir",
    brunchPlace: "À définir",
    altVilla: "Aquarelle du Château de Sébeville, vu d'en haut",

    /* Formulaire */
    formTitle: "Vos coordonnées",
    intro: "Le faire-part officiel arrivera plus tard. En attendant, laissez-nous vos coordonnées pour que nous sachions où vous l'envoyer.",
    nameLabel: "Vos noms",
    nameHelp: "Votre prénom et nom, ou ceux de vous deux si vous êtes en couple (ex. Vanessa et Marco, Vanessa et Marco Rossi ou Vanessa Bianchi et Marco Rossi, comme vous préférez).",
    emailLabel: "E-mail",
    emailHelp: "Plus tard, nous vous enverrons à cette adresse un lien personnel pour confirmer votre présence. Vous pourrez répondre et modifier votre réponse quand vous le souhaitez.",
    phoneLabel: "Portable (WhatsApp)",
    phoneHelp: "Nous l'utiliserons uniquement pour vous envoyer des messages de dernière minute sur WhatsApp le jour du mariage.",
    ccLabel: "Indicatif du pays",
    optLegend: "Si vous êtes en couple (facultatif)",
    addrLegend: "Adresse postale (facultatif)",
    streetLabel: "Rue et numéro",
    street2Label: "Bâtiment, appartement, chez… (facultatif)",
    zipLabel: "Code postal",
    cityLabel: "Ville",
    countryLabel: "Pays",
    email2Label: "Deuxième e-mail",
    email2Help: "Si vous souhaitez recevoir tous les deux nos e-mails.",
    phone2Label: "Deuxième portable (WhatsApp)",
    phone2Help: "Si vous souhaitez recevoir tous les deux les messages du jour du mariage.",
    privacy: "Nous utiliserons ces données uniquement pour organiser le mariage.",
    send: "Envoyer",
    sending: "Envoi en cours…",
    cancelEdit: "Annuler",
    slowWait: "Un instant, cela peut prendre quelques secondes…",
    demoNote: "Mode test : les données ne sont envoyées à personne.",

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
    nbLabel: "NB:",
    nbText: "filling in this form does not officially confirm your attendance: we only need it to collect your contact details and to let you mark the date in your calendar. You'll receive a personal invitation in the coming months, so there's still plenty of time to think about it!",
    altPhoto: "Selfie of Margaux and Henri, smiling, in a lookout above forested karst mountains",

    eventsTitle: "Schedule",
    labelWhen: "When",
    labelPlace: "Location",
    ev1Day: "Saturday, 10 July 2027",
    ev1Title: "Symbolic ceremony & reception",
    ev1When: "From the early afternoon until late at night",
    civilNote: "Preceded by the civil wedding, in a small group, that same morning, in Sébeville.",
    beforeDay: "Sunday, 11 July 2027 · The day after",
    beforeNote: "For those still around: a brunch to extend the celebration.",
    brunchTitle: "Brunch",
    brunchWhen: "Time to be confirmed",
    brunchPlace: "To be confirmed",
    altVilla: "Watercolour of the Château de Sébeville, seen from above",

    formTitle: "Your details",
    intro: "The proper invitation will follow later. In the meantime, leave us your details so we know where to send it.",
    nameLabel: "Your names",
    nameHelp: "Your first and last name, or both of yours if you're a couple (e.g. Vanessa and Marco, Vanessa and Marco Rossi or Vanessa Bianchi and Marco Rossi, whichever you prefer).",
    emailLabel: "Email",
    emailHelp: "Later on we'll send a personal link to this address so you can RSVP. You can reply and change your answer whenever you like.",
    phoneLabel: "Mobile (WhatsApp)",
    phoneHelp: "We'll only use it to send you last-minute WhatsApp messages on the wedding day.",
    ccLabel: "Country code",
    optLegend: "If you're a couple (optional)",
    addrLegend: "Home address (optional)",
    streetLabel: "Street and number",
    street2Label: "Flat, building, c/o… (optional)",
    zipLabel: "Postcode",
    cityLabel: "Town / City",
    countryLabel: "Country",
    email2Label: "Second email",
    email2Help: "If you'd both like to receive our emails.",
    phone2Label: "Second mobile (WhatsApp)",
    phone2Help: "If you'd both like to receive the messages on the wedding day.",
    privacy: "We'll only use these details to organise the wedding.",
    send: "Send",
    sending: "Sending…",
    cancelEdit: "Cancel",
    slowWait: "Just a moment, this can take a few seconds…",
    demoNote: "Test mode: your details are not sent anywhere.",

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
