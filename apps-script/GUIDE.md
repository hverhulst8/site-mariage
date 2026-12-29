# Brancher le RSVP sur le Google Sheet

Comptez environ 10 minutes, à faire une seule fois. Il faut un compte Google, de préférence celui que vous utiliserez pour tout le mariage.
Les noms des menus ci-dessous sont ceux de Google en français.

## 1. Créer le Sheet

1. Allez sur [sheets.new](https://sheets.new) et créez une feuille vide.
2. Donnez-lui un nom, par exemple **Mariage – RSVP**.

## 2. Coller le script

1. Dans la feuille, ouvrez le menu **Extensions → Apps Script**.
2. Effacez tout ce qu'il y a dans l'éditeur et collez le contenu de `apps-script/Code.gs`.
3. Enregistrez avec l'icône de disquette. Vous pouvez appeler le projet « RSVP ».

## 3. Préparer le Sheet

1. Revenez à la feuille et rechargez la page. Le menu **💍 Mariage** apparaît en haut.
2. Choisissez **💍 Mariage → Préparer le Sheet**.
3. Google demande une autorisation :
   - **Continuer**, puis choisissez votre compte ;
   - si « Google n'a pas validé cette application » s'affiche, cliquez sur **Paramètres avancés → Accéder à RSVP (non sécurisé)**. C'est votre propre script, donc c'est sans risque ;
   - **Autoriser**.
4. Relancez **Préparer le Sheet** si la première fois il s'est arrêté à l'autorisation.

La feuille a maintenant cinq onglets :

| Onglet | À quoi il sert |
|---|---|
| **Contacts** | Toujours le premier. Il se remplit tout seul avec les coordonnées laissées sur la page « save the date » (voir plus bas). |
| **Invités** | Une ligne par invitation (couple, famille, personne seule). Se remplit tout seul avec les réponses du site ; vous pouvez aussi y écrire votre liste à l'avance. |
| **Réponses** | Se remplit tout seul : une ligne par personne, enfants compris, avec samedi, dimanche et le menu du samedi soir. Si une invitation modifie sa réponse, ses lignes sont remplacées. |
| **Historique** | Toutes les réponses et modifications, dans l'ordre, pour que rien ne se perde. |
| **Récapitulatif** | Les chiffres à jour : combien de personnes présentes le samedi et le dimanche, et plus tard les réponses du site complet. |

## 4. Publier le script comme « Application Web »

1. Dans Apps Script, cliquez sur **Déployer → Nouveau déploiement**.
2. Cliquez sur la roue dentée à côté de « Sélectionner le type » et choisissez **Application Web**.
3. Réglez :
   - **Description :** RSVP
   - **Exécuter en tant que :** *Moi* (votre compte)
   - **Qui a accès :** *Tout le monde*
4. Cliquez sur **Déployer** et copiez l'**URL de l'application Web**, celle qui finit par `/exec`.

« Tout le monde » veut dire que le site peut appeler le script sans connexion. Mais le script ne répond qu'à qui a un code valide, et même alors il ne montre que les données de cette invitation.

## 5. Brancher le site

Ouvrez `js/config.js` et collez l'URL :

```js
window.RSVP_CONFIG = {
  endpoint: "https://script.google.com/macros/s/……/exec"
};
```

Mettez exactement la même adresse dans `PRODUCTION_ENDPOINT`, en haut de `tests/controle_site.py` : sinon le « Contrôle du site » devient rouge.

Tant que `endpoint` est vide, le site reste en **mode test** : tout fonctionne, mais les réponses restent dans le navigateur.

## 6. Tester

Ouvrez le site et remplissez le formulaire avec **vos propres coordonnées**. Après l'envoi :

- **Contacts** a une nouvelle ligne, avec un code dans « Code invitation » ;
- **Invités** a une ligne avec le même code et vos noms ;
- **Réponses** a une ligne par personne ;
- l'e-mail de confirmation arrive (regardez aussi dans les spams).

Modifiez ensuite votre réponse sur le site : les mêmes lignes changent, sans doublon. Pour finir, supprimez les lignes de test dans **Contacts**, **Invités**, **Réponses** et **Historique**.

## Saisir les vrais invités

Quand quelqu'un remplit le formulaire, le script cherche dans **Invités** une invitation avec les mêmes noms. S'il la trouve, il la relie sans rien y changer ; sinon, il en ajoute une avec la note « Ajouté par le site ». Vous pouvez donc écrire votre liste à l'avance (pour voir qui n'a pas encore répondu) ou laisser l'onglet se remplir tout seul.

Pour écrire une invitation vous-même, une ligne dans l'onglet **Invités** :

| Colonne | Quoi écrire |
|---|---|
| Code | Laissez-la vide, puis utilisez **💍 Mariage → Générer les codes manquants** |
| Noms | Les prénoms séparés par `;`, par exemple `Giulia; Marco`. Tels que vous les écrivez ici, les invités les verront. |
| Langue | `fr` ou `en` : la langue dans laquelle le formulaire s'ouvre pour cette invitation |
| Invités le dimanche | `oui` si l'invitation comprend aussi le brunch du dimanche, sinon `non`. Sert seulement au RSVP du site complet. |
| Notes | Seulement pour vous : jamais montré aux invités |

**Attention :** si vous changez les noms d'une invitation qui a déjà répondu, demandez-lui de répondre à nouveau, car les réponses sont liées aux noms.

**Liens personnels :** vous pouvez envoyer à chaque invitation le lien `https://<votre-domaine>/?code=CITRON-4K7#rsvp`, qui ouvre le formulaire avec le code déjà rempli. On peut aussi le transformer en QR code à imprimer sur le faire-part.

## Coordonnées de la « save the date »

Tant que le site affiche la page save the date, chaque invitation (personne seule, couple ou famille) dit si elle vient (oui / non pour le samedi et pour le dimanche), puis laisse ses noms, un e-mail, un portable et, si elle le souhaite, un deuxième e-mail et un deuxième portable (pour l'autre personne du couple). Le script les écrit dans l'onglet **Contacts**, une ligne par invitation :

| Colonne | Qui l'écrit |
|---|---|
| Date, Noms, E-mail, E-mail 2, Portable (WhatsApp), Portable 2, Langue | le script |
| Code invitation | le script, s'il est vide : le code de la ligne correspondante dans Invités. Un code déjà écrit ne change jamais |
| Notes (privées) | **vous** : le script n'y touche jamais |
| E-mail de confirmation | le script : `✓` et les adresses auxquelles il est parti, ou `⏳ à envoyer` |
| Rue et numéro, Bâtiment / appartement, Code postal, Ville, Pays | le script : l'adresse postale, **facultative** (vides si elle n'a pas été donnée) |
| Samedi 10/7, Dimanche 11/7 | le script : `Oui` ou `Non` pour chaque jour |
| Adultes, Enfants, Prénoms des enfants | le script : 2 adultes si le nom de la personne qui accompagne est rempli, sinon 1 ; le nombre d'enfants et, s'ils ont été donnés, leurs prénoms |
| Menu (personne 1), Menu (personne 2) | le script : le ou les menus du dîner du samedi de chaque adulte (`Viande`, `Poisson`, `Végétarien`, plusieurs possibles : par ex. `Viande, Poisson` ; vide s'il ne vient pas le samedi) |

- Les numéros sont déjà au format international, par exemple `+32470123456`.
- **Adresse postale** (facultative, une par invitation) : qui la commence doit écrire la rue, le code postal et la ville. Le site vérifie le format du code postal selon le pays choisi (Europe et Royaume-Uni ; en Irlande, le code postal peut manquer). Le code postal est enregistré comme texte, pour que `01000` ne perde pas ses zéros ; le pays est écrit en français. L'adresse apparaît aussi dans le récapitulatif sur le site et dans l'e-mail de confirmation, pour que l'invité puisse repérer une erreur. Si l'invité renvoie le formulaire sans adresse, les colonnes se vident.
- Si l'onglet Contacts avait été créé avec une version sans « E-mail 2 », le script insère lui-même la colonne après « E-mail » au premier envoi (ou avec **Préparer le Sheet**) : les données déjà présentes se décalent vers la droite avec leurs colonnes.
- Si quelqu'un renvoie le formulaire avec **le même e-mail principal**, sa ligne est mise à jour (Code invitation et Notes restent tels que vous les avez écrits).
- Le site se souvient des données envoyées **sur cet appareil** : en revenant sur la page, l'invité voit ce qu'il a enregistré et peut le corriger. S'il corrige aussi son e-mail, c'est la même ligne qui est mise à jour au lieu d'en créer une nouvelle. Depuis un autre téléphone ou ordinateur, le formulaire repart vide, et avec un e-mail différent une nouvelle ligne arrive.
- Chaque envoi arrive aussi dans l'**Historique** (« Nouvelles coordonnées » ou « Coordonnées mises à jour »).
- Le **Récapitulatif** contient les lignes « Formulaires reçus (save the date) », « Adresses postales reçues » et, pour chaque jour, le nombre d'**adultes** présents et absents et d'**enfants** présents. La réponse vaut pour toutes les personnes du formulaire. Il compte aussi combien d'**adultes** ont coché viande, poisson ou végétarien pour le samedi soir (d'après la colonne « Menu (samedi soir) » de Réponses ; qui a coché viande et poisson compte dans les deux lignes).
- **Repas** : le menu n'est demandé qu'à qui vient le samedi, pour chaque adulte (les enfants n'en ont pas) ; ce sont des cases à cocher : chacun peut en choisir plusieurs, au moins une (obligatoire sur le site).
- Si l'onglet Contacts manque, le script le recrée tout seul au premier envoi.
- Protection : au maximum 150 envois toutes les 10 minutes au total. Au-delà, le site demande de réessayer plus tard.

Si la feuille existait déjà avant la save the date, après avoir collé le nouveau code, relancez **💍 Mariage → Préparer le Sheet** : il ajoute l'onglet Contacts et les lignes du Récapitulatif sans toucher aux invités ni aux réponses.

### E-mail de confirmation

Dès qu'une invitation laisse ses coordonnées, le script lui envoie un e-mail de confirmation dans la langue choisie sur le site : sa réponse pour chaque jour, le récapitulatif de ce qu'elle a écrit, la date (ou « Vous allez nous manquer ! »), le conseil d'ajouter votre adresse à ses contacts et de marquer l'e-mail comme « Non spam », et le lien vers le site pour corriger.

- **Expéditeur :** le Gmail de la personne qui a publié le script, avec le nom `CONFIRM_SENDER_NAME` (en haut de `Code.gs`). Si quelqu'un répond, la réponse arrive dans ce Gmail.
- **Copie :** `CONFIRM_CC` (en haut de `Code.gs`) est une adresse toujours mise en copie, par exemple celle de votre partenaire. Vide (`''`) par défaut : pas de copie.
- **Destinataires :** l'e-mail principal et le deuxième e-mail, s'il y en a un.
- **Une seule fois par adresse :** si l'invité corrige seulement son nom, son portable ou sa présence, rien ne part (la réponse est bien mise à jour dans le Sheet). S'il change d'e-mail, l'e-mail ne part qu'à la nouvelle adresse.
- **Limite de Gmail :** environ **100 destinataires par jour**, et la copie compte. Chaque confirmation en utilise donc 1 ou 2 (une de plus avec la copie) : de 30 à 100 confirmations par jour. Quand la limite est atteinte, le contact est enregistré quand même, et la colonne « E-mail de confirmation » indique `⏳ à envoyer`.
- **Les e-mails restants :** **💍 Mariage → Envoyer les e-mails de confirmation manquants** envoie tous ceux marqués ⏳ (ou jamais partis), tant que la limite le permet. On peut le relancer autant de fois que nécessaire : il n'envoie jamais deux fois le même. Le **Récapitulatif** contient la ligne « E-mails de confirmation à envoyer ».
- **Erreurs :** si Gmail renvoie une erreur, le contact est enregistré quand même, la cellule reste ⏳ et la raison arrive dans l'**Historique** (« E-mail de confirmation non parti »).
- **Le voir avant :** **💍 Mariage → M'envoyer les e-mails de confirmation de test** vous envoie les deux versions (français, anglais), sans copie et sans ajouter de lignes dans Contacts.

**La première fois** que les e-mails servent, Google demande une nouvelle autorisation (« Envoyer des e-mails en votre nom »). Pour la donner, après avoir collé le code, lancez **M'envoyer les e-mails de confirmation de test** depuis le menu et acceptez (si « Google n'a pas validé cette application » s'affiche : **Paramètres avancés → Accéder à … (non sécurisé)**, c'est votre script). Ensuite seulement, publiez la **nouvelle version** du déploiement. Tant que l'autorisation manque, les contacts s'enregistrent quand même mais les e-mails restent ⏳ : vous les enverrez ensuite avec **Envoyer les e-mails de confirmation manquants**.

### Cagnotte (compte en banque dans l'e-mail)

Le compte pour les cadeaux n'est **jamais** écrit dans `Code.gs`, ni ailleurs dans le dépôt GitHub : il est rangé dans les réglages privés du script, et il n'apparaît que dans l'e-mail de confirmation.

1. Dans Apps Script, cliquez sur **⚙️ Paramètres du projet** (à gauche), tout en bas : **Propriétés du script → Ajouter une propriété du script**.
2. Ajoutez ces trois propriétés (le nom à gauche, exactement comme ici) :

   | Propriété | Valeur |
   |---|---|
   | `GIFT_HOLDER` | le titulaire du compte, tel qu'il est écrit à la banque |
   | `GIFT_IBAN` | l'IBAN (avec ou sans espaces) |
   | `GIFT_BIC` | le BIC |

3. **Enregistrer les propriétés du script.** Pas besoin de nouvelle version du déploiement : l'e-mail lit les propriétés à chaque envoi.
4. Vérifiez avec **💍 Mariage → M'envoyer les e-mails de confirmation de test**.

Pour retirer la cagnotte de l'e-mail, supprimez `GIFT_IBAN`. Les e-mails déjà partis ne changent pas.

Ce n'est pas un secret absolu : n'importe qui peut remplir le formulaire et recevoir l'e-mail. Mais l'IBAN n'est ni sur le site (où les robots le liraient), ni dans le dépôt, et chaque personne qui le reçoit laisse une ligne dans **Contacts**. Côté banque : un compte réservé aux cadeaux, des alertes à chaque mouvement et les prélèvements bloqués (ou seulement ceux que vous autorisez).

$1 (avant d'envoyer les RSVP)

À la fin, chaque invitation de l'onglet **Invités** doit avoir **un seul** contact, et chaque contact une seule invitation. Le lien est le **code de l'invitation**, écrit dans la colonne « Code invitation » de Contacts.

1. **Fermez la save the date** (revenez au site complet, voir le README), pour que personne n'ajoute ou ne change de coordonnées pendant que vous rangez.
2. Dans **Invités**, écrivez la liste : une ligne par invitation, prénoms séparés par `;` (`Veronica; Matteo`). Si deux invitations ont le même prénom **et sont des personnes seules**, ajoutez le nom de famille (`Matteo Neri`) : ainsi la vérification les distingue. Les couples vont bien même sans nom de famille (`Veronica; Matteo` et `Jessica; Matteo` sont différents).
3. **💍 Mariage → Vérifier les contacts.** Le script :
   - génère les codes manquants dans Invités ;
   - pour chaque contact, cherche l'invitation dont **tous** les prénoms sont présents (« Veronica et Matteo Rossi » → `Veronica; Matteo`). Si plusieurs correspondent, la plus précise gagne (plus de prénoms, puis avec le nom de famille) ;
   - colore les lignes de **Contacts** et d'**Invités** :

     | Couleur | Signification |
     |---|---|
     | 🟢 vert | relié : un contact ↔ une invitation. Le code est écrit tout seul dans « Code invitation ». |
     | 🟡 jaune | à regarder vous-même. La raison est dans la **note sur la cellule du nom** (passez la souris dessus) : doublon, couple inscrit séparément, plusieurs invitations possibles, code faux… |
     | aucune | pas de correspondance : contact sans invitation, ou invitation sans contact. |

   - dans **Invités**, à partir de la colonne F, affiche **E-mail, E-mail 2, Portable, Portable 2** lus dans Contacts grâce au code (ce sont des formules : si vous corrigez Contacts, elles se mettent à jour toutes seules). Les colonnes F–I doivent être libres.
   - à la fin, affiche un récapitulatif avec les chiffres.
4. Réglez les jaunes à la main :
   - **doublon** → supprimez la ligne en trop ;
   - **couple inscrit séparément** → déplacez l'e-mail et le portable de l'autre personne dans « E-mail 2 » et « Portable 2 » de la première ligne, et supprimez la deuxième ;
   - **contact manquant** → ajoutez la ligne (les numéros en texte : `'+33…` avec l'apostrophe devant) ;
   - **lien que le script ne trouve pas** → écrivez vous-même le code dans « Code invitation ».
5. Relancez **Vérifier les contacts** jusqu'à ce que tout soit vert.

Le script **ne supprime et ne fusionne jamais** de lignes, et **ne change jamais** un code déjà écrit dans Contacts : il se contente de le vérifier (s'il n'existe pas, s'il est sur deux lignes ou si les noms ne correspondent pas, la ligne devient jaune). Vos notes sur la cellule du nom restent : le script n'utilise que les notes qui commencent par 🔎. À chaque vérification, le script **retire d'abord toutes les couleurs et les notes 🔎** de la vérification précédente, même sur les lignes que vous avez supprimées, puis recolore : si vous videz Contacts (ou Invités) et relancez, la feuille redevient propre. Attention donc : les couleurs de fond mises à la main sous les en-têtes ne restent pas. Les codes déjà écrits dans « Code invitation », eux, restent : pour vraiment repartir de zéro pendant les tests, effacez aussi cette colonne.

## Réglages dans le script

En haut de `Code.gs` :

- `RSVP_DEADLINE = '2027-06-30'` ferme les réponses après cette date. Vide veut dire toujours ouvert.
- `CONFIRM_SENDER_NAME` est le nom de l'expéditeur des e-mails de confirmation, `CONFIRM_CC` l'adresse toujours en copie (vide = aucune). `SITE_URL` est le site cité dans l'e-mail. Les textes de l'e-mail sont dans `CONFIRM_TEXTS`, en français et en anglais.
- `MAX_FAILED_ATTEMPTS` fixe après combien de codes faux en 10 minutes le formulaire se bloque pendant quelques minutes, pour se protéger de ceux qui essaient des codes au hasard.

**Après chaque modification de `Code.gs`**, il faut publier une nouvelle version, sinon le site continue d'utiliser l'ancienne : **Déployer → Gérer les déploiements → ✏️ → Version : Nouvelle version → Déployer**. L'URL reste la même.

## Partager avec votre partenaire

Partagez la feuille comme un Google Sheet normal (**Partager**, puis **Éditeur**).
