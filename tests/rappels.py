"""
Rappels : ce qu'il faut faire à la main après une modification, selon les fichiers modifiés.

GitHub le lance à chaque Pull Request (.github/workflows/controle-site.yml) et l'écrit
en commentaire dans la Pull Request et en avertissement jaune parmi les contrôles.

En local (compare la branche actuelle avec main) :
    python3 tests/rappels.py
"""

import os
import subprocess
import sys

DEPLOY_NEW_VERSION = ("Dans Apps Script : **Déployer → Gérer les déploiements → ✏️ → Version : Nouvelle version → "
                      "Déployer**. L'adresse reste la même. ⚠️ N'utilisez *pas* « Nouveau déploiement » : "
                      "cela créerait une nouvelle adresse et le site continuerait d'utiliser l'ancienne.")


def changed_files(base):
    out = subprocess.run(["git", "diff", "--name-only", f"{base}...HEAD"], capture_output=True, text=True, check=True)
    return [f for f in out.stdout.splitlines() if f]


def reminders(files):
    script = "apps-script/Code.gs" in files
    config = "js/config.js" in files
    site = [f for f in files if f.endswith((".html", ".css")) or f.startswith(("js/", "assets/"))]
    site = [f for f in site if f != "js/config.js"]
    items = []  # (titre, [actions])

    if config:
        items.append(("🚨 js/config.js a changé (l'adresse du script Google)", [
            "Il doit contenir l'adresse du **vrai** déploiement, jamais celle d'une copie de test "
            "(ou rester vide tant que vous n'avez pas encore votre Sheet) : le « Contrôle du site » devient rouge sinon.",
            "Si vous avez créé exprès un nouveau déploiement, mettez la même adresse dans "
            "`tests/controle_site.py` (PRODUCTION_ENDPOINT).",
        ]))

    if script:
        steps = [
            "**D'abord**, testez le nouveau code sur une **copie du Sheet** (Fichier → Créer une copie, avec son propre "
            "déploiement de test), pas sur le vrai Sheet.",
            "Dans le vrai Sheet : **Extensions → Apps Script**, effacez tout, collez le nouveau `apps-script/Code.gs`, "
            "enregistrez (Ctrl+S).",
            "Si Google demande de nouvelles autorisations (par exemple pour envoyer des e-mails), donnez-les en lançant une "
            "entrée du menu 💍 Mariage (pour les e-mails : **M'envoyer les e-mails de confirmation de test**) **avant** "
            "de publier la nouvelle version.",
            DEPLOY_NEW_VERSION,
            "Rechargez la page du Sheet : le menu 💍 Mariage ne se met à jour qu'ainsi. Si des onglets, des colonnes "
            "ou le Récapitulatif ont changé, lancez **💍 Mariage → Préparer le Sheet** (ne touche pas aux invités ni aux réponses).",
        ]
        if site:
            steps.insert(1, "⚠️ Dans cette Pull Request changent **à la fois le site et le script** : publiez le script "
                            "(étapes ci-dessous) **avant** la fusion, sinon le site en ligne parle à l'ancien script.")
        items.append(("⚠️ Le script Google a changé (apps-script/Code.gs)", steps))

    if site:
        items.append(("🌐 Le site a changé", [
            "Si vous avez testé à la main en mode test (`endpoint: \"\"` dans js/config.js) alors que le site est "
            "branché sur votre Sheet, remettez la vraie adresse avant le commit.",
            "Après la fusion, GitHub Pages se met à jour en 1 à 2 minutes : vérifiez le vrai site, aussi depuis le "
            "téléphone, dans une **fenêtre de navigation privée** (ou en rechargeant avec Ctrl+Maj+R) : le navigateur "
            "garde longtemps les anciennes versions.",
            "Un nouveau texte doit exister en **français et en anglais** (le contrôle le vérifie).",
        ]))

    if "CNAME" in files:
        items.append(("🌍 Le domaine a changé (fichier CNAME)", [
            "Le nom dans le fichier `CNAME` doit être le même que dans **Settings → Pages → Custom domain** sur GitHub "
            "et que `SITE_DOMAIN` dans `tests/controle_site.py`.",
            "Les DNS du domaine doivent déjà pointer vers GitHub Pages **avant** la fusion : sinon, qui ouvre l'ancienne "
            "adresse github.io est envoyé vers un domaine qui ne répond pas.",
            "Après la fusion : dans **Settings → Pages**, attendez que la vérification DNS soit verte et cochez "
            "**Enforce HTTPS** ; puis ouvrez votre domaine, avec et sans `www.`, en navigation privée.",
        ]))

    if any(f.startswith(("tests/", ".github/")) for f in files):
        items.append(("🔧 Les contrôles automatiques ont changé", [
            "Vérifiez que le « Contrôle du site » s'est lancé et qu'il est vert dans cette Pull Request.",
        ]))
    return items


def to_markdown(items):
    lines = ["## 📋 À retenir pour cette modification", ""]
    for title, steps in items:
        lines.append(f"### {title}")
        lines += [f"{i}. {step}" for i, step in enumerate(steps, 1)]
        lines.append("")
    lines.append("_Message automatique, mis à jour à chaque nouveau push (tests/rappels.py)._")
    return "\n".join(lines)


def main():
    base = sys.argv[1] if len(sys.argv) > 1 else "origin/main"
    items = reminders(changed_files(base))
    if not items:
        print("Rien à retenir pour cette modification.")
        return
    text = to_markdown(items)
    print(text)
    if os.environ.get("GITHUB_ACTIONS"):
        for title, _ in items:
            # avertissement jaune parmi les contrôles de la Pull Request
            print(f"::warning title=À retenir::{title} (détails dans le commentaire de la Pull Request)")
        with open("rappels.md", "w", encoding="utf-8") as f:
            f.write(text)


if __name__ == "__main__":
    main()
