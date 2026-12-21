# StreamPod - Direction artistique

Charte de l'identité visuelle StreamPod. Document **autoportant** : tout ce qui est nécessaire pour reproduire l'identité (couleurs, typographie, grille, motifs, mouvement) est écrit ici en valeurs exactes. Pas besoin d'ouvrir le CSS du site.

**Portée** : web (site vitrine), réseaux sociaux, interface de l'application Windows.
**Source de vérité** : ce document (maintenu à l'identique dans le dépôt du site et dans celui de l'application) pour l'identité ; `styles.css` (site) et `src/styles.css` (application) en sont les implémentations. Les documents restent alignés : toute évolution de l'un se répercute dans les autres. Le dossier `design-landing-page-streampod/` est une archive historique : il **ne fait plus foi** depuis le 2026-12-16 et ne se modifie jamais.

**Verrouillé** (ne se négocie pas) : le couple `#0a0a0a` / `#74d8a0`, les trois familles typographiques, le ratio du logo, la grille de croix 64 px sur le site, la courbe de transition unique, les règles anti « AI slop » du § 1.
**Libre** : les compositions, les mises en page, le choix des formats, les illustrations produit (captures, schémas) tant qu'elles respectent la palette, le ton et ces règles.

---

## 1. Positionnement, ton et règles anti « AI slop »

StreamPod est un outil : léger, local, sans superflu. L'identité traduit cette promesse par une esthétique **sobre d'outil** : fond quasi noir, texte lisible en sans-serif, monospace réservé au technique, arborescences de fichiers, une seule couleur d'accent qui sert à confirmer.

**Ton rédactionnel** : français, phrases courtes, factuel. On annonce ce que le produit fait et ce qu'il ne fait pas. Les promesses sont chiffrées (`0 télémétrie`, `~4 Mo`) plutôt que qualifiées, et restent exactes. Depuis la v0.3.0, StreamPod fait une seule requête réseau, la recherche de mise à jour vers GitHub, désactivable : ne plus écrire `100 % local` ni `0 requête réseau`.

### Règles anti « AI slop »

Ces motifs font paraître un visuel « généré par une IA ». Ils sont **interdits** sur tous les supports :

- les **kickers** (petit label en capitales au-dessus d'un titre) ;
- les **numéros décoratifs** (`01`, `02`…) hors d'une vraie suite ordonnée (`<ol>` d'étapes) ;
- les **grilles de cartes uniformes** (3 ou 6 cartes identiques avec titre et texte) ;
- le **monospace en corps de texte** : il reste aux chemins, noms de fichiers, tailles et données ;
- les **halos et lueurs** : ni sur le logo, ni autour du curseur, ni derrière un titre ;
- les **dégradés décoratifs**, quels qu'ils soient (aucun dégradé dans le système) ;
- les **boucles infinies** (balayage, pulsation, clignotement) ;
- la **parallaxe et la perspective 3D** ;
- les **apparitions au scroll** (reveals) et les entrées animées au chargement ;
- les **compteurs simulés** (une taille ou un nombre qui « monte » pour faire vivant) ;
- les **superlatifs marketing** (« révolutionnaire », « ultime ») et les slogans creux.

Une retouche visuelle ne change **jamais** les textes ni le positionnement produit.

**Ce que l'identité n'est pas non plus** : pas de néon gaming (violet ou cyan saturés, italiques agressives), pas de skeuomorphisme, pas d'ombres portées dures, pas de bordures épaisses, pas d'illustration 3D, de mascotte ni d'emoji dans les visuels de marque.

---

## 2. Logo

| Fichier | Dimensions | Usage |
|---|---|---|
| `assets/streampod-logo.png` | 431 × 512 px | logo principal (wordmark) |
| `assets/streampod-logo-84.png` | 71 × 84 px | logo de la nav et du footer du site |
| `assets/streampod-favicon.png` | 256 × 256 px | tous les usages carrés : favicon, avatar, icône |
| `assets/og-image.png` | 1200 × 630 px | image de partage (`og:image`), recette au § 10 |

**Règles**

- **Ratio natif `431 / 512` (≈ 0,842) inviolable.** Toujours redimensionner par la hauteur, largeur `auto`.
- Hauteurs de référence : **28 px** (marque principale, sur le site comme dans l'app), **21 px** (marque secondaire, footer du site). Hauteur minimale lisible : **16 px**.
- **Pas de halo** : le logo s'affiche sans `drop-shadow` ni lueur, sur tous les supports.
- **Zone de respiration** : au moins la moitié de la hauteur du logo, libre de tout élément, sur les quatre côtés.
- Le logo est **décoratif** : il accompagne toujours le nom en texte (`alt=""` en HTML). Il ne porte jamais seul l'identification, hors contexte carré (avatar, icône).

**Interdits** : recolorer, appliquer un dégradé, déformer, faire pivoter, ajouter un contour, une ombre ou un cadre, poser le logo sur une photo chargée, ou sur fond clair (aucune variante fond clair n'existe : voir § 14).

---

## 3. Nom et wordmark

- Orthographe : **`StreamPod`**, un seul mot, deux capitales, sans espace ni tiret. Jamais « Streampod », « StreamPOD », « Stream Pod ».
- Wordmark : **Space Grotesk 700**, `20 px`, `letter-spacing: -0.01em`. Variante secondaire (footer) : `15 px`.
- **Règle de l'accent** : le fragment « Pod » se colore en `#74d8a0` **une seule fois par page ou par écran**, en position de marque principale (en-tête du site, en-tête de l'app, avatar, visuel d'accroche). Partout ailleurs (footer, corps de texte, mentions légales, documentation), le wordmark est monochrome (`#ededed`).
- Jamais deux wordmarks accentués dans un même visuel.

```html
<!-- marque principale -->
<span class="brand-name">Stream<span class="brand-accent">Pod</span></span>
<!-- marque secondaire -->
<span class="brand-name">StreamPod</span>
```

---

## 4. Palette

Le couple identitaire est **fond `#0a0a0a` + accent `#74d8a0`**. Tout le reste est une échelle de gris strictement neutres. Contrastes calculés selon WCAG 2.x.

### Accent

| Valeur | Rôle | Contraste sur `#0a0a0a` |
|---|---|---|
| `#74d8a0` | « Pod » du wordmark principal, succès, micro-signaux fixes, focus clavier | 11,38:1 |

**Règle du vert** : réservé au « Pod » du wordmark principal, aux états de succès (`✓`), aux micro-signaux fixes (points de statut, coche, numéro d'étape d'une vraie `<ol>`), au survol et au focus des liens de guides, à la barre de progression en app et à l'anneau de focus clavier. **Jamais** en fond de bloc, jamais en couleur de texte courant, jamais en fond de bouton, jamais animé en boucle (seule la transition courte de 180 ms au survol des liens de guides est autorisée).

### Surfaces

| Valeur | Rôle |
|---|---|
| `#0a0a0a` | fond de page ou de fenêtre : la surface par défaut |
| `#0d0d0d` | panneau : un cran au-dessus du fond, presque imperceptible |
| `#1a1a1a` | pastille inline, champ de saisie, rail de progression |
| `rgba(255, 255, 255, 0.08)` | filet standard (séparateurs) |
| `rgba(255, 255, 255, 0.10)` | filet renforcé (bordure de panneau), trait de la grille de croix |
| `rgba(255, 255, 255, 0.16)` | bordure de bouton fantôme au repos |
| `rgba(255, 255, 255, 0.40)` | bordure de bouton fantôme au survol |
| `rgba(255, 255, 255, 0.04)` | fond de bouton fantôme au survol |
| `rgba(0, 0, 0, 0.60)` | ombre du panneau archive (`0 20px 60px`) |

### Texte

| Valeur | Rôle | Contraste sur `#0a0a0a` |
|---|---|---|
| `#ffffff` | état survolé des surfaces claires uniquement | 19,80:1 |
| `#ededed` | texte principal, titres | 16,91:1 |
| `#c9c9c9` | texte technique (nom de fichier, extension) | 11,96:1 |
| `#9a9a9a` | texte secondaire (chapeaux, réponses) | 7,04:1 |
| `#8a8a8a` | texte tertiaire (descriptions), liens de nav au repos | 5,73:1 |
| `#858585` | barre de statut ; **plancher AA sur `#1a1a1a`** (4,72:1) | 5,37:1 |
| `#808080` | labels discrets, liens de footer, éléments exclus | 5,01:1 |
| `#7c7c7c` | mentions basses, métadonnées, copyright ; **plancher AA sur `#0a0a0a` et `#0d0d0d`** (4,66:1 sur `#0d0d0d`) | 4,74:1 |

Aucun texte ne descend sous `#7c7c7c` sur `#0a0a0a` ou `#0d0d0d`, ni sous `#858585` sur `#1a1a1a`.

### Extension d'état : application uniquement

L'application Windows ajoute deux teintes d'état, actées le 2026-12-16. Elles **n'existent ni sur le site ni sur les réseaux sociaux**.

| Valeur | Rôle | Contraste sur `#0a0a0a` |
|---|---|---|
| `#d8a674` | ambre : avertissement | 9,08:1 |
| `#d87474` | rouge : erreur | 6,29:1 |

Elles colorent seulement le **préfixe** de l'état (`!` ou `✕`) ou un **point de statut fixe de 6 px** sur un panneau `#0d0d0d`, sans liseré latéral coloré. Jamais en fond, jamais en texte courant. Convention complète au § 11.

**Aucune autre teinte n'existe dans le système.** Pas de bleu, pas de violet, pas de couleur de décor.

---

## 5. Typographie

Trois familles, aucune autre, toutes sous licence **SIL OFL** et **auto-hébergées** (`assets/fonts/` sur le site, embarquées dans l'app). Jamais chargées depuis Google Fonts.

| Famille | Rôle | Graisses chargées |
|---|---|---|
| **Space Grotesk** | titres, wordmark | 300 à 700 (variable) |
| **IBM Plex Sans** | texte courant : paragraphes, FAQ, descriptions, boutons, nav, barre de statut, labels | 400 à 700 (variable) |
| **JetBrains Mono** | seulement le technique : noms de fichiers, chemins, `.obsbackup`, tailles, arborescence de l'archive, mention « WINDOWS 10/11 · GRATUIT · SANS DROITS ADMIN » | 100 à 800 (variable) |

Chaque famille a un **fallback métrique** (police système ajustée par `size-adjust` et `ascent-override`) pour limiter le décalage de mise en page au chargement :

```css
--font-display: "Space Grotesk", "Space Grotesk Fallback", sans-serif;
--font-body: "IBM Plex Sans", "IBM Plex Sans Fallback", system-ui, sans-serif;
--font-mono: "JetBrains Mono", "JetBrains Mono Fallback", ui-monospace, monospace;
```

| Fallback | Police locale | `size-adjust` | `ascent-override` | `descent-override` |
|---|---|---|---|---|
| Space Grotesk Fallback | Arial | 112,93 % | 87,13 % | 25,86 % |
| IBM Plex Sans Fallback | Arial | 100,21 % | 102,28 % | 27,44 % |
| JetBrains Mono Fallback | Consolas | 109,13 % | 93,47 % | 27,49 % |

`line-gap-override: 0%` pour les trois.

### Échelle (site)

| Rôle | Famille | Graisse | Taille | Interlignage | Interlettrage |
|---|---|---|---|---|---|
| Titre principal de l'accueil (H1) | Display | 700 | `clamp(42px, 6.5vw, 82px)` | 0.98 | −0.035em |
| Titre de page interne (H1) | Display | 700 | `clamp(34px, 5.5vw, 62px)` | 1.02 | −0.035em |
| Titre de conclusion | Display | 700 | `clamp(36px, 5.5vw, 56px)` | 1.0 | −0.035em |
| Titre de section de l'accueil (H2) | Display | 600 | `clamp(30px, 5vw, 46px)` | 1.04 | −0.03em |
| Titre de section interne (H2) | Display | 600 | `clamp(24px, 3.4vw, 32px)` | 1.15 | −0.02em |
| Fonctionnalité clé (H3) | Display | 600 | 26 px | 1.2 | −0.015em |
| Wordmark | Display | 700 | 20 px (15 px secondaire) | - | −0.01em |
| Question FAQ, titre de groupe de guides (H3) | Display | 500 | 20 px | - | −0.01em |
| Fonctionnalité de liste, étape (H3) | Display | 600 | 18 px | - | - |
| Lien de guide | Display | 500 | 18 px | - | - |
| Chapeau (lead) | Sans | 400 | 17 px | 1.7 | - |
| Texte courant, réponse FAQ | Sans | 400 | 16 px | 1.75 | - |
| Description de fonctionnalité, d'étape ou de guide | Sans | 400 | 15 px | 1.6 à 1.65 | - |
| Bouton | Sans | 600 (500 fantôme) | 13 px | - | 0.05em + capitales |
| Lien de nav, fil d'Ariane | Sans | 400 | 12 px | - | 0.08em + capitales |
| Barre de statut | Sans | 400 | 11,5 px | - | 0.08em + capitales |
| Arborescence de l'archive | Mono | 400 | 12,5 px | 2.05 | - |
| En-tête et pied de l'archive | Mono | 400 | 12 px | 1.9 (pied) | - |
| Mention basse technique | Mono | 400 | 12 px | - | 0.06em + capitales |
| Pastille inline, code dans le texte | Mono | 400 | 0,88em | - | - |

### Règles

- **Titres** : interlettrage négatif serré (−0,02 à −0,035em), interlignage court, ponctuation finale conservée (`Votre OBS complet, dans un seul fichier.`). Équilibrer les retours à la ligne (`text-wrap: balance`).
- **Zéro kicker** : le titre de section suffit, jamais de label en capitales au-dessus.
- **Corps de texte** : de **52 ch** (colonne du hero) à **64 ch** (texte des pages internes) de large au plus. Interlignage généreux (1,6 à 1,75).
- Ne jamais mettre un titre Display en capitales. Le monospace ne sert jamais à un paragraphe.

---

## 6. Grille et espacement

| Élément | Valeur |
|---|---|
| Largeur de contenu max | 1280 px |
| Gouttières latérales | 48 px (24 px sous 900 px ; 16 px sous 420 px pour `.container`, `.nav`, `.hero`, `.status-inner` et `.footer-inner`) |
| Rythme de section | 104 px haut et bas (72 px sous 900 px) |
| Bloc de conclusion | 96 px haut et bas |
| Colonnes du hero | `1.15fr 0.85fr`, gouttière 64 px (1 colonne sous 900 px) |
| Liste des fonctionnalités | 2 colonnes, gouttière 64 px (1 colonne sous 900 px) |
| Capture de l'app | largeur max 780 px, 56 px sous la liste (40 px sous 900 px, 32 px après des étapes) |
| Groupes de guides | `220px 1fr`, gouttière 48 px (1 colonne sous 900 px) |
| Colonnes FAQ | `0.9fr 1.1fr`, gouttière 48 px (1 colonne sous 900 px) |

**Breakpoints réels** :
- site : `1100 px` (la nav se resserre), `900 px` (passage en une colonne, liens de nav masqués), `420 px` (nav compacte, sans débordement jusqu'à 320 px) ;
- application : `640 px` de large et `max-height: 700 px` (fenêtre réduite).

**Échelle d'espacement utilisée** : 8 / 10 / 11 / 12 / 14 / 16 / 18 / 20 / 22 / 24 / 26 / 28 / 30 / 32 / 36 / 38 / 40 / 48 / 56 / 64 / 72 / 96 / 104 px. Rester sur ces paliers.

**Rayons de bordure, stricts** : `3px` pastille inline · `4px` bouton · `8px` panneau, capture d'écran · `50%` point de statut. Aucun autre rayon.

**Ombre** : une seule dans tout le système, `0 20px 60px rgba(0, 0, 0, 0.6)`, réservée au panneau archive du site et aux dialogues modaux de l'app.

---

## 7. Motifs signature

Deux éléments portent l'identité à eux seuls.

### 7.1 Grille de croix 64 px (site uniquement)

Sur le site, le fond n'est jamais un noir plat : il est parcouru d'une trame fixe de petites croix. Cellule de 64 px, croix de 6 × 6 px centrée, trait de 1 px à 10 % de blanc. L'application n'utilise pas cette trame.

```css
background-color: #0a0a0a;
background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Cpath d='M32 29v6M29 32h6' stroke='rgba(255,255,255,0.10)' stroke-width='1'/%3E%3C/svg%3E");
background-size: 64px 64px;
```

SVG lisible :
```svg
<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">
  <path d="M32 29v6M29 32h6" stroke="rgba(255,255,255,0.10)" stroke-width="1"/>
</svg>
```

**Mise à l'échelle** : 64 px est la valeur pour un affichage à 1× sur écran. Sur un support d'une autre densité ou d'un autre format, viser **15 à 22 cellules sur la plus grande dimension** et garder le trait à 1 px de rendu final. La trame reste à la limite du perceptible : si on « voit un quadrillage », c'est trop fort.

### 7.2 Couple inclus / exclu et arborescence

On montre toujours les deux côtés : ce qui est sauvegardé et ce qui ne l'est jamais.

```
backup-2026-07-21.obsbackup
│
├─ Scènes & sources
├─ Profils & paramètres
├─ Liste des plugins
└─ Overlays, images, vidéos & sons

✓ Tout ce qu'il faut pour retrouver votre OBS
✕ Jamais votre clé de stream ni vos mots de passe
```

Arborescence en caractères de dessin (`│`, `├─`, `└─`) en `#7c7c7c`, libellés en `#ededed`. La ligne `✓` est en `#74d8a0`, la ligne `✕` en `#808080`.

### 7.3 Aucun dégradé

**0 dégradé autorisé**, sur tous les supports : ni halo, ni balayage, ni fondu de bord, ni fond en dégradé. Les séparateurs sont des filets de 1 px (`rgba(255, 255, 255, 0.08)`), posés en `border-top` sur chaque ligne de liste.

---

## 8. Composants du site

### Bouton primaire (inversé)

IBM Plex Sans 600, 13 px, capitales, `letter-spacing: 0.05em` · texte `#0a0a0a` sur fond `#ededed` · rayon 4 px · padding `16px 24px` (26 px en bloc de conclusion) · icône 16 px à gauche, gouttière 10 px.
**Survol / focus** : fond `#ffffff`, transition de couleur 180 ms. Aucun déplacement.

### Bouton fantôme

IBM Plex Sans 500, 13 px, capitales · texte `#ededed`, fond transparent · bordure `1px rgba(255,255,255,0.16)` · padding `16px 22px` · gouttière 9 px.
**Survol / focus** : bordure `rgba(255,255,255,0.4)`, fond `rgba(255,255,255,0.04)`. Aucun déplacement.

### Bouton compact (nav)

IBM Plex Sans 600, 12 px, capitales, `0.08em` · `#0a0a0a` sur `#ededed` · rayon 4 px · padding `11px 18px` · survol `#ffffff`. Aucun déplacement.

### Lien de navigation

IBM Plex Sans 12 px, capitales, `0.08em`, `#8a8a8a`. Au survol ou au focus, la couleur passe à `#ededed` et un soulignement de 1 px en `#ededed`, 5 px sous la ligne de base, se déploie par `scaleX(0 → 1)` depuis la gauche (180 ms). La page courante garde cet état.

### Barre de statut (accueil)

Filet haut de 1 px, padding `16px 48px`, IBM Plex Sans 11,5 px capitales `0.08em` en `#858585`. Chaque item est précédé d'un point **fixe** de 6 px en `#74d8a0` (`aria-hidden`). Mention de droite en `#7c7c7c`.

### Fonctionnalités

Pas de grille de cartes identiques, pas de numéro décoratif.
- **Liste homogène** (`ul.features-more`) : toutes les fonctionnalités réunies sur deux colonnes, séparées par un filet haut de 1 px, sans cartes ni numéros. Une seule hiérarchie : titre Display 600 18 px, texte 15 px. Sert aussi aux listes non ordonnées des guides.
- **Capture de l'app** (`figure.app-shot`), sous la liste : capture réelle dans un cadre de fenêtre Windows sobre. Barre de titre `#161616` (titre en Mono 12 px + contrôles Windows décoratifs `aria-hidden`, sans pastilles macOS), bordure `rgba(255,255,255,0.16)`, rayon 8 px, ombre de panneau `0 20px 60px rgba(0,0,0,0.6)`, puis une `<figcaption>` explicite (13 px, `#8a8a8a`). Le cadre et la légende évitent de confondre la capture avec un élément interactif du site.

### Guides groupés

Liste simple groupée par thème (Sauvegarder, Restaurer, Comprendre) : titre de groupe à gauche, puis chaque guide en lien (Display 500, 18 px, souligné à 25 % de blanc, vert au survol) suivi d'une ligne de description.

### Étapes (`ol.features-grid`)

Seul endroit où un numéro reste, car l'ordre est réel. Liste verticale séparée par des filets, numéro JetBrains Mono 14 px en `#74d8a0` à gauche (`aria-hidden`, l'`<ol>` porte déjà l'ordre).

### Ligne de question (FAQ)

Deux colonnes `0.9fr 1.1fr`, gouttière 48 px, padding vertical 30 px, filet haut de 1 px. Aucun effet au survol : les lignes ne sont pas interactives.

### Panneau archive

Bordure `1px rgba(255,255,255,0.10)`, rayon 8 px, fond `#0d0d0d`, ombre `0 20px 60px rgba(0,0,0,0.6)`, `overflow: hidden`. **Statique** : ni perspective, ni balayage, ni construction ligne par ligne, ni compteur.
- **En-tête** : padding `13px 16px`, filet bas, JetBrains Mono 12 px. Nom de fichier en `#c9c9c9` à gauche, taille en `#7c7c7c` à droite.
- **Corps** : padding `20px 18px`, JetBrains Mono 12,5 px, interlignage 2.05. Arborescence du § 7.2 ; les caractères de dessin sont masqués aux lecteurs d'écran (`aria-hidden`).
- **Pied** : filet haut, padding `16px 18px`, 12 px, interlignage 1.9. Couple `✓` / `✕` du § 7.2.

### Tableau comparatif

Défile horizontalement sur petit écran. Son conteneur porte `tabindex="0"`, `role="region"` et un `aria-label` court, pour rester accessible au clavier.

### Pastille inline

Texte `#ededed` sur `#1a1a1a`, JetBrains Mono 0,88em, padding `2px 7px`, rayon 3 px, `overflow-wrap: anywhere` (un chemin Windows ne déborde jamais à 320 px). Sert à isoler un terme technique dans une phrase (une extension, un chemin).

### Icône

Style **Lucide** : viewBox `24 × 24`, rendu à 16 px, `fill: none`, `stroke: currentColor`, `stroke-width: 2`, `stroke-linecap` et `stroke-linejoin` en `round`. Aucune icône pleine, aucune icône colorée.

---

## 9. Mouvement et accessibilité

### Constantes

| Constante | Valeur | Emploi |
|---|---|---|
| Courbe | `cubic-bezier(0.22, 1, 0.36, 1)` | toutes les transitions |
| Durée | `180 ms` | survol, focus, changement d'état |

### Règles absolues

1. **Transitions courtes** : 180 ms, sur la couleur, le fond ou la bordure.
2. **Mouvement géométrique** (soulignement de nav, barre de progression de l'app) : n'animer que `transform` ou `opacity`. Jamais de largeur, hauteur, marge ou position (`top`, `left`) animée.
3. **0 boucle infinie**, **0 animation au scroll ou au chargement**, 0 parallaxe, 0 halo réactif.
4. **0 JavaScript sur le site.** Tout est lisible à l'arrêt, sans script.
5. **Focus clavier visible partout** : `:focus-visible` avec `outline: 2px solid #74d8a0` et `outline-offset: 2px`, sur les liens, boutons, contrôles et éléments à `tabindex`. Un lien d'évitement « Aller au contenu » saute la nav sur chaque page du site.
6. **`prefers-reduced-motion: reduce` fait autorité** : toutes les transitions et animations sont coupées, le défilement redevient instantané. Les états de survol et de focus restent, sans transition.
7. Les éléments purement décoratifs (points de statut, caractères de dessin, numéros d'étape) portent `aria-hidden="true"`.

---

## 10. Déclinaison réseaux sociaux

### Principes communs

- **Fond sombre uniquement** : `#0a0a0a` + trame de croix. Aucun visuel de marque sur fond clair.
- **Trame** : mise à l'échelle selon le § 7.1, 15 à 22 cellules sur la plus grande dimension, trait 1 px de rendu final.
- **Aucun halo**, ni sur l'avatar, ni sur la bannière, ni derrière un titre. Aucun dégradé.
- **Hiérarchie type** : un titre Space Grotesk 700 en interlettrage `-0.035em`, éventuellement une mention basse (JetBrains Mono, `0.06em`, capitales, `#7c7c7c`). **Pas de kicker.** Jamais deux titres.
- **Un seul accent vert par visuel** : soit le « Pod » du wordmark, soit une coche. Pas les deux.
- Pas de bordure, pas de cadre, pas de coin arrondi sur l'image elle-même.

### Formats

| Format | Dimensions | Recette |
|---|---|---|
| **Avatar** | 512 × 512 (min. 256) | `streampod-favicon.png` centré, occupant 62 à 70 % du côté, sans halo, fond `#0a0a0a` + trame (cellule ≈ 32 px à 512). Pas de texte. |
| **Bannière X** | 1500 × 500 | Wordmark (logo 72 px de haut + nom Display 700 ≈ 52 px) aligné à gauche à 96 px du bord, tagline Mono en capitales dessous. Zone sûre : garder 220 px libres en bas à gauche (avatar) et 130 px de marge verticale (recadrage mobile). |
| **Bannière Twitch** | 1200 × 480 | Wordmark centré, titre court dessous (Display 700, ≈ 44 px), promesses sur une ligne avec points fixes. Zone sûre : 80 px de marge sur les quatre côtés. |
| **Bannière YouTube** | 2560 × 1440 | Zone sûre TV **1546 × 423 centrée** : n'y placer que le wordmark et la tagline. Le reste : fond + trame, rien d'autre. |
| **Post carré** | 1080 × 1080 | Une seule idée : un titre Display 700 (56 à 72 px) sur 3 lignes max, wordmark discret en bas (logo 32 px). Marges 96 px. |
| **Miniature 16:9** | 1280 × 720 | Titre Display 700 sur 2 lignes max, aligné à gauche, marges 80 px ; wordmark en bas à droite. Le texte reste lisible à 320 × 180 : jamais sous 44 px. |
| **Image de partage (OG)** | 1200 × 630 | Wordmark centré + titre + tagline. Zone sûre 1200 × 600 (les aperçus rognent le bas). Fichier livré : `assets/og-image.png`. |

### Taille minimale du wordmark

Le nom « StreamPod » ne descend pas sous **16 px de hauteur de casse** en rendu final ; en dessous, n'utiliser que l'icône carrée.

### Textes à réutiliser

Tagline : `WINDOWS 10/11 · GRATUIT · SANS DROITS ADMIN`
Promesses : `tout reste local` · `0 télémétrie` · `secrets jamais sauvegardés` · `Gratuit · Windows 10/11`

---

## 11. Déclinaison app Windows

Transposition des tokens vers l'interface de l'application. Aucun thème clair. **Aucun décor du site** : ni trame de croix, ni halo curseur, ni barre de statut basse.

### Surfaces

| Élément | Valeur |
|---|---|
| Fond de fenêtre | `#0a0a0a`, uni |
| Panneau, liste | `#0d0d0d`, bordure `1px rgba(255,255,255,0.10)`, rayon 8 px |
| Champ de saisie, pastille | `#1a1a1a`, rayon 3 ou 4 px |
| Séparateur | `1px rgba(255,255,255,0.08)` |
| Barre d'actions (`.wizard-footer`) | fixe en bas hors de la zone défilante, fond `#0a0a0a` opaque, filet haut `1px rgba(255,255,255,0.08)`, sans dégradé |
| Ombre | `0 20px 60px rgba(0,0,0,0.6)`, dialogues modaux uniquement |

### En-tête

Barre supérieure fixe (`topbar`) : logo **24 à 28 px** de haut (ratio `431 / 512`), sans halo, suivi du wordmark (Space Grotesk 700, « Pod » en `#74d8a0`, une seule fois par écran), navigation directe (`Accueil`, `Copies de sécurité`, `Réglages`) avec soulignement `scaleX`, et pastille d'état OBS à droite.

### Texte

| Rôle | Valeur |
|---|---|
| Titre d'écran | Space Grotesk 600, 24 à 30 px, `-0.03em`, `#ededed` |
| Titre de section | Space Grotesk 600, 18 px, `#ededed` |
| Corps, contrôles, labels | **IBM Plex Sans 400, 14 px, interlignage 1.55**, `#ededed` |
| Texte secondaire, aide | IBM Plex Sans 400, 14 px, `#9a9a9a` |
| Label de champ, en-tête de colonne | IBM Plex Sans 400, 13 px, **casse normale**, `#8a8a8a` |
| Chemin, nom de fichier, valeur technique | JetBrains Mono 400, 12,5 px, `#c9c9c9` |
| Métadonnée, taille, horodatage | JetBrains Mono 400, 12 px, `#808080` |

Plancher de contraste AA : `#7c7c7c` sur `#0a0a0a` et `#0d0d0d`, `#858585` sur `#1a1a1a`.

### Contrôles

- **Bouton primaire** : `#0a0a0a` sur `#ededed`, IBM Plex Sans 600, 14 px, rayon 4 px, padding `12px 20px` (hauteur cible 40 px). Survol `#ffffff`. Aucun déplacement.
- **Bouton secondaire** : transparent, bordure `rgba(255,255,255,0.16)`, texte `#ededed`, IBM Plex Sans 500. Survol : bordure `rgba(255,255,255,0.4)` + fond `rgba(255,255,255,0.04)`.
- **Lien-bouton** (`.link-btn`) : IBM Plex Sans, **casse normale**, souligné, `#8a8a8a`, `#ededed` au survol.
- **Bouton désactivé** : bordure et texte en `#7c7c7c`, fond transparent, pas de survol.
- **Focus clavier** : `:focus-visible` partout, `outline: 2px solid #74d8a0`, `outline-offset: 2px`.
- **Case à cocher / interrupteur actif** : marque en `#74d8a0` sur `#1a1a1a`. Jamais de fond plein vert.
- Pas d'icône verte au survol, pas de gros `✓` décoratif (34 px) en tête d'écran de fin.

### États

| État | Traitement |
|---|---|
| Succès / inclus | préfixe `✓` ou point fixe 6 px en `#74d8a0`, texte `#ededed` sur panneau `#0d0d0d` |
| Avertissement | préfixe `!` ou point fixe 6 px en `#d8a674`, texte `#ededed` sur panneau `#0d0d0d` |
| Erreur | préfixe `✕` en `#d87474`, texte `#ededed` sur panneau `#0d0d0d` |
| Exclu / ignoré volontairement | `✕` + texte en `#808080` |
| En cours | texte `#ededed` + barre de progression ; aucun point pulsé |

Les couleurs d'état ne servent jamais de fond ni de liseré latéral coloré. L'ambre et le rouge n'existent que dans l'app.

### Progression et journaux

- **Barre de progression** : rail `#1a1a1a`, hauteur 2 à 4 px, remplissage `#74d8a0` animé par `transform: scaleX(…)` (origine à gauche), jamais par `width`. Le conteneur porte `role="progressbar"`, `aria-valuemin`, `aria-valuemax` et `aria-valuenow`. Pas de rayures ni de brillance. Le pourcentage à côté en JetBrains Mono 12 px `#9a9a9a`.
- **Journal, arborescence de fichiers** : JetBrains Mono 12,5 px, interlignage 2.05, panneau `#0d0d0d`, caractères de dessin (`│ ├─ └─`) en `#7c7c7c`, libellés en `#ededed`, valeurs techniques en `#c9c9c9`. Reprise du panneau archive du site.
- **Pas de compteur simulé** : une taille ou un nombre affiche la vraie valeur, sans animation numérique.

### Icône et écran de démarrage

- Icône d'application : `streampod-favicon.png` (256 × 256), déclinée en 16 / 32 / 48 / 256 pour le `.ico`.
- Splash éventuel : fond `#0a0a0a` uni, logo centré sans halo, wordmark en dessous (Display 700, 28 px, « Pod » en `#74d8a0`), version en JetBrains Mono 12 px `#7c7c7c`.

### Mouvement en app

Mêmes constantes que le site : courbe `cubic-bezier(0.22, 1, 0.36, 1)`, 180 ms pour les couleurs et bordures, `transform` ou `opacity` seulement pour un mouvement géométrique. Aucune boucle, aucune parallaxe, aucune entrée animée. Respecter `prefers-reduced-motion` et le réglage système d'animations réduites.

---

## 12. Textes canoniques

À réutiliser tels quels, ce sont des éléments d'identité.

| Élément | Texte |
|---|---|
| Titre | `Votre OBS complet, dans un seul fichier.` |
| Chapeau | `StreamPod est une application gratuite pour Windows 10 et 11 qui sauvegarde une installation d'OBS Studio (scènes, profils, réglages, médias et liste des plugins) dans un seul fichier .obsbackup, puis la restaure sur un autre PC sans jamais emporter la clé de stream. Sans compte, sans cloud, sans télémétrie.` |
| Tagline | `WINDOWS 10/11 · GRATUIT · SANS DROITS ADMIN` |
| Promesses | `tout reste local` · `0 télémétrie` · `secrets jamais sauvegardés` |
| Mention courte | `Gratuit · Windows 10/11` |
| Inclus | `✓ Tout ce qu'il faut pour retrouver votre OBS` |
| Exclu | `✕ Jamais votre clé de stream ni vos mots de passe` |
| Appel final | `Prêt à changer de PC ?` |
| Action | `Télécharger StreamPod` (installateur) |
| Action secondaire | `Version portable - pour une clé USB ou sans installation` |
| Copyright | `© 2026 MUDE` |

### Conventions d'écriture

- Espace insécable avant `%` et avant les ponctuations doubles : `~4 Mo`, `Prêt à changer de PC ?`.
- Séparateur de liste inline : **`·`** entouré d'espaces insécables. Jamais `|` ni `/`.
- Incise : **trait d'union `-`** entouré d'espaces (convention du site), jamais de tiret cadratin.
- Marques de statut : **`✓`** (U+2713) et **`✕`** (U+2715), plus **`!`** pour l'avertissement dans l'app. Pas d'emoji.
- Arborescences : `│` `├─` `└─` (caractères de dessin de boîte), suivis d'une espace.
- Extensions et chemins toujours en pastille ou en JetBrains Mono `#c9c9c9` : `.obsbackup`.
- Unités : `Mo` en français courant, `Go` pour les tailles d'archive.
- Ponctuation finale des titres conservée (point ou point d'interrogation).

---

## 13. Annexe : tokens

Bloc identique au `:root` de `styles.css` :

```css
:root {
  --bg: #0a0a0a;
  --panel: #0d0d0d;
  --fg: #ededed;
  --muted: #9a9a9a;
  --muted-2: #8a8a8a;
  --muted-3: #858585;
  --muted-4: #808080;
  --muted-5: #7c7c7c;
  --accent: #74d8a0;
  --line: rgba(255, 255, 255, 0.08);
  --line-strong: rgba(255, 255, 255, 0.1);
  --font-mono: "JetBrains Mono", "JetBrains Mono Fallback", ui-monospace, monospace;
  --font-display: "Space Grotesk", "Space Grotesk Fallback", sans-serif;
  --font-body: "IBM Plex Sans", "IBM Plex Sans Fallback", system-ui, sans-serif;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --dur-fast: 180ms;   /* transitions de couleur et de bordure (hover, focus) */
  --grid: 64px;        /* pas de la grille de croix (doit correspondre au SVG du fond) */
  --nav-height: 90px;  /* hauteur de la nav : le hero de l'accueil remplit le reste de l'écran */
  --brand-logo-height: 28px;
  --brand-logo-small-height: 21px;
}
```

Les fallbacks métriques sont décrits au § 5.

### Correspondance pour les environnements non-CSS

| Token | Valeur | Rôle |
|---|---|---|
| `bg` | `#0a0a0a` | fond de page ou de fenêtre |
| `panel` | `#0d0d0d` | panneau |
| `field` | `#1a1a1a` | champ, pastille, rail |
| `fg` | `#ededed` | texte principal |
| `fg-strong` | `#ffffff` | état survolé des surfaces claires |
| `fg-tech` | `#c9c9c9` | valeur technique |
| `muted` | `#9a9a9a` | texte secondaire |
| `muted-2` | `#8a8a8a` | texte tertiaire, label |
| `muted-3` | `#858585` | barre de statut, plancher AA sur `field` |
| `muted-4` | `#808080` | label discret, élément exclu |
| `muted-5` | `#7c7c7c` | métadonnée, état désactivé, plancher AA sur `bg` et `panel` |
| `accent` | `#74d8a0` | « Pod », succès, micro-signal, focus |
| `warn` | `#d8a674` | avertissement, **application uniquement** |
| `danger` | `#d87474` | erreur, **application uniquement** |
| `line` | blanc 8 % | filet standard |
| `line-strong` | blanc 10 % | filet renforcé, trait de trame |
| `line-btn` | blanc 16 % | bordure de bouton au repos |
| `line-btn-hover` | blanc 40 % | bordure de bouton au survol |
| `overlay-soft` | blanc 4 % | fond de bouton survolé |
| `shadow` | `0 20px 60px` noir 60 % | ombre de panneau ou de dialogue |
| `radius-sm` / `md` / `lg` / `round` | `3px` / `4px` / `8px` / `50%` | pastille / bouton / panneau et capture / point |
| `grid-step` | `64px` | pas de la trame (site) |
| `ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | courbe unique |
| `dur-fast` | `180ms` | transition de couleur et de bordure |
| `focus-ring` | `2px solid #74d8a0`, décalage `2px` | focus clavier |

---

## 14. Limites connues

À traiter avant d'étendre l'identité à de nouveaux supports :

- **Aucune variante de logo sur fond clair.** Tout visuel reste sur fond sombre. Un fond clair demanderait une version dédiée, au contraste retravaillé, qui n'existe pas.
- **Aucune version monochrome** du logo : impression, gravure, tampon et filigrane sont hors périmètre pour l'instant.
- **Pas de favicon SVG** ni de logo vectoriel : les assets sont en PNG, `streampod-logo.png` plafonne à 431 × 512. Un usage grand format (affiche, écran très dense) demande un ré-export vectoriel.
- **Assets sociaux** : seule l'image de partage existe (`assets/og-image.png`, 1200 × 630). Les autres formats du § 10 sont des recettes, pas des fichiers livrés.
- **Couleurs d'état** : l'ambre `#d8a674` et le rouge `#d87474` sont actés pour l'application seulement. Le site reste en vert et gris.
