# StreamPod — Charte visuelle et rédactionnelle

Cette charte fait autorité pour le site, l’application Windows et les supports de communication. L’ancienne maquette `design-landing-page-streampod/` ne fait plus foi.

## 1. Positionnement et ton

StreamPod est un outil Windows pour sauvegarder et restaurer une configuration OBS Studio. Partir de la tâche du streamer. Nommer le fichier produit, préciser son contenu et signaler ce qui demande une intervention. Écrire en français, au présent, avec des verbes concrets. Vouvoyer le lecteur.

La sauvegarde et la restauration se font sur le PC. Depuis la v0.3.0, une seule requête automatique désactivable vérifie les mises à jour sur GitHub (`latest.json`). Aucune télémétrie. Sur tout nouveau support, proscrire les promesses « 100 % local » et « 0 requête réseau ».

### Règles anti « AI slop » verrouillées

- Conserver les textes et le positionnement produit lors de chaque retouche visuelle.
- Donner un titre utile à chaque section. Aucun surtitre décoratif (kicker). Réserver les numéros aux séquences réelles.
- Respecter la casse des noms fournis par les utilisateurs et des libellés longs.
- Aucun halo, aucune lueur, aucun dégradé, balayage ou mouvement en boucle. Utiliser l’espace, les filets et le contraste pour séparer les éléments.
- Respecter les rôles typographiques du § 5 et les exigences d’accessibilité du § 9.

## 2. Logo

Utiliser `streampod-logo.png` dans `assets/` sur le site et `src/assets/` dans l’application. Garder son ratio natif `431 / 512`, une largeur automatique et `object-fit: contain`. La hauteur vaut 28 px dans les deux en-têtes, 24 px dans l’application compacte et 21 px en pied de page. Minimum 16 px. Laisser au moins une demi-hauteur de dégagement autour du logo.

Sur fond sombre, afficher le PNG sans filtre, halo, `drop-shadow`, contour, rotation ou recoloration. À côté du nom, utiliser `alt=""`. Pour les formats carrés, prendre `streampod-favicon.png` (256 × 256 px). Conserver l’ancienne icône pour les usages existants. Voir les limites au § 14.

## 3. Nom & wordmark

- Orthographe : **`StreamPod`** — un seul mot, deux capitales, sans espace ni tiret. Jamais « Streampod », « StreamPOD », « Stream Pod ».
- Wordmark : **Space Grotesk 700**, `20 px`, `letter-spacing: -0.01em`. Variante secondaire (footer) : `15 px`.
- **Règle de l'accent** : le fragment « Pod » se colore en `#74d8a0` **uniquement** en position de marque principale (en-tête, avatar, visuel d'accroche). Partout ailleurs — footer, corps de texte, mentions légales, documentation — le wordmark est monochrome (`#ededed`).
- Jamais deux wordmarks accentués dans un même visuel.

```html
<!-- marque principale -->
<span class="brand-name">Stream<span class="brand-accent">Pod</span></span>
<!-- marque secondaire -->
<span class="brand-name">StreamPod</span>
```

---

## 4. Palette

Le fond principal est `#0a0a0a`, le panneau `#0d0d0d` et le champ `#1a1a1a`. Les rapports ci-dessous suivent la formule de luminance relative WCAG. Les valeurs sont arrondies à deux décimales.

| Couleur | Usage | Sur le fond principal |
|---|---|---:|
| `#ffffff` | Texte fort | 19,80:1 |
| `#ededed` | Texte courant | 16,91:1 |
| `#c9c9c9` | Valeur technique | 11,96:1 |
| `#9a9a9a` | Texte secondaire | 7,04:1 |
| `#8a8a8a` | Libellé | 5,73:1 |
| `#858585` | Minimum sur un champ | 5,37:1 |
| `#808080` | Mention secondaire | 5,01:1 |
| `#7c7c7c` | Minimum sur fond principal et panneau | 4,74:1 |
| `#74d8a0` | Marque principale, succès et focus | 11,38:1 |
| `#d8a674` | Avertissement dans l’application | 9,08:1 |
| `#d87474` | Erreur dans l’application | 6,29:1 |

Sur `#0d0d0d`, `#7c7c7c` atteint 4,66:1 et `#808080` atteint 4,92:1. Sur `#1a1a1a`, remonter au minimum à `#858585` (4,72:1). Dans l’application, réserver l’ambre et le rouge au préfixe et au liseré gauche de 2 px sur panneau sombre. Le texte garde sa couleur neutre. Ne jamais utiliser ces couleurs en fond.

## 5. Typographie

| Famille | Rôle | Repli métrique local |
|---|---|---|
| Space Grotesk | Marque 700, titres 600 ou 700 | Arial à 112,93 % |
| IBM Plex Sans | Texte courant, libellés, liens et contrôles, 400 à 700 | Arial à 100,21 % |
| JetBrains Mono | Code, chemins, fichiers, versions, dates, tailles et arborescences | Consolas à 109,13 % |

Héberger les polices localement, sans Google Fonts. Prévoir `font-display: swap` et les familles de repli du § 13 pour limiter les déplacements au chargement. Les phrases restent en IBM Plex Sans, même dans un résumé technique. Aucun kicker.

## 6. Grille et espacement

Aligner titres, texte et actions sur les mêmes bords. Espacer les éléments liés de 8 à 16 px. Donner plus d’espace entre sections. Sur le site, adapter les colonnes à 1100 px puis à 900 px. Sur Windows, centrer le contenu dans 860 px, empiler les cartes à 640 px et réduire les marges à 700 px de hauteur ou moins.

Limiter les rayons à 3 px pour les pastilles, 4 px pour les contrôles, 8 px pour les panneaux et 50 % pour les repères circulaires.

## 7. Motifs

Seul le site peut utiliser une trame statique de croix espacées de 64 px. Garder le texte lisible sans l’aide de la trame. Aucun dégradé, même pour les transitions entre sections.

Présenter ensemble ce que la sauvegarde inclut et ce qu’elle exclut. Accompagner chaque marque d’une phrase. Pour détailler une archive, indenter une arborescence en JetBrains Mono avec `│`, `├─` et `└─`. Distinguer les fichiers de la liste des plugins à réinstaller.

## 8. Composants du site

- Navigation et actions en IBM Plex Sans. Bouton principal clair à texte sombre, bouton secondaire à fond transparent avec filet. Au survol, renforcer le contraste sans `translateY`.
- Liens soulignés. Les panneaux restent fixes, sans halo ni balayage. Réserver les pastilles aux données courtes.
- FAQ statique au repos. Chaque question commande sa réponse au clavier. Séparer les questions par un filet, sans barre décorative.
- Dans l’aperçu d’archive, conserver la hiérarchie des dossiers et permettre le retour à la ligne des chemins longs.

## 9. Mouvement et accessibilité

Utiliser `180ms cubic-bezier(0.22, 1, 0.36, 1)`. Animer uniquement `transform` et `opacity`. Ne jamais animer les dimensions. Aucune boucle infinie. Sous `prefers-reduced-motion: reduce`, rendre les changements immédiats.

Garantir un contraste de texte WCAG AA ≥ 4,5:1. Afficher partout `:focus-visible` avec un contour vert de 2 px décalé de 2 px. Chaque action porte un nom accessible. Donner un équivalent textuel aux états et masquer les marques décoratives aux lecteurs d’écran.

## 10. Réseaux sociaux

Utiliser un fond sombre uni et une seule idée par visuel. Aucun kicker ni halo. Vérifier la lisibilité à la taille de l’aperçu.

| Format | Dimensions en px | Composition |
|---|---:|---|
| Avatar | 512 × 512 | Logo carré centré sans texte |
| Bannière X | 1500 × 500 | Marque à gauche, bas gauche libre pour l’avatar |
| Bannière Twitch | 1200 × 480 | Marque centrée, marges de 80 px |
| Bannière YouTube | 2560 × 1440 | Contenu dans les 1546 × 423 px centraux |
| Publication carrée | 1080 × 1080 | Titre sur trois lignes maximum, marges de 96 px |
| Miniature vidéo | 1280 × 720 | Deux lignes maximum, lisibles à 320 × 180 |
| Partage Open Graph | 1200 × 630 | Marque et titre dans les 1200 × 600 px centraux |

## 11. Application Windows

Les sept écrans utilisent un fond uni, sans trame de croix, halo de curseur ni barre de statut basse. Logo de 28 px sans halo. Conserver le statut OBS en haut. Annoncer uniquement les changements.

- IBM Plex Sans 14 px avec interligne 1,55 pour le texte courant et les contrôles standard. Les libellés et `.link-btn` gardent la casse normale à 13 px. Souligner les liens à 3 px du texte.
- Titres d’écran en Space Grotesk 24 px, titres de carte à 18 px. Les titres de liste sont des `h3` en IBM Plex Sans 14 px, graisse 500. Aligner la petite coche de succès sur le titre final.
- Réserver JetBrains Mono aux valeurs techniques. Résumés techniques et listes détaillées à 12,5 px, code à 0,9 em.
- Au survol d’une carte, renforcer le filet et éclaircir l’icône en gris clair. La zone `.actions` reste opaque avec un filet supérieur de 1 px.
- La progression utilise `scaleX` depuis la gauche et `role="progressbar"` avec une valeur de 0 à 100. Le titre nomme la barre. Garder le remplissage vert uni.
- Vert pour le succès et le focus, ambre pour les avertissements et rouge pour les erreurs selon le § 4. Respecter les minimums `#7c7c7c` sur fond et panneau, `#858585` sur champ, y compris pour les contrôles désactivés.
- Appliquer `:focus-visible` globalement. Au changement d’écran et à la fermeture d’une erreur, placer le focus sur le titre. À l’accueil, viser la carte de sauvegarde ou la section si la carte est désactivée.

## 12. Textes canoniques

| Usage | Texte |
|---|---|
| Titre | Votre OBS complet, dans un seul fichier. |
| Mention courte | Gratuit · Portable |
| Inclus | ✓ Tout ce qu'il faut pour retrouver votre OBS |
| Exclu | ✕ Jamais votre clé de stream ni vos mots de passe |
| Appel final | Prêt à changer de PC ? |
| Action | Télécharger StreamPod |
| Lien secondaire | Version portable |
| Copyright | © 2026 StreamPod |

Utiliser une espace insécable avant le signe de pourcentage et les ponctuations doubles. Séparer les éléments par ` · `. Entourer le tiret court des incises d’espaces. Conserver la ponctuation finale des titres. Employer `✓` (U+2713) et `✕` (U+2715), sans emoji. Écrire les tailles en Mo et les extensions en code, par exemple `.obsbackup`.

## 13. Annexe des variables CSS

Valeurs de référence de l’application. Les variables `--warn` et `--danger` sont exclusives à Windows.

```css
:root {
  --font-body: "IBM Plex Sans", "IBM Plex Sans Fallback", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", "JetBrains Mono Fallback", ui-monospace, monospace;
  --font-display: "Space Grotesk", "Space Grotesk Fallback", sans-serif;
  --bg: #0a0a0a;
  --panel: #0d0d0d;
  --field: #1a1a1a;
  --fg: #ededed;
  --fg-strong: #ffffff;
  --fg-tech: #c9c9c9;
  --muted: #9a9a9a;
  --muted-2: #8a8a8a;
  --muted-3: #858585;
  --muted-4: #808080;
  --muted-5: #7c7c7c;
  --accent: #74d8a0;
  --warn: #d8a674;
  --danger: #d87474;
  --line: rgba(255, 255, 255, 0.08);
  --line-strong: rgba(255, 255, 255, 0.1);
  --line-btn: rgba(255, 255, 255, 0.16);
  --line-btn-hover: rgba(255, 255, 255, 0.4);
  --overlay-soft: rgba(255, 255, 255, 0.04);
  --radius-sm: 3px;
  --radius-md: 4px;
  --radius-lg: 8px;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --dur-fast: 180ms;
}
```

## 14. Limites connues

- Le logo PNG est limité à 431 × 512 px. Aucune variante vectorielle, monochrome ou pour fond clair. Prévoir une source adaptée avant une impression grand format.
- `og-image.png` est le visuel de partage du site. Les autres formats du § 10 sont des spécifications.
- L’ambre et le rouge restent propres à l’application. Ne pas les reprendre sur le site ou les réseaux sociaux.
