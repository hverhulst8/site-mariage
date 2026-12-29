"""
Contrôles automatiques du site : GitHub les lance à chaque Pull Request
(.github/workflows/controle-site.yml). S'ils passent, la Pull Request peut être fusionnée.

Le site n'a pas de « build » : ici on l'ouvre dans un vrai navigateur (Chromium, sans fenêtre)
et on vérifie que tout fonctionne. Le réseau vers Google est simulé, donc aucune donnée
n'arrive dans le vrai Sheet.

Pour les lancer sur votre ordinateur :
    python3 -m venv .venv && .venv/bin/pip install playwright==1.48.0
    .venv/bin/playwright install chromium
    .venv/bin/python tests/controle_site.py
(sous Windows : .venv\Scripts\python au lieu de .venv/bin/python)
"""

import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PAGES = {
    "save the date": ("index.html", "STD_TRANSLATIONS"),
    "site complet": ("site-complet.html", "TRANSLATIONS"),
}
LANGS = ["fr", "en"]
BASE_LANG = "fr"  # la langue de référence : chaque texte doit exister aussi dans les autres

# L'adresse du VRAI déploiement du script Google (celui du Sheet avec les vraies données).
# js/config.js doit contenir exactement celle-ci. Tant que vous n'avez pas encore votre Sheet,
# elle reste vide ("") : le site est alors en mode test. Quand vous aurez publié votre script
# (apps-script/GUIDE.md), mettez la même adresse ici et dans js/config.js.
SITE_DOMAIN = "margauxethenri2027.fr"  # le domaine du site (fichier CNAME, lu par GitHub Pages)
PRODUCTION_ENDPOINT = "https://script.google.com/macros/s/AKfycbw6zZHVdFNJ5m7T1t78qZx0_4FPxYZxByipnaMrYLA8-Pyv1cTw8RuuWeq1wLuo3bzp2A/exec"
SIZES = {"ordinateur": (1280, 900), "téléphone": (390, 844)}

failures = []


def check(ok, message):
    print(("  ✓ " if ok else "  ✗ ") + message)
    if not ok:
        failures.append(message)
    return ok


def section(title):
    print("\n" + title)


# =========================================================
# 1. Fichiers cités et textes traduits (sans navigateur)
# =========================================================

class Refs(HTMLParser):
    """Rassemble les fichiers locaux cités et les clés data-i18n d'une page."""

    def __init__(self):
        super().__init__()
        self.files, self.keys = set(), set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        for attr in ("src", "href"):
            url = a.get(attr) or ""
            if url and not re.match(r"^(https?:|mailto:|#|data:)", url):
                self.files.add(url.split("?")[0].split("#")[0])
        for attr in ("data-i18n", "data-i18n-alt", "data-i18n-aria"):
            if a.get(attr):
                self.keys.add(a[attr])


def static_checks():
    section("Adresse du script Google (js/config.js)")
    found = re.search(r'endpoint\s*:\s*"([^"]*)"', (ROOT / "js/config.js").read_text(encoding="utf-8"))
    endpoint = found.group(1) if found else None
    detail = ("" if endpoint == PRODUCTION_ENDPOINT else
              " (je ne trouve pas « endpoint » dans le fichier)" if endpoint is None else
              " (elle est vide : le site serait en mode test et n'enregistrerait rien)" if not endpoint else
              " (il y a une autre adresse : celle d'une copie de test du Sheet ?)")
    check(endpoint == PRODUCTION_ENDPOINT, "js/config.js utilise le vrai déploiement" +
          (" (vide pour l'instant : mode test)" if not PRODUCTION_ENDPOINT and endpoint == "" else "") + detail)

    section("Domaine (fichier CNAME)")
    cname = (ROOT / "CNAME").read_text(encoding="utf-8").strip() if (ROOT / "CNAME").exists() else None
    check(cname == SITE_DOMAIN, f"CNAME contient {SITE_DOMAIN}" + ("" if cname == SITE_DOMAIN else
          " (le fichier manque : GitHub Pages cesserait d'utiliser le domaine)" if cname is None else f" (il y a « {cname} »)"))

    section("Pays de l'adresse")
    site = set(re.findall(r"\b([A-Z]{2}): /", re.search(r"var ZIP_FORMATS = \{(.*?)\};", (ROOT / "js/save-the-date.js").read_text(encoding="utf-8"), re.S).group(1)))
    script = set(re.findall(r"\b([A-Z]{2}): '", re.search(r"var COUNTRY_NAMES_FR = \{(.*?)\};", (ROOT / "apps-script/Code.gs").read_text(encoding="utf-8"), re.S).group(1)))
    check(site == script and "GB" in site and "FR" in site, f"le site et le script acceptent les mêmes {len(site)} pays" +
          ("" if site == script else f" (seulement dans le site : {sorted(site - script)}, seulement dans le script : {sorted(script - site)})"))

    section("Fichiers cités")
    for name, (page, _) in PAGES.items():
        refs = Refs()
        refs.feed((ROOT / page).read_text(encoding="utf-8"))
        missing = sorted(f for f in refs.files if f and not (ROOT / f).exists())
        check(not missing, f"{page} : tous les fichiers cités existent" + (f" (manquent : {', '.join(missing)})" if missing else ""))
        PAGES[name] = PAGES[name] + (refs.keys,)

    for css in sorted((ROOT / "css").glob("*.css")):
        urls = re.findall(r"url\(['\"]?([^'\")]+)['\"]?\)", css.read_text(encoding="utf-8"))
        missing = [u for u in urls if not u.startswith(("http", "data:")) and not (css.parent / u).resolve().exists()]
        check(not missing, f"css/{css.name} : toutes les images citées existent" + (f" (manquent : {', '.join(missing)})" if missing else ""))


def translation_checks(browser):
    section("Traductions")
    page = browser.new_page()
    for name, (html, var, keys) in PAGES.items():
        script = {"TRANSLATIONS": "js/i18n.js", "STD_TRANSLATIONS": "js/save-the-date-i18n.js"}[var]
        page.set_content("<!doctype html><title>t</title>")
        page.add_script_tag(content=(ROOT / script).read_text(encoding="utf-8"))
        data = page.evaluate(f"window.{var}")
        check(sorted(data) == sorted(LANGS), f"{script} : il y a les langues {', '.join(LANGS)}")
        base = set(data[BASE_LANG])
        for lang in [l for l in LANGS if l != BASE_LANG]:
            other = set(data[lang])
            # les clés "_one" (version pour une personne) peuvent manquer : on utilise alors la clé normale
            missing = sorted(k for k in base - other if not k.endswith("_one"))
            extra = sorted(k for k in other - base if not k.endswith("_one"))
            check(not missing, f"{script} : en {lang}, il y a tous les textes du français" + (f" (manquent : {', '.join(missing)})" if missing else ""))
            check(not extra, f"{script} : en {lang}, il n'y a pas de textes en plus" + (f" ({', '.join(extra)})" if extra else ""))
        unknown = sorted(k for k in keys if k not in base)
        check(not unknown, f"{html} : chaque data-i18n a son texte" + (f" (inconnues : {', '.join(unknown)})" if unknown else ""))
    page.close()


# =========================================================
# 2. Pages dans le navigateur : langues, téléphone, erreurs
# =========================================================

def fake_google(context, guest=None, sent=None):
    """Le réseau externe est simulé : Google Fonts vide, script Google qui répond toujours ok."""

    def handle(route):
        req = route.request
        url = req.url
        if "fonts.googleapis.com" in url or "fonts.gstatic.com" in url:
            return route.fulfill(status=200, body="", content_type="text/css")
        if "script.google.com" in url:
            if req.method == "POST":
                if sent is not None:
                    sent.append(json.loads(req.post_data or "{}"))
                body = {"ok": True, "updatedAt": "2027-01-01T10:00:00.000Z"}
            elif "action=lookup" in url and guest:
                body = {"ok": True, "guest": guest, "previous": None}
            else:
                body = {"ok": True, "service": "rsvp"}
            return route.fulfill(status=200, body=json.dumps(body), content_type="application/json")
        return route.abort()

    context.route(re.compile(r"^https?://"), handle)


# Adresse Google fictive, utilisée tant que js/config.js est vide (mode test) : sans adresse, le site
# n'enverrait rien et les contrôles du formulaire et du RSVP ne verraient aucune requête.
# Le faux réseau ci-dessus l'intercepte comme une vraie : rien ne sort de l'ordinateur.
FAKE_ENDPOINT = "https://script.google.com/macros/s/FAUX-POUR-LES-CONTROLES/exec"
FORCE_ENDPOINT_JS = """(() => {
    let cfg;
    Object.defineProperty(window, 'RSVP_CONFIG', {
        configurable: true,
        get: () => cfg,
        set: v => { cfg = Object.assign({}, v, { endpoint: (v && v.endpoint) || '%s' }); }
    });
})();""" % FAKE_ENDPOINT


def open_page(browser, html, lang, size=(1280, 900), **fake):
    context = browser.new_context(viewport={"width": size[0], "height": size[1]})
    context.set_default_timeout(10000)
    fake_google(context, **fake)
    if not PRODUCTION_ENDPOINT:
        context.add_init_script(FORCE_ENDPOINT_JS)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and errors.append(m.text))
    page.goto((ROOT / html).as_uri() + f"?lang={lang}")
    page.wait_for_load_state("load")
    return context, page, errors


def page_checks(browser):
    for name, (html, _var, _keys) in PAGES.items():
        section(f"Page : {name} ({html})")
        for lang in LANGS:
            for size_name, size in SIZES.items():
                context, page, errors = open_page(browser, html, lang, size)
                where = f"{lang}, {size_name}"
                check(page.evaluate("document.documentElement.lang") == lang, f"[{where}] s'ouvre en {lang}")
                empty = page.evaluate("""() => [...document.querySelectorAll('[data-i18n]')]
                    .filter(el => !el.closest('[hidden]') && !el.textContent.trim() && !el.classList.contains('error'))
                    .map(el => el.dataset.i18n)""")
                check(not empty, f"[{where}] aucun texte vide" + (f" ({', '.join(empty)})" if empty else ""))
                broken = page.evaluate("""async () => {
                    const imgs = [...document.images];
                    imgs.forEach(i => i.loading = 'eager');
                    await Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
                    return imgs.filter(i => !i.naturalWidth).map(i => i.getAttribute('src'));
                }""")
                check(not broken, f"[{where}] toutes les images se chargent" + (f" ({', '.join(broken)})" if broken else ""))
                if size_name == "téléphone":
                    wide = page.evaluate("document.documentElement.scrollWidth")
                    check(wide <= size[0], f"[{where}] pas de défilement horizontal (largeur {wide}px)")
                if html == "index.html":
                    # la barre des langues reste en haut même en bas de la page, et on peut cliquer dessus
                    reachable = page.evaluate("""() => {
                        document.documentElement.style.scrollBehavior = 'auto';
                        window.scrollTo(0, document.documentElement.scrollHeight);
                        const b = document.querySelector('.langs button[data-lang="en"]').getBoundingClientRect();
                        const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
                        return window.scrollY > 0 && b.top >= 0 && b.bottom <= 100 && !!hit && !!hit.closest('.langs');
                    }""")
                    check(reachable, f"[{where}] en bas de la page, les langues sont toujours visibles en haut")
                check(not errors, f"[{where}] aucune erreur JavaScript" + (f" : {errors[0]}" if errors else ""))
                context.close()


# =========================================================
# 3. Formulaire de la save the date
# =========================================================

PHONE_CASES = [
    # (indicatif choisi, numéro écrit, résultat attendu, ou None s'il doit être refusé)
    ("IT", "333 1234567", "+393331234567"),
    ("IT", "+32 (0)470 12 34 56", "+32470123456"),
    ("FR", "06 12 34 56 78", "+33612345678"),
    ("UK", "07911 123456", "+447911123456"),
    ("US", "(212) 555-1234", "+12125551234"),
    ("BE", "0470/12.34.56", "+32470123456"),
    ("IT", "0039 06 1234 5678", "+390612345678"),
    ("IT", "+49 151 23456789", None),
    ("FR", "06 12 34 56", None),
]


def under_bar(page, element_id):
    """True si l'élément (après le défilement de la page) est caché sous la barre fixe ou hors de l'écran."""
    page.wait_for_timeout(900)  # le défilement est progressif
    return page.evaluate("""id => {
        const bar = document.querySelector('.std-bar').getBoundingClientRect();
        const el = document.getElementById(id).getBoundingClientRect();
        return el.top < bar.bottom || el.bottom > window.innerHeight;
    }""", element_id)


def form_checks(browser):
    section("Save the date : formulaire de coordonnées")
    sent = []
    context, page, errors = open_page(browser, "index.html", "fr", sent=sent)

    page.click("#send-btn")
    check(page.evaluate("document.activeElement.name") == "sat", "formulaire vide : le curseur va sur la première question (samedi)")
    check(page.is_visible("#sat-error") and page.is_visible("#sun-error"), "formulaire vide : il faut répondre pour les deux jours")
    check(not under_bar(page, "sat"), "formulaire vide : le champ avec le curseur ne finit pas sous la barre du haut")
    check(page.is_visible("#phone1-error"), "formulaire vide : erreur sur le portable")
    check(not sent, "formulaire vide : rien n'est envoyé")

    expected = {"fr": "BE", "en": "UK"}
    for lang, cc in expected.items():
        page.click(f'.langs [data-lang="{lang}"]')
        check(page.input_value("#cc1") == cc, f"indicatif de départ en {lang} : {cc}")
    page.click('.langs [data-lang="fr"]')

    check(not page.is_visible("#meal-box"), "repas : caché tant qu'on n'a pas répondu oui à un jour")
    page.check('input[name="sat"][value="yes"]', force=True)
    check(not page.is_visible("#sat-error") and page.is_visible("#sun-error"), "répondre pour le samedi retire seulement son erreur")
    page.check('input[name="sun"][value="no"]', force=True)
    check(page.is_visible("#meal1") and not page.is_visible("#meal2") and page.inner_text("#meal1-who") == "Votre menu",
          "samedi oui : un menu à choisir (« Votre menu »), pas encore de deuxième")
    page.fill("#name", "Vanessa e Marco Rossi")
    page.fill("#email", "vanessa@example.com")
    page.fill("#phone1", "333 1234567")
    page.select_option("#cc1", "IT")
    sent.clear()
    page.click("#send-btn")
    check(not sent and page.is_visible("#meal1-error") and page.evaluate("document.activeElement.name") == "meal1",
          "samedi oui sans menu : erreur, le curseur va sur le menu, pas d'envoi")
    page.check('input[name="meal1"][value="meat"]', force=True)
    check(page.locator('input[name="meal1"][type="checkbox"]').count() == 3 and "plusieurs choix" in page.inner_text("#meal1"),
          "menus : trois cases à cocher, et il est écrit qu'on peut en choisir plusieurs")
    check(not page.is_visible("#meal1-error") and page.inner_text("#meal1-who") == "Menu de Vanessa e Marco Rossi",
          "menu choisi : l'erreur part ; le titre porte le nom écrit")
    page.fill("#email", "vanessa@example.com")
    for cc, number, result in PHONE_CASES:
        page.fill("#phone1", "")
        page.select_option("#cc1", cc)
        page.fill("#phone1", number)
        sent.clear()
        page.click("#send-btn")
        page.wait_for_timeout(400)
        if result:
            got = sent[0]["phones"][0] if sent else None
            check(got == result, f"{cc} {number} → {result}" + ("" if got == result else f" (obtenu {got})"))
            if sent:
                page.click("#edit-btn")
        else:
            check(not sent and page.is_visible("#phone1-error"), f"{cc} {number} → refusé avec une erreur")

    page.fill("#phone1", "")
    page.select_option("#cc1", "IT")
    page.fill("#phone1", "333 1234567")

    homes = {}
    for lang in LANGS:
        page.click(f'.langs [data-lang="{lang}"]')
        homes[lang] = page.input_value("#country")
    page.click('.langs [data-lang="fr"]')
    check(homes == {"fr": "BE", "en": "GB"}, "pays de départ de l'adresse selon la langue" + ("" if homes == {"fr": "BE", "en": "GB"} else f" ({homes})"))
    check(page.locator("#country option").count() >= 30, "menu des pays : Europe et Royaume-Uni")
    page.select_option("#country", "IT")  # la suite essaie une adresse italienne (codes postaux à 5 chiffres)

    page.fill("#zip", "19032")
    sent.clear()
    page.click("#send-btn")
    check(not sent and page.is_visible("#street-error") and page.is_visible("#city-error"),
          "adresse commencée à moitié : demande la rue et la ville, pas d'envoi")
    page.fill("#street", "Via dei Limoni 1")
    page.fill("#city", "Lerici")
    page.fill("#zip", "1903")
    page.click("#send-btn")
    check(not sent and page.is_visible("#zip-error"), "code postal italien à 4 chiffres : erreur")
    page.select_option("#country", "BE")
    check(not page.is_visible("#zip-error"), "en passant à la Belgique, le même code postal est accepté")
    page.select_option("#country", "GB")
    page.fill("#zip", "sw1a  1aa")
    page.click("#send-btn")
    page.wait_for_selector("#std-thanks:not([hidden])")
    addr = sent[-1].get("address") if sent else None
    check(addr == {"street": "Via dei Limoni 1", "street2": "", "zip": "SW1A 1AA", "city": "Lerici", "country": "GB"},
          "adresse envoyée propre (code postal en majuscules)" + ("" if addr and addr.get("zip") == "SW1A 1AA" else f" ({addr})"))
    check("SW1A 1AA Lerici" in page.inner_text("#sum-address"), "récapitulatif : affiche l'adresse")
    page.click("#edit-btn")
    check(page.input_value("#country") == "GB" and page.input_value("#street") == "Via dei Limoni 1",
          "« Modifier ma réponse » remet l'adresse")
    for id in ("street", "zip", "city"):
        page.fill("#" + id, "")
    check(sent[-1].get("people") == 1 and sent[-1].get("kids") == 0 and sent[-1].get("kidsNames") == "",
          "personne seule : compte pour 1, sans enfants")
    check(not page.is_visible("#kids-names"), "sans enfants : la case des prénoms est cachée")
    page.select_option("#kids", "2")
    check(page.is_visible("#kids-names"), "avec des enfants : la case des prénoms apparaît")
    page.fill("#kids-names", "Léo, Mia")
    page.fill("#email2", "marco@")
    sent.clear()
    page.click("#send-btn")
    check(not sent and page.is_visible("#email2-error"), "deuxième e-mail incorrect : erreur, pas d'envoi")

    page.fill("#email2", "marco@example.com")
    page.click("#send-btn")
    check(not sent and page.is_visible("#name2-error"), "e-mail de la personne qui accompagne sans son nom : erreur, pas d'envoi")

    page.fill("#name", "Vanessa Rossi")
    page.fill("#name2", "Marco Rossi")  # la personne qui accompagne
    page.fill("#email2", "marco@example.com")
    page.select_option("#cc2", "BE")
    page.fill("#phone2", "0470 12 34 56")
    page.click("#send-btn")
    check(not sent and page.is_visible("#meal2-error") and page.inner_text("#meal2-who") == "Menu de Marco Rossi",
          "personne qui accompagne : son menu est demandé aussi, avec son nom")
    page.check('input[name="meal2"][value="meat"]', force=True)
    page.check('input[name="meal2"][value="fish"]', force=True)
    page.click("#send-btn")
    page.wait_for_selector("#std-thanks:not([hidden])")
    payload = sent[-1] if sent else {}
    check(payload.get("meals") == [["meat"], ["meat", "fish"]] and "allergies" not in payload,
          "repas envoyés : les menus de chaque adulte" + f" ({payload.get('meals')})")
    check("Vanessa Rossi : Viande" in page.inner_text("#sum-meals") and "Marco Rossi : Viande, Poisson" in page.inner_text("#sum-meals")
          , "récapitulatif : menu de chacun")
    check(payload.get("address") is None and not page.is_visible("#sum-address-row"), "sans adresse : aucune adresse envoyée ni dans le récapitulatif")
    check(payload.get("action") == "contact" and payload.get("email2") == "marco@example.com"
          and payload.get("phones") == ["+393331234567", "+32470123456"] and payload.get("website") == "",
          "envoi complet : bonnes données au bon format")
    check(payload.get("name") == "Vanessa Rossi & Marco Rossi" and "Vanessa Rossi & Marco Rossi" in page.inner_text("#sum-names"),
          "personne qui accompagne : son nom part avec le premier (« Nom 1 & Nom 2 ») et s'affiche dans le récapitulatif")
    check(payload.get("attendance") == {"sat": True, "sun": False} and payload.get("people") == 2 and payload.get("names") == ["Vanessa Rossi", "Marco Rossi"],
          "présence envoyée : oui le samedi, non le dimanche, 2 personnes")
    check(payload.get("kids") == 2 and payload.get("kidsNames") == "Léo, Mia" and page.inner_text("#sum-kids") == "2 (Léo, Mia)",
          "enfants : nombre et prénoms envoyés, et affichés dans le récapitulatif")
    check(page.inner_text("#sum-sat") == "Oui" and page.inner_text("#sum-sun") == "Non", "récapitulatif : affiche la réponse de chaque jour")
    check("marco@example.com" in page.inner_text("#thanks-body"), "merci : affiche aussi le deuxième e-mail")
    check(page.is_visible(".mail-hint") and "spam" in page.inner_text(".mail-hint"), "merci : prévient de l'e-mail de confirmation et des spams")

    page.reload()
    page.wait_for_load_state("load")
    check(page.is_visible("#std-thanks") and not page.is_visible("#contact-form"),
          "visite suivante depuis le même appareil : affiche le récapitulatif")
    page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
    page.click("#edit-btn")
    check(page.input_value("#email2") == "marco@example.com" and page.input_value("#name") == "Vanessa Rossi"
          and page.input_value("#name2") == "Marco Rossi", "« Modifier ma réponse » remplit le formulaire (les deux noms séparés)")
    check(page.is_checked('input[name="sat"][value="yes"]') and page.is_checked('input[name="sun"][value="no"]'),
          "« Modifier ma réponse » remet la présence")
    check(page.input_value("#kids") == "2" and page.is_visible("#kids-names") and page.input_value("#kids-names") == "Léo, Mia",
          "« Modifier ma réponse » remet les enfants")
    check(page.is_checked('input[name="meal1"][value="meat"]') and page.is_checked('input[name="meal2"][value="meat"]') and page.is_checked('input[name="meal2"][value="fish"]'), "« Modifier ma réponse » remet les menus")
    page.select_option("#kids", "0")  # les prénoms déjà écrits ne doivent plus partir
    check(not under_bar(page, "name"), "« Modifier ma réponse » : le premier champ ne finit pas sous la barre du haut")
    page.check('input[name="sat"][value="no"]', force=True)
    page.click("#send-btn")
    page.wait_for_selector("#std-thanks:not([hidden])")
    check(sent[-1].get("attendance") == {"sat": False, "sun": False} and "manquer" in page.inner_text("#thanks-body"),
          "absent les deux jours : réponse envoyée et message adapté")
    check(sent[-1].get("meals") == [] and not page.is_visible("#sum-meals-row") and page.locator("#allergies").count() == 0,
          "absent les deux jours : pas de menus ; et il n'y a pas de case « allergies »")
    check(sent[-1].get("kids") == 0 and sent[-1].get("kidsNames") == "" and not page.is_visible("#sum-kids-row"),
          "enfants remis à 0 : leurs prénoms ne partent plus")
    check(not errors, "aucune erreur JavaScript" + (f" : {errors[0]}" if errors else ""))
    context.close()


# =========================================================
# 4. RSVP du site complet, avec un invité fictif
# =========================================================

def rsvp_checks(browser):
    section("Site complet : RSVP")
    guest = {"code": "TEST-1", "names": ["Giulia", "Marco"], "lang": "fr", "civil": True}
    sent = []
    context, page, errors = open_page(browser, "site-complet.html", "fr", guest=guest, sent=sent)
    page.fill("#code", "TEST-1")
    page.click("#code-btn")
    page.wait_for_selector("#part1:not([hidden])")
    check("Giulia" in page.inner_text("#hello"), "code : salue par le prénom")
    page.check('input[name="sun-0"][value="yes"]', force=True)
    page.check('input[name="sun-1"][value="yes"]', force=True)
    page.click("#next-btn")
    page.wait_for_selector("#part2:not([hidden])")
    page.check('input[name="mon-0"][value="yes"]', force=True)
    page.check('input[name="mon-1"][value="no"]', force=True)
    page.click("#send-btn-2")
    page.wait_for_selector("#thanks:not([hidden])")
    people = sent[-1]["people"] if sent else []
    check([(p["name"], p["sunday"], p["monday"]) for p in people] == [("Giulia", True, True), ("Marco", True, False)],
          "réponses envoyées correctement")
    check(not errors, "aucune erreur JavaScript" + (f" : {errors[0]}" if errors else ""))
    context.close()


# =========================================================
# 5. Code.gs : il se charge, et « Vérifier les contacts » relie correctement
# =========================================================

def apps_script_checks(browser):
    section("Google Apps Script (Code.gs)")
    page = browser.new_page()
    page.set_content("<!doctype html><title>t</title>")
    try:
        page.add_script_tag(content=(ROOT / "apps-script/Code.gs").read_text(encoding="utf-8"))
        loaded = page.evaluate("typeof linkContacts_ === 'function' && typeof doPost === 'function'")
    except Exception as e:  # erreur de syntaxe
        loaded = False
        print("    " + str(e).splitlines()[0])
    if not check(loaded, "Code.gs se charge sans erreur de syntaxe"):
        page.close()
        return

    result = page.evaluate("""() => {
        const C = (name, email, code) => ({ name, emails: [email, ''], phones: ['', ''], code: code || '' });
        const r = linkContacts_([
            { code: 'A', names: ['Veronica', 'Matteo'] }, { code: 'B', names: ['Jessica', 'Matteo'] },
            { code: 'C', names: ['Matteo Neri'] }, { code: 'D', names: ['Matteo'] },
            { code: 'E', names: ['Giulia', 'Marco'] }, { code: 'F', names: ['Claire'] }
        ], [
            C('Veronica e Matteo Rossi', 'v@x.it'), C('Jessica & Matteo', 'j@x.it'), C('Matteo Neri', 'mn@x.it'),
            C('Giulia Bianchi', 'g@x.it'), C('Claire Dupont', 'c@x.fr'), C('claire dupont', 'C@X.FR'),
            C('Pinco Pallino', 'p@x.it', 'NONESISTE')
        ]);
        return r.contacts.map(c => [c.status, c.newCode]);
    }""")
    expected = [["green", "A"], ["green", "B"], ["green", "C"], ["yellow", ""], ["yellow", ""], ["yellow", ""], ["yellow", ""]]
    labels = ["couple Veronica et Matteo", "couple Jessica et Matteo", "Matteo Neri (le nom de famille l'emporte)",
              "Giulia seule (inscrits séparément)", "Claire doublon 1", "Claire doublon 2", "code inexistant"]
    for label, got, want in zip(labels, result, expected):
        check(got == want, f"Vérifier les contacts : {label} → {want[0]}" + ("" if got == want else f" (obtenu {got})"))
    page.close()


# =========================================================
# 6. « Vérifier les contacts » sur un faux Sheet
# =========================================================

# Une petite imitation de Google Sheets : seulement ce qu'utilise Code.gs pour la vérification.
FAKE_SHEETS_JS = r"""
window.makeSpreadsheet = function (tabs) {
  const sheets = {};
  const make = (name, rows) => {
    const S = { data: rows.map(r => r.slice()), bg: {}, notes: {}, maxRows: 60 };
    const get = (r, c) => { const v = (S.data[r - 1] || [])[c - 1]; return v === undefined ? '' : v; };
    const put = (r, c, v) => { while (S.data.length < r) S.data.push([]); S.data[r - 1][c - 1] = v; };
    const each = (r, c, nr, nc, fn) => { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) fn(r + i, c + j, i, j); };
    S.getName = () => name;
    S.getMaxRows = () => S.maxRows;
    S.getIndex = () => Object.keys(sheets).indexOf(name) + 1;
    S.getLastRow = () => { for (let r = S.data.length; r >= 1; r--) if ((S.data[r - 1] || []).some(v => v !== '' && v != null)) return r; return 0; };
    S.setFrozenRows = () => S; S.setColumnWidth = () => S; S.insertColumnAfter = () => S;
    S.deleteRow = r => { S.data.splice(r - 1, 1); return S; };
    S.appendRow = r => { S.data.splice(S.getLastRow(), 0, r.slice()); return S; };
    S.getRange = (r, c, nr = 1, nc = 1) => {
      const R = {
        getValue: () => get(r, c),
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => get(r + i, c + j))),
        setValue: v => { put(r, c, v); return R; },
        setValues: m => { each(r, c, nr, nc, (a, b, i, j) => put(a, b, m[i][j])); return R; },
        setFormulas: m => { each(r, c, nr, nc, (a, b, i, j) => put(a, b, m[i][j])); return R; },
        clearContent: () => { each(r, c, nr, nc, (a, b) => put(a, b, '')); return R; },
        setBackground: v => { each(r, c, nr, nc, (a, b) => { S.bg[a + ',' + b] = v; }); return R; },
        setBackgrounds: m => { each(r, c, nr, nc, (a, b, i, j) => { S.bg[a + ',' + b] = m[i][j]; }); return R; },
        getNotes: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => S.notes[(r + i) + ',' + (c + j)] || '')),
        setNotes: m => { each(r, c, nr, nc, (a, b, i, j) => { S.notes[a + ',' + b] = m[i][j]; }); return R; },
        setFontWeight: () => R
      };
      return R;
    };
    sheets[name] = S;
    return S;
  };
  Object.keys(tabs).forEach(n => make(n, tabs[n]));
  const ss = {
    sheets,
    getSheetByName: n => sheets[n] || null,
    insertSheet: n => make(n, []),
    getActiveSheet: () => null, setActiveSheet: () => {}, moveActiveSheet: () => {}
  };
  window.SpreadsheetApp = { getActive: () => ss, getUi: () => ({ alert: m => { window.lastAlert = m; } }) };
  window.LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) };
  const cache = {};
  window.CacheService = { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; } }) };
  // Faux Gmail : rien ne part vraiment, les e-mails restent dans window.mails
  window.mails = [];
  window.mailQuota = 100;
  window.MailApp = {
    getRemainingDailyQuota: () => window.mailQuota,
    sendEmail: m => { window.mails.push(m); window.mailQuota -= m.to.split(',').length + (m.cc ? 1 : 0); }
  };
  // Fausses Propriétés du script : vides au départ (pas de cagnotte)
  window.scriptProps = {};
  window.PropertiesService = { getScriptProperties: () => ({ getProperty: k => window.scriptProps[k] || null }) };
  window.Session = { getEffectiveUser: () => ({ getEmail: () => 'alice@example.com' }) };
  return ss;
};
"""


def sheet_checks(browser):
    section("« Vérifier les contacts » sur un faux Sheet")
    page = browser.new_page()
    page.set_content("<!doctype html><title>t</title>")
    page.add_script_tag(content=(ROOT / "apps-script/Code.gs").read_text(encoding="utf-8"))
    page.add_script_tag(content=FAKE_SHEETS_JS)
    r = page.evaluate("""() => {
        const H = CONTACT_HEADERS;
        let n = 0;  // chaque ligne avec un portable différent (les seuls doublons sont ceux voulus)
        const row = (name, email, code) => [new Date(), name, email, '', "'+3933300000" + (n++), '', 'fr', code || '', ''];
        const ss = makeSpreadsheet({
            [SHEET_CONTACTS]: [H, row('Veronica et Matteo Rossi', 'v@x.it'), row('Claire', 'c@x.fr'), row('claire', 'C@X.FR'), row('Pinco', 'p@x.it')],
            [SHEET_GUESTS]: [GUEST_HEADERS, ['', 'Veronica; Matteo', 'fr', 'oui', ''], ['', 'Claire', 'fr', 'non', 'notre note']]
        });
        const C = ss.sheets[SHEET_CONTACTS], I = ss.sheets[SHEET_GUESTS];
        C.notes['5,2'] = 'notre note';   // une note à vous sur le nom de Pinco : elle doit rester
        checkContacts();
        const first = {
            code: C.data[1][7], inviteCode: I.data[1][0],
            green: C.bg['2,1'], yellow: C.bg['3,1'], none: C.bg['5,1'],
            note: C.notes['3,2'] || '', ourNote: C.notes['5,2'],
            email: I.data[1][5], alert: lastAlert
        };
        // je supprime tous les contacts et je relance
        C.data = [H];
        checkContacts();
        const leftBg = Object.keys(C.bg).filter(k => C.bg[k]).length + Object.keys(I.bg).filter(k => I.bg[k]).length;
        const leftNotes = Object.values(C.notes).filter(n => n && n.indexOf(CHECK_NOTE) === 0).length;
        const afterContacts = { leftBg, leftNotes, ourNote: C.notes['5,2'] };
        // je supprime aussi les invitations (il ne reste que les formules à droite) et je relance
        I.data = I.data.map((r, i) => i === 0 ? r : ['', '', '', '', ''].concat(r.slice(5)));
        checkContacts();
        const formulas = I.data.slice(1).filter(r => r.slice(5, 9).some(v => v)).length;
        return { first, afterContacts, formulas, alert: lastAlert };
    }""")
    f = r["first"]
    check(f["code"] and f["code"] == f["inviteCode"], "le couple reçoit le code de son invitation")
    check(f["green"] == "#d9ead3" and f["yellow"] == "#fff2cc" and f["none"] is None, "couleurs : vert, jaune, aucune")
    check(f["note"].startswith("🔎") and "doublon" in f["note"], "le doublon a la note 🔎 avec la raison")
    check(f["ourNote"] == "notre note", "vos notes restent")
    check(f["email"].startswith("=IF(") and "Contacts!$C:$C" in f["email"], "dans Invités apparaissent les formules des e-mails")
    a = r["afterContacts"]
    check(a["leftBg"] == 0 and a["leftNotes"] == 0, "Contacts vidé : la vérification retire toutes les couleurs et les notes 🔎")
    check(a["ourNote"] == "notre note", "Contacts vidé : vos notes restent")
    check(r["formulas"] == 0 and "vide" in r["alert"], "Invités vidé : les formules restantes partent aussi, et il le dit")
    page.close()


def answers_checks(browser):
    section("Formulaire → onglets Invités et Réponses (faux Sheet)")
    page = browser.new_page()
    page.set_content("<!doctype html><title>t</title>")
    page.add_script_tag(content=(ROOT / "apps-script/Code.gs").read_text(encoding="utf-8"))
    page.add_script_tag(content=FAKE_SHEETS_JS)
    r = page.evaluate("""() => {
        const ss = makeSpreadsheet({ [SHEET_CONTACTS]: [CONTACT_HEADERS], [SHEET_LOG]: [LOG_HEADERS], [SHEET_GUESTS]: [GUEST_HEADERS,
            ['CITRON-4K7', 'Giulia; Marco', 'fr', 'oui', TEST_NOTE], ['PHARE-AAA', 'Anna', 'fr', 'oui', 'notre note']] });
        const C = ss.sheets[SHEET_CONTACTS], I = ss.sheets[SHEET_GUESTS];
        let n = 0;
        const send = d => saveContact_(Object.assign({ phones: ['+3247012340' + (n++)], lang: 'fr', attendance: { sat: true, sun: false } }, d));
        const answers = code => ss.sheets[SHEET_ANSWERS].data.slice(1).filter(r => r[1] === code).map(r => [r[2], r[3], r[4], r[7]]);
        const out = {};
        send({ name: 'Julie Martin & Paul Durand', names: ['Julie Martin', 'Paul Durand'], email: 'j@x.fr', kids: 3, kidsNames: 'Léo et Mia' });
        const code = C.data[1][7];
        out.invite = I.data[3].slice(1, 5); out.sameCode = !!code && I.data[3][0] === code;
        out.header = ss.sheets[SHEET_ANSWERS].data[0].slice(3, 5);
        out.first = answers(code);
        send({ name: 'Julie Martin', names: ['Julie Martin'], email: 'j@x.fr', attendance: { sat: true, sun: true } });
        out.changed = answers(code); out.invites = I.getLastRow() - 1; out.renamed = I.data[3][1]; out.code2 = C.data[1][7] === code;
        send({ name: 'Anna Petit', names: ['Anna Petit'], email: 'a@x.fr' });
        out.known = [C.data[2][7], I.getLastRow() - 1, I.data[2][1], I.data[2][4]];
        send({ name: 'Giulia & Marco', names: ['Giulia', 'Marco'], email: 'g@x.fr' });
        out.notTest = C.data[3][7] !== 'CITRON-4K7' && !!C.data[3][7];
        checkContacts();
        out.green = [2, 3, 4].map(k => C.bg[k + ',1']);
        setupSheets();
        out.testGone = !I.data.some(r => r[4] === TEST_NOTE) && I.getLastRow() === 4;
        out.log = ss.sheets[SHEET_LOG].data.map(r => r[2]).join(' | ');
        return out;
    }""")
    check(r["sameCode"] and r["invite"] == ["Julie Martin; Paul Durand", "fr", "oui", "Ajouté par le site"], "nouveau formulaire : l'invitation s'ajoute dans Invités, avec le même code que dans Contacts")
    check("Samedi" in r["header"][0] and "Dimanche" in r["header"][1], "Réponses : une colonne samedi et une colonne dimanche")
    check(r["first"] == [["Julie Martin", "Oui", "Non", ""], ["Paul Durand", "Oui", "Non", ""], ["Léo", "Oui", "Non", "Oui"], ["Mia", "Oui", "Non", "Oui"], ["Enfant 3 de Julie Martin", "Oui", "Non", "Oui"]],
          "Réponses : une ligne par personne, enfants compris" + f" ({r['first']})")
    check(r["changed"] == [["Julie Martin", "Oui", "Oui", ""]] and r["invites"] == 3 and r["renamed"] == "Julie Martin" and r["code2"],
          "réponse modifiée : les lignes sont remplacées, sans deuxième invitation")
    check(r["known"] == ["PHARE-AAA", 3, "Anna", "notre note"], "nom déjà dans votre liste : reliée à votre invitation, sans rien y changer")
    check(r["notTest"], "un invité ne se relie jamais à une ligne de test")
    check(r["green"] == ["#d9ead3"] * 3, "« Vérifier les contacts » : les invitations créées par le site sont vertes" + f" ({r['green']})")
    check(r["testGone"], "« Préparer le Sheet » retire les anciens invités de test, et eux seulement")
    check("non mis à jour" not in r["log"], "aucune erreur dans l'Historique")
    page.close()


def mail_checks(browser):
    section("E-mails de confirmation (faux Gmail)")
    page = browser.new_page()
    page.set_content("<!doctype html><title>t</title>")
    page.add_script_tag(content=(ROOT / "apps-script/Code.gs").read_text(encoding="utf-8"))
    page.add_script_tag(content=FAKE_SHEETS_JS)
    r = page.evaluate("""() => {
        const old = CONTACT_HEADERS.slice(0, 9);   // onglet créé avant les e-mails de confirmation
        const ss = makeSpreadsheet({ [SHEET_CONTACTS]: [old], [SHEET_LOG]: [LOG_HEADERS] });
        const C = ss.sheets[SHEET_CONTACTS];
        const send = d => saveContact_(Object.assign({ phones: ['+393331234567'], lang: 'fr', website: '', attendance: { sat: true, sun: true }, people: 1 }, d));
        const out = {};

        out.first = send({ name: 'Vanessa <b>Rossi</b>', email: 'v@x.it', email2: 'm@x.it' });
        out.header = C.data[0][CONFIRM_COLUMN - 1];
        out.mail = mails[0] || {};
        out.cell1 = C.data[1][CONFIRM_COLUMN - 1];

        out.samePhone = send({ name: 'Vanessa Rossi', email: 'v@x.it', email2: 'm@x.it', phones: ['+393339999999'] });
        out.count2 = mails.length;

        out.changed = send({ name: 'Vanessa Rossi', email: 'vanessa@x.it', email2: 'm@x.it', previousEmail: 'v@x.it' });
        out.changedTo = (mails[1] || {}).to;
        out.cell3 = C.data[1][CONFIRM_COLUMN - 1];
        out.rows = C.getLastRow();

        C.data[1][7] = 'CITRON-4K7'; C.data[1][8] = 'notre note';
        mailQuota = 0;  // Gmail a épuisé sa limite du jour
        out.noQuota = send({ name: 'Claire', email: 'c@x.fr', lang: 'xx' });
        out.cell4 = C.data[2][CONFIRM_COLUMN - 1];
        out.count4 = mails.length;

        mailQuota = 100;
        sendMissingConfirmations();
        out.alert = lastAlert;
        out.cell5 = C.data[2][CONFIRM_COLUMN - 1];
        out.late = mails[mails.length - 1] || {};
        out.ours = [C.data[1][7], C.data[1][8]];
        sendMissingConfirmations();
        out.alertAgain = lastAlert;

        const withAddress = send({ name: 'Anna', email: 'a@x.fr', lang: 'fr',
            address: { street: '1 rue de la Paix', street2: 'Bâtiment B', zip: '01000', city: 'Bourg-en-Bresse', country: 'FR' } });
        const aRow = C.data[C.getLastRow() - 1];
        out.address = { ok: withAddress.ok, cols: aRow.slice(ADDRESS_COLUMN - 1, ADDRESS_COLUMN + 4), header: C.data[0][ADDRESS_COLUMN + 1],
                        body: (mails[mails.length - 1] || {}).body || '' };
        out.badCountry = send({ name: 'X', email: 'x@x.it', address: { street: 'A', zip: '123', city: 'B', country: 'US' } });
        out.noZip = send({ name: 'Y', email: 'y@x.it', address: { street: 'A', zip: '', city: 'B', country: 'IT' } });
        out.irish = send({ name: 'Z', email: 'z@x.ie', address: { street: 'A', zip: '', city: 'Dublin', country: 'IE' } });

        const last = () => (mails[mails.length - 1] || {}).body || '';
        send({ name: 'Léa & Tom', names: ['Léa', 'Tom'], email: 'l@x.fr', people: 2, kids: 2, kidsNames: 'Léo, Mia', attendance: { sat: true, sun: false } });
        out.attendance = { cols: C.data[C.getLastRow() - 1].slice(ATTENDANCE_COLUMN - 1, ATTENDANCE_COLUMN + 4),
                           header: C.data[0].slice(ATTENDANCE_COLUMN - 1, ATTENDANCE_COLUMN + 4), body: last() };
        const before = C.getLastRow();
        send({ name: 'Léa & Tom', names: ['Léa', 'Tom'], email: 'L@x.fr', people: 2, attendance: { sat: false, sun: false } });
        out.attendanceChanged = { cols: C.data[C.getLastRow() - 1].slice(ATTENDANCE_COLUMN - 1, ATTENDANCE_COLUMN + 4), same: C.getLastRow() === before };
        mailQuota = 0;
        send({ name: 'Paul', email: 'paul@x.fr', attendance: { sat: false, sun: false } });
        mailQuota = 100;
        sendMissingConfirmations();
        out.absentBody = last();
        out.badKids = [-1, 1.5, 99, 'x'].map(k => send({ name: 'K', email: 'k@x.fr', kids: k }).error);

        // repas : menus (samedi), dans Contacts U–V, dans Réponses (colonne I) et dans l'e-mail
        send({ name: 'Zoé & Max', names: ['Zoé', 'Max'], email: 'zm@x.fr', people: 2, kids: 1, meals: [['fish'], ['fish', 'meat', 'fish']] });
        const zRow = C.data[C.getLastRow() - 1];
        out.mealHeaders = C.data[0].length;
        const zAnswers = ss.sheets[SHEET_ANSWERS].data.filter(a => a[1] === zRow[7]).map(a => [a[2], a[8]]);
        out.meals = { cols: zRow.slice(MEAL_COLUMN - 1, MEAL_COLUMN + 1), header: C.data[0].slice(MEAL_COLUMN - 1, MEAL_COLUMN + 2),
                      answers: zAnswers, answerHeader: ss.sheets[SHEET_ANSWERS].data[0][8], body: last() };
        out.badMeal = send({ name: 'M', email: 'm2@x.fr', meals: [['meat', 'pizza']] }).error;
        out.oldSite = send({ name: 'O', email: 'o@x.fr' }).ok && C.data[C.getLastRow() - 1][MEAL_COLUMN - 1] === '';
        send({ name: 'B', email: 'b@x.fr', attendance: { sat: false, sun: true }, meals: [['meat']] });
        out.brunchOnly = C.data[C.getLastRow() - 1].slice(MEAL_COLUMN - 1, MEAL_COLUMN + 1);
        mailQuota = 0;
        send({ name: 'Ann', names: ['Ann'], email: 'ann@x.co', lang: 'en', meals: [['meat', 'veg']] });
        mailQuota = 100;
        sendMissingConfirmations();
        out.lateMeals = last();
        out.noAnswer = send({ name: 'W', email: 'w@x.fr', attendance: { sat: true } });

        out.noGift = mails[0].body.indexOf('IBAN') === -1 && mails[0].htmlBody.indexOf('IBAN') === -1;
        scriptProps = { GIFT_HOLDER: 'Margaux & Henri <b>', GIFT_IBAN: 'fr76 3000 6000 0112 3456 7890 189', GIFT_BIC: 'agri frpp xxx' };
        send({ name: 'Rose', email: 'rose@x.fr', attendance: { sat: false, sun: false } });
        const gm = mails[mails.length - 1];
        out.gift = { body: gm.body, html: gm.htmlBody };

        MailApp.sendEmail = () => { throw new Error('Autorisation requise'); };
        out.broken = send({ name: 'Pinco', email: 'p@x.it' });
        out.log = ss.sheets[SHEET_LOG].data.map(r => r[2]).join(' | ');
        return out;
    }""")
    m = r["mail"]
    check(r["header"] == "E-mail de confirmation", "l'onglet Contacts déjà existant reçoit la colonne « E-mail de confirmation »")
    check(r["first"].get("mail") == "sent" and m.get("to") == "v@x.it,m@x.it" and "cc" not in m,
          "nouveau contact : un e-mail aux deux adresses, sans copie (CONFIRM_CC vide)")
    check(m.get("name") == "Margaux & Henri" and "réponse" in m.get("subject", ""), "expéditeur « Margaux & Henri », texte dans la langue du site (fr)")
    check("&lt;b&gt;Rossi&lt;/b&gt;" in m.get("htmlBody", "") and "<b>Rossi" not in m.get("htmlBody", ""),
          "dans l'e-mail, les noms écrits par les invités ne deviennent pas du HTML")
    check("spam" in m.get("body", "") and SITE_DOMAIN in m.get("body", ""), "l'e-mail parle des spams et renvoie au site")
    check(r["cell1"] == "✓ v@x.it, m@x.it", "dans le Sheet : à qui l'e-mail est parti")
    check(r["samePhone"].get("mail") == "none" and r["count2"] == 1, "seul le portable change : aucun nouvel e-mail")
    check(r["changedTo"] == "vanessa@x.it" and r["rows"] == 2, "l'e-mail change : e-mail seulement à la nouvelle adresse, même ligne")
    check(r["cell3"] == "✓ vanessa@x.it, m@x.it", "après le changement, la cellule liste les adresses actuelles")
    check(r["noQuota"].get("ok") and r["noQuota"].get("mail") == "pending" and r["count4"] == 2 and r["cell4"] == "⏳ à envoyer",
          "limite de Gmail épuisée : le contact est enregistré, l'e-mail reste ⏳ à envoyer")
    check(r["cell5"] == "✓ c@x.fr" and r["late"].get("to") == "c@x.fr" and r["alert"].startswith("1 e-mail"),
          "menu « Envoyer les e-mails de confirmation manquants » : envoie celui qui restait")
    check("Bonjour" in r["late"].get("body", ""), "langue inconnue : e-mail en français")
    check(r["ours"] == ["CITRON-4K7", "notre note"], "les colonnes « Code invitation » et « Notes » restent à vous")
    check("Aucun" in r["alertAgain"], "en relançant le menu, rien ne part deux fois")
    check(r["broken"].get("ok") and r["broken"].get("mail") == "pending" and "non parti" in r["log"],
          "Gmail renvoie une erreur : le contact est enregistré, l'erreur finit dans l'Historique")
    a = r["address"]
    check(a["ok"] and a["cols"] == ["1 rue de la Paix", "Bâtiment B", "'01000", "Bourg-en-Bresse", "France"] and a["header"] == "Code postal",
          "adresse dans les colonnes K–O, code postal en texte (01000 reste 01000)" + ("" if a["cols"][2] == "'01000" else f" ({a['cols']})"))
    check("1 rue de la Paix, Bâtiment B, 01000 Bourg-en-Bresse, France" in a["body"], "l'e-mail de confirmation reprend l'adresse")
    check(r["badCountry"].get("error") == "invalid" and r["noZip"].get("error") == "invalid", "pays hors liste ou code postal manquant : refusés")
    t = r["attendance"]
    check(t["header"] == ["Samedi 10/7", "Dimanche 11/7", "Adultes", "Enfants", "Prénoms des enfants"] and t["cols"] == ["Oui", "Non", 2, 2, "Léo, Mia"],
          "présence dans les colonnes P–T : samedi, dimanche, adultes, enfants, prénoms" + ("" if t["cols"] == ["Oui", "Non", 2, 2, "Léo, Mia"] else f" ({t['cols']})"))
    check("Samedi 10 juillet: Oui" in t["body"] and "Dimanche 11 juillet: Non" in t["body"] and "samedi 10 juillet 2027" in t["body"]
          and "Enfants: 2 (Léo, Mia)" in t["body"], "l'e-mail de confirmation reprend la présence et les enfants")
    check(r["attendanceChanged"] == {"cols": ["Non", "Non", 2, 0, ""], "same": True}, "réponse modifiée : même ligne mise à jour")
    check("manquer" in r["absentBody"] and "Rendez-vous" not in r["absentBody"], "absent les deux jours : e-mail adapté, même envoyé plus tard par le menu")
    check(r["noGift"], "sans compte dans les Propriétés du script : l'e-mail ne parle pas de cagnotte")
    gb = r["gift"]
    check("IBAN: FR76 3000 6000 0112 3456 7890 189" in gb["body"] and "BIC: AGRIFRPPXXX" in gb["body"] and "cagnotte" in gb["body"],
          "avec le compte : l'e-mail donne titulaire, IBAN (par groupes de 4) et BIC")
    check("&lt;b&gt;" in gb["html"] and "Henri <b>" not in gb["html"], "dans l'e-mail, le titulaire ne devient pas du HTML")
    # un vrai IBAN (2 lettres, 2 chiffres, au moins 12 caractères de plus) ne doit être nulle part dans le dépôt, sauf l'IBAN fictif de ce contrôle
    iban = re.compile(r"\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,}")
    found = sorted(str(p.relative_to(ROOT)) for p in ROOT.rglob("*") if p.is_file() and p.suffix in (".gs", ".js", ".html", ".css", ".md", ".json")
                   and ".git" not in p.parts and iban.search(p.read_text(encoding="utf-8", errors="ignore")))
    check(not found, "aucun IBAN écrit dans les fichiers du site ni du script" + (f" ({', '.join(found)})" if found else ""))
    check(r["noAnswer"].get("error") == "invalid", "réponse manquante pour un jour : refusée")
    check(r["badKids"] == ["invalid"] * 4, "nombre d'enfants impossible : refusé")
    me = r["meals"]
    check(me["header"] == ["Menu (personne 1)", "Menu (personne 2)"] and me["cols"] == ["Poisson", "Viande, Poisson"],
          "repas dans les colonnes U–V : menus de chaque adulte (plusieurs, sans doublon, dans l'ordre), et pas de colonne après" + ("" if me["cols"] == ["Poisson", "Viande, Poisson"] else f" ({me['cols']}, {me['header']})"))
    check(me["answerHeader"] == "Menu (samedi soir)" and me["answers"] == [["Zoé", "Poisson"], ["Max", "Viande, Poisson"], ["Enfant 1 de Zoé", ""]],
          "Réponses : le menu de chaque adulte en colonne I, rien pour les enfants" + f" ({me['answers']})")
    check("Zoé : Poisson ; Max : Viande, Poisson" in me["body"] and "Allergie" not in me["body"], "l'e-mail de confirmation reprend les menus")
    check(r["badMeal"] == "invalid" and r["oldSite"], "menu inconnu : refusé ; sans menus (ancienne version du site en cache) : accepté")
    check(r["brunchOnly"] == ["", ""], "seulement le brunch : pas de menu" + f" ({r['brunchOnly']})")
    check("Menu (Saturday dinner): Meat, Vegetarian" in r["lateMeals"],
          "e-mail envoyé plus tard par le menu : relit les menus dans le Sheet (ici en anglais)")
    check(r["irish"].get("ok"), "Irlande : le code postal (Eircode) peut manquer")
    page.close()


# =========================================================

def run(part, *args):
    """Lance un groupe de contrôles ; s'il plante, on le marque comme échoué et on passe au suivant."""
    try:
        part(*args)
    except Exception as e:
        check(False, f"{part.__name__} : a planté ({str(e).splitlines()[0][:160]})")


def main():
    run(static_checks)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for part in (translation_checks, page_checks, form_checks, rsvp_checks, apps_script_checks, sheet_checks, answers_checks, mail_checks):
            run(part, browser)
        browser.close()

    print()
    if failures:
        print(f"✗ {len(failures)} contrôle(s) en échec.")
        sys.exit(1)
    print("✓ Tous les contrôles sont passés : la Pull Request peut être fusionnée.")


if __name__ == "__main__":
    main()
