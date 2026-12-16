# Journal des décisions

Ce journal garde les grandes décisions produit, interface et architecture de StreamPod. Chaque entrée dit ce qui a été décidé, pourquoi, et où le vérifier.

Règles du journal :

- Une entrée par chantier, la plus récente en haut.
- Une décision écrite ici reste valable jusqu'à une entrée qui la remplace explicitement.
- La charte visuelle détaillée reste dans [`BRANDING.md`](BRANDING.md). Le fonctionnement produit reste dans [`README.md`](README.md).

---

## 2026-12-16 - Refonte visuelle anti « AI slop » (chantier #28)

Référence : `lexqhh/StreamPod-site#28`.

Objectif : retirer de l'application les signes d'une interface générée par défaut, et aligner l'application et le site vitrine sur une seule charte. Les textes et le positionnement produit ne changent pas.

### 1. Direction anti « AI slop » et charte unique

- `BRANDING.md` est identique dans le dépôt de l'application et dans celui du site vitrine. Il fait foi pour les deux.
- Les règles visuelles sont verrouillées : pas de kicker (sur-titre en capitales), pas de numéro décoratif, pas de dégradé décoratif, pas de halo ni de lueur, pas de boucle d'animation.
- Une retouche visuelle ne change jamais les textes ni le positionnement produit.
- Seules les étapes réelles portent un numéro.

### 2. Typographie à trois rôles, 100 % hors ligne

- **Space Grotesk** : marque et titres.
- **IBM Plex Sans** (variable, SIL OFL) : texte courant et contrôles, en 14 px et interlignage 1.55. La police et sa licence sont embarquées dans `src/assets/fonts/`.
- **JetBrains Mono** : données techniques uniquement (`code`, chemins, tailles, versions, `.details-list`, dates techniques).
- Space Grotesk et JetBrains Mono sont embarquées via `@fontsource`.
- Aucune requête réseau pour les polices : la CSP n'autorise que `font-src 'self'`.

Pourquoi : chaque police a un seul rôle, ce qui rend la hiérarchie lisible. L'application reste utilisable hors ligne et n'envoie rien à un service de polices.

### 3. Simplification visuelle et retrait des effets décoratifs

- Logo : retrait du halo `drop-shadow`. Le ratio `431 / 512` est imposé, à 28 px de haut.
- Favicon carré dédié (`src/assets/streampod-favicon.png`).
- Barre `.actions` : le `linear-gradient` est remplacé par un fond opaque et un filet haut.
- Capitales forcées retirées sur `.summary-row .label`, `.remap-choice .label` et `.link-btn`. La casse des contenus et des libellés longs est respectée.
- Retrait du vert au survol sur `.card-icon`.
- Retrait du gros `✓` de 34 px sur l'écran Terminé.

### 4. Contrastes WCAG AA et couleurs d'état

- Plancher de contraste AA : `#7c7c7c` sur `#0a0a0a` et `#0d0d0d`, `#858585` sur `#1a1a1a`. Aucun texte ne descend sous ce plancher, `.remap-select:disabled` compris.
- `#obs-status` suit le même traitement que les panneaux d'état : préfixe `✓` ou `!` coloré, liseré gauche de 2 px, texte en `#ededed`.
- L'ambre `#d8a674` (avertissement) et le rouge `#d87474` (erreur) sont réservés à l'application. Ils colorent seulement le préfixe et le liseré, jamais le texte ni un fond. Le site reste en vert et gris.
- Le vert `#74d8a0` reste réservé au succès, aux micro-signaux, à la barre de progression et au focus clavier.

### 5. Accessibilité clavier, ARIA et animations

- Accueil : les cartes « Sauvegarder » et « Restaurer » sont des `<button>` sans `<h2>` imbriqué. Elles portent `aria-labelledby` et `aria-describedby`.
- Focus géré à chaque changement d'écran dans `show()`, et après la fermeture d'une erreur (`#error-close`).
- `:focus-visible` global : `outline: 2px solid #74d8a0`, décalage de 2 px.
- Barre de progression animée par `transform: scaleX(...)`, jamais par `width`. Le conteneur porte `role="progressbar"` et `aria-valuenow`.
- `#obs-status` ne réécrit le DOM que si l'état change, pour ne pas faire relire le statut à chaque sondage.
- Tous les boutons portent `type="button"`.
- Les entrées des listes de remappage et de copies sont titrées en `<h3>`.
- `prefers-reduced-motion` coupe toutes les transitions et animations.

### 6. Documentation de contribution

- Les instructions de contribution locales (`CLAUDE.md`) intègrent les règles anti « AI slop » et la structure des 7 écrans.
- `AGENTS.md` n'est plus qu'un renvoi vers `CLAUDE.md`. Les deux fichiers avaient divergé : une source unique supprime cette dérive.

### Commits de référence

| Commit | Contenu |
|---|---|
| `c6f1edc` | Typographie harmonisée et accessibilité des écrans |
| `6ecc324` | Charte visuelle actualisée pour le site et Windows |
| `b80b6d5` | Suites de relecture : statut OBS lisible, charte harmonisée |
| `4fda146` | Fusion du chantier |
| `a753855` | `BRANDING.md` synchronisé avec le site (liste unique des fonctionnalités, capture encadrée) |
