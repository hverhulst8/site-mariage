# Notes pour Claude

Site de mariage de l'utilisateur (dépôt `hverhulst8/site-mariage`, privé), adapté du site d'Alice & Max (`abiolchi/matrimonio-sito`, remote `upstream`). Ne jamais pousser vers `upstream`.
Noms et dates de l'utilisateur (Margaux & Henri) : `index.html` (la save the date, en ligne) a déjà été mis à jour. `site-complet.html` (caché) a encore le contenu d'Alice & Max (Lerici) en attendant d'être personnalisé à son tour — voir README.md, « À personnaliser ».
Contenu actuel de la save the date (Margaux & Henri, Sébeville, Normandie) :
- **Samedi 10/7/2027, Château de Sébeville :** 13h accueil des invités, 15h cérémonie laïque & mariage civil, 17h cocktail et dîner du soir.
- **Dimanche 11/7/2027, Château de Sébeville :** à partir de 10h, brunch.
- Dans le code du RSVP, `mon`/`monday`/`msgMondayOnly` désigne **la deuxième question** et `sun`/`sunday` **la première** (noms restés du site d'origine) : ne pas les renommer, c'est le format échangé entre le site et le Sheet. Dans le Sheet, première = samedi (colonne D de Réponses), deuxième = dimanche, brunch (colonne E). `site-complet.html` pose encore les anciennes questions (dimanche 19/9, civil) : à adapter avant de l'ouvrir, sinon les réponses iraient dans la mauvaise colonne.
- L'onglet Réponses est aussi rempli par la save the date : si le RSVP du site complet sert un jour, `save_` remplace toutes les lignes du code, **enfants compris** (il ne les connaît pas).

Lire aussi README.md et apps-script/GUIDE.md.

## État actuel : page « Save the date »
- `index.html` est pour l'instant une save the date qui recueille la présence et les coordonnées, **un formulaire par invitation** (personne seule ou couple). D'abord « Serez-vous des nôtres ? » : oui / non obligatoire pour le samedi (`sat`) et pour le dimanche (`sun`), la même réponse pour les deux personnes. Puis « Prénom & Nom », e-mail, « Numéro de téléphone (WhatsApp) » (sans texte d'aide) ; en option, sous « Si vous venez accompagné (facultatif) », les mêmes trois cases pour la personne qui accompagne (`name2`, `email2`, `phone2`). Pas de bouton « ajouter une autre personne ».
  `name2` n'est pas envoyé à part : il part avec le premier nom dans `name` (« Nom 1 & Nom 2 », colonne « Noms » du Sheet, script inchangé) ; sur l'appareil, `stdContact` garde `name` et `name2` séparés pour « Modifier ma réponse ».
  `name2` devient obligatoire si `email2` ou `phone2` est rempli : il sert à compter les présents (`people` = 1 ou 2).
  Puis « Nombre d'enfants » (`kids`, 0 à 10, comme `MAX_KIDS` dans Code.gs) et, seulement s'il y en a, « Prénoms des enfants » (`kids-names`, facultatif).
  Puis le bloc « Repas » (`#meal-box`), visible seulement si l'invitation vient le samedi : « Menu de {nom} » / « Dîner du samedi », cases à cocher Viande / Poisson / Végétarien, **plusieurs choix possibles** (dit dans « Dîner du samedi · plusieurs choix possibles ») (`meal1`, et `meal2` si `name2` est rempli), seulement si samedi = oui, au moins une **obligatoire** alors ; pas de menu pour les enfants. Pas de case « allergies » (retirée à la demande de l'utilisateur). Le terme « préférence alimentaire » a été écarté : c'est un choix de menu, pas une préférence.
  Légendes des parties facultatives dans la police du texte d'introduction du bloc. Plus de mention « Mode test » sous le formulaire : rien ne montre à l'écran si l'`endpoint` est vide.
  Puis « Adresse postale » (facultative, mais sans le mot), sans explication : rue, bâtiment/appartement, code postal, ville, pays (Europe + Royaume-Uni, noms via `Intl.DisplayNames`, pays de départ fr → BE, en → GB).
  Tout ou rien : si un des champs est rempli, il faut rue, code postal (format par pays dans `ZIP_FORMATS` ; IE peut manquer) et ville. Payload `address: { street, street2, zip, city, country }` ou `null`.
  Les codes pays de `ZIP_FORMATS` (site) et de `COUNTRY_NAMES_FR` (Code.gs) doivent coïncider : le contrôle le vérifie.
  Après l'envoi, les données restent dans `localStorage` (`stdContact`) : à une visite suivante depuis le même appareil, on voit le récapitulatif avec « Modifier ma réponse ». Les données ne sont jamais relues depuis le Sheet (personne ne doit pouvoir voir les coordonnées des autres).
  En haut, une barre fixe (`.std-bar`, sticky) avec « M & H » et les langues. Pour déplacer le curseur sur un champ, utiliser `focusInView()` (il l'amène au milieu de l'écran) : avec un simple `focus()`, Chrome le laisse sous la barre.
  Colonne de gauche : « Programme », puis l'aquarelle du château (`.std-venue`, `chateau-lumiere-reflets.jpg`, même largeur que les blocs), puis les deux blocs l'un sous l'autre (`.std-days`), fond `--std-bloc` (#FFFFFD, crème presque blanc, le même que « Vos coordonnées ») : le jour en titre, puis une grille « heure | séparateur | ce qui se passe » à colonnes de largeur fixe (`.std-day-list`), pour que les séparateurs soient alignés dans et entre les blocs ; séparateur `.std-sep` = petite fleur de pommier blanche seule (SVG dans le CSS) ; clés `…Time` + texte dans les traductions ; puis la phrase « Nous serions ravis… », la photo de Margaux et Henri, et en dessous celle du couple masqué au musée (`margaux-henri-masque.jpg`, photo entière, même largeur et même cadre jaune). Colonne de droite : le titre « Confirmez votre présence » (`#std-title`, même style que « Programme » et en face, hors du bloc), puis le bloc du formulaire ; plus de « NB » au-dessus. Entre les deux colonnes : une banderole de pommier en fleurs (`.std::before`, `assets/img/frise-pommier-verticale.png`, frise aquarelle tournée d'un quart de tour, qui se raccorde en haut et en bas et se répète du haut au bas des blocs ; cachée quand les colonnes passent l'une sous l'autre, ≤ 860 px).
  Pied de page : cinq icônes SVG écrites dans `index.html` (`.symbols`) : coquille Saint-Jacques, vache normande, château de Sébeville (`.big`, d'après l'aquarelle), mouton de pré-salé, fleur de pommier.
  Ses fichiers : `css/save-the-date.css` (après `css/style.css`), `js/save-the-date-i18n.js` (`window.STD_TRANSLATIONS`), `js/save-the-date.js`, photos `assets/img/margaux-henri.jpg` et `assets/img/margaux-henri-masque.jpg`.
- Le site complet est dans `site-complet.html` (aucun lien depuis la save the date). Ne pas le modifier tant qu'il reste caché, sauf demande.
- Pour revenir au site complet : `git mv index.html save-the-date.html` et `git mv site-complet.html index.html` (voir README).
- Envoi : POST `{ action: "contact", name, names: [..], people: 1|2, kids: 0–10, kidsNames, attendance: { sat: bool, sun: bool }, meals: [["meat", "fish"], ["veg"]] (une liste par nom, [] si pas le samedi), email, email2, phones: ["+32…"], lang, website, previousEmail? }` (previousEmail si l'e-mail enregistré sur l'appareil a changé) vers l'`endpoint` de `js/config.js` ; endpoint vide = faux envoi.
  Numéros : indicatifs IT BE FR UK US PL NL CH (celui de départ selon la langue de la page : fr → BE, en → UK), chiffre national retiré (0, ou 1 pour les États-Unis ; en Italie le 0 reste), enregistrés comme `+32470123456`.
- `Code.gs` : `doPost` envoie `action === 'contact'` à `saveContact_`, qui écrit dans l'onglet **Contacts** (toujours le premier ; colonne « Notes (privées) » réservée à l'utilisateur ; « Code invitation » rempli par le script s'il est vide, jamais changé ensuite), colonnes Date | Noms | E-mail | E-mail 2 | Portable (WhatsApp) | Portable 2 | Langue | Code invitation | Notes (privées) | E-mail de confirmation | Rue et numéro | Bâtiment / appartement | Code postal | Ville | Pays (K–O, `ADDRESS_COLUMN`) | Samedi 10/7 | Dimanche 11/7 | Adultes | Enfants | Prénoms des enfants (P–T, `ATTENDANCE_COLUMN` : Oui / Non, Oui / Non, 1 ou 2, 0 à 10, texte) | Menu (personne 1) | Menu (personne 2) (U–V, `MEAL_COLUMN`, noms des menus dans `MEAL_NAMES` : Viande / Poisson / Végétarien, plusieurs par cellule « Viande, Poisson » ; un menu absent reste vide, une valeur inconnue est refusée ; le Récapitulatif compte avec `*Viande*`) ; met à jour la ligne si l'e-mail principal (ou previousEmail) existe déjà (E-mail 2 ne compte pas pour les doublons) ; au maximum 150 envois toutes les 10 minutes, ligne dans l'Historique.
  Puis `recordAnswers_` met à jour **Invités** (relie à une invitation de la liste avec les mêmes noms via `linkContacts_`, sinon en crée une, note `AUTO_NOTE` « Ajouté par le site ») et **Réponses** (une ligne par personne, enfants compris, colonne H « Enfant », colonne I « Menu (samedi soir) », vide pour les enfants ; lignes remplacées à chaque modification). Une erreur ici n'empêche pas l'enregistrement du contact (Historique). Le Récapitulatif compte d'après Réponses.
  Puis `confirmContact_` envoie l'**e-mail de confirmation** (MailApp, depuis le Gmail de qui a publié le script, nom `CONFIRM_SENDER_NAME`, `CONFIRM_CC` = copie facultative, vide par défaut) seulement aux adresses pas encore confirmées, dans la langue du site, avec la présence et une phrase selon la réponse (`date`, `dateSat`, `dateSun`, `dateNo`) ; une réponse modifiée ne renvoie pas d'e-mail ; colonne J « E-mail de confirmation » = `✓ adresses` ou `⏳ à envoyer`.
  Limite Gmail ~100 destinataires/jour (la copie compte) : si elle est atteinte ou si Gmail renvoie une erreur, le contact est enregistré quand même et reste ⏳ ; menu « Envoyer les e-mails de confirmation manquants » (`sendMissingConfirmations`). Le menu « M'envoyer les e-mails de confirmation de test » envoie les 2 langues à qui a publié le script (sert aussi à donner l'autorisation MailApp).
  Cagnotte : l'e-mail ajoute titulaire / IBAN / BIC lus dans les **Propriétés du script** (`GIFT_HOLDER`, `GIFT_IBAN`, `GIFT_BIC`, `giftAccount_`) ; sans `GIFT_IBAN`, rien. **Ne jamais écrire l'IBAN dans le dépôt** (ni code, ni doc, ni tests), ni sur le site.
  Dans les contrôles, Gmail est simulé (`window.MailApp` dans `FAKE_SHEETS_JS`) : ne jamais envoyer de vrais e-mails pendant les tests.

## Contexte et décisions prises
- But : d'abord le RSVP, puis ajouter des informations au fur et à mesure (voyage, hébergement…).
- Langues : français (par défaut) et anglais. L'italien du site d'origine a été retiré. Chaque nouveau texte doit exister dans les deux langues.
- Code, commentaires, documentation, noms d'onglets et de colonnes du Sheet : en français.
- Hébergement : GitHub Pages (branche `main`, racine) ou Cloudflare Pages / Netlify si le dépôt reste privé. Le fichier `CNAME` (contrôlé par `SITE_DOMAIN` dans `tests/controle_site.py`) contient le domaine de l'utilisateur, `margauxethenri2027.fr` (aussi `SITE_URL` dans `Code.gs`).
  Le site est servi depuis la racine du domaine : chemins toujours relatifs.
  `staticwebapp.config.json` est un reste d'une ancienne idée Azure et peut être supprimé.
- Style « Citrons » (méditerranéen et élégant). Palette et polices dans `css/style.css` `:root`.
  Les aquarelles sont dans `assets/img/` ; celle du bocage du Cotentin (`bocage-cotentin.jpg`, format paysage) est en transparence (~30 %) seulement dans le hero (`css/style.css`, commun avec `site-complet.html`). Au-dessus du nom : les deux huîtres gravées (`assets/huitres.png`, traits bleu marine sur fond transparent, aussi en favicon `assets/huitres-favicon.png`) ; trois vaguelettes en SVG dessous, affichées ou non selon l'option `data-vagues` du `<svg class="std-huitres">` (`"true"` : affichées).
- RSVP personnalisé, sans Tally :
  - code personnel par invitation (`CITRON-4K7`), aussi via le lien `?code=…` ;
  - données dans un Google Sheet + Apps Script (`apps-script/Code.gs`), avec les onglets Invités, Réponses (une ligne par personne, remplacées à chaque modification), Historique et Récapitulatif ;
  - `js/config.js` → `endpoint` vide = mode test avec des invités fictifs (`DEMO_GUESTS` dans `js/main.js` ; plus aucun invité de test dans le Sheet).
  - Le déroulé reprend l'ancien formulaire Tally d'Alice & Max :
    1. Partie 1 (dimanche) : oui/non par personne ; sous chaque personne apparaît un encadré jaune (sunYes / sunNo « Pourquoi ?? 🤌🏼 »). Pas de message libre.
    2. Partie 2 (civil) : seulement si l'invitation a « oui » dans la colonne D d'Invités (« Invités le dimanche ») ; sous chaque personne, un message selon sa combinaison dimanche + civil (msgBoth / msgSundayOnly / msgMondayOnly / msgNone).
    +1 : chaque invitation d'une seule personne peut cocher « +1 » et écrire le nom de l'accompagnant (obligatoire).
      Coché dans la Partie 1 → le +1 vient dimanche (pas de oui/non) ; dans la Partie 2, il a sa propre ligne oui/non pour le civil.
      Pas coché dans la Partie 1 → dans la Partie 2 la case réapparaît : si elle est cochée, le +1 vient seulement au civil.
      La case est pâle et bloquée tant que l'invité n'a pas répondu « Je serai là » à cet événement ; s'il passe à « non », elle se décoche toute seule. Dans Réponses, c'est une ligne de plus avec « Oui » dans la colonne G « +1 (accompagnant) ».
    3. Merci : symboles de Lerici en SVG et l'aquarelle avec la légende « ne reflète pas du tout la réalité ».
- Menu « Vérifier les contacts » (`checkContacts` → `linkContacts_`, fonction pure testable hors de Google) : relie Contacts ↔ Invités 1 à 1 par le code.
  Vert seulement si tous les prénoms de l'invitation sont dans le contact, que l'invitation est la plus précise (plus de prénoms, puis plus de mots) et qu'elle est unique dans les deux sens ; sinon jaune avec une note 🔎 sur le nom.
  À chaque passage, retire d'abord les couleurs et les notes 🔎 de toutes les lignes (même vides), puis recolore. Ne supprime/fusionne pas de lignes, ne change pas les codes déjà écrits ; dans Invités, colonnes F–I = formules INDEX/MATCH sur Contacts.
- Formules du Récapitulatif : séparateur « ; » (Sheet en français) et noms d'onglets avec accents entre apostrophes (`'Invités'!A2:A`).
- Sécurité : la liste n'est jamais dans le code du site ; les codes sont aléatoires ; blocage après 50 codes faux en 10 minutes ; champ piège pour les robots ; textes protégés contre l'interprétation comme formules.

## Règles
- Chaque Pull Request vers main doit passer le **« Contrôle du site »** (`.github/workflows/controle-site.yml` → `tests/controle_site.py`, Python + Playwright, réseau Google simulé). Si tu changes un comportement (textes, indicatifs, champs, ID des éléments, règles de « Vérifier les contacts »), mets aussi à jour les contrôles et lance-les en local avant le push.
- Site statique, sans framework ni étape de build. HTML/CSS/JS simples.
- Textes seulement dans `js/i18n.js` / `js/save-the-date-i18n.js` (pas écrits à la main dans le HTML s'ils ont un `data-i18n` ; le texte de secours dans le HTML = la version française).
- `index.html` doit aussi fonctionner ouvert par double-clic (pas de fetch de fichiers locaux).
- Données qui viennent du Sheet (noms) → toujours `textContent`, jamais `innerHTML`.
- Accessibilité : labels sur les champs, boutons ≥ 44 px, bon contraste, fonctionner sur téléphone.
- Réponds en français.
- Git : une branche par sujet partie de `main` à jour ; commits et Pull Requests seulement quand l'utilisateur le demande.

## Tester sans toucher au vrai Sheet
Le vrai Google Sheet contient (ou contiendra) les vraies données des invités : **ne jamais** l'utiliser pour les tests.
1. **Site** (textes, graphisme, formulaire) : `tests/controle_site.py` avec le réseau Google simulé, et à la main le mode test
   (`endpoint: ""` dans `js/config.js`). Pour tester dans le navigateur en local, servir avec
   `python3 -m http.server` et, si tu changes un JS, changer d'hôte (`localhost` ↔ `127.0.0.1`) ou recharger sans cache : le navigateur garde les anciens JS.
2. **Script** (`Code.gs`) : la logique pure se teste hors de Google (voir `linkContacts_` et le faux Sheet dans `tests/controle_site.py`).
   Pour le reste, l'utilisateur teste sur une **copie du Sheet** avec son déploiement de test ; l'adresse de test va dans `js/config.js` seulement en local.
3. **Test final sur le vrai Sheet** : avec l'invitation du couple lui-même, pas avec celle de vrais invités.
- `tests/controle_site.py` a `PRODUCTION_ENDPOINT` : le contrôle est rouge si `js/config.js` n'a pas exactement cette adresse. Les deux contiennent l'adresse du vrai Sheet depuis le 19/12/2026 : le formulaire ouvert en local écrit donc aussi dans le vrai Sheet.
  Si l'utilisateur crée exprès un nouveau déploiement, il faudra mettre à jour les deux.
- Ne jamais envoyer de données de test à l'endpoint réel sans le demander à l'utilisateur.

## Rappels à l'utilisateur après chaque modification
Chaque fois que tu modifies le site ou le script, termine ta réponse par un bloc **« ⚠️ À retenir »** avec les actions manuelles,
selon les fichiers modifiés (les mêmes que `tests/rappels.py` écrit en commentaire dans les Pull Requests ; tu peux le lancer avec
`python3 tests/rappels.py` pour avoir la liste) :
- `apps-script/Code.gs` → tester sur une copie du Sheet ; coller le code dans **Extensions → Apps Script** ; publier une
  **Nouvelle version** du déploiement existant (jamais « Nouveau déploiement », qui change l'adresse) ; recharger le Sheet ; si les onglets/colonnes changent,
  **Préparer le Sheet**. Si le site et le script changent ensemble : script publié **avant** la fusion.
- `js/config.js` → doit contenir la vraie adresse (ou mettre aussi à jour `PRODUCTION_ENDPOINT`).
- `CNAME` → même domaine dans GitHub Settings → Pages et dans `SITE_DOMAIN` ; DNS prêts **avant** la fusion ; puis Enforce HTTPS.
- Site → après la fusion, vérifier le vrai site en navigation privée / depuis le téléphone (cache) ; textes dans les deux langues ; remettre la vraie adresse si on a testé en mode test.
Si tu ajoutes un nouveau type de modification avec des actions manuelles, ajoute-le aussi à `tests/rappels.py`.
