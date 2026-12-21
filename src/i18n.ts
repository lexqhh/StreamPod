export type Lang = "fr" | "en";

/** Choix de langue persisté : `null` suit la langue système de Windows. */
export type LangChoice = Lang | null;

/** Résout une balise de locale (ex. `fr-FR`, `en_US`) vers `"fr"` ou `"en"`. */
export function resolveLocaleTag(tag: string): Lang {
  const primary = tag.trim().toLowerCase().split(/[-_.@]/, 1)[0];
  return primary === "fr" ? "fr" : "en";
}

export function formatBytes(bytes: number, lang: Lang): string {
  if (bytes < 1024) {
    return lang === "fr" ? `${bytes}\u00a0o` : `${bytes} B`;
  }
  const units = lang === "fr" ? ["Ko", "Mo", "Go", "To"] : ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  const formatted = value.toFixed(value >= 100 ? 0 : 1);
  return lang === "fr"
    ? `${formatted.replace(".", ",")}\u00a0${units[unit]}`
    : `${formatted} ${units[unit]}`;
}

export function formatDate(iso: string, lang: Lang): string {
  if (!iso) return "?";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "?";
  return date.toLocaleString(lang === "fr" ? "fr-FR" : "en-US");
}

export function formatPercent(value: number, lang: Lang): string {
  const rounded = Math.round(value);
  return lang === "fr" ? `${rounded}\u00a0%` : `${rounded}%`;
}

export interface Translations {
  // App chrome / nav
  appTitle: string;
  navHome: string;
  navBackups: string;
  navSettings: string;
  navAriaLabel: string;

  // OBS status indicator
  obsChecking: string;
  obsRunningShort: string;
  obsRunningDetail: string;
  obsDetected: (version: string | null) => string;
  obsNotFound: string;
  obsDetectError: string;

  // Global banners
  close: string;
  updateTitle: (version: string) => string;
  updateLater: string;
  updateInstall: string;
  updateDownloadPage: string;

  // Stepper labels
  stepPreview: string;
  stepBackup: string;
  stepDevices: string;
  stepRestore: string;
  stepDone: string;

  // Home screen
  homeHeading: string;
  homeLead: string;
  homeLeadAfter: string;
  homeBtnBackup: string;
  homeBtnRestore: string;
  homeDropHintPrefix: string;
  homeDropHintSuffix: string;
  homeObsLock: string;
  homeConfigLabel: string;
  homeConfigMissing: string;
  homeUpdateOn: string;
  homeUpdateOff: string;
  homeUpdateLink: string;
  archiveHeaderFallback: string;
  archiveTreeScenes: string;
  archiveTreeProfiles: string;
  archiveTreePlugins: string;
  archiveTreeMedia: string;
  archiveFooterIncluded: string;
  archiveFooterExcluded: string;

  // Backup preview screen
  backupPreviewTitle: string;
  backupPreviewLead: string;
  metricScenes: string;
  metricProfiles: string;
  metricPlugins: string;
  metricMedia: string;
  labelConfigDir: string;
  labelObsVersion: string;
  labelUnknown: string;
  labelSceneCollections: (n: number) => string;
  labelProfiles: (n: number) => string;
  labelThirdPartyPlugins: (n: number) => string;
  labelFonts: (n: number) => string;
  labelAssets: (count: number, dirs: number, size: string) => string;
  backupAssetsRowLabel: (count: number) => string;
  backupAssetsRowSummary: (count: number, dirs: number, size: string) => string;
  backupBrowserWarning: (n: number) => string;
  backupExcludedWarning: (n: number, preview: string) => string;
  backupMissingWarning: (n: number, preview: string) => string;
  btnCancel: string;
  btnChooseAndBackup: string;

  // Dialogs
  dialogSaveTitle: string;
  dialogFilterName: string;
  dialogOpenTitle: string;

  // Restore preview screen
  restorePreviewTitle: string;
  restorePreviewLead: string;
  labelBackupPath: string;
  labelCreatedAt: string;
  labelSourceObsVersion: string;
  labelFileSize: string;
  labelPlugins: (n: number) => string;
  labelMedia: (n: number) => string;
  labelProfileService: (profile: string) => string;
  btnRestoreNow: string;
  btnBack: string;

  // Remap screen
  remapTitle: (n: number) => string;
  remapIntro: string;
  familyAudioInput: string;
  familyAudioOutput: string;
  familyVideo: string;
  remapUsedBy: (occurrences: number, examples: string) => string;
  remapUseOnPc: string;
  remapLeaveUnchanged: string;
  remapNoCompatible: string;
  btnContinueRestore: string;
  remapAnalysisFailed: (detail: string) => string;
  remapNoResult: string;

  // Progress screen
  progressBackupTitle: string;
  progressRestoreTitle: string;
  progressUpdateTitle: string;
  progressPreparing: string;
  progressCancelling: string;
  stepLabels: Record<string, string>;

  // Done screen
  doneBackupTitle: string;
  doneRestoreTitle: string;
  labelFileCreated: string;
  labelSize: string;
  labelContents: string;
  doneBackupContents: (
    scenes: number,
    profiles: number,
    plugins: number,
    assets: number,
  ) => string;
  doneBackupNoteNoSecrets: string;
  doneBackupNoteKeepSafe: string;
  labelRestored: string;
  doneRestoreContents: (scenes: number, profiles: number, assets: number) => string;
  labelAssetsDir: string;
  labelPreviousConfig: string;
  doneRestorePluginsNote: (plugins: string) => string;
  doneRestoreScriptsNote: (scripts: string) => string;
  doneRestoreRemappedNote: (n: number) => string;
  doneRestoreUnchangedNote: (names: string) => string;
  doneRestoreStreamKeyNote: string;
  btnRevealFile: string;
  btnRevealDir: string;
  btnBackHome: string;

  // Safety copies screen
  backupsTitle: string;
  backupsIntro: string;
  backupsEmptyTitle: string;
  backupsEmptyDesc: string;
  btnRevertCopy: string;
  btnTrashCopy: string;
  confirmRevertTitle: string;
  confirmRevertBody: (date: string) => string;
  confirmRevertOk: string;
  revertedNote: (date: string, prev: string | null) => string;
  confirmTrashTitle: string;
  confirmTrashBody: (date: string, size: string) => string;
  confirmTrashOk: string;
  trashedNote: (date: string) => string;

  // Settings screen
  settingsTitle: string;
  settingsLead: string;
  settingsLangLabel: string;
  settingsLangDesc: (sysLocale: string) => string;
  settingsLangAuto: string;
  settingsLangFr: string;
  settingsLangEn: string;
  settingsUpdatesLabel: string;
  settingsUpdatesToggle: string;
  settingsUpdatesDesc: string;
  settingsCheckNow: string;
  settingsChecking: string;
  settingsUpToDate: string;
  settingsAboutLabel: string;
  settingsVersionLabel: string;
  settingsModeLabel: string;
  settingsModeInstalled: string;
  settingsModePortable: string;
  settingsObsPathLabel: string;

  // Drag & drop
  dropOverlayPrefix: string;
  dropOverlaySuffix: string;
  dropInvalidFile: string;

  // Extra helper
  listMore: (shown: string, remaining: number) => string;
}

const fr: Translations = {
  appTitle: "StreamPod",
  navHome: "Accueil",
  navBackups: "Copies de sécurité",
  navSettings: "Réglages",
  navAriaLabel: "Navigation principale",

  obsChecking: "Recherche d'OBS…",
  obsRunningShort: "OBS ouvert",
  obsRunningDetail: "OBS est ouvert - fermez-le avant toute opération",
  obsDetected: (version) => (version ? `OBS ${version} détecté` : "OBS détecté"),
  obsNotFound: "OBS non détecté",
  obsDetectError: "Détection d'OBS impossible",

  close: "Fermer",
  updateTitle: (version) => `Version ${version} disponible`,
  updateLater: "Plus tard",
  updateInstall: "Mettre à jour",
  updateDownloadPage: "Ouvrir la page de téléchargement",

  stepPreview: "Aperçu",
  stepBackup: "Sauvegarde",
  stepDevices: "Périphériques",
  stepRestore: "Restauration",
  stepDone: "Terminé",

  homeHeading: "Votre OBS complet, dans un seul fichier.",
  homeLead:
    "Sauvegardez scènes, profils, réglages, médias et liste des plugins dans une archive",
  homeLeadAfter:
    ", puis restaurez-les sur n'importe quel PC. Sans compte, sans cloud, sans télémétrie.",
  homeBtnBackup: "Sauvegarder mon OBS",
  homeBtnRestore: "Restaurer une sauvegarde",
  homeDropHintPrefix: "Ou déposez un fichier",
  homeDropHintSuffix: "directement dans cette fenêtre.",
  homeObsLock:
    "OBS Studio est ouvert. Fermez OBS pour sauvegarder ou restaurer votre configuration.",
  homeConfigLabel: "Configuration détectée",
  homeConfigMissing: "Aucun dossier OBS Studio détecté sur cet ordinateur",
  homeUpdateOn: "Recherche de mises à jour au démarrage activée",
  homeUpdateOff: "Recherche de mises à jour au démarrage désactivée",
  homeUpdateLink: "Réglages",
  archiveHeaderFallback: "Windows 10/11",
  archiveTreeScenes: "Scènes & sources",
  archiveTreeProfiles: "Profils & paramètres",
  archiveTreePlugins: "Liste des plugins",
  archiveTreeMedia: "Overlays, images, vidéos & sons",
  archiveFooterIncluded: "Tout ce qu'il faut pour retrouver votre OBS",
  archiveFooterExcluded: "Jamais votre clé de stream ni vos mots de passe",

  backupPreviewTitle: "Prêt à sauvegarder.",
  backupPreviewLead:
    "Vérifiez le contenu qui sera inclus dans l'archive avant de choisir son emplacement.",
  metricScenes: "Collections",
  metricProfiles: "Profils",
  metricPlugins: "Plugins",
  metricMedia: "Médias",
  labelConfigDir: "Configuration OBS",
  labelObsVersion: "Version d'OBS",
  labelUnknown: "inconnue",
  labelSceneCollections: (n) => `Collections de scènes (${n})`,
  labelProfiles: (n) => `Profils (${n})`,
  labelThirdPartyPlugins: (n) => `Plugins tiers (${n})`,
  labelFonts: (n) => `Polices utilisées (${n})`,
  labelAssets: (count, dirs, size) => {
    const files = count <= 1 ? `${count} fichier` : `${count} fichiers`;
    const folders =
      dirs > 0 ? (dirs === 1 ? ", dont 1 dossier" : `, dont ${dirs} dossiers`) : "";
    return `${files}${folders} - ${size}`;
  },
  backupAssetsRowLabel: (count) => `Médias (${count})`,
  backupAssetsRowSummary: (count, dirs, size) => {
    const files = count <= 1 ? `${count} fichier` : `${count} fichiers`;
    const folders =
      dirs > 0
        ? dirs === 1
          ? ", dont 1 dossier de diaporama ou de playlist"
          : `, dont ${dirs} dossiers de diaporama ou de playlist`
        : "";
    return `${files}${folders} - ${size}`;
  },
  backupBrowserWarning: (n) =>
    n === 1
      ? "1 source navigateur (overlay StreamElements, Streamlabs…) sera sauvegardée avec son URL, qui peut contenir un token privé. Ne partagez cette sauvegarde qu'avec des personnes de confiance."
      : `${n} sources navigateur (overlays StreamElements, Streamlabs…) seront sauvegardées avec leur URL, qui peut contenir un token privé. Ne partagez cette sauvegarde qu'avec des personnes de confiance.`,
  backupExcludedWarning: (n, preview) =>
    n === 1
      ? `Par sécurité, 1 fichier référencé par vos scènes ne sera pas inclus (programme, fichier de configuration ou de secrets)\u00a0: ${preview}`
      : `Par sécurité, ${n} fichiers référencés par vos scènes ne seront pas inclus (programmes, fichiers de configuration ou de secrets)\u00a0: ${preview}`,
  backupMissingWarning: (n, preview) =>
    n === 1
      ? `1 fichier référencé par vos scènes est introuvable sur le disque et ne sera pas inclus\u00a0: ${preview}`
      : `${n} fichiers référencés par vos scènes sont introuvables sur le disque et ne seront pas inclus\u00a0: ${preview}`,
  btnCancel: "Annuler",
  btnChooseAndBackup: "Choisir l'emplacement et sauvegarder",

  dialogSaveTitle: "Enregistrer la sauvegarde OBS",
  dialogFilterName: "Sauvegarde OBS",
  dialogOpenTitle: "Choisir une sauvegarde OBS",

  restorePreviewTitle: "Prêt à restaurer.",
  restorePreviewLead:
    "Vérifiez le contenu de cette sauvegarde avant de remplacer votre configuration OBS.",
  labelBackupPath: "Fichier",
  labelCreatedAt: "Créée le",
  labelSourceObsVersion: "Version d'OBS d'origine",
  labelFileSize: "Taille de l'archive",
  labelPlugins: (n) => `Plugins (${n})`,
  labelMedia: (n) => `Médias (${n})`,
  labelProfileService: (profile) => `Diffusion du profil ${profile}`,
  btnRestoreNow: "Restaurer maintenant",
  btnBack: "Retour",

  remapTitle: (n) =>
    n === 1 ? "1 périphérique à confirmer." : `${n} périphériques à confirmer.`,
  remapIntro:
    "Ces périphériques de la sauvegarde n'existent pas sur ce PC. Choisissez leur remplaçant, ou laissez-les inchangés pour les régler plus tard dans OBS. Rien n'est modifié sans votre confirmation.",
  familyAudioInput: "Entrée audio",
  familyAudioOutput: "Sortie audio",
  familyVideo: "Vidéo / webcam",
  remapUsedBy: (occurrences, examples) =>
    occurrences === 1
      ? `Utilisé par 1 source\u00a0: ${examples}`
      : `Utilisé par ${occurrences} sources\u00a0: ${examples}`,
  remapUseOnPc: "Remplacer sur ce PC",
  remapLeaveUnchanged: "Laisser cette source inchangée",
  remapNoCompatible: "Aucun périphérique compatible détecté - laisser inchangé",
  btnContinueRestore: "Continuer la restauration",
  remapAnalysisFailed: (detail) =>
    `L'analyse des périphériques a échoué. La restauration n'a pas démarré\u00a0: réessayez avant de continuer. (${detail})`,
  remapNoResult: "L'analyse des périphériques n'a retourné aucun résultat.",

  progressBackupTitle: "Sauvegarde en cours…",
  progressRestoreTitle: "Restauration en cours…",
  progressUpdateTitle: "Mise à jour en cours…",
  progressPreparing: "Préparation…",
  progressCancelling: "Annulation en cours…",
  stepLabels: {
    scan: "Analyse",
    config: "Configuration",
    assets: "Médias",
    plugins: "Plugins",
    finalize: "Finalisation",
    verify: "Vérification",
    extract: "Extraction",
    rewrite: "Mise à jour des scènes",
    remap: "Périphériques",
    swap: "Mise en place",
    warning: "Avertissement",
    maj: "Mise à jour",
  },

  doneBackupTitle: "Sauvegarde terminée.",
  doneRestoreTitle: "Restauration terminée.",
  labelFileCreated: "Fichier créé",
  labelSize: "Taille",
  labelContents: "Contenu",
  doneBackupContents: (scenes, profiles, plugins, assets) => {
    const sc =
      scenes <= 1 ? `${scenes} collection de scènes` : `${scenes} collections de scènes`;
    const pr = profiles <= 1 ? `${profiles} profil` : `${profiles} profils`;
    const pl = plugins <= 1 ? `${plugins} plugin` : `${plugins} plugins`;
    const as = assets <= 1 ? `${assets} média` : `${assets} médias`;
    return `${sc}, ${pr}, ${pl}, ${as}`;
  },
  doneBackupNoteNoSecrets:
    "Votre clé de stream et vos comptes connectés n'ont pas été inclus dans ce fichier.",
  doneBackupNoteKeepSafe:
    "Conservez ce fichier sur une clé USB ou un cloud\u00a0: c'est tout ce qu'il faut pour retrouver votre OBS ailleurs.",
  labelRestored: "Restauré",
  doneRestoreContents: (scenes, profiles, assets) => {
    const sc =
      scenes <= 1 ? `${scenes} collection de scènes` : `${scenes} collections de scènes`;
    const pr = profiles <= 1 ? `${profiles} profil` : `${profiles} profils`;
    const as = assets <= 1 ? `${assets} média` : `${assets} médias`;
    return `${sc}, ${pr}, ${as}`;
  },
  labelAssetsDir: "Médias déposés dans",
  labelPreviousConfig: "Ancienne configuration conservée dans",
  doneRestorePluginsNote: (plugins) =>
    `Par sécurité, les plugins ne sont jamais installés automatiquement. Réinstallez-les depuis obsproject.com/forum/list/plugins.35\u00a0: ${plugins}`,
  doneRestoreScriptsNote: (scripts) =>
    `Par sécurité, les scripts ne sont jamais réactivés automatiquement. Scripts à réactiver dans Outils → Scripts\u00a0: ${scripts}`,
  doneRestoreRemappedNote: (n) =>
    n === 1
      ? "1 source utilise maintenant le périphérique choisi pour ce PC."
      : `${n} sources utilisent maintenant les périphériques choisis pour ce PC.`,
  doneRestoreUnchangedNote: (names) =>
    `Restent à vérifier dans OBS (sources laissées inchangées)\u00a0: ${names}. Choisissez un périphérique dans les propriétés de ces sources.`,
  doneRestoreStreamKeyNote:
    "Dernière étape\u00a0: ouvrez OBS et reconnectez votre compte ou saisissez votre clé de stream (Paramètres → Flux). Elle n'est jamais enregistrée dans la sauvegarde.",
  btnRevealFile: "Afficher dans l'explorateur",
  btnRevealDir: "Ouvrir le dossier des médias",
  btnBackHome: "Retour à l'accueil",

  backupsTitle: "Copies de sécurité.",
  backupsIntro:
    "À chaque restauration, votre configuration précédente est conservée automatiquement. Revenez à l'une d'elles ou placez celles devenues inutiles dans la corbeille.",
  backupsEmptyTitle: "Aucune copie de sécurité pour l'instant.",
  backupsEmptyDesc:
    "Les copies sont créées automatiquement dès qu'une restauration remplace une configuration OBS existante.",
  btnRevertCopy: "Revenir à cette configuration",
  btnTrashCopy: "Mettre à la corbeille",
  confirmRevertTitle: "Revenir à cette configuration\u00a0?",
  confirmRevertBody: (date) =>
    `Votre configuration OBS actuelle sera remplacée par celle du ${date}. Elle sera elle-même conservée comme copie de sécurité.`,
  confirmRevertOk: "Revenir",
  revertedNote: (date, prev) =>
    `Configuration du ${date} remise en place.` +
    (prev ? ` L'ancienne configuration est conservée dans ${prev}.` : ""),
  confirmTrashTitle: "Mettre cette copie à la corbeille\u00a0?",
  confirmTrashBody: (date, size) =>
    `La copie du ${date} (${size}) sera placée dans la corbeille Windows, d'où vous pourrez encore la récupérer.`,
  confirmTrashOk: "Mettre à la corbeille",
  trashedNote: (date) => `Copie du ${date} placée dans la corbeille.`,

  settingsTitle: "Réglages.",
  settingsLead:
    "Langue de l'interface, vérification des mises à jour et informations sur cette installation.",
  settingsLangLabel: "Langue",
  settingsLangDesc: (sysLocale) =>
    `Par défaut, suit Windows (${sysLocale})\u00a0: français si Windows est en français, anglais sinon.`,
  settingsLangAuto: "Automatique (Windows)",
  settingsLangFr: "Français",
  settingsLangEn: "English",
  settingsUpdatesLabel: "Mises à jour",
  settingsUpdatesToggle: "Vérifier les mises à jour au démarrage",
  settingsUpdatesDesc:
    "Une seule requête vers GitHub au démarrage, sans aucune donnée envoyée. Désactivable à tout moment.",
  settingsCheckNow: "Rechercher maintenant",
  settingsChecking: "Recherche en cours…",
  settingsUpToDate: "✓ StreamPod est à jour",
  settingsAboutLabel: "À propos",
  settingsVersionLabel: "Version",
  settingsModeLabel: "Installation",
  settingsModeInstalled: "Installée",
  settingsModePortable: "Portable",
  settingsObsPathLabel: "Dossier OBS",

  dropOverlayPrefix: "Déposez votre fichier",
  dropOverlaySuffix: "pour le restaurer",
  dropInvalidFile:
    "Ce fichier n'est pas une sauvegarde StreamPod\u00a0: déposez un fichier .obsbackup.",

  listMore: (shown, remaining) => `${shown}… (+${remaining})`,
};

const en: Translations = {
  appTitle: "StreamPod",
  navHome: "Home",
  navBackups: "Safety copies",
  navSettings: "Settings",
  navAriaLabel: "Main navigation",

  obsChecking: "Detecting OBS…",
  obsRunningShort: "OBS running",
  obsRunningDetail: "OBS is running - close it before continuing",
  obsDetected: (version) => (version ? `OBS ${version} detected` : "OBS detected"),
  obsNotFound: "OBS not found",
  obsDetectError: "Unable to detect OBS",

  close: "Dismiss",
  updateTitle: (version) => `Version ${version} available`,
  updateLater: "Later",
  updateInstall: "Update now",
  updateDownloadPage: "Open download page",

  stepPreview: "Preview",
  stepBackup: "Back up",
  stepDevices: "Devices",
  stepRestore: "Restore",
  stepDone: "Done",

  homeHeading: "Your whole OBS, in one single file.",
  homeLead:
    "Back up scenes, profiles, settings, media files and plugin list into a single",
  homeLeadAfter:
    "archive, then restore them on any PC. No account, no cloud, no telemetry.",
  homeBtnBackup: "Back up my OBS",
  homeBtnRestore: "Restore a backup",
  homeDropHintPrefix: "Or drop an",
  homeDropHintSuffix: "file directly onto this window.",
  homeObsLock:
    "OBS Studio is running. Close OBS to back up or restore your configuration.",
  homeConfigLabel: "Detected configuration",
  homeConfigMissing: "No OBS Studio folder detected on this PC",
  homeUpdateOn: "Startup update check enabled",
  homeUpdateOff: "Startup update check disabled",
  homeUpdateLink: "Settings",
  archiveHeaderFallback: "Windows 10/11",
  archiveTreeScenes: "Scenes & sources",
  archiveTreeProfiles: "Profiles & settings",
  archiveTreePlugins: "Plugin list",
  archiveTreeMedia: "Overlays, images, videos & sounds",
  archiveFooterIncluded: "Everything you need to get your OBS back",
  archiveFooterExcluded: "Never your stream key or your passwords",

  backupPreviewTitle: "Ready to back up.",
  backupPreviewLead:
    "Review what will be included in the archive before choosing where to save it.",
  metricScenes: "Collections",
  metricProfiles: "Profiles",
  metricPlugins: "Plugins",
  metricMedia: "Media",
  labelConfigDir: "OBS configuration",
  labelObsVersion: "OBS version",
  labelUnknown: "unknown",
  labelSceneCollections: (n) => `Scene collections (${n})`,
  labelProfiles: (n) => `Profiles (${n})`,
  labelThirdPartyPlugins: (n) => `Third-party plugins (${n})`,
  labelFonts: (n) => `Used fonts (${n})`,
  labelAssets: (count, dirs, size) => {
    const files = count === 1 ? "1 file" : `${count} files`;
    const folders =
      dirs > 0 ? (dirs === 1 ? ", including 1 folder" : `, including ${dirs} folders`) : "";
    return `${files}${folders} - ${size}`;
  },
  backupAssetsRowLabel: (count) => `Media files (${count})`,
  backupAssetsRowSummary: (count, dirs, size) => {
    const files = count === 1 ? "1 file" : `${count} files`;
    const folders =
      dirs > 0
        ? dirs === 1
          ? ", including 1 slideshow or playlist folder"
          : `, including ${dirs} slideshow or playlist folders`
        : "";
    return `${files}${folders} - ${size}`;
  },
  backupBrowserWarning: (n) =>
    n === 1
      ? "1 browser source (StreamElements, Streamlabs overlay…) will be saved with its URL, which may contain a private token. Only share this backup with people you trust."
      : `${n} browser sources (StreamElements, Streamlabs overlays…) will be saved with their URLs, which may contain private tokens. Only share this backup with people you trust.`,
  backupExcludedWarning: (n, preview) =>
    n === 1
      ? `For security, 1 file referenced by your scenes will not be included (executable, configuration or secret file): ${preview}`
      : `For security, ${n} files referenced by your scenes will not be included (executables, configuration or secret files): ${preview}`,
  backupMissingWarning: (n, preview) =>
    n === 1
      ? `1 file referenced by your scenes could not be found on disk and will not be included: ${preview}`
      : `${n} files referenced by your scenes could not be found on disk and will not be included: ${preview}`,
  btnCancel: "Cancel",
  btnChooseAndBackup: "Choose location and back up",

  dialogSaveTitle: "Save OBS backup",
  dialogFilterName: "OBS Backup",
  dialogOpenTitle: "Select an OBS backup",

  restorePreviewTitle: "Ready to restore.",
  restorePreviewLead:
    "Review this backup before replacing your current OBS configuration.",
  labelBackupPath: "File",
  labelCreatedAt: "Created on",
  labelSourceObsVersion: "Source OBS version",
  labelFileSize: "Archive size",
  labelPlugins: (n) => `Plugins (${n})`,
  labelMedia: (n) => `Media files (${n})`,
  labelProfileService: (profile) => `Stream service (${profile})`,
  btnRestoreNow: "Restore now",
  btnBack: "Back",

  remapTitle: (n) => (n === 1 ? "1 device to confirm." : `${n} devices to confirm.`),
  remapIntro:
    "These devices from the backup do not exist on this PC. Choose a replacement, or leave them unchanged to configure later in OBS. Nothing is changed without your confirmation.",
  familyAudioInput: "Audio input",
  familyAudioOutput: "Audio output",
  familyVideo: "Video / webcam",
  remapUsedBy: (occurrences, examples) =>
    occurrences === 1
      ? `Used by 1 source: ${examples}`
      : `Used by ${occurrences} sources: ${examples}`,
  remapUseOnPc: "Use on this PC",
  remapLeaveUnchanged: "Leave this source unchanged",
  remapNoCompatible: "No compatible device detected - leave unchanged",
  btnContinueRestore: "Continue restore",
  remapAnalysisFailed: (detail) =>
    `Device analysis failed. The restore did not start: try again before continuing. (${detail})`,
  remapNoResult: "Device analysis returned no result.",

  progressBackupTitle: "Backing up…",
  progressRestoreTitle: "Restoring…",
  progressUpdateTitle: "Updating…",
  progressPreparing: "Preparing…",
  progressCancelling: "Cancelling…",
  stepLabels: {
    scan: "Scanning",
    config: "Configuration",
    assets: "Media",
    plugins: "Plugins",
    finalize: "Finalizing",
    verify: "Verifying",
    extract: "Extracting",
    rewrite: "Updating scenes",
    remap: "Devices",
    swap: "Applying",
    warning: "Warning",
    maj: "Update",
  },

  doneBackupTitle: "Backup complete.",
  doneRestoreTitle: "Restore complete.",
  labelFileCreated: "Created file",
  labelSize: "Size",
  labelContents: "Contents",
  doneBackupContents: (scenes, profiles, plugins, assets) => {
    const sc = scenes === 1 ? "1 scene collection" : `${scenes} scene collections`;
    const pr = profiles === 1 ? "1 profile" : `${profiles} profiles`;
    const pl = plugins === 1 ? "1 plugin" : `${plugins} plugins`;
    const as = assets === 1 ? "1 media file" : `${assets} media files`;
    return `${sc}, ${pr}, ${pl}, ${as}`;
  },
  doneBackupNoteNoSecrets:
    "Your stream key and connected accounts were not included in this file.",
  doneBackupNoteKeepSafe:
    "Keep this file on a USB drive or cloud storage: it is everything you need to restore your OBS elsewhere.",
  labelRestored: "Restored",
  doneRestoreContents: (scenes, profiles, assets) => {
    const sc = scenes === 1 ? "1 scene collection" : `${scenes} scene collections`;
    const pr = profiles === 1 ? "1 profile" : `${profiles} profiles`;
    const as = assets === 1 ? "1 media file" : `${assets} media files`;
    return `${sc}, ${pr}, ${as}`;
  },
  labelAssetsDir: "Media files saved in",
  labelPreviousConfig: "Previous configuration saved in",
  doneRestorePluginsNote: (plugins) =>
    `For security, plugins are never installed automatically. Reinstall them from obsproject.com/forum/list/plugins.35: ${plugins}`,
  doneRestoreScriptsNote: (scripts) =>
    `For security, scripts are never re-enabled automatically. Re-enable them in Tools → Scripts: ${scripts}`,
  doneRestoreRemappedNote: (n) =>
    n === 1
      ? "1 source now uses the device selected for this PC."
      : `${n} sources now use the devices selected for this PC.`,
  doneRestoreUnchangedNote: (names) =>
    `Still need checking in OBS (sources left unchanged): ${names}. Select a device in the properties of these sources.`,
  doneRestoreStreamKeyNote:
    "Final step: open OBS and reconnect your account or re-enter your stream key (Settings → Stream). It is never saved in the backup.",
  btnRevealFile: "Show in Explorer",
  btnRevealDir: "Open media folder",
  btnBackHome: "Back to home",

  backupsTitle: "Safety copies.",
  backupsIntro:
    "Each restore automatically keeps your previous configuration. Roll back to any copy or move older ones to the Recycle Bin.",
  backupsEmptyTitle: "No safety copies yet.",
  backupsEmptyDesc:
    "Safety copies are created automatically whenever a restore replaces an existing OBS configuration.",
  btnRevertCopy: "Restore this copy",
  btnTrashCopy: "Move to Recycle Bin",
  confirmRevertTitle: "Restore this configuration?",
  confirmRevertBody: (date) =>
    `Your current OBS configuration will be replaced with the copy from ${date}. Your current configuration will also be kept as a safety copy.`,
  confirmRevertOk: "Restore",
  revertedNote: (date, prev) =>
    `Configuration from ${date} restored.` +
    (prev ? ` The previous configuration is saved in ${prev}.` : ""),
  confirmTrashTitle: "Move this copy to the Recycle Bin?",
  confirmTrashBody: (date, size) =>
    `The copy from ${date} (${size}) will be moved to the Windows Recycle Bin, where you can still recover it.`,
  confirmTrashOk: "Move to Recycle Bin",
  trashedNote: (date) => `Copy from ${date} moved to the Recycle Bin.`,

  settingsTitle: "Settings.",
  settingsLead:
    "Interface language, update checks and details about this installation.",
  settingsLangLabel: "Language",
  settingsLangDesc: (sysLocale) =>
    `By default, follows Windows (${sysLocale}): French if Windows is in French, English otherwise.`,
  settingsLangAuto: "Automatic (Windows)",
  settingsLangFr: "Français",
  settingsLangEn: "English",
  settingsUpdatesLabel: "Updates",
  settingsUpdatesToggle: "Check for updates on startup",
  settingsUpdatesDesc:
    "A single request to GitHub on startup, with no data sent. Can be turned off at any time.",
  settingsCheckNow: "Check now",
  settingsChecking: "Checking…",
  settingsUpToDate: "✓ StreamPod is up to date",
  settingsAboutLabel: "About",
  settingsVersionLabel: "Version",
  settingsModeLabel: "Mode",
  settingsModeInstalled: "Installed",
  settingsModePortable: "Portable",
  settingsObsPathLabel: "OBS folder",

  dropOverlayPrefix: "Drop your",
  dropOverlaySuffix: "file to restore it",
  dropInvalidFile:
    "This file is not a StreamPod backup: drop an .obsbackup file.",

  listMore: (shown, remaining) => `${shown}… (+${remaining})`,
};

export const TRANSLATIONS: Record<Lang, Translations> = { fr, en };
