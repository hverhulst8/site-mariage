# Site de mariage · save the date + RSVP

Site de mariage avec les informations pour les invités et un RSVP personnalisé, en français (langue par défaut) et en anglais.
Il est adapté du site d'Alice & Max ([abiolchi/matrimonio-sito](https://github.com/abiolchi/matrimonio-sito)) : la save the date (`index.html`) a déjà les noms et le programme de Margaux & Henri ; le site complet (`site-complet.html`, caché) a encore les textes, dates, lieux et photos d'Alice & Max, à remplacer par les vôtres (voir « À personnaliser » ci-dessous).
Le style est « Citrons » : crème, bleu mer, accent jaune citron, polices Cormorant Garamond et Jost, aquarelles de Lerici.

Programme actuel de la save the date (Margaux & Henri) :
- **Samedi 10/7, Château de Sébeville :** 13h accueil des invités, 15h cérémonie laïque & mariage civil, 17h cocktail et dîner du soir
- **Dimanche 11/7, Château de Sébeville :** à partir de 10h, brunch


## À personnaliser

| Quoi | Où |
|---|---|
| Prénoms, dates, lieux, programme, textes | `js/save-the-date-i18n.js` et `js/i18n.js` (en français **et** en anglais), plus les quelques textes écrits en dur dans `index.html` et `site-complet.html` (prénoms, date, lieux, liens Google Maps, `<title>`) |
| Photos et aquarelles | `assets/img/` (garder les mêmes noms, ou changer les chemins dans le HTML et `css/style.css`) |
| Adresse de votre Google Sheet | `js/config.js` **et** `PRODUCTION_ENDPOINT` dans `tests/controle_site.py` (déjà remplis ; vide = mode test) |
| Nom de l'expéditeur, copie et textes des e-mails de confirmation | en haut de `apps-script/Code.gs` (`CONFIRM_SENDER_NAME`, `CONFIRM_CC`, `CONFIRM_TEXTS`) |
| Domaine | fichier `CNAME`, `SITE_DOMAIN` dans `tests/controle_site.py`, `SITE_URL` dans `Code.gs` (`margauxethenri2027.fr`) |
| Lien « Le code sur GitHub » du pied de page | `index.html` et `site-complet.html` |


## Pour l'instant : page « Save the date »

Pour le moment, `index.html` est une page **save the date** qui recueille la présence (oui / non pour le samedi et pour le dimanche) et les coordonnées, avec un formulaire par invitation (personne seule ou couple) : noms, e-mail, portable WhatsApp et, en option, un deuxième e-mail et un deuxième portable pour l'autre personne du couple, ainsi que l'adresse postale. Les coordonnées arrivent dans l'onglet **Contacts** du Google Sheet, et le script envoie tout de suite un **e-mail de confirmation** (depuis le Gmail de la personne qui a publié le script ; détails dans `apps-script/GUIDE.md`, « E-mail de confirmation »).
Après l'envoi, les données restent aussi dans le navigateur de l'invité : en revenant sur la page depuis le même appareil, il voit ce qu'il a enregistré et peut le corriger.
Le site complet (programme, voyage, RSVP) est dans `site-complet.html` : il n'a pas de lien depuis la save the date, mais qui connaît l'adresse peut encore l'ouvrir.

```
index.html                 save the date : hero, programme + photo, formulaire de coordonnées
css/save-the-date.css      style en plus (se charge après css/style.css)
js/save-the-date-i18n.js   textes de la save the date en français et en anglais
js/save-the-date.js        changement de langue + vérification des numéros + envoi
assets/img/margaux-henri.jpg la photo du couple (1600×904)
assets/img/margaux-henri-masque.jpg  la photo du couple masqué au musée, sous la première (1536×1678, entière)
assets/img/frise-pommier-verticale.png  banderole de pommier en fleurs entre les deux colonnes (se répète verticalement)
site-complet.html          le site complet
```

### Revenir au site complet

Quand c'est le moment d'ouvrir le RSVP :

```bash
git mv index.html save-the-date.html
git mv site-complet.html index.html
```

Puis commit et push. Il n'y a rien d'autre à changer : le script Google gère à la fois le RSVP et les coordonnées.

## Comment fonctionne le RSVP

```
Site statique (GitHub Pages)  ──code invitation──▶  Google Apps Script  ──▶  Google Sheet
     index.html, css, js      ◀── noms, réponses ──   (apps-script/Code.gs)     Invités / Réponses / Récapitulatif
```

- Chaque invitation a un **code personnel** (par ex. `CITRON-4K7`) qui sert de mot de passe.
- Avec le code, le formulaire salue les invités par leur prénom et demande une réponse pour chaque personne. La Partie 2 (civil) n'apparaît que pour les invitations qui la prévoient.
- Qui a déjà répondu retrouve ses réponses et peut les modifier.
- La liste des invités est **seulement dans le Google Sheet**, jamais dans le code du site.

## Structure

```
index.html                 pour l'instant la save the date (voir ci-dessus)
site-complet.html          site complet : hero, programme, voyage, RSVP
css/style.css              style ; couleurs et polices dans :root
js/config.js               adresse du script Google (vide = mode test)
js/i18n.js                 TOUS les textes du site complet, en français et en anglais
js/main.js                 changement de langue + logique du RSVP
assets/img/                aquarelles optimisées pour le web
assets/huitres.png         les deux huîtres gravées au-dessus du nom (save the date)
assets/huitres-favicon.png favicon de la save the date
assets/huitre.jpg          ancien favicon, encore utilisé par site-complet.html
apps-script/Code.gs        script à coller dans le Google Sheet
apps-script/GUIDE.md       guide pas à pas pour brancher le Sheet
tests/controle_site.py     contrôles automatiques (GitHub les lance à chaque Pull Request)
tests/rappels.py           rappels « À retenir » écrits dans les Pull Requests
.github/workflows/         le pipeline GitHub Actions
```

Aucun build n'est nécessaire. Pour voir le site sur votre ordinateur, il suffit d'ouvrir `index.html` (la save the date) ou `site-complet.html` dans le navigateur.

## Mode test

Tant que `js/config.js` contient `endpoint: ""`, la save the date fait semblant d'enregistrer les coordonnées (elle ne les envoie à personne) et le formulaire RSVP utilise des invités fictifs, avec des réponses qui restent dans le navigateur :

| Code | Invités | Langue | Civil |
|---|---|---|---|
| `CITRON-4K7` | Giulia, Marco | fr | oui |
| `VAGUE-9RT` | Claire | fr | oui |
| `VILLA-2G3` | Alice | en | non |
| `VOILE-3MX` | Luca, Sara, Tommaso | fr | oui |
| `SOLEIL-8PW` | Emma, James | en | oui |

Pour brancher votre vrai Google Sheet, suivez **`apps-script/GUIDE.md`**.

## Modifier les textes

Les textes de la save the date sont dans `js/save-the-date-i18n.js`, ceux du site complet dans `js/i18n.js`. Chaque élément du HTML avec `data-i18n="clé"` y prend son texte, dans la langue choisie. Une nouvelle clé doit être ajoutée en **français et en anglais**. Les clés `…_one` sont la version pour une seule personne (facultatives).

La langue de départ est choisie dans cet ordre :

1. `?lang=en` dans l'adresse ;
2. le choix fait par l'invité avec les boutons, pendant la même visite ;
3. la langue de l'invitation, après avoir saisi le code (même si l'invité avait choisi une autre langue lors d'une visite précédente) ;
4. la dernière langue utilisée dans ce navigateur, puis la langue du navigateur ;
5. le français.

**Lien personnel à envoyer aux invités :** `https://<votre-domaine>/?code=CITRON-4K7#rsvp`

## Contrôle automatique des Pull Requests

À chaque Pull Request vers `main`, GitHub lance le **« Contrôle du site »** (`.github/workflows/controle-site.yml`), qui ouvre les pages dans un vrai navigateur et vérifie :

- que `js/config.js` contient l'adresse du **vrai** déploiement du script Google (la même que `PRODUCTION_ENDPOINT`, vide pour l'instant) ;
- que chaque image, CSS et script cité existe, et que chaque texte existe en français et en anglais ;
- la save the date et le site complet dans les deux langues, sur ordinateur et sur téléphone : aucune erreur JavaScript, aucun texte vide, images chargées, pas de défilement horizontal ;
- le formulaire de coordonnées (numéros de test de plusieurs pays, erreurs, envoi, récapitulatif à la visite suivante) ;
- le RSVP du site complet avec un invité fictif ;
- que `apps-script/Code.gs` n'a pas d'erreur de syntaxe, « Vérifier les contacts » sur les cas typiques et les e-mails de confirmation (à qui ils partent, copie, limite de Gmail, menu des e-mails manquants).

Le réseau vers Google est simulé : **aucune donnée n'arrive dans le vrai Sheet** et **aucun e-mail ne part vraiment**. Coche verte = on peut fusionner ; rouge = sur la page de la Pull Request, **Checks → Contrôle du site** donne la liste des ✗.

**Pour rendre le contrôle obligatoire avant la fusion** (une seule fois, sur GitHub) :
1. **Settings → Branches → Add branch ruleset** (ou *Add classic branch protection rule*), pour la branche `main`.
2. Activez **Require status checks to pass** et ajoutez **« Contrôle du site »** (il apparaît dans la liste après avoir tourné au moins une fois).
3. Enregistrez. À partir de là, le bouton de fusion reste bloqué tant que le contrôle n'est pas vert.

Pour le lancer sur votre ordinateur (Python 3.8 ou plus récent) :

```bash
python3 -m venv .venv && .venv/bin/pip install playwright==1.48.0 && .venv/bin/playwright install chromium
.venv/bin/python tests/controle_site.py
```

Sous Windows, remplacez `.venv/bin/` par `.venv\Scripts\`.

### 📋 Les rappels dans la Pull Request

Dans la même Pull Request, GitHub écrit aussi un **commentaire « À retenir pour cette modification »** (et un avertissement jaune parmi les contrôles) avec ce qu'il faut faire **à la main**, selon les fichiers modifiés : par exemple, si `apps-script/Code.gs` change, le coller dans Apps Script et publier une nouvelle version du déploiement. Le commentaire se met à jour à chaque nouveau push. Pour le voir en local : `python3 tests/rappels.py`.

## Tester les modifications sans toucher aux vraies données

Quand le Google Sheet contient les vrais invités, **ne l'utilisez pas pour vos tests** :

1. **Modifications du site** (textes, graphisme, formulaire) : le « Contrôle du site » suffit, plus le **mode test** à la main : dans `js/config.js`, mettez `endpoint: ""` **seulement sur votre ordinateur** et ouvrez la page par double-clic. Avant le commit, remettez la vraie adresse (si vous oubliez, le contrôle devient rouge).
2. **Modifications du script** (`Code.gs`) : dans le vrai Sheet, **Fichier → Créer une copie** (par ex. « Mariage – TESTS ») ; dans la copie, **Extensions → Apps Script → Déployer → Nouveau déploiement** (Application Web) : c'est une adresse réservée aux tests. Collez-y le nouveau code, mettez cette adresse dans `js/config.js` seulement en local et testez tout. Quand ça marche : code dans le vrai Sheet + **nouvelle version** du vrai déploiement, et la vraie adresse remise dans `config.js`.
3. **Test final sur le vrai Sheet** : avec **votre propre** invitation (vos deux prénoms dans Invités), pas avec celle d'un invité.

## Mise en ligne

### GitHub Pages (gratuit avec un dépôt public)

1. Push sur GitHub.
2. Dans le dépôt : **Settings → Pages → Build and deployment**. Choisissez *Source : Deploy from a branch*, *Branch : `main`* et le dossier `/ (root)`.
3. Une minute plus tard, le site est sur `https://<utilisateur>.github.io/<dépôt>/`.

Le code du site sera visible par tout le monde, mais il ne contient aucune donnée privée : la liste des invités est dans le Google Sheet.
Avec un dépôt **privé**, GitHub Pages demande un compte payant (GitHub Pro).

**Autre solution, en gardant le dépôt privé :** Cloudflare Pages ou Netlify, gratuits eux aussi. Il suffit de relier le dépôt GitHub, sans aucune commande de build.

### Domaine personnalisé

Le fichier `CNAME` à la racine du dépôt indique à GitHub Pages quel domaine utiliser. Il contient `margauxethenri2027.fr`. Pour changer de domaine, modifiez-le en même temps que `SITE_DOMAIN` dans `tests/controle_site.py` et `SITE_URL` dans `Code.gs`.
Pensez à activer le renouvellement automatique du domaine : sinon quelqu'un d'autre pourrait le racheter, et les liens déjà envoyés mèneraient chez lui.

Pour le brancher, **dans cet ordre** :
1. Chez votre registrar, dans le DNS du domaine :
   - quatre enregistrements `A` pour le domaine principal (`@`) : `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` ;
   - un enregistrement `CNAME` pour `www` vers `<utilisateur>.github.io` (par ex. `hverhulst8.github.io`) ;
   - supprimez les éventuels enregistrements `A`/`CNAME` « de parking » mis par le registrar.
2. Sur GitHub, dans les paramètres de **votre compte** (pas du dépôt) : **Settings → Pages → Add a domain** → votre domaine,
   ajoutez l'enregistrement `TXT` qu'il affiche et cliquez sur **Verify**. Ainsi personne d'autre ne peut utiliser le domaine avec son propre site GitHub.
3. Fusionnez la Pull Request avec le fichier `CNAME` (ou, dans le dépôt, **Settings → Pages → Custom domain**).
4. Dans **Settings → Pages**, attendez que la vérification DNS soit verte (de quelques minutes à quelques heures), puis cochez **Enforce HTTPS**.

L'ancienne adresse `<utilisateur>.github.io/<dépôt>/` redirige toute seule vers le domaine. Le script Google et `js/config.js` ne changent pas.

## À faire

- [x] Save the date (`index.html`) : noms, dates et lieux de Margaux & Henri
- [ ] Site complet (`site-complet.html`, caché) : remplacer le contenu d'Alice & Max par le vôtre (voir « À personnaliser »)
- [ ] Brancher votre Google Sheet (`apps-script/GUIDE.md`) et mettre son adresse dans `js/config.js` et `tests/controle_site.py`
- [ ] Donner l'autorisation pour les e-mails (menu **M'envoyer les e-mails de confirmation de test**) et publier une **nouvelle version** du déploiement
- [ ] Au moment du RSVP : revenir au site complet (voir ci-dessus), relier coordonnées et invitations avec **💍 Mariage → Vérifier les contacts** (`apps-script/GUIDE.md`) et envoyer à chaque contact son lien personnel
- [ ] Date limite du RSVP : `[DATE]` dans `js/i18n.js` (clé `rsvpSub`, en français et en anglais) et `RSVP_DEADLINE` dans `Code.gs`
- [ ] Section voyage et hébergement
- [ ] Domaine : `CNAME`, DNS, vérification sur GitHub, Enforce HTTPS (voir « Domaine personnalisé »)
