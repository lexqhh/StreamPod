import type { Lang } from "./i18n";

/** Messages d'erreur exacts émis par le backend Rust (constantes et littéraux). */
const EXACT_ERRORS_EN: Record<string, string> = {
  // lib.rs
  "Aucune configuration OBS trouvée sur cet ordinateur (dossier obs-studio introuvable). OBS a-t-il déjà été lancé ici ?":
    "No OBS configuration found on this PC (obs-studio folder not found). Has OBS been launched at least once here?",
  "Signature de la mise à jour invalide : fichier refusé.":
    "Invalid update signature: file rejected.",
  "Impossible de rechercher les mises à jour : vérifiez votre connexion à Internet.":
    "Unable to check for updates: check your Internet connection.",
  "Une opération est en cours : attendez sa fin avant de mettre à jour.":
    "An operation is in progress: wait for it to finish before updating.",
  "Emplacement de StreamPod introuvable.":
    "Unable to locate the StreamPod executable.",
  "Aucune mise à jour à installer : relancez la recherche.":
    "No update ready to install: check for updates again.",

  // obs.rs
  "OBS est en cours d'exécution. Fermez OBS puis réessayez.":
    "OBS is running. Close OBS and try again.",

  // backup.rs
  "Opération annulée.": "Operation cancelled.",
  "Dossier de configuration OBS introuvable.":
    "OBS configuration folder not found.",
  "La sauvegarde ne peut pas être enregistrée dans le dossier de configuration OBS. Choisissez un autre emplacement.":
    "The backup cannot be saved inside the OBS configuration folder. Choose another location.",

  // restore.rs
  "Sauvegarde invalide : manifest.json manquant.":
    "Invalid backup: missing manifest.json.",
  "Cette sauvegarde a été créée par une version plus récente de StreamPod. Mettez StreamPod à jour pour la restaurer.":
    "This backup was created by a newer version of StreamPod. Update StreamPod to restore it.",
  "Impossible de déterminer le dossier de configuration OBS.":
    "Unable to determine the OBS configuration folder.",
  "Dossier de configuration invalide.": "Invalid configuration folder.",
  "Impossible de déterminer le dossier Documents pour les assets.":
    "Unable to determine the Documents folder for media files.",

  // copies.rs
  "Cette copie de sécurité est introuvable ou invalide.":
    "This safety copy could not be found or is invalid.",
  "Corbeille disponible sous Windows uniquement.":
    "Recycle Bin is only available on Windows.",

  // devices.rs
  "L'inventaire des périphériques n'est disponible que sous Windows.":
    "Device inventory is only available on Windows.",

  // maj.rs
  "Le dossier de StreamPod n'est pas accessible en écriture (clé USB protégée ou dossier système) : téléchargez la nouvelle version depuis la page de la release.":
    "The StreamPod folder is not writable (write-protected USB drive or system folder): download the new version from the release page.",
};

type PatternRule = [RegExp, (...groups: string[]) => string];

/** Règles d'erreurs paramétrées : les motifs les plus spécifiques passent en premier. */
const ERROR_PATTERNS_EN: PatternRule[] = [
  // restore.rs : double échec de bascule (doit passer avant les motifs génériques)
  [
    /^La mise en place de la nouvelle configuration a échoué \(([\s\S]+?)\), et la remise en place de votre ancienne configuration a échoué aussi \(([\s\S]+?)\)\. Votre configuration d'origine est intacte dans « ([\s\S]+?) » : renommez ce dossier en « ([\s\S]+?) » pour la retrouver\. La configuration extraite de la sauvegarde se trouve dans « ([\s\S]+?) »\.$/,
    (e, rb, bak, target, tmp) =>
      `Applying the new configuration failed (${e}), and restoring your previous configuration also failed (${rb}). Your original configuration is intact in "${bak}": rename that folder to "${target}" to recover it. The configuration extracted from the backup is in "${tmp}".`,
  ],
  // restore.rs : échec avec rollback réussi
  [
    /^La restauration a échoué \(([\s\S]+)\)\. Votre configuration d'origine a été remise en place : la configuration OBS active n'a pas été modifiée\.$/,
    (e) =>
      `Restore failed (${e}). Your original configuration has been restored: your active OBS configuration was not modified.`,
  ],
  // restore.rs : mise de côté échouée
  [
    /^Impossible de mettre de côté la configuration existante \(OBS ouvert \?\) : ([\s\S]+)$/,
    (e) => `Unable to set aside the existing configuration (is OBS running?): ${e}`,
  ],
  // restore.rs : 1ère restauration échouée
  [
    /^Mise en place de la nouvelle configuration : ([\s\S]+)$/,
    (e) => `Unable to apply the new configuration: ${e}`,
  ],
  // restore.rs : archive suspecte / zip slip / bombe zip
  [
    /^Archive invalide ou malveillante : chemin suspect "([\s\S]+)"\.$/,
    (rel) => `Invalid or malicious archive: suspicious path "${rel}".`,
  ],
  [
    /^Archive invalide ou malveillante : « ([\s\S]+) » dépasse la taille autorisée\.$/,
    (nom) => `Invalid or malicious archive: "${nom}" exceeds the allowed size.`,
  ],
  [
    /^Ce fichier n'est pas une sauvegarde \.obsbackup valide : ([\s\S]+)$/,
    (e) => `This file is not a valid .obsbackup backup: ${e}`,
  ],
  [
    /^Manifest illisible : ([\s\S]+)$/,
    (e) => `Unreadable manifest: ${e}`,
  ],
  [
    /^Le fichier ([\s\S]+?) existe déjà : restauration interrompue pour ne rien écraser\.$/,
    (path) => `File ${path} already exists: restore stopped so nothing is overwritten.`,
  ],
  [
    /^Préparation du dossier de configuration : ([\s\S]+)$/,
    (e) => `Unable to prepare configuration folder: ${e}`,
  ],

  // backup.rs : relecture / vérification d'archive
  [
    /^L'archive écrite ne se relit pas correctement \(disque ou clé USB défaillant \?\) : ([\s\S]+)$/,
    (e) => {
      const detail =
        e === "version de format inattendue" ? "unexpected format version" : e;
      return `The created archive could not be read back properly (failing drive or USB stick?): ${detail}`;
    },
  ],
  [
    /^Écriture de l'archive : ([\s\S]+)$/,
    (e) => `Unable to write archive: ${e}`,
  ],
  [
    /^Finalisation de l'archive : ([\s\S]+)$/,
    (e) => `Unable to finalize archive: ${e}`,
  ],
  [
    /^Chemin de configuration inattendu : ([\s\S]+)$/,
    (e) => `Unexpected configuration path: ${e}`,
  ],
  [
    /^JSON invalide dans ([\s\S]+?) : ([\s\S]+)$/,
    (rel, e) => `Invalid JSON in ${rel}: ${e}`,
  ],

  // remap.rs
  [
    /^Archive invalide : la collection « ([\s\S]+) » est anormalement volumineuse\.$/,
    (rel) => `Invalid archive: scene collection "${rel}" is abnormally large.`,
  ],
  [
    /^Choix de remappage invalides : deux remplacements différents pour « ([\s\S]+) »\. Relancez la restauration\.$/,
    (id) =>
      `Invalid device remap choices: two different replacements for "${id}". Restart the restore.`,
  ],
  [
    /^Choix de remappage invalide : « ([\s\S]+) » ne fait pas partie des périphériques manquants de cette sauvegarde\. Relancez la restauration\.$/,
    (id) =>
      `Invalid device remap choice: "${id}" is not among the missing devices in this backup. Restart the restore.`,
  ],
  [
    /^Le périphérique choisi en remplacement de « ([\s\S]+) » n'est plus disponible sur ce PC \(débranché ou incompatible\)\. Relancez la restauration pour refaire ce choix\.$/,
    (id) =>
      `The device chosen to replace "${id}" is no longer available on this PC (unplugged or incompatible). Restart the restore to choose again.`,
  ],
  [
    /^Le remplacement de « ([\s\S]+) » n'a trouvé aucune source correspondante dans la sauvegarde : elle a peut-être changé depuis l'aperçu\. Relancez la restauration\.$/,
    (id) =>
      `The replacement for "${id}" matched no source in the backup: the file may have changed since the preview. Restart the restore.`,
  ],

  // copies.rs
  [
    /^Impossible de placer « ([\s\S]+) » dans la corbeille \(code (-?\d+)\)\.$/,
    (path, code) =>
      `Unable to move "${path}" to the Recycle Bin (code ${code}).`,
  ],

  // devices.rs
  [
    /^Lecture de l'inventaire de test ([\s\S]+?) : ([\s\S]+)$/,
    (path, e) => `Unable to read test device inventory ${path}: ${e}`,
  ],
  [
    /^Inventaire de test illisible : ([\s\S]+)$/,
    (e) => `Unreadable test device inventory: ${e}`,
  ],
  [
    /^Initialisation COM : ([\s\S]+)$/,
    (e) => `COM initialization failed: ${e}`,
  ],
  [
    /^Énumération des périphériques audio : ([\s\S]+)$/,
    (e) => `Audio device enumeration failed: ${e}`,
  ],
  [
    /^Énumération des périphériques vidéo : ([\s\S]+)$/,
    (e) => `Video device enumeration failed: ${e}`,
  ],

  // lib.rs & maj.rs & langue.rs
  [
    /^Téléchargement de la mise à jour impossible : ([\s\S]+)$/,
    (e) => `Unable to download the update: ${e}`,
  ],
  [
    /^Installation de la mise à jour impossible : ([\s\S]+)$/,
    (e) => `Unable to install the update: ${e}`,
  ],
  [
    /^Nouvelle version installée : relancez StreamPod \(([\s\S]+)\)\.$/,
    (e) => `New version installed: relaunch StreamPod (${e}).`,
  ],
  [
    /^Impossible d'enregistrer le réglage de mise à jour : ([\s\S]+)$/,
    (e) => `Unable to save update setting: ${e}`,
  ],
  [
    /^Impossible d'enregistrer le réglage de langue : ([\s\S]+)$/,
    (e) => `Unable to save language setting: ${e}`,
  ],
  [
    /^Mise à jour impossible et restauration échouée \(([\s\S]+?)\) : renommez « ([\s\S]+?) » en « ([\s\S]+?) » pour retrouver StreamPod\.$/,
    (e2, ancien, exe) =>
      `Update failed and rollback failed (${e2}): rename "${ancien}" to "${exe}" to recover StreamPod.`,
  ],
  [
    /^Mise à jour impossible \(écriture de la nouvelle version\) : ([\s\S]+)$/,
    (e) => `Update failed (writing new version): ${e}`,
  ],
  [
    /^Mise à jour impossible \(mise de côté de la version actuelle\) : ([\s\S]+)$/,
    (e) => `Update failed (setting aside current version): ${e}`,
  ],
  [
    /^Mise à jour impossible \(mise en place\) : ([\s\S]+)$/,
    (e) => `Update failed (replacing executable): ${e}`,
  ],
  [
    /^Mise à jour impossible \(([\s\S]+?)\) : ([\s\S]+)$/,
    (etape, e) => `Update failed (${etape}): ${e}`,
  ],

  // Opérations fichiers génériques (après les motifs spécifiques ci-dessus)
  [
    /^Lecture de l'archive : ([\s\S]+)$/,
    (e) => `Unable to read archive: ${e}`,
  ],
  [
    /^Lecture des scènes restaurées : ([\s\S]+)$/,
    (e) => `Unable to read restored scenes: ${e}`,
  ],
  [
    /^Lecture de la collection ([\s\S]+?) : ([\s\S]+)$/,
    (rel, e) => `Unable to read scene collection ${rel}: ${e}`,
  ],
  [
    /^Ouverture de ([\s\S]+?) : ([\s\S]+)$/,
    (path, e) => `Unable to open ${path}: ${e}`,
  ],
  [
    /^Lecture de ([\s\S]+?) : ([\s\S]+)$/,
    (path, e) => `Unable to read ${path}: ${e}`,
  ],
  [
    /^Création du dossier ([\s\S]+?) : ([\s\S]+)$/,
    (path, e) => `Unable to create folder ${path}: ${e}`,
  ],
  [
    /^Création de ([\s\S]+?) : ([\s\S]+)$/,
    (path, e) => `Unable to create ${path}: ${e}`,
  ],
  [
    /^Extraction vers ([\s\S]+?) : ([\s\S]+)$/,
    (path, e) => `Unable to extract to ${path}: ${e}`,
  ],
  [
    /^Écriture de ([\s\S]+?) : ([\s\S]+)$/,
    (path, e) => `Unable to write ${path}: ${e}`,
  ],
  [
    /^Suppression de ([\s\S]+?) : ([\s\S]+)$/,
    (path, e) => `Unable to delete ${path}: ${e}`,
  ],
  [
    /^Mise en place de ([\s\S]+?) : ([\s\S]+)$/,
    (path, e) => `Unable to save ${path}: ${e}`,
  ],
];

export function translateBackendError(raw: string, lang: Lang): string {
  if (lang === "fr") return raw;
  const exact = EXACT_ERRORS_EN[raw];
  if (exact) return exact;
  for (const [regex, format] of ERROR_PATTERNS_EN) {
    const match = raw.match(regex);
    if (match) {
      return format(...match.slice(1));
    }
  }
  return raw;
}

export function translateProgressMessage(
  step: string,
  message: string,
  lang: Lang,
): string {
  if (lang === "fr") return message;

  switch (step) {
    case "maj":
      if (message === "Téléchargement de la nouvelle version…") {
        return "Downloading new version…";
      }
      break;
    case "scan":
      if (message === "Analyse de la configuration…") {
        return "Scanning configuration…";
      }
      break;
    case "config":
      if (message.startsWith("Configuration : ")) {
        return `Configuration: ${message.slice("Configuration : ".length)}`;
      }
      break;
    case "warning": {
      const removed = message.match(
        /^(\d+) champ\(s\) sensible\(s\) retiré\(s\) de la configuration de plugin : ([\s\S]+)$/,
      );
      if (removed) {
        const count = Number(removed[1]);
        const file = removed[2];
        return count === 1
          ? `1 sensitive field removed from plugin configuration: ${file}`
          : `${count} sensitive fields removed from plugin configuration: ${file}`;
      }
      if (
        message.startsWith(
          "Configuration de plugin illisible ou invalide, exclue de la sauvegarde par précaution : ",
        )
      ) {
        const file = message.slice(
          "Configuration de plugin illisible ou invalide, exclue de la sauvegarde par précaution : "
            .length,
        );
        return `Unreadable or invalid plugin configuration, excluded from backup as a precaution: ${file}`;
      }
      if (
        message.startsWith(
          "Fichier de configuration de plugin dans un format non pris en charge, exclu de la sauvegarde par précaution : ",
        )
      ) {
        const file = message.slice(
          "Fichier de configuration de plugin dans un format non pris en charge, exclu de la sauvegarde par précaution : "
            .length,
        );
        return `Unsupported plugin configuration file format, excluded from backup as a precaution: ${file}`;
      }
      break;
    }
    case "assets":
      if (message.startsWith("Assets : ")) {
        return `Media: ${message.slice("Assets : ".length)}`;
      }
      if (message === "Mise en place des assets…") {
        return "Placing media files…";
      }
      break;
    case "finalize":
      if (message === "Finalisation…") {
        return "Finalizing…";
      }
      break;
    case "verify":
      if (message === "Vérification de l'archive…") {
        return "Verifying archive…";
      }
      break;
    case "extract":
      if (message.startsWith("Extraction : ")) {
        return `Extracting: ${message.slice("Extraction : ".length)}`;
      }
      break;
    case "rewrite":
      if (message === "Mise à jour des chemins d'assets…") {
        return "Updating media file paths…";
      }
      break;
    case "remap":
      if (message === "Remplacement des périphériques…") {
        return "Remapping devices…";
      }
      break;
    case "swap":
      if (message === "Mise en place de la configuration…") {
        return "Applying configuration…";
      }
      break;
  }

  return message;
}

const EXACT_WARNINGS_EN: Record<string, string> = {
  "OBS Studio ne semble pas installé sur cet ordinateur. Installez-le d'abord (obsproject.com), puis relancez la restauration.":
    "OBS Studio does not appear to be installed on this PC. Install it first (obsproject.com), then run the restore again.",
  "Une configuration OBS existe déjà sur cet ordinateur. Elle sera remplacée, mais une copie de sécurité sera conservée automatiquement.":
    "An OBS configuration already exists on this PC. It will be replaced, and a safety copy will be kept automatically.",
  "Ne restaurez que vos propres sauvegardes ou celles de personnes de confiance : leurs réglages s'appliqueront à votre OBS.":
    "Only restore your own backups or backups from people you trust: their settings will be applied to your OBS.",
};

const WARNING_PATTERNS_EN: PatternRule[] = [
  [
    /^Cette sauvegarde vient d'OBS ([\s\S]+?), plus récent que la version installée ici \(([\s\S]+?)\)\. Certains réglages pourraient être ignorés : mettez OBS à jour avant de restaurer\.$/,
    (orig, inst) =>
      `This backup comes from OBS ${orig}, which is newer than the version installed here (${inst}). Some settings may be ignored: update OBS before restoring.`,
  ],
  [
    /^Par sécurité, les (\d+) plugin\(s\) de la sauvegarde ne seront pas installés automatiquement : ils vous seront listés à la fin pour une réinstallation depuis leurs sites officiels\.$/,
    (n) =>
      n === "1"
        ? "For security, 1 plugin from the backup will not be installed automatically: it will be listed at the end so you can reinstall it from its official site."
        : `For security, the ${n} plugins from the backup will not be installed automatically: they will be listed at the end so you can reinstall them from their official sites.`,
  ],
  [
    /^Le profil « ([\s\S]+?) » diffuse vers un serveur personnalisé \(([\s\S]+?)\)\. Vérifiez qu'il s'agit bien du vôtre avant de saisir votre clé de stream\.$/,
    (profile, server) => {
      const srv = server === "non renseigné" ? "not specified" : server;
      return `Profile "${profile}" streams to a custom server (${srv}). Verify it is yours before entering your stream key.`;
    },
  ],
  [
    /^Polices à installer : ([\s\S]+?)\. Sans elles, vos textes s'afficheront avec une police de remplacement\.$/,
    (fonts) =>
      `Fonts to install: ${fonts}. Without them, your text sources will use a fallback font.`,
  ],
];

export function translateRestoreWarning(warning: string, lang: Lang): string {
  if (lang === "fr") return warning;
  const exact = EXACT_WARNINGS_EN[warning];
  if (exact) return exact;
  for (const [regex, format] of WARNING_PATTERNS_EN) {
    const match = warning.match(regex);
    if (match) {
      return format(...match.slice(1));
    }
  }
  return warning;
}

export function translateDeviceFallback(name: string, lang: Lang): string {
  if (lang === "fr") return name;
  if (name === "Périphérique audio") return "Audio device";
  if (name === "Source sans nom") return "Unnamed source";
  return name;
}

export function translateAssetFallback(name: string, lang: Lang): string {
  if (lang === "fr") return name;
  if (name === "fichier") return "file";
  return name;
}
