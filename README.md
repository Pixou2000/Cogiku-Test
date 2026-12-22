## V2.6.3 TEST 4 — Notifications et menu Campagne

Installer exclusivement sur TEST, après TEST 3.2.
1. Remplacer le code serveur statistiques TEST par le fichier TEST 4.
   Exécuter initialiserPartagesV263TEST pour ajouter l'onglet Lectures_partages
   (les quatre onglets de partage existants et les statistiques sont conservés).
   Exécuter testerPartagesV263TEST : 28 contrôles, données fictives retirées.
   Mettre à jour le déploiement Web existant, même URL.
2. Remplacer les huit fichiers de cette archive dans GitHub TEST.
   Conserver profiles.js, sync.js, campagnes.json, grilles/ et les icônes.
   La PROD ne change pas.

- Accueil : notification discrète si un destinataire a envoyé un résultat
  sur une grille ou une campagne que le joueur a partagée.
- Les activités sont regroupées par destinataire et par partage. La lecture
  est mémorisée sur le serveur et une nouvelle activité réactive la notification.
- Aucun temps, erreur, aide, numéro d'étape ni résultat adverse n'est révélé
  avant que le joueur ait lui-même résolu la grille correspondante.
- « Voir » ouvre la comparaison autorisée ou la référence de la campagne/grille.
  Les notifications sont récupérées sans bloquer l'accueil, à son ouverture,
  au retour dans l'application ou après reconnexion, puis environ chaque minute
  lorsque l'accueil est visible. Pas de notification système.
- Les résultats d'anciens partages peuvent apparaître non lus au premier accès.
- Menu Campagne : rubriques indépendamment repliables avec compteurs.
  « Campagnes partagées » réunit campagnes envoyées et reçues, avec numéro,
  mode, progression connue et accès direct à la comparaison, sans afficher
  le lien ni imposer de rejouer. Les autres rubriques gardent les actions
  permettant de jouer, reprendre et partager.
- Vérification locale : 43 tests serveur, 17 d'intégration simulée, 12 client,
  32 de parcours campagne, 15 de parcours grille, 5 des fonctions de jeu,
  11 des notifications et 5 du menu, soit 140 contrôles. Les contrôles
  d'Apps Script réel et les essais sur appareils restent à effectuer.

## V2.6.3 TEST 3.2 — Comparaison groupée des campagnes

Installer exclusivement sur TEST, après TEST 3.1.
1. Remplacer le code serveur statistiques TEST par le fichier TEST 3.2.
   Aucun nouvel onglet, aucune migration de données : les quatre onglets TEST 3.1
   restent inchangés. Exécuter testerPartagesV263TEST (20 contrôles, données
   fictives retirées), puis mettre à jour le déploiement Web existant, même URL.
2. Remplacer les 6 fichiers de l'archive dans GitHub TEST.
   Conserver partages-grilles.js, profiles.js, sync.js, campagnes.json, grilles/.
   La PROD ne change pas.

- Suppression des onglets de comparaison : une colonne par joueur/participation,
  grilles en lignes, trois tableaux (temps de jeu, erreurs, aides).
- Bilan de campagne global en haut après la fin ; totaux exacts en bas
  des trois tableaux. Le temps écoulé par grille reste accessible sous « Temps
  écoulé par grille », sans mélanger ce temps avec les pauses entre grilles.
- Les grilles non résolues sont grisées et leurs résultats restent masqués.
  Une campagne non terminée n'affiche pas de bilan global ni de totaux.
- La colonne du joueur courant est surlignée, les rejeux restent séparés.
  Défilement horizontal uniquement si nécessaire, libellé de grille fixe.
- Un seul bouton Actualiser et un seul appel de lecture des comparaisons
  au serveur quand les résultats locaux sont tous confirmés.
- Conservation du serveur TEST 3.1 et de ses anciennes actions ; ajout d'une
  action de lecture groupée authentifiée qui contrôle chaque grille côté serveur.
- Les anciennes campagnes partagées (dont M-0032) sont immédiatement consultables
  dans les nouveaux tableaux après actualisation, sans rejouer.
- Contrôles locaux : 37 métier serveur, 16 intégration serveur simulée,
  11 API client, 29 parcours campagne, 15 parcours grille, 5 hooks de jeu.
  Validation réelle et ergonomie iPhone à vérifier sur TEST.

## V2.6.3 TEST 3.1 — Bilan de campagne partagée

Installer exclusivement sur TEST, après TEST 3.
1. Remplacer le script Apps Script statistiques TEST par le fichier TEST 3.1.
   Exécuter initialiserPartagesV263TEST (crée uniquement Bilans_campagnes_partagees
   si les trois anciens onglets existent), puis testerPartagesV263TEST
   (16 contrôles, données fictives retirées). Mettre à jour le déploiement Web
   existant, conserver la même URL /exec.
2. Remplacer les 7 fichiers de l'archive dans le site GitHub TEST.
   Ne pas changer les bibliothèques, la synchronisation, les profils ou PROD.

- Onglet Bilan campagne grisé avant la fin, puis affiché par défaut.
- Comparaison : joueur, relances, erreurs, aides, temps de jeu total
  et temps écoulé de la campagne, pauses entre grilles incluses.
- Le serveur calcule erreurs, aides et temps de jeu depuis les grilles
  de la même participation. Relances et dates exactes proviennent du bilan local.
- Les campagnes TEST 3 terminées peuvent transmettre leur bilan automatiquement
  à la mise à jour, sans rejouer ni modifier les résultats déjà transmis.
  En cas d'historique incomplet, aucune valeur estimée n'est envoyée.
- Transmission hors connexion, sans doublon : confirmation distincte du bilan.
- Uniquement des bilans complets ; aucun résultat publié pour une campagne
  inachevée dans cet onglet. Protection vérifiée côté serveur et côté interface.
- Clarification des boutons Copier le lien / Copier le lien avec instructions ;
  titre de chargement adapté à une campagne.
- Les délais de chargement et d'inscription restent à optimiser avant PROD.
- Tests locaux : 31 métier serveur, 16 intégration serveur simulée,
  10 API client, 24 parcours campagne, 15 parcours grille, 5 hooks de jeu.
  Validation réelle Apps Script et navigateurs à faire sur TEST.

## V2.6.3 TEST 3 — Partage et comparaison des campagnes

Archive différentielle à installer exclusivement sur le site TEST après TEST 2.
Remplacer index.html, statistics.js, sw.js, README.md, partages-grilles.js ;
ajouter partages-campagnes.js. Le serveur Apps Script TEST 1 reste inchangé.
Conserver partages.js, profiles.js, sync.js, campagnes.json, grilles/ et les icônes.

- Partage depuis la campagne en cours, l'historique ou le catalogue Mes campagnes.
- Un lien enregistré par définition de campagne, réutilisable lors des rejeux.
  L'import conserve le mode, les indices négatifs et l'ordre exact des grilles.
  Les anciens liens de campagne restent utilisables.
- Bouton de comparaison grisé avant la première grille résolue ; ensuite,
  choix des grilles déjà résolues, autres étapes toujours verrouillées.
- Chaque grille résolue génère un résultat cumulé (temps, erreurs et aides
  incluant les relances), envoyé dans l'ordre des étapes. Temps écoulé de
  la première tentative de cette grille à sa résolution. Les résultats
  des grilles résolues sont conservés même après abandon de la campagne.
- Envoi différé à la reconnexion, au focus, périodiquement ou lors de la comparaison.
  Confirmation idempotente et mémorisée par profil, lien, campagne et étape.
- Aucune estimation de l'ancien historique : reconstruction uniquement
  quand les tentatives et leurs données concordent. Sinon, lien utilisable
  mais résultats historiques incomplets signalés ; un rejeu fonctionne.
- Les résultats d'une grille non résolue ne sont pas publiés séparément :
  les relances sont intégrées à son bilan lors de sa résolution.
- Message de résultat en attente rendu plus visible, y compris pour les grilles.
- Pas de notifications ni de défi journalier à cette étape.
- Tests locaux : 19 contrôles de parcours campagne (DOM simulé, logique serveur
  réelle), 15 contrôles de non-régression grille, 5 contrôles des fonctions
  du jeu. Tous les scripts sont vérifiés syntaxiquement. Validation réelle
  dans le navigateur et Google Sheets à faire sur TEST.

## V2.6.3 TEST 2 — Partage de grilles individuelles

À installer exclusivement sur le site TEST après TEST 1. Le serveur Apps Script TEST 1 ne change pas.
Cette archive est différentielle : remplacer les cinq fichiers index.html, statistics.js, sw.js,
README.md et partages.js ; ajouter partages-grilles.js. Conserver tous les autres fichiers,
notamment grilles/, campagnes.json, profiles.js et sync.js.

- Partager une grille numérotée de la bibliothèque en cours de jeu ou après sa résolution,
  ainsi que depuis l'historique pour les parties individuelles avec données complètes.
- Réutiliser le même lien pour le même partage ; importer un lien dans « Grilles partagées »
  ou l'ouvrir directement dans le navigateur.
- Le serveur ne donne aucun résultat avant que le joueur ait lui-même résolu la grille.
- Après résolution : pseudo, résultat, temps de jeu, erreurs, aides, temps écoulé ; bouton Actualiser.
- Le lien est enregistré avant l'ouverture du dialogue de copie, avec l'identité authentifiée.
- Une partie partagée reste une partie classique pour les statistiques et les records.
  Les références de partage suivent les sauvegardes et historiques existants.
- Internet nécessaire pour publier et importer ; une fois la grille commencée, elle peut
  être jouée hors connexion. Le résultat est conservé dans l'historique et retransmis
  en ligne (à la reconnexion, périodiquement ou lors de la comparaison).
- Les campagnes partagées et notifications seront traitées dans les TEST suivants.
- Les grilles personnalisées et les anciennes parties dont les mesures sont incomplètes
  ne sont pas proposées au partage dans TEST 2.
- 15 contrôles de parcours avec DOM simulé et logique métier serveur réelle réussis.
  Syntaxe de tous les scripts vérifiée ; validation navigateur réelle et Google Sheets à réaliser
  avec deux profils TEST. PROD, bibliothèques et synchronisation serveur inchangées.

## V2.6.3 TEST 1 — Socle des partages

- Base : V2.6.2 TEST 8, avec bibliothèques de grilles et campagnes identiques à PROD.
- Nouveau module partages.js, indépendant du consentement aux statistiques.
- Fonctions avancées → Tester le serveur de partage : vérifie la connexion, l'identité authentifiée et la présence des trois onglets.
- Aucun changement des règles du jeu, des sauvegardes, des profils ou de la synchronisation.
- Aucun résultat réel de partage envoyé automatiquement à cette étape. Les boutons de partage/comparaison seront intégrés dans les TEST suivants.
- Prérequis : remplacer le script de statistiques TEST par le fichier Cogiku_Statistiques_V2.6.3_TEST1.txt, exécuter initialiserPartagesV263TEST puis testerPartagesV263TEST dans l'éditeur et mettre à jour le déploiement Web existant (même URL /exec).
- Ne jamais installer ce lot sur le dépôt PROD. Les deux endpoints, le stockage local et les caches sont ceux de TEST 8.
- Le diagnostic nécessite une connexion et un profil associé, ou un pseudo authentifié via son identité locale. Aucun changement de pseudo ou de configuration n'est effectué.
- Tests locaux : 21 tests métier, 16 tests d'intégration serveur avec stockage simulé, 8 tests client simulés. Validation réelle Sheets/Apps Script à effectuer sur TEST.

## V2.6.2 TEST 8 — Partage de campagnes

- Ajout de « Copier le message de partage » avec instructions pour le joueur utilisant déjà une application installée.
- Conservation de « Copier le lien seul », du format des liens et du mécanisme d’importation.
- Aucun changement des règles, sauvegardes ou de la synchronisation.

## Version 2.1.6

- Bibliothèque : 1 608 grilles.
- Filtre sans indice négatif sélectionné par défaut.
- Mode progressif non inclus.

# V2.1.5

920 grilles, dont 210 avec indices négatifs. Filtre sur la bibliothèque individuelle (hasard, non résolue, numéro). Les campagnes restent indépendantes du filtre.

# V2.1.4 — Simplification des données

Accueil : affichage permanent « Pseudo : nom » ou « Pseudo : Non défini ». Suppression des commandes séparées d’import/export des résultats ; la gestion globale des données dans Fonctions avancées reste inchangée.

# V2.1.1 — Ergonomie des campagnes

Page dédiée, reprise explicite, abandon confirmé (catalogue conservé), import de liens pendant une campagne et synchronisation des abandons.

# Cogit V2.0.1

Campagne : bouton sous les sauvegardes, écran de défaite avec Relance, numéro reproductible composé des sept numéros de grille dans l’ordre des formats. Une campagne active à la fois. Les campagnes V52 existantes gardent leurs grilles et obtiennent automatiquement leur numéro.

## V51 — Gestion des données dans Fonctions avancées

La rubrique complète de gestion des données quitte l’accueil. Importation, exportation, fusion et dates restent inchangés.

## V50 — Accueil simplifié

Création, génération et import JSON individuel dans Fonctions avancées. Règles sur une page dédiée. Export individuel dans les outils de partie. Données et bibliothèque inchangées.

# V49 — Date du fichier importé

La confirmation de fusion affiche la date d’exportation contenue dans le JSON. Un avertissement non bloquant apparaît si elle précède la dernière demande d’exportation locale. La date du fichier importé reste visible dans Gestion des données. Les anciens fichiers sans date restent compatibles.

# V48 — Correction export global

Téléchargement JSON direct, sans API de partage, pour éviter les refus de permission. Déplacer le fichier téléchargé vers le dossier iCloud Drive souhaité.

# V47 — Gestion des données

Export/import global JSON depuis l’accueil. Sur iOS, utiliser Enregistrer dans Fichiers dans la feuille de partage si disponible ; sur Mac déplacer le téléchargement dans iCloud Drive. Importer avant de jouer sur un autre appareil, puis sauvegarder et exporter après le jeu. Fusion par identifiant, sauvegarde la plus récente en cas de conflit, suppressions mémorisées à partir de V47. Les anciennes suppressions ne sont pas reconstructibles. Les fichiers de grille et de résultats individuels restent compatibles.

## V41 — grille épurée

Les cases vides ne montrent plus de point central ; les noms des couleurs ne sont plus affichés dans les cases. Les indices et toutes les règles restent inchangés.

# Cogit

**Cogit** (anciennement ColorDigitLogic) est une application web indépendante permettant de recopier, compléter et vérifier des grilles de logique mêlant **nombres et couleurs**. Elle fonctionne sur ordinateur, tablette et téléphone, directement dans le navigateur.

**Version actuelle : V49** — application web installable (PWA), utilisable hors ligne après un premier chargement, avec solveur et contrôle immédiat des erreurs par rapport à la solution unique lorsqu’elle existe.

**Jouer :** https://pixou2000.github.io/Cogit/

## V40 — nouveau nom et nouveau logo

- L’application s’appelle désormais **Cogit** (anciennement **ColorDigitLogic**).
- Nouveau logo sur l’accueil et nouvelles icônes PWA (`icon-192.png` et `icon-512.png`) : chiffres dans les cases, indices violet et rouge sans chiffre, indice numérique 5 conservé.
- Le titre du navigateur, le nom d’installation et le manifeste PWA sont mis à jour.
- L’URL GitHub Pages reste **https://pixou2000.github.io/ColorDigitLogic/** : aucun changement de dépôt n’est nécessaire.
- Les **clés localStorage** (`colordigitlogic_*`), les types JSON (`ColorDigitLogicResults`, `ColorDigitLogicRecords`) et le schéma des bibliothèques (`ColorDigitLogic-library-v1`) restent **inchangés** pour préserver l’historique, les records, les sauvegardes et la compatibilité des imports.
- Les exports nouvellement téléchargés portent le préfixe `Cogit` ; les anciens fichiers JSON restent importables.
- Les sept bibliothèques de grilles sont conservées sans modification.
- Lors d'une mise à jour d'une PWA déjà installée, l'ancienne icône peut rester visible temporairement à cause du cache du système ; si nécessaire, supprimer puis réinstaller le raccourci **après avoir exporté les résultats par précaution**.

## Correction V39 — records propres à chaque grille

- Le message « Record de la grille 2x3-0003 ! » n'apparaît que si la nouvelle victoire améliore le **nombre d'erreurs**, ou à erreurs égales le **temps** de la meilleure victoire antérieure sur cette grille.
- Le numéro de tentative n'intervient pas dans les records propres à une grille.
- Les records par format restent classés par **tentative**, puis **erreurs**, puis **temps** ; leur annonce reste prioritaire.
- Une première victoire sur une grille, sans nouveau record de format, affiche simplement « GAGNÉ ! ».

## Nouveautés V38 — records de grille et accueil

- Une victoire améliorant le classement général affiche **« Nouveau record format 2x3 ! »** (format adapté).
- Sinon, une victoire plus rapide qu'une victoire précédente sur le même numéro affiche **« Record de la grille 2x3-0004 ! »** (identifiant adapté).
- Une première victoire sur une grille, sans record de format, affiche uniquement **« GAGNÉ ! »**.
- Le record de format conserve les priorités **tentative minimale, erreurs minimales, temps minimal** ; le record de grille compare les temps des victoires sur le même identifiant.
- L'accueil présente le logo du jeu à côté du titre et une phrase décrivant son objectif.

## Correction V37 — annonce des records

- Le message « Nouveau record ! » est affiché **uniquement** si la victoire améliore réellement le record du format, selon les mêmes critères que le tableau : tentative minimale, erreurs minimales, puis temps minimal.
- Une première victoire sur un numéro de grille après plusieurs tentatives ne déclenche plus à tort « Nouveau record ! » si un meilleur record existe déjà sur le format.
- L’historique, les tentatives et les bibliothèques restent inchangés.

## Nouveautés V36 — tentative visible et correction immédiate des erreurs

- Le numéro de tentative d’une grille de bibliothèque apparaît dans la barre de jeu, à côté de son identifiant, et pas seulement dans un élément masqué de l’ancienne interface.
- Lorsqu’une saisie de chiffre ou de couleur est incorrecte, elle est **annulée immédiatement** : la valeur précédente de ce champ est conservée, l’autre champ de la case n’est pas modifié.
- Un **cadre rouge** reste sur la case fautive jusqu’à une saisie correcte sur cette case ; le message « ERREUR 1/3 » ou « ERREUR 2/3 » apparaît brièvement sur la grille.
- Une erreur n’est comptée qu’une fois et ne peut plus être recomptée lors d’une saisie correcte ailleurs.
- À la troisième erreur, la partie est perdue et enregistrée dans l’historique, comme en V34/V35.
- Les sept bibliothèques, le classement des records et l’historique sont conservés.

## Nouveautés V35 — numéro de tentative et priorité des records

- Lors du lancement d’une grille de bibliothèque, affichage de « Grille 2x3-0003 — Tentative 2 » sur l’écran de jeu, y compris en mode « Non encore résolue ».
- Les records des parties gagnées sont désormais classés par **tentative minimale**, puis **erreurs minimales**, puis **temps minimal**.
- La table des records affiche le numéro de tentative lorsqu’il est connu.
- Les historiques importés sont fusionnés et les numéros de tentative recalculés dans l’ordre chronologique des parties connues.
- Pour les anciens records sans numéro de tentative vérifiable, celui-ci reste « inconnu » ; il n’est pas inventé.
- Les défaites restent enregistrées et ne sont jamais admissibles comme records.

## Nouveautés V34 — défaites et tentatives

- Une partie perdue à la troisième erreur est enregistrée dans l’historique avec le résultat **PERDU** et son temps d’arrêt.
- L’historique affiche **Résultat** et **Tentative**. Les tentatives sont numérotées chronologiquement pour chaque identifiant de grille de la bibliothèque (1, 2, 3, etc.).
- Une grille perdue reste proposée par le mode « Non encore résolue » ; seule une victoire la retire de cette sélection.
- Les défaites ne comptent pas pour les records. Les anciennes parties sans résultat explicite sont considérées comme gagnées.
- Les exports et imports de résultats conservent les défaites et les tentatives, calculées à partir des parties enregistrées.

## Nouveautés V33 — messages sur la grille et limite d’erreurs

- **Victoire** : affichage « GAGNÉ ! » en superposition au centre de la grille, avec le temps, le nombre d’erreurs et l’éventuel nouveau record.
- **Erreur** : message temporaire « ERREUR 1/3 » ou « ERREUR 2/3 » directement sur la grille (environ 1,1 seconde).
- **Troisième erreur** : affichage permanent « PERDU » et « 3 erreurs sur 3 » ; arrêt du chronomètre et verrouillage de la partie. Une partie perdue n’est pas enregistrée comme une victoire et ne marque pas la grille de bibliothèque comme résolue.
- Le compteur d’erreurs affiche désormais `Erreurs : 0/3` à `3/3`.
- Les grilles, bibliothèques, résultats précédents et modes de jeu V32 sont conservés.
- La limite s’applique aux erreurs détectées immédiatement lors de la saisie (solution unique connue ou indice voisin contredit). Si le solveur ne peut pas certifier une solution unique, le contrôle reste limité aux indices vérifiables.

## Nouveautés V32 — bibliothèque fixe

- 710 grilles numérotées : 110 en 2×3 et 100 dans chacun des six autres formats.
- Sur l'accueil, sélectionner un format puis choisir une grille au hasard, par numéro, ou la première non encore résolue **sur cet appareil**.
- Les résultats enregistrent le numéro de grille de bibliothèque ; il figure dans l'historique et les exports JSON.
- Les sept fichiers `grilles/*.json` doivent être publiés sur GitHub Pages avec `index.html`.
- Les grilles de la bibliothèque sont des puzzles prêts à jouer, tandis que le générateur aléatoire et le mode préparation restent disponibles.
- Les historiques restent locaux à chaque navigateur : le statut « non encore résolue » ne se synchronise pas automatiquement entre appareils.
- La difficulté de la bibliothèque reste provisoire. Les grilles sont issues du générateur V1 et ne contiennent pas d'indices négatifs.

## Fonctionnalités

- Grilles de plusieurs formats : **2×3, 3×3, 3×4, 4×4, 4×5, 5×5 et 5×6**.
- Démarrage sur une grille vide **2×3**.
- **Mode préparation** : saisie des indices situés entre les cases (sommes numériques ou mélanges de couleurs), y compris les indices négatifs. Les emplacements laissés vides ne comportent pas d'indice.
- **Mode jeu** : saisie des nombres et couleurs dans les cases.
- Palettes adaptées à la taille de la grille, avec les couleurs dans l'ordre **bleu, rouge, jaune, blanc, noir**, suivies des mélanges disponibles.
- Annulation, effacement de la sélection et vérification de la grille.
- Chronomètre avec pause, reprise et remise à zéro ; mémorisation de records par format de grille sur l'appareil.
- Sauvegarde locale et **import/export JSON** pour conserver une grille et son temps écoulé.
- Interface adaptée aux écrans tactiles ; fond gris autour du plateau pour distinguer les cases blanches.

## Utilisation

### 1. Préparer une grille

1. Choisir le format souhaité dans le menu **Format**.
2. Cliquer sur **Nouvelle grille vide** si nécessaire.
3. En mode préparation, sélectionner un emplacement entre deux cases, puis choisir son indice numérique ou coloré.
4. Utiliser l'option d'indice négatif pour indiquer qu'une somme ou un mélange est **interdit**.
5. Laisser vides les emplacements sans indice. Un second clic sur la même valeur permet d'effacer un indice saisi par erreur.

### 2. Résoudre la grille

1. Cliquer sur **Passer en mode jeu**.
2. Sélectionner une case et lui attribuer un nombre et une couleur.
3. Utiliser **Annuler** ou **Effacer la sélection** si nécessaire.
4. Cliquer sur **Vérifier** pour contrôler les contraintes de la grille.

Le chronomètre démarre au passage en mode jeu et peut être mis en pause ou repris.

### 3. Sauvegarder ou transférer une partie

- **Sauvegarder sur cet appareil** : conserve la grille dans le stockage local du navigateur.
- **Recharger la sauvegarde** : récupère cette sauvegarde locale.
- **Exporter en fichier JSON** : télécharge une copie de la grille, incluant le temps écoulé.
- **Importer une grille JSON** : recharge un fichier précédemment exporté, y compris sur un autre appareil.

Les sauvegardes locales et les records **ne se synchronisent pas automatiquement** entre appareils. Pour transférer une partie, utiliser le fichier JSON.

## Installer Cogit sur iPhone ou iPad

1. Ouvrir https://pixou2000.github.io/ColorDigitLogic/ dans **Safari**.
2. Toucher le bouton **Partager**.
3. Choisir **Sur l'écran d'accueil**, puis **Ajouter**.
4. Lancer Cogit depuis l'icône ajoutée.

L'application est conçue pour fonctionner **hors ligne après un premier chargement en ligne**. Pour vérifier : ouvrir l'application une première fois, fermer l'application, activer le mode Avion et la relancer depuis son icône.

## Installation sur GitHub Pages

Le projet comprend cinq fichiers à placer à la racine du dépôt :

| Fichier | Rôle |
| --- | --- |
| `index.html` | Interface, styles et logique du jeu |
| `manifest.webmanifest` | Informations nécessaires à l'installation de la PWA |
| `sw.js` | Mise en cache pour l'utilisation hors ligne |
| `icon-192.png` | Icône de l'application (192 px) |
| `icon-512.png` | Icône de l'application (512 px) |

Pour publier une nouvelle version, remplacer les fichiers modifiés dans le dépôt GitHub, puis attendre la mise à jour de GitHub Pages. Le cache de la PWA peut nécessiter un rechargement ou une mise à jour pour afficher la dernière version.

## Structure du code

Le fichier `index.html` regroupe trois technologies :

- **HTML** : éléments de l'interface (plateau, boutons et palettes).
- **CSS**, dans la balise `<style>` : apparence et adaptation aux tailles d'écran.
- **JavaScript**, dans la balise `<script>` : construction de la grille, interactions, vérifications, chronomètre et sauvegardes.

Le code peut être consulté et modifié avec **Visual Studio Code**. Pour mettre le fichier en forme : **Shift + Option + F** sur Mac. Pour prévisualiser ce README : **Cmd + Shift + V**.

## Évolutions possibles

- Ajouter un solveur automatique.
- Expliquer les déductions étape par étape.
- Améliorer la validation des grilles et la détection de solutions uniques.

---

*Projet personnel indépendant, non affilié au jeu ColorDigitLogic d'origine.*

## Indépendance du projet

ColorDigitLogic est un projet personnel indépendant, non affilié aux créateurs du jeu Acrylogic. Les grilles d’origine ne sont pas distribuées avec cette application.


## Version 16 — Contrôle des erreurs

En mode jeu, la saisie d'un chiffre ou d'une couleur est comparée aux indices voisins dès que les deux valeurs nécessaires sont renseignées. Toute nouvelle contradiction incrémente le compteur d'erreurs. Le compteur est inclus dans les exports JSON et les sauvegardes locales. Annuler une action ne retire pas les erreurs déjà commises.


## Version 17 — Solveur (étape 1)

Le bouton **Résoudre** cherche une affectation des paires chiffre-couleur respectant tous les indices, les cases déjà saisies et l'unicité de chaque paire. Il recherche jusqu'à deux solutions pour distinguer une solution unique de plusieurs solutions, avec une limite de 7 secondes. Une solution trouvée peut être affichée après confirmation. Le calcul s'effectue localement dans le navigateur.

## Version 18 — Vérification par solution unique

Au passage en **mode jeu**, l'application calcule une solution de référence à partir des **indices seuls**, en ignorant volontairement toutes les valeurs déjà saisies dans les cases. Si une seule solution est trouvée et que la recherche se termine sans dépasser le délai, chaque chiffre et couleur nouvellement saisi est immédiatement comparé à cette solution.

- Une saisie incorrecte augmente le compteur d'erreurs **une seule fois**, même si elle contredit également un indice.
- Cliquer une deuxième fois sur une valeur déjà présente ne compte pas comme une nouvelle saisie.
- Les erreurs sont comptabilisées même si les cases voisines sont encore vides.
- Si plusieurs solutions existent, si aucune solution n'existe ou si le calcul dépasse 7 secondes, seul le contrôle des indices voisins est appliqué.
- Modifier les indices invalide la solution de référence. Elle est recalculée lors du prochain passage en mode jeu.
- Le bouton **Résoudre** continue de tenir compte des valeurs actuellement présentes dans les cases, contrairement au calcul de la solution de référence.
- Les sauvegardes JSON et les records restent compatibles avec les versions précédentes.

**Limite connue :** la recherche s'exécute dans le navigateur ; sur une grille difficile, l'interface peut être momentanément occupée pendant le calcul.


## Version 19 — Générateur de grilles

Le bouton **Générer une grille** crée une répartition aléatoire de toutes les paires chiffre-couleur, calcule un indice par frontière (somme ou mélange), puis utilise le solveur pour rechercher une grille à solution unique. Une fois cette unicité établie, il retire des indices tant que l'unicité reste démontrée.

- Les cases sont **vides** dans la grille créée : il faut passer en mode jeu pour la résoudre.
- Les grilles ne sont annoncées comme **uniques** que lorsque le solveur a terminé la vérification sans dépasser son délai.
- Si la recherche échoue, la grille en cours est conservée.
- Le générateur travaille localement dans le navigateur, sans serveur.
- Le résultat est exportable en JSON comme les autres grilles.
- **Limites :** la génération peut prendre plusieurs secondes, notamment en 5×6 ; la difficulté n'est pas encore calibrée, et la suppression des indices est une heuristique, pas une minimisation garantie.


## V20 — Fin de partie automatique et records

Lorsque la grille est entièrement remplie et que **chaque chiffre et chaque couleur** correspond à la solution unique calculée à partir des indices, la partie est automatiquement terminée :

- Le chronomètre s'arrête immédiatement après la dernière saisie correcte.
- Un message « Grille résolue ! » affiche le temps et le nombre d'erreurs.
- Le record du format de grille est mis à jour si le temps est meilleur, et son affichage est actualisé sans recharger la page.
- Le bouton « Vérifier » reste disponible pour les grilles incomplètes ou les situations sans solution unique confirmée.
- Une solution **affichée par le bouton Résoudre** ne donne pas droit à un record.

**Limite :** la fin automatique suppose qu'une solution unique ait été calculée. Si la recherche est indéterminée ou si la grille a plusieurs solutions, le contrôle des indices reste disponible.


## V21 — Records partageables entre appareils

Un **tableau des records** affiche le meilleur temps pour chaque format, avec le nombre d'erreurs et la date. Deux nouvelles commandes permettent d'**exporter** les records dans `ColorDigitLogic_records.json` et de les **importer** sur un autre appareil (Mac, iPad ou iPhone), par exemple via iCloud Drive.

- L'importation **fusionne** les records : seul le meilleur temps de chaque format est conservé. En cas d'égalité, le record local est conservé.
- Les anciens records enregistrés dans `localStorage` par les versions précédentes sont repris automatiquement. Leur **date et nombre d'erreurs sont inconnus** et sont affichés par « — ».
- Les nouveaux records comprennent le temps en millisecondes, le nombre d'erreurs et la date ISO.
- Le fichier exporté est distinct des fichiers JSON des grilles. Les records restent disponibles localement après l'export.
- La synchronisation **n'est pas automatique** : il faut exporter et importer le fichier lorsqu'on souhaite transférer les meilleurs temps entre appareils.
- Le stockage local peut être effacé par le navigateur ; conserver une copie du JSON dans iCloud Drive est recommandé.

**Format JSON** : `{ "type": "ColorDigitLogicRecords", "version": 1, "exportedAt": "...", "records": { "2x3": { "timeMs": 154000, "errors": 1, "date": "..." } } }`.


## V22 — Historique complet des parties

Chaque **partie terminée normalement** est enregistrée dans le stockage local du navigateur avec un identifiant unique, la date, le format de grille, le temps et le nombre d'erreurs. Les parties simplement commencées, abandonnées ou révélées par le solveur ne sont pas enregistrées comme réussites.

- Un tableau affiche les 100 dernières parties, avec les statistiques globales (nombre de parties, temps moyen, erreurs moyennes).
- Les records par format sont conservés.
- **Exporter les résultats (JSON)** crée `ColorDigitLogic_resultats.json`, qui contient toutes les parties enregistrées, même celles au-delà des 100 dernières affichées, ainsi que les anciens records.
- **Importer des résultats JSON** fusionne les parties de plusieurs appareils par identifiant unique et évite de compter deux fois une partie déjà importée.
- L'importation des anciens fichiers `ColorDigitLogic_records.json` (V21) reste possible, mais ils ne contiennent pas l'historique des parties.
- L'export/import est **manuel** : placer le fichier dans iCloud Drive facilite le transfert, mais ne crée pas de synchronisation automatique.
- Les parties effectuées avant la V22 ne peuvent pas être reconstituées à partir des seuls records.

**Important :** les statistiques sont basées sur les parties terminées, et non sur toutes les tentatives commencées. Le classement par niveau de difficulté sera ajouté ultérieurement, lorsque l'évaluateur de difficulté sera disponible.


## V23 — Interface par écran

- Accueil : format, grille vide, génération, chargement local ou import JSON, historique et records.
- Préparation : grille et palette d’indices immédiatement dessous, bouton Jouer ; commandes secondaires dans Options sur téléphone ou à droite sur écran large.
- Jeu : grille et palette chiffres/couleurs sous la grille, chronomètre et erreurs en bandeau compact ; commandes secondaires dans Options.
- Historique : écran dédié avec statistiques, records et import/export des résultats.
- Taille des cases calculée selon l’espace disponible et le format de grille.
- Le moteur de jeu, le solveur, les sauvegardes et l’historique restent inchangés.

**Attention :** le retour à l’accueil ne supprime pas la grille en cours ; elle reste en mémoire tant que la page n’est pas rechargée. Utiliser « Sauvegarder sur cet appareil » pour la conserver après fermeture.


## V24 — Génération suivie et lancement direct

- Un écran de progression reste visible pendant la génération, avec tentative en cours, temps écoulé et nombre d'indices examinés. La barre représente le temps consommé dans le budget de génération, **pas** un pourcentage garanti d'achèvement.
- Le résultat final est affiché, y compris en cas d'échec (bouton Continuer pour revenir à l'accueil).
- Lorsqu'une grille est générée, l'application ouvre directement le **mode jeu** et démarre le chronomètre. Le résultat de génération reste visible dans le message de statut.
- Les boutons **Pause/Reprendre** et **Exporter** sont accessibles directement dans la barre du mode jeu, sur mobile et ordinateur.
- Les commandes secondaires restent dans Options sur mobile.


## V25 — Nombre d’indices dans les résultats

- Affichage permanent du nombre d’indices effectivement présents dans la grille, en préparation et en jeu (indices positifs et négatifs comptés chacun pour un).
- Ajout de la colonne **Indices** dans l’historique des parties.
- Chaque nouvelle partie terminée enregistre `clueCount` avec le format, la durée, les erreurs et la date.
- Les sauvegardes et exports de grille contiennent `clueCount` à titre informatif ; au chargement, le nombre est recalculé depuis `clues`, source de vérité.
- Export des résultats au format version 3, avec import compatible avec les fichiers des versions 2 et 3.
- Les anciennes parties n’ayant pas enregistré le nombre d’indices affichent « — » : cette donnée ne peut pas être reconstituée depuis les seuls résultats historiques.


## V26 — Classement des records par erreurs, puis temps

Le record d’un format est désormais la partie avec **le moins d’erreurs**, puis, à égalité d’erreurs, **le temps le plus court**. Cette règle s’applique aux nouvelles parties, à l’importation et à la fusion des historiques.

Les records anciens dont le nombre d’erreurs est inconnu ne sont plus assimilés à zéro erreur. Ils restent visibles jusqu’à l’obtention d’un résultat comparable avec un nombre d’erreurs connu. L’historique des parties n’est pas modifié.


## V28 — Règles à l’accueil et évaluation automatique

- La page d’accueil présente le but et les règles : unicité des paires chiffre-couleur, sommes, mélanges et indices négatifs.
- Lors du passage en **mode jeu**, qu’il soit manuel ou consécutif à une génération, la difficulté est évaluée automatiquement et affichée dans le bandeau de jeu (1 à 5). Le détail est disponible dans la zone de messages.
- L’évaluation est calculée à partir des indices de la grille, indépendamment des réponses déjà saisies.
- Le niveau est enregistré avec chaque partie terminée et apparaît dans l’historique. Les anciennes parties sans niveau affichent « — » ; l’importation de leurs fichiers reste possible.
- **Attention :** l’évaluateur V27/V28 est encore une estimation provisoire fondée sur des propagations de contraintes. Il ne distingue pas encore rigoureusement les cinq techniques progressives prévues ; le niveau 5 peut signifier simplement que ces techniques sont insuffisantes.


## V29 — Exemple visuel sur la page d’accueil

Entre « But du jeu » et « Règles », ajout d’un exemple statique 2×3 montrant côte à côte la grille à compléter et sa solution. Les indices sont identiques dans les deux grilles. Les six combinaisons chiffre-couleur sont utilisées exactement une fois. Cet exemple est purement illustratif et ne modifie ni la partie ni le stockage.


## V30 — Exemples visuels des mélanges

- L’exemple 2×3 sur l’accueil présente maintenant un indice **violet** entre deux cases de couleurs bleue et rouge. Tous les indices de l’exemple correspondent à la solution affichée.
- Les règles comportent un tableau visuel des mélanges : deux cases colorées, puis leur indice sous forme de cercle. Les 15 exemples couvrent les mélanges de couleurs primaires, le blanc neutre, le noir dominant et les paires de couleurs identiques.
- Aucun changement de logique de jeu ni de format de sauvegarde.


## V31 — Clarification de l’exemple sur l’accueil

- Déplacement de la règle d’unicité des combinaisons chiffre + couleur immédiatement après le but du jeu, avant la grille 2×3.
- Légende visuelle des trois indices (numérique, couleur, négatif) sous la grille d’exemple.
- Le dernier indice numérique de l’exemple est désormais un **indice négatif 4** (la somme réelle de la dernière ligne est 5), avec un contour rouge, dans les deux vues de la même grille.
- Les autres règles et les exemples de mélanges sont conservés.


## V42 — Compteurs dans les palettes de jeu

Les palettes des chiffres et des couleurs (sous la grille en mode jeu) affichent des points gris foncé représentant les placements encore disponibles. Pour un format 2×3, chaque chiffre a initialement 2 points et chaque couleur 3 points. Les points sont actualisés après chaque saisie correcte, effacement, annulation ou chargement. Les couleurs de la palette sont désormais carrées. Les indices et la grille ne changent pas.


## V43 — Palettes épuisées
Quand un chiffre ou une couleur n’a plus de placements disponibles, son bouton de palette devient entièrement gris et son contenu est masqué. Il reste possible de le sélectionner pour modifier une case déjà renseignée.

## V44 — Rejouer et double chronométrage
- Après trois erreurs, bouton Rejouer ? : mêmes indices et identifiant, grille vide, erreurs et chronos remis à zéro.
- Temps effectif suspendu hors écran de jeu, onglet masqué ou fenêtre sans focus ; reprise automatique. Temps écoulé depuis le départ, interruptions comprises.
- Compteur d’interruptions, bilan et historique enrichis ; records fondés sur le temps effectif comme auparavant.
- Sauvegardes JSON et locales : reprise des chronos et du compteur. Anciennes sauvegardes : temps effectif conservé, temps écoulé et interruptions inconnus.
- Aucun mode Campagne dans cette version.

## V45 — Plusieurs sauvegardes locales

Liste des parties sauvegardées, compteur dynamique, date de dernière sauvegarde, reprise et suppression individuelle. Migration de la sauvegarde unique V44. Une partie terminée est retirée de la liste.


## V46 — Accès direct aux sauvegardes

- Bouton Sauvegarder visible à côté d’Exporter en mode jeu, sans ouvrir Options.
- Liste des sauvegardes repliée à chaque retour à l’accueil ; le bouton de chargement permet de l’ouvrir et de la refermer.
- Compteur, données locales et chronométrage inchangés.

## V52 — Campagne
Sept formats aléatoires, progression, reprise, bilan et historique spécifique. Export global inclut les campagnes. Une campagne active ; en cas de conflit entre deux campagnes actives, la plus récente est conservée.

## V2.1
Pseudo facultatif, catalogue des campagnes personnelles et reçues, liens de partage, rejeu, migration et synchronisation des campagnes, règles complétées.

## V2.1.2
Historique des campagnes indépendant, bilan provisoire, pseudo sur l’accueil, lien de partage visible avant copie, noms Pseudo_XX et migration des anciens noms.

## V2.1.3
Le changement de pseudo renomme les campagnes personnelles (catalogue, campagne active et historique), sans modifier leurs identifiants, numéros, grilles ou résultats. La migration au démarrage et après import applique le pseudo courant. Les campagnes reçues gardent leur nom ; les anciens liens restent utilisables.

## V2.1.7
Trois indices positifs supplémentaires par tentative individuelle, contour vert. Choix par propagation logique depuis les cases renseignées. Aides persistantes dans les sauvegardes et historiques, prises en compte dans les records. Pas d’aide en campagne.

## V2.1.8
Dix formats individuels : ajout de 3x2, 4x3, 5x4, chacun avec 20 grilles initiales (15 sans négatif, 5 avec un négatif). Campagnes inchangées à sept formats. Générateur V7 compatible.

## V2.1.10
Une campagne active par longueur (mini, courte, longue). Migration de la campagne active existante et fusion des sauvegardes par longueur, avec conservation de la plus récente en cas de conflit. Progression et abandon indépendants.


## V2.1.10 — Actualisation des règles
Documentation intégrée mise à jour : déverrouillage des indices négatifs par record sans erreur ni aide, trois longueurs de campagne, orientations aléatoires, campagnes simultanées et records séparés. Aucun changement de logique de jeu.

## V2.1.11 — Mini candidats

Annotations manuelles indépendantes pour les chiffres et les couleurs, via le bouton Candidats. Un appui ajoute ou retire une hypothèse. Une saisie définitive correcte efface uniquement les candidats du même type. Annuler restaure les annotations ; Effacer en mode Candidats retire uniquement les annotations de la case. Les candidats sont sauvegardés avec les cases, y compris en campagne, sans aide, erreur ni changement de stock. Les anciennes sauvegardes restent compatibles. Les règles intégrées sont actualisées.

## V2.1.12 — Lisibilité des mini candidats

- Mini chiffres et couleurs recentrés à 30 % et 70 % de la hauteur des cases.
- Palettes à fond noir en mode Candidats, chiffres et points de stock blancs.

## V2.1.13 — Modes de saisie distincts

Boutons Valeurs et Candidats explicites, fond orangé et palette noire avec petits chiffres et pastilles rondes en mode Candidats, contour orange de la case sélectionnée. Le mode reste actif lors des changements de case et des annulations ; un second appui sur Candidats ne le désactive pas. Les stocks restent visibles en mode Valeurs. Une nouvelle partie ou une reprise démarre en mode Valeurs. Règles intégrées actualisées.

## V2.1.14 — Historique et gestion des données

Trois filtres cumulables sur une ligne : catégorie (orientations équivalentes), difficulté et résultat. Statistiques de la sélection, numéros de tentative calculés sur tout l’historique, réinitialisation à chaque ouverture. Les records restent indépendants des filtres. Export et import globaux directement visibles dans Fonctions avancées.
