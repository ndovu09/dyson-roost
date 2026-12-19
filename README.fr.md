<!-- SPDX-FileCopyrightText: 2026 The Dyson-Roost contributors -->
<!-- SPDX-License-Identifier: EUPL-1.2 -->
# Dyson-Roost

[English](README.md) · **Français** · [Deutsch](README.de.md) · [Lëtzebuergesch](README.lb.md)

Dyson-Roost vérifie un projet open source sur Codeberg ou GitHub et attribue un badge sur cinq niveaux. Il examine onze domaines : mises à jour régulières, sécurité du site web, sécurité du code et des dépendances, sécurité de l’information, RGPD, droit de l’UE, droit national des pays où il est utilisé (Luxembourg, France, Allemagne, Royaume-Uni, Gambie ; voir docs/countries.md), documentation claire, autres normes, tests indépendants et norme des biens publics numériques.

Un projet doit d’abord avoir au moins 90 jours et avoir été actif pendant au moins 4 des 13 dernières semaines. Certaines vérifications sont obligatoires pour tout badge. La liste complète se trouve dans [docs/criteria.fr.md](docs/criteria.fr.md).

Sans lien avec Dyson Ltd.

## Fonctionnement

Ajoutez un dépôt sur le site : il **reste dans la liste** et Dyson-Roost le vérifie **au moins une fois par semaine**, et après chaque push si le projet ajoute le webhook. Le badge d’un README ou d’un site est dessiné en direct : il **monte ou descend tout seul** et expire 35 jours après la dernière vérification réussie.

Cinq niveaux : **en progression vers la conformité**, **bronze**, **argent**, **or** et **platine**. Chaque page de résultat contient un **plan d’amélioration** numéroté : ce qu’il faut pour le niveau suivant, les changements les plus rapides, les points gagnés et des fichiers de départ en quatre langues.

Chaque badge renvoie vers sa **page de vérification** (`/r/<hôte>/<propriétaire>/<dépôt>`) avec le dernier résultat, un code de vérification, l’historique et des liens vers les tests indépendants : OpenSSF Scorecard, OpenSSF Best Practices, MDN HTTP Observatory, REUSE, le registre des biens publics numériques et internet.nl.

## Installation

Il faut Node.js 22 ou plus récent. Aucune dépendance n’est à installer.

```sh
git clone https://codeberg.org/ndovu09/dyson-roost.git
cd dyson-roost
npm test
```

## Utilisation

```sh
node bin/roost.mjs https://codeberg.org/ndovu09/dyson-nestbox
node bin/roost.mjs https://github.com/proprietaire/projet --json
node bin/roost.mjs https://codeberg.org/proprietaire/projet --min bronze
npm start
```

Les jetons sont facultatifs : `GITHUB_TOKEN` pour GitHub, `CODEBERG_TOKEN` pour Codeberg ou un autre serveur Forgejo.

## Publier le site

Lancez le service sur un serveur (Caddy, systemd ou Docker) : voir [docs/hosting.md](docs/hosting.md). Pour participer et proposer des critères : [GOVERNANCE.md](GOVERNANCE.md) et [docs/community.md](docs/community.md).

## Serveurs des écoles

Une école qui fait tourner le logiciel sur son propre serveur peut avoir un badge pour cette installation. Le serveur publie un fichier de consentement, `/.well-known/dyson-roost.json` ; Dyson-Roost le vérifie alors de l’extérieur au moins une fois par semaine. Le public ne voit que le niveau ; l’école voit le détail grâce à un lien privé. Voir [docs/site-check.md](docs/site-check.md).

## Limites

Dyson-Roost lit des fichiers, des réglages et des en-têtes. Un badge est un signe de bonnes pratiques, pas un avis juridique ni une certification.

## Licence

EUPL-1.2. Voir [LICENSE](LICENSE).
