/* =========================================================
   TEXTES DU SITE en français et en anglais.

   - Chaque clé correspond à un élément avec data-i18n="clé" dans site-complet.html
     (ou est utilisée par js/main.js).
   - Une nouvelle clé doit être ajoutée dans LES DEUX langues.
   - Les clés qui finissent par "_one" sont la version pour une seule personne
     (par ex. "thanksTitle_one" = « Votre réponse… », "thanksTitle" = « Vos réponses… »).
     Elles peuvent manquer : on utilise alors la clé normale.
   - {names} et {date} sont remplacés automatiquement.
   ========================================================= */

window.TRANSLATIONS = {
  fr: {
    /* Menu et ouverture */
    navDay: "Programme",
    navTravel: "Voyage et hébergement",
    navRsvp: "RSVP",
    kicker: "Nous nous marions",
    date: "Dimanche 19 septembre 2027",
    place: "Lerici · Golfe des Poètes",
    intro: "Nous serions heureux de célébrer avec vous au bord de la mer, en Ligurie. Vous trouverez ici toutes les informations, que nous mettrons à jour au fil du temps.",
    cta: "Confirmer votre présence",

    /* Programme */
    dayTitle: "Programme",
    labelDate: "Date",
    labelTime: "Horaire",
    labelPlace: "Lieu",
    mapLink: "Ouvrir dans Google Maps",
    ev1Day: "Dimanche 19 septembre 2027",
    ev1Title: "Cérémonie symbolique et réception",
    ev2Day: "Samedi 18 septembre 2027",
    ev2Title: "Mariage civil",
    ev2Time: "Matin",
    altVilla: "Aquarelle de la Villa Marigola et de son jardin à l'italienne, vus d'en haut",
    altCastle: "Aquarelle du château et du port de Lerici au coucher du soleil",

    /* Voyage */
    travelTitle: "Voyage et hébergement",
    travelBody: "Nous préparons nos conseils pour venir à Lerici et trouver où dormir. Revenez bientôt.",

    /* RSVP – code */
    rsvpSub: "Merci de répondre avant le [DATE].",
    altPort: "Aquarelle du port de Lerici et de son château",
    codeIntro: "Saisissez le code indiqué sur votre invitation.",
    codeLabel: "Code d'invitation",
    codeBtn: "Continuer",
    codeChecking: "Vérification…",
    errCodeEmpty: "Saisissez le code.",
    errCodeWrong: "Nous ne trouvons pas ce code. Vérifiez votre invitation et réessayez.",
    errBusy: "Trop de tentatives. Réessayez dans quelques minutes.",
    errClosed: "Les réponses sont closes. Si vous devez changer quelque chose, écrivez-nous directement.",
    errNetwork: "Problème de connexion. Réessayez dans un instant.",
    demoNote: "Mode test : les réponses restent uniquement dans ce navigateur. Codes de test :",

    /* RSVP – formulaire */
    hello: "Bonjour {names} !",
    helloSub: "Voici votre invitation personnelle.",
    already: "Vous avez déjà répondu le {date} : vous pouvez modifier vos réponses ci-dessous.",
    already_one: "Vous avez déjà répondu le {date} : vous pouvez modifier votre réponse ci-dessous.",
    notMe: "Ce n'est pas vous ? Saisir un autre code",
    part1: "Partie 1",
    part2: "Partie 2",
    q1: "Serez-vous des nôtres pour la cérémonie symbolique et la réception à la Villa Marigola ?",
    q2: "Serez-vous présents au mariage civil à Lerici ?",
    q2_one: "Serez-vous présent(e) au mariage civil à Lerici ?",
    yesOpt: "Je serai là",
    noOpt: "Je ne pourrai pas",
    /* messages sous chaque personne (Partie 1 : sunYes / sunNo ; Partie 2 : combinaison dimanche + civil du samedi ;
       les clés « Monday » datent de l'ancien programme, quand le civil avait lieu un lundi) */
    sunYes: "Youpi ! Nous avons hâte de faire la fête avec vous ! 🍋",
    sunNo: "Nous sommes tristes que vous ne puissiez pas fêter ce jour avec nous ! Pourquoi ?? 🤌🏼🤌🏼",
    msgBoth: "Génial ! On se voit samedi et dimanche !",
    msgSundayOnly: "On comprend… ça fait beaucoup ! Nous sommes ravis de vous avoir avec nous dimanche !!",
    msgMondayOnly: "Alors on se voit samedi au mariage civil !",
    msgNone: "🤌🏼🤌🏼🤌🏼🤌🏼🤌🏼🤌🏼🤌🏼🤌🏼🤌🏼 Cliquez sur « Envoyer » pour que nous enregistrions quand même votre réponse ❤",
    plusLabel: "Je viens accompagné(e) (+1)",
    plusNameLabel: "Prénom et nom de votre accompagnant(e)",
    plusDefault: "+1",
    errPlusName: "Indiquez le nom de votre accompagnant(e).",
    errAnswerAll: "Répondez pour chaque personne.",
    next: "Suivant",
    back: "Retour",
    send: "Envoyer",
    sending: "Envoi en cours…",
    slowWait: "Un instant, cela peut prendre quelques secondes…",
    errSend: "Une erreur est survenue. Réessayez dans un instant.",

    /* RSVP – merci */
    thanksTitle: "Vos réponses ont bien été enregistrées !",
    thanksTitle_one: "Votre réponse a bien été enregistrée !",
    thanksBody: "Merci d'avoir pris ce temps : nous avons hâte de fêter avec vous à Lerici 🤍",
    thanksBodyNone: "Merci de nous avoir répondu. Vous allez nous manquer ! 🤍",
    altWedding: "Aquarelle d'un mariage dans le jardin d'une villa sur le golfe de Lerici",
    imgCaption: "Cette image ne reflète pas du tout la réalité",
    editAnswers: "Modifier les réponses",
    backHome: "Retour à l'accueil",

    footer: "Avec amour, Alice & Max",
    credits: "Réalisé par Alice et Max avec l'aide de Claude",
    sourceLink: "Le code sur GitHub"
  },

  en: {
    navDay: "Schedule",
    navTravel: "Travel & stay",
    navRsvp: "RSVP",
    kicker: "We're getting married",
    date: "Sunday, 19 September 2027",
    place: "Lerici · Gulf of Poets",
    intro: "We would love to celebrate with you by the sea in Liguria. You'll find everything here, and we'll keep adding news as plans come together.",
    cta: "RSVP now",

    dayTitle: "Schedule",
    labelDate: "Date",
    labelTime: "Time",
    labelPlace: "Location",
    mapLink: "Open in Google Maps",
    ev1Day: "Sunday, 19 September 2027",
    ev1Title: "Symbolic ceremony & reception",
    ev2Day: "Saturday, 18 September 2027",
    ev2Title: "Civil wedding",
    ev2Time: "Morning",
    altVilla: "Watercolour of Villa Marigola and its Italian garden, seen from above",
    altCastle: "Watercolour of Lerici castle and harbour at sunset",

    travelTitle: "Travel & stay",
    travelBody: "We're putting together tips on getting to Lerici and where to stay. Check back soon.",

    rsvpSub: "Please reply by [DATE].",
    altPort: "Watercolour of Lerici harbour and castle",
    codeIntro: "Enter the code printed on your invitation.",
    codeLabel: "Invitation code",
    codeBtn: "Continue",
    codeChecking: "Checking…",
    errCodeEmpty: "Please enter your code.",
    errCodeWrong: "We can't find this code. Please check your invitation and try again.",
    errBusy: "Too many attempts. Please try again in a few minutes.",
    errClosed: "Replies are now closed. If you need to change something, please write to us directly.",
    errNetwork: "Connection problem. Please try again shortly.",
    demoNote: "Test mode: answers stay in this browser only. Test codes:",

    hello: "Hi {names}!",
    helloSub: "Here is your personal invitation.",
    already: "You already replied on {date}: you can change your answers below.",
    already_one: "You already replied on {date}: you can change your answer below.",
    notMe: "Not you? Enter another code",
    part1: "Part 1",
    part2: "Part 2",
    q1: "Will you join us for the symbolic ceremony and reception at Villa Marigola?",
    q2: "Will you attend the civil wedding in Lerici?",
    yesOpt: "Attending",
    noOpt: "Not attending",
    sunYes: "Hooray! We can't wait to celebrate with you! 🍋",
    sunNo: "We're sad you can't be there to celebrate with us! Why?? 🤌🏼🤌🏼",
    msgBoth: "Lovely! See you on Saturday and Sunday!",
    msgSundayOnly: "We understand… it's a lot! We're so happy you'll be with us on Sunday!!",
    msgMondayOnly: "Then see you on Saturday at the civil ceremony!",
    msgNone: "🤌🏼🤌🏼🤌🏼🤌🏼🤌🏼🤌🏼🤌🏼🤌🏼🤌🏼 Please click \"Send\" so we still register your answer ❤",
    plusLabel: "I'm bringing a guest (+1)",
    plusNameLabel: "Your guest's full name",
    plusDefault: "+1",
    errPlusName: "Please enter your guest's name.",
    errAnswerAll: "Please answer for each person.",
    next: "Next",
    back: "Back",
    send: "Send",
    sending: "Sending…",
    slowWait: "Just a moment, this can take a few seconds…",
    errSend: "Something went wrong. Please try again shortly.",

    thanksTitle: "Your answers have been registered!",
    thanksTitle_one: "Your answer has been registered!",
    thanksBody: "Thank you for taking the time — we can't wait to celebrate with you in Lerici 🤍",
    thanksBodyNone: "Thank you for letting us know. We'll miss you! 🤍",
    altWedding: "Watercolour of a wedding in the garden of a villa on the Gulf of Lerici",
    imgCaption: "This image does not reflect reality at all",
    editAnswers: "Change my answers",
    backHome: "Back to home",

    footer: "With love, Alice & Max",
    credits: "Made by Alice and Max with help from Claude",
    sourceLink: "The code on GitHub"
  }
};
