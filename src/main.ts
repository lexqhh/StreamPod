import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { ask, open, save } from "@tauri-apps/plugin-dialog";
import { openPath, revealItemInDir } from "@tauri-apps/plugin-opener";
import {
  formatBytes,
  formatDate,
  formatPercent,
  resolveLocaleTag,
  TRANSLATIONS,
  type Lang,
  type LangChoice,
  type Translations,
} from "./i18n";
import {
  translateAssetFallback,
  translateBackendError,
  translateDeviceFallback,
  translateProgressMessage,
  translateRestoreWarning,
} from "./i18n-backend";

/* ---------- Types (miroir des structs Rust) ---------- */

interface ObsInfo {
  config_dir: string | null;
  install_dir: string | null;
  version: string | null;
  running: boolean;
}

interface PluginInfo {
  name: string;
  dll: string;
  size: number;
  has_data_dir: boolean;
}

interface BackupPreview {
  config_dir: string;
  obs_version: string | null;
  scene_collections: string[];
  profiles: string[];
  plugins: PluginInfo[];
  asset_count: number;
  asset_total_size: number;
  asset_dirs: number;
  assets: { chemin: string; taille: number }[];
  fonts: string[];
  missing_assets: string[];
  excluded_assets: string[];
  browser_sources: number;
}

interface BackupSummary {
  output_path: string;
  file_size: number;
  scene_collections: number;
  profiles: number;
  plugins: number;
  assets: number;
}

interface Manifest {
  created_at: string;
  obs_version: string | null;
  scene_collections: string[];
  profiles: string[];
  plugins: PluginInfo[];
  assets: { file_name: string; size: number }[];
  asset_dirs: { original_path: string; archive_dir: string }[];
  fonts: string[];
}

interface ServiceProfil {
  profil: string;
  type_service: string;
  service: string | null;
  serveur: string | null;
}

interface RestorePreview {
  manifest: Manifest;
  backup_file_size: number;
  obs_installed: boolean;
  installed_version: string | null;
  config_exists: boolean;
  services: ServiceProfil[];
  missing_fonts: string[];
  warnings: string[];
}

interface RestoreSummary {
  scene_collections: number;
  profiles: number;
  assets_restored: number;
  assets_dir: string | null;
  plugins_status: string;
  plugins: string[];
  previous_config_backup: string | null;
  sources_remappees: number;
  scripts: string[];
}

type Famille = "entree_audio" | "sortie_audio" | "video";

interface Peripherique {
  famille: Famille;
  id: string;
  nom: string;
}

interface SourceConcernee {
  collection: string;
  source: string;
}

interface Association {
  famille: Famille;
  ancien_id: string;
  ancien_nom: string;
  sources: SourceConcernee[];
  occurrences: number;
  candidats: Peripherique[];
}

interface RemapReport {
  a_confirmer: Association[];
  references_valides: number;
  peripheriques: Peripherique[];
}

interface RemapChoice {
  famille: Famille;
  ancien_id: string;
  nouveau_id: string;
}

interface CopieSecurite {
  chemin: string;
  nom: string;
  date: string | null;
  taille: number;
}

interface InfosMaj {
  version: string;
  notes: string | null;
  mode: "installe" | "portable";
}

interface ReglageMaj {
  verifier_au_demarrage: boolean;
}

interface EtatLangue {
  active: Lang;
  choix: LangChoice;
  systeme: string;
}

interface InfosApp {
  version: string;
  mode: "installe" | "portable";
}

interface Progress {
  step: string;
  message: string;
  current: number;
  total: number;
}

type RevealTarget = { path: string; kind: "file" | "dir" } | null;

type ErrorState =
  | { kind: "backend"; raw: string }
  | { kind: "drop-invalid" }
  | { kind: "remap-failed"; raw: string }
  | { kind: "remap-empty" };

type CopiesFeedback =
  | { kind: "reverted"; copie: CopieSecurite; prev: string | null }
  | { kind: "trashed"; copie: CopieSecurite };

type DoneState =
  | { kind: "backup"; result: BackupSummary }
  | { kind: "restore"; result: RestoreSummary; unchangedNames: string[] };

type ActiveFlow = "backup" | "restore" | "update" | null;

/* ---------- État applicatif ---------- */

const $ = <T extends HTMLElement = HTMLElement>(id: string): T =>
  document.getElementById(id) as T;

const SCREENS = [
  "home",
  "backup-preview",
  "restore-preview",
  "remap",
  "progress",
  "done",
  "backups",
  "settings",
] as const;
type Screen = (typeof SCREENS)[number];

const WIZARD_SCREENS = new Set<Screen>([
  "backup-preview",
  "restore-preview",
  "remap",
  "progress",
  "done",
]);

const MSG_OBS_OUVERT = "OBS est en cours d'exécution. Fermez OBS puis réessayez.";
const MSG_ANNULATION = "Opération annulée.";

let etatLangue: EtatLangue = {
  active: resolveLocaleTag(navigator.language || "en-US"),
  choix: null,
  systeme: navigator.language || "en-US",
};
let currentLang: Lang = etatLangue.active;

let ecranCourant: Screen = "home";
let activeFlow: ActiveFlow = null;

let obsRunning = false;
let obsChecked = false;
let obsDetectFailed = false;
let lastObsInfo: ObsInfo | null = null;
let restoreObsInstalled = true;

let infosApp: InfosApp | null = null;
let reglageMaj: ReglageMaj = { verifier_au_demarrage: true };
let pendingUpdate: InfosMaj | null = null;
let updateBannerVisible = false;
let updateFallbackManual = false;
let settingsUpdateState: "idle" | "checking" | "up-to-date" = "idle";

let activeError: ErrorState | null = null;

let lastBackupPreview: BackupPreview | null = null;
let selectedBackupPath: string | null = null;
let lastRestorePreview: { path: string; preview: RestorePreview } | null = null;
let currentRemapReport: RemapReport | null = null;
let remapChoices: RemapChoice[] = [];
let lastDoneState: DoneState | null = null;
let revealTarget: RevealTarget = null;

let lastCopies: CopieSecurite[] = [];
let lastCopiesFeedback: CopiesFeedback | null = null;

let annulationDemandee = false;
let progressCancelHidden = false;
let lastProgress: Progress | null = null;

const tr = (): Translations => TRANSLATIONS[currentLang];

/* ---------- Helpers ---------- */

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function basename(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts[parts.length - 1] || path;
}

function listOrDash(items: string[], max = 4): string {
  if (items.length === 0) return "-";
  const shown = items.slice(0, max).join(", ");
  return items.length > max ? tr().listMore(shown, items.length - max) : shown;
}

function dateCopie(c: CopieSecurite): string {
  return c.date ? formatDate(c.date, currentLang) : c.nom;
}

function dataRow(label: string, value: string, tech = false): HTMLElement {
  const row = document.createElement("div");
  row.className = "data-row";
  const l = document.createElement("span");
  l.className = "label";
  l.textContent = label;
  const v = document.createElement("span");
  v.className = tech ? "value tech" : "value";
  v.textContent = value;
  row.append(l, v);
  return row;
}

function detailsRow(
  label: string,
  items: { nom: string; detail?: string }[],
  summaryOverride?: string,
): HTMLElement {
  if (items.length === 0) {
    return dataRow(label, summaryOverride ?? "-");
  }
  const details = document.createElement("details");
  details.className = "data-details";

  const summary = document.createElement("summary");
  summary.className = "data-row";
  const l = document.createElement("span");
  l.className = "label";
  l.textContent = label;
  const v = document.createElement("span");
  v.className = "value";
  v.textContent = summaryOverride ?? listOrDash(items.map((i) => i.nom));
  summary.append(l, v);

  const list = document.createElement("ul");
  list.className = "details-list";
  for (const item of items) {
    const li = document.createElement("li");
    const nom = document.createElement("span");
    nom.className = "details-name";
    nom.textContent = item.nom;
    li.append(nom);
    if (item.detail) {
      const meta = document.createElement("span");
      meta.className = "details-meta";
      meta.textContent = item.detail;
      li.append(meta);
    }
    list.append(li);
  }

  details.append(summary, list);
  return details;
}

const noms = (items: string[]) => items.map((nom) => ({ nom }));

function noticeRow(text: string, kind: "warning" | "note"): HTMLElement {
  const row = document.createElement("div");
  row.className = "notice-row";
  const mark = document.createElement("span");
  mark.className = kind === "warning" ? "mark mark-warn" : "mark mark-accent";
  mark.setAttribute("aria-hidden", "true");
  mark.textContent = kind === "warning" ? "!" : "✓";
  const body = document.createElement("span");
  body.textContent = text;
  row.append(mark, body);
  return row;
}

function syncNoticePanelVisibility(id: string) {
  const el = $(id);
  el.classList.toggle("hidden", el.children.length === 0);
}

/* ---------- Navigation & Shell ---------- */

const operationEnCours = () => ecranCourant === "progress";

function updateNavState() {
  const inProgress = operationEnCours();
  $<HTMLButtonElement>("btn-brand-home").disabled = inProgress;

  const navMap: Record<string, Screen> = {
    "nav-home": "home",
    "nav-backups": "backups",
    "nav-settings": "settings",
  };
  for (const [id, target] of Object.entries(navMap)) {
    const btn = $<HTMLButtonElement>(id);
    btn.disabled = inProgress;
    if (ecranCourant === target) {
      btn.setAttribute("aria-current", "page");
    } else {
      btn.removeAttribute("aria-current");
    }
  }
}

function updateWizardFooter() {
  const footer = $("wizard-footer");
  const isWizard = WIZARD_SCREENS.has(ecranCourant);
  const hideForProgress = ecranCourant === "progress" && progressCancelHidden;
  footer.classList.toggle("hidden", !isWizard || hideForProgress);

  document
    .querySelectorAll<HTMLElement>("#wizard-footer [data-footer-for]")
    .forEach((group) => {
      group.classList.toggle("hidden", group.dataset.footerFor !== ecranCourant);
    });
}

function renderStepper() {
  const stepper = $("wizard-stepper");
  const shouldShow =
    WIZARD_SCREENS.has(ecranCourant) &&
    activeFlow !== null &&
    activeFlow !== "update";

  stepper.classList.toggle("hidden", !shouldShow);
  if (!shouldShow) return;

  const t = tr();
  const steps =
    activeFlow === "backup"
      ? [t.stepPreview, t.stepBackup, t.stepDone]
      : [t.stepPreview, t.stepDevices, t.stepRestore, t.stepDone];

  let activeIndex = 0;
  if (activeFlow === "backup") {
    if (ecranCourant === "backup-preview") activeIndex = 0;
    else if (ecranCourant === "progress") activeIndex = 1;
    else if (ecranCourant === "done") activeIndex = 2;
  } else {
    if (ecranCourant === "restore-preview") activeIndex = 0;
    else if (ecranCourant === "remap") activeIndex = 1;
    else if (ecranCourant === "progress") activeIndex = 2;
    else if (ecranCourant === "done") activeIndex = 3;
  }

  stepper.replaceChildren(
    ...steps.map((label, index) => {
      const li = document.createElement("li");
      li.className = "stepper-item";
      const isDone = index < activeIndex;
      const isActive = index === activeIndex;
      if (isDone) li.classList.add("is-done");
      if (isActive) {
        li.classList.add("is-active");
        li.setAttribute("aria-current", "step");
      }

      const num = document.createElement("span");
      num.className = "stepper-num";
      num.setAttribute("aria-hidden", "true");
      num.textContent = isDone ? "✓" : String(index + 1).padStart(2, "0");

      const text = document.createElement("span");
      text.className = "stepper-label";
      text.textContent = label;

      li.append(num, text);
      return li;
    }),
  );
}

function show(screen: Screen) {
  ecranCourant = screen;
  if (screen === "home" || screen === "backups" || screen === "settings") {
    activeFlow = null;
  }
  for (const s of SCREENS) {
    $(`screen-${s}`).classList.toggle("hidden", s !== screen);
  }
  $("workspace-inner").classList.toggle("is-home", screen === "home");
  updateNavState();
  renderStepper();
  updateWizardFooter();
  appliquerVerrouObs();
  $<HTMLButtonElement>("btn-maj-installer").disabled = screen === "progress";
  $("workspace").scrollTop = 0;
  focusScreen(screen);
}

function focusScreen(screen: Screen) {
  const section = $(`screen-${screen}`);
  if (screen === "home") {
    const backup = $<HTMLButtonElement>("btn-home-backup");
    if (!backup.disabled) {
      backup.focus({ preventScroll: true });
      return;
    }
  }
  const heading = section.querySelector<HTMLElement>("h1, h2");
  const target = heading ?? section;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

/* ---------- Bandeau d'erreur ---------- */

function formatError(err: ErrorState): string {
  const t = tr();
  switch (err.kind) {
    case "backend":
      return translateBackendError(err.raw, currentLang);
    case "drop-invalid":
      return t.dropInvalidFile;
    case "remap-failed":
      return t.remapAnalysisFailed(translateBackendError(err.raw, currentLang));
    case "remap-empty":
      return t.remapNoResult;
  }
}

function renderErrorBanner() {
  if (!activeError) {
    $("error-banner").classList.add("hidden");
    return;
  }
  $("error-text").textContent = formatError(activeError);
  $("error-banner").classList.remove("hidden");
}

function showErrorState(err: ErrorState) {
  activeError = err;
  renderErrorBanner();
}

function showBackendError(raw: string) {
  showErrorState({ kind: "backend", raw });
}

function hideError() {
  activeError = null;
  $("error-banner").classList.add("hidden");
}

/* ---------- Statut OBS & verrouillage ---------- */

function majMotifVerrou(idConteneur: string, visible: boolean) {
  const conteneur = $(idConteneur);
  const existant = conteneur.querySelector<HTMLElement>("[data-obs-lock]");
  if (visible) {
    if (existant) {
      const span = existant.querySelector("span:last-child");
      if (span) span.textContent = tr().homeObsLock;
    } else {
      const motif = noticeRow(tr().homeObsLock, "warning");
      motif.dataset.obsLock = "";
      conteneur.prepend(motif);
    }
  } else if (existant) {
    existant.remove();
  }
  syncNoticePanelVisibility(idConteneur);
}

function appliquerVerrouObs() {
  $<HTMLButtonElement>("btn-home-backup").disabled = obsRunning;
  $<HTMLButtonElement>("btn-home-restore").disabled = obsRunning;
  $<HTMLButtonElement>("btn-start-backup").disabled = obsRunning;
  $<HTMLButtonElement>("btn-start-restore").disabled =
    obsRunning || !restoreObsInstalled;
  $<HTMLButtonElement>("btn-continue-restore").disabled = obsRunning;
  document
    .querySelectorAll<HTMLButtonElement>(".btn-revenir")
    .forEach((b) => (b.disabled = obsRunning));

  $("home-obs-lock").classList.toggle("hidden", !obsRunning || ecranCourant !== "home");
  majMotifVerrou("backup-warnings", obsRunning && ecranCourant === "backup-preview");
  majMotifVerrou("restore-warnings", obsRunning && ecranCourant === "restore-preview");
  majMotifVerrou("remap-warnings", obsRunning && ecranCourant === "remap");
  majMotifVerrou("backups-warnings", obsRunning && ecranCourant === "backups");
}

function renderObsStatus() {
  const status = $("obs-status");
  const textEl = $("obs-status-text");
  const t = tr();

  if (!obsChecked) {
    status.className = "obs-status";
    status.removeAttribute("title");
    textEl.textContent = t.obsChecking;
  } else if (obsDetectFailed) {
    status.className = "obs-status warn";
    status.removeAttribute("title");
    textEl.textContent = t.obsDetectError;
  } else if (lastObsInfo?.running) {
    status.className = "obs-status warn";
    status.title = t.obsRunningDetail;
    textEl.textContent = t.obsRunningShort;
  } else if (lastObsInfo?.config_dir) {
    status.className = "obs-status ok";
    status.removeAttribute("title");
    textEl.textContent = t.obsDetected(lastObsInfo.version);
  } else {
    status.className = "obs-status warn";
    status.removeAttribute("title");
    textEl.textContent = t.obsNotFound;
  }

  renderHomeMeta();
  renderArchivePanel();
  renderSettingsAbout();
}

async function refreshObsStatus(): Promise<ObsInfo | null> {
  try {
    const info = await invoke<ObsInfo>("detect_obs");
    obsChecked = true;
    obsDetectFailed = false;
    lastObsInfo = info;
    obsRunning = info.running;
    renderObsStatus();
    appliquerVerrouObs();
    return info;
  } catch {
    obsChecked = true;
    obsDetectFailed = true;
    lastObsInfo = null;
    obsRunning = false;
    renderObsStatus();
    appliquerVerrouObs();
    return null;
  }
}

async function obsBloqueLOperation(): Promise<boolean> {
  const info = await refreshObsStatus();
  if (info?.running) {
    showBackendError(MSG_OBS_OUVERT);
    return true;
  }
  return false;
}

/* ---------- Accueil : panneau archive & métadonnées ---------- */

function renderHomeMeta() {
  const t = tr();
  $("home-config-label").textContent = t.homeConfigLabel;
  const pathEl = $("home-config-path");
  if (lastObsInfo?.config_dir) {
    pathEl.textContent = lastObsInfo.config_dir;
    pathEl.classList.remove("is-missing");
  } else {
    pathEl.textContent = obsChecked ? t.homeConfigMissing : t.obsChecking;
    pathEl.classList.add("is-missing");
  }

  $("home-update-status").textContent = reglageMaj.verifier_au_demarrage
    ? t.homeUpdateOn
    : t.homeUpdateOff;
  $("btn-home-settings").textContent = t.homeUpdateLink;
}

function renderArchivePanel() {
  const t = tr();
  const filename = `OBS-${todayIsoDate()}.obsbackup`;
  $("archive-filename").textContent = filename;
  $("archive-tree-root").textContent = filename;
  $("archive-version").textContent = lastObsInfo?.version
    ? `OBS ${lastObsInfo.version}`
    : t.archiveHeaderFallback;
  $("archive-tree-scenes").textContent = t.archiveTreeScenes;
  $("archive-tree-profiles").textContent = t.archiveTreeProfiles;
  $("archive-tree-plugins").textContent = t.archiveTreePlugins;
  $("archive-tree-media").textContent = t.archiveTreeMedia;
  $("archive-footer-included").textContent = t.archiveFooterIncluded;
  $("archive-footer-excluded").textContent = t.archiveFooterExcluded;
}

/* ---------- Progression ---------- */

function setProgress(percent: number) {
  const clamped = Math.max(0, Math.min(100, percent));
  $("progress-bar").style.transform = `scaleX(${clamped / 100})`;
  $("progress-track").setAttribute("aria-valuenow", String(Math.round(clamped)));
  $("progress-percent").textContent = formatPercent(clamped, currentLang);
}

function setProgressCancelVisible(visible: boolean) {
  progressCancelHidden = !visible;
  $("btn-cancel-operation").classList.toggle("hidden", !visible);
  updateWizardFooter();
}

function renderProgressText() {
  const t = tr();
  if (activeFlow === "backup") {
    $("progress-title").textContent = t.progressBackupTitle;
  } else if (activeFlow === "restore") {
    $("progress-title").textContent = t.progressRestoreTitle;
  } else if (activeFlow === "update") {
    $("progress-title").textContent = t.progressUpdateTitle;
  }

  if (annulationDemandee) {
    $("progress-message").textContent = t.progressCancelling;
    return;
  }
  if (!lastProgress) {
    $("progress-step").textContent = t.progressPreparing;
    $("progress-message").textContent = t.progressPreparing;
    return;
  }
  const stepLabel = t.stepLabels[lastProgress.step] ?? lastProgress.step;
  $("progress-step").textContent = stepLabel;
  $("progress-message").textContent = translateProgressMessage(
    lastProgress.step,
    lastProgress.message,
    currentLang,
  );
}

function resetProgress(flow: "backup" | "restore" | "update") {
  activeFlow = flow;
  annulationDemandee = false;
  lastProgress = null;
  setProgress(0);
  const btn = $<HTMLButtonElement>("btn-cancel-operation");
  btn.disabled = false;
  setProgressCancelVisible(flow !== "update");
  renderProgressText();
}

void listen<Progress>("streampod://progress", (event) => {
  const p = event.payload;
  lastProgress = p;
  const percent = p.total > 0 ? Math.min(100, (p.current / p.total) * 100) : 0;
  setProgress(percent);
  if (p.step === "swap") {
    setProgressCancelVisible(false);
  }
  renderProgressText();
});

function demanderAnnulation() {
  annulationDemandee = true;
  $<HTMLButtonElement>("btn-cancel-operation").disabled = true;
  renderProgressText();
  void invoke("cancel_operation");
}

/* ---------- Parcours : sauvegarde ---------- */

function metricCell(label: string, count: number, sub?: string): HTMLElement {
  const cell = document.createElement("div");
  cell.className = "metric-cell";
  const l = document.createElement("span");
  l.className = "metric-label";
  l.textContent = label;
  const v = document.createElement("span");
  v.className = "metric-value";
  v.textContent = String(count);
  if (sub) {
    const s = document.createElement("span");
    s.className = "metric-sub";
    s.textContent = sub;
    v.append(s);
  }
  cell.append(l, v);
  return cell;
}

function renderBackupPreview(preview: BackupPreview) {
  const t = tr();
  const totalSize = formatBytes(preview.asset_total_size, currentLang);

  $("backup-metrics").replaceChildren(
    metricCell(t.metricScenes, preview.scene_collections.length),
    metricCell(t.metricProfiles, preview.profiles.length),
    metricCell(t.metricPlugins, preview.plugins.length),
    metricCell(t.metricMedia, preview.asset_count, totalSize),
  );

  const rows: HTMLElement[] = [
    dataRow(t.labelConfigDir, preview.config_dir, true),
    dataRow(t.labelObsVersion, preview.obs_version ?? t.labelUnknown, true),
    detailsRow(
      t.labelSceneCollections(preview.scene_collections.length),
      noms(preview.scene_collections),
    ),
    detailsRow(t.labelProfiles(preview.profiles.length), noms(preview.profiles)),
    detailsRow(
      t.labelThirdPartyPlugins(preview.plugins.length),
      preview.plugins.map((p) => ({
        nom: p.name,
        detail: formatBytes(p.size, currentLang),
      })),
    ),
    detailsRow(
      t.backupAssetsRowLabel(preview.asset_count),
      preview.assets.map((a) => ({
        nom: a.chemin,
        detail: formatBytes(a.taille, currentLang),
      })),
      t.backupAssetsRowSummary(preview.asset_count, preview.asset_dirs, totalSize),
    ),
  ];

  if (preview.fonts.length > 0) {
    rows.push(detailsRow(t.labelFonts(preview.fonts.length), noms(preview.fonts)));
  }

  $("backup-summary").replaceChildren(...rows);

  const warnings = $("backup-warnings");
  warnings.replaceChildren();
  if (preview.browser_sources > 0) {
    warnings.append(noticeRow(t.backupBrowserWarning(preview.browser_sources), "warning"));
  }
  if (preview.excluded_assets.length > 0) {
    warnings.append(
      noticeRow(
        t.backupExcludedWarning(
          preview.excluded_assets.length,
          listOrDash(preview.excluded_assets, 3),
        ),
        "warning",
      ),
    );
  }
  if (preview.missing_assets.length > 0) {
    warnings.append(
      noticeRow(
        t.backupMissingWarning(
          preview.missing_assets.length,
          listOrDash(preview.missing_assets, 3),
        ),
        "warning",
      ),
    );
  }
  syncNoticePanelVisibility("backup-warnings");
}

async function startBackupFlow() {
  hideError();
  if (await obsBloqueLOperation()) return;
  try {
    const preview = await invoke<BackupPreview>("backup_preview");
    lastBackupPreview = preview;
    activeFlow = "backup";
    renderBackupPreview(preview);
    show("backup-preview");
  } catch (e) {
    showBackendError(String(e));
  }
}

async function runBackup() {
  hideError();
  if (await obsBloqueLOperation()) return;
  const t = tr();
  const outputPath = await save({
    title: t.dialogSaveTitle,
    defaultPath: `OBS-${todayIsoDate()}.obsbackup`,
    filters: [{ name: t.dialogFilterName, extensions: ["obsbackup"] }],
  });
  if (!outputPath) return;

  resetProgress("backup");
  show("progress");

  try {
    const result = await invoke<BackupSummary>("backup_create", { outputPath });
    lastDoneState = { kind: "backup", result };
    setRevealTarget({ path: result.output_path, kind: "file" });
    renderDoneScreen(lastDoneState);
    show("done");
  } catch (e) {
    const raw = String(e);
    show("home");
    if (raw !== MSG_ANNULATION) {
      showBackendError(raw);
    }
  }
}

/* ---------- Écran « Terminé » ---------- */

function setRevealTarget(target: RevealTarget) {
  revealTarget = target;
  const btn = $("btn-reveal");
  btn.classList.toggle("hidden", target === null);
  if (target) {
    btn.textContent =
      target.kind === "dir" ? tr().btnRevealDir : tr().btnRevealFile;
  }
}

function renderDoneScreen(state: DoneState) {
  const t = tr();
  const details = $("done-details");
  const notes = $("done-notes");

  if (state.kind === "backup") {
    const r = state.result;
    $("done-title").textContent = t.doneBackupTitle;
    details.replaceChildren(
      dataRow(t.labelFileCreated, r.output_path, true),
      dataRow(t.labelSize, formatBytes(r.file_size, currentLang), true),
      dataRow(
        t.labelContents,
        t.doneBackupContents(r.scene_collections, r.profiles, r.plugins, r.assets),
      ),
    );
    notes.replaceChildren(
      noticeRow(t.doneBackupNoteNoSecrets, "note"),
      noticeRow(t.doneBackupNoteKeepSafe, "note"),
    );
  } else {
    const r = state.result;
    $("done-title").textContent = t.doneRestoreTitle;
    details.replaceChildren(
      dataRow(
        t.labelRestored,
        t.doneRestoreContents(r.scene_collections, r.profiles, r.assets_restored),
      ),
    );
    if (r.assets_dir) {
      details.append(dataRow(t.labelAssetsDir, r.assets_dir, true));
    }
    if (r.previous_config_backup) {
      details.append(dataRow(t.labelPreviousConfig, r.previous_config_backup, true));
    }

    notes.replaceChildren();
    if (r.plugins.length > 0) {
      notes.append(noticeRow(t.doneRestorePluginsNote(r.plugins.join(", ")), "warning"));
    }
    if (r.scripts.length > 0) {
      notes.append(noticeRow(t.doneRestoreScriptsNote(r.scripts.join(" · ")), "warning"));
    }
    if (r.sources_remappees > 0) {
      notes.append(noticeRow(t.doneRestoreRemappedNote(r.sources_remappees), "note"));
    }
    if (state.unchangedNames.length > 0) {
      const translated = state.unchangedNames.map((n) =>
        translateDeviceFallback(n, currentLang),
      );
      notes.append(noticeRow(t.doneRestoreUnchangedNote(translated.join(", ")), "warning"));
    }
    notes.append(noticeRow(t.doneRestoreStreamKeyNote, "warning"));
  }

  $("done-notes-panel").classList.toggle("hidden", notes.children.length === 0);
  setRevealTarget(revealTarget);
}

/* ---------- Parcours : restauration ---------- */

function renderRestorePreview(path: string, preview: RestorePreview) {
  const t = tr();
  const m = preview.manifest;

  $("restore-archive-name").textContent = basename(path);
  $("restore-archive-size").textContent = formatBytes(
    preview.backup_file_size,
    currentLang,
  );

  const summary = $("restore-summary");
  summary.replaceChildren(
    dataRow(t.labelBackupPath, path, true),
    dataRow(t.labelCreatedAt, formatDate(m.created_at, currentLang), true),
    dataRow(t.labelSourceObsVersion, m.obs_version ?? t.labelUnknown, true),
    detailsRow(
      t.labelSceneCollections(m.scene_collections.length),
      noms(m.scene_collections),
    ),
    detailsRow(t.labelProfiles(m.profiles.length), noms(m.profiles)),
    detailsRow(
      t.labelPlugins(m.plugins.length),
      m.plugins.map((p) => ({
        nom: p.name,
        detail: formatBytes(p.size, currentLang),
      })),
    ),
    detailsRow(
      t.labelMedia(m.assets.length),
      m.assets.map((a) => ({
        nom: translateAssetFallback(a.file_name, currentLang),
        detail: formatBytes(a.size, currentLang),
      })),
    ),
  );

  for (const s of preview.services) {
    summary.append(
      dataRow(
        t.labelProfileService(s.profil),
        [s.service, s.serveur].filter(Boolean).join(" · ") || s.type_service || "-",
      ),
    );
  }

  const warnings = $("restore-warnings");
  warnings.replaceChildren(
    ...preview.warnings.map((w) =>
      noticeRow(translateRestoreWarning(w, currentLang), "warning"),
    ),
  );
  syncNoticePanelVisibility("restore-warnings");
}

async function startRestoreFlow() {
  hideError();
  if (await obsBloqueLOperation()) return;
  const t = tr();
  const path = await open({
    title: t.dialogOpenTitle,
    multiple: false,
    filters: [{ name: t.dialogFilterName, extensions: ["obsbackup"] }],
  });
  if (!path || typeof path !== "string") return;
  await ouvrirSauvegarde(path);
}

async function ouvrirSauvegarde(path: string) {
  hideError();
  if (await obsBloqueLOperation()) return;
  selectedBackupPath = path;

  try {
    const preview = await invoke<RestorePreview>("restore_preview", {
      backupPath: path,
    });
    lastRestorePreview = { path, preview };
    restoreObsInstalled = preview.obs_installed;
    activeFlow = "restore";
    renderRestorePreview(path, preview);
    show("restore-preview");
  } catch (e) {
    showBackendError(String(e));
  }
}

/* ---------- Remappage des périphériques ---------- */

function familyLabel(famille: Famille): string {
  const t = tr();
  switch (famille) {
    case "entree_audio":
      return t.familyAudioInput;
    case "sortie_audio":
      return t.familyAudioOutput;
    case "video":
      return t.familyVideo;
  }
}

function remapRow(
  assoc: Association,
  index: number,
  preservedValue?: string,
): HTMLElement {
  const t = tr();
  const row = document.createElement("div");
  row.className = "remap-row";

  const head = document.createElement("div");
  head.className = "remap-row-head";
  const title = document.createElement("h3");
  title.className = "remap-row-title";
  title.textContent = translateDeviceFallback(assoc.ancien_nom, currentLang);
  const badge = document.createElement("span");
  badge.className = "tag";
  badge.textContent = familyLabel(assoc.famille);
  head.append(title, badge);

  const usage = document.createElement("p");
  usage.className = "remap-usage";
  const exemples = [
    ...new Set(
      assoc.sources.map((s) => translateDeviceFallback(s.source, currentLang)),
    ),
  ];
  usage.textContent = t.remapUsedBy(assoc.occurrences, listOrDash(exemples, 3));

  const control = document.createElement("div");
  control.className = "remap-control";
  const label = document.createElement("label");
  label.textContent = t.remapUseOnPc;
  label.htmlFor = `remap-select-${index}`;

  const select = document.createElement("select");
  select.className = "remap-select";
  select.id = `remap-select-${index}`;
  select.dataset.index = String(index);

  const keep = document.createElement("option");
  keep.value = "";
  keep.textContent =
    assoc.candidats.length === 0 ? t.remapNoCompatible : t.remapLeaveUnchanged;
  select.append(keep);

  for (const c of assoc.candidats) {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = translateDeviceFallback(c.nom, currentLang);
    select.append(opt);
  }
  if (assoc.candidats.length === 0) {
    select.disabled = true;
  } else if (preservedValue) {
    select.value = preservedValue;
  }

  control.append(label, select);
  row.append(head, usage, control);
  return row;
}

function renderRemapScreen(report: RemapReport, preserveSelection = false) {
  const existingValues = new Map<number, string>();
  if (preserveSelection) {
    document
      .querySelectorAll<HTMLSelectElement>("#remap-list select")
      .forEach((sel) => {
        existingValues.set(Number(sel.dataset.index), sel.value);
      });
  }
  $("remap-title").textContent = tr().remapTitle(report.a_confirmer.length);
  $("remap-list").replaceChildren(
    ...report.a_confirmer.map((assoc, i) =>
      remapRow(assoc, i, existingValues.get(i)),
    ),
  );
}

async function prepareRestore() {
  if (!selectedBackupPath) return;
  hideError();
  if (await obsBloqueLOperation()) return;
  currentRemapReport = null;
  remapChoices = [];

  let report: RemapReport | null = null;
  try {
    report = await invoke<RemapReport>("remap_preview", {
      backupPath: selectedBackupPath,
    });
  } catch (e) {
    showErrorState({ kind: "remap-failed", raw: String(e) });
    return;
  }

  if (!report) {
    showErrorState({ kind: "remap-empty" });
    return;
  }
  if (report.a_confirmer.length === 0) {
    await runRestore();
    return;
  }
  currentRemapReport = report;
  renderRemapScreen(report);
  show("remap");
}

function collectRemapChoices(): RemapChoice[] {
  const report = currentRemapReport;
  if (!report) return [];
  const choices: RemapChoice[] = [];
  document
    .querySelectorAll<HTMLSelectElement>("#remap-list select")
    .forEach((sel) => {
      const assoc = report.a_confirmer[Number(sel.dataset.index)];
      if (assoc && sel.value) {
        choices.push({
          famille: assoc.famille,
          ancien_id: assoc.ancien_id,
          nouveau_id: sel.value,
        });
      }
    });
  return choices;
}

async function runRestore() {
  if (!selectedBackupPath) return;
  if (await obsBloqueLOperation()) return;

  resetProgress("restore");
  show("progress");

  try {
    const result = await invoke<RestoreSummary>("restore_run", {
      backupPath: selectedBackupPath,
      choix: remapChoices,
    });
    const unchangedNames = (currentRemapReport?.a_confirmer ?? [])
      .filter(
        (a) =>
          !remapChoices.some(
            (c) => c.famille === a.famille && c.ancien_id === a.ancien_id,
          ),
      )
      .map((a) => a.ancien_nom);

    lastDoneState = { kind: "restore", result, unchangedNames };
    setRevealTarget(
      result.assets_dir ? { path: result.assets_dir, kind: "dir" } : null,
    );
    renderDoneScreen(lastDoneState);
    void refreshCopiesBadge();
    show("done");
  } catch (e) {
    const raw = String(e);
    show("home");
    if (raw !== MSG_ANNULATION) {
      showBackendError(raw);
    }
  }
}

/* ---------- Copies de sécurité ---------- */

function updateCopiesBadge(count: number) {
  const badge = $("nav-backups-count");
  badge.textContent = String(count);
  badge.classList.toggle("hidden", count === 0);
}

async function refreshCopiesBadge() {
  try {
    const copies = await invoke<CopieSecurite[]>("lister_copies_securite");
    lastCopies = copies;
    updateCopiesBadge(copies.length);
  } catch {
    // Non bloquant au démarrage.
  }
}

function copyRow(c: CopieSecurite): HTMLElement {
  const t = tr();
  const row = document.createElement("div");
  row.className = "copy-row";

  const info = document.createElement("div");
  info.className = "copy-info";
  const head = document.createElement("div");
  head.className = "copy-head";
  const date = document.createElement("span");
  date.className = "copy-date";
  date.textContent = dateCopie(c);
  const size = document.createElement("span");
  size.className = "tag";
  size.textContent = formatBytes(c.taille, currentLang);
  head.append(date, size);

  const chemin = document.createElement("p");
  chemin.className = "copy-path";
  chemin.textContent = c.chemin;
  info.append(head, chemin);

  const actions = document.createElement("div");
  actions.className = "copy-actions";
  const revenir = document.createElement("button");
  revenir.type = "button";
  revenir.className = "btn secondary btn-sm btn-revenir";
  revenir.textContent = t.btnRevertCopy;
  revenir.disabled = obsRunning;
  revenir.addEventListener("click", () => void revenirACopie(c));

  const jeter = document.createElement("button");
  jeter.type = "button";
  jeter.className = "link-btn btn-trash";
  jeter.textContent = t.btnTrashCopy;
  jeter.addEventListener("click", () => void jeterCopie(c));

  actions.append(revenir, jeter);
  row.append(info, actions);
  return row;
}

function renderCopiesScreen() {
  const t = tr();
  const listEl = $("backups-list");
  if (lastCopies.length === 0) {
    const panel = document.createElement("div");
    panel.className = "panel empty-state";
    const h3 = document.createElement("h3");
    h3.className = "empty-title";
    h3.textContent = t.backupsEmptyTitle;
    const p = document.createElement("p");
    p.className = "empty-desc";
    p.textContent = t.backupsEmptyDesc;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn secondary";
    btn.textContent = t.btnBackHome;
    btn.addEventListener("click", () => {
      hideError();
      show("home");
    });
    panel.append(h3, p, btn);
    listEl.replaceChildren(panel);
  } else {
    const panel = document.createElement("div");
    panel.className = "panel";
    const rows = document.createElement("div");
    rows.className = "panel-rows";
    rows.append(...lastCopies.map(copyRow));
    panel.append(rows);
    listEl.replaceChildren(panel);
  }

  const warnings = $("backups-warnings");
  warnings.replaceChildren();
  if (lastCopiesFeedback) {
    const date = dateCopie(lastCopiesFeedback.copie);
    const text =
      lastCopiesFeedback.kind === "reverted"
        ? t.revertedNote(date, lastCopiesFeedback.prev)
        : t.trashedNote(date);
    warnings.append(noticeRow(text, "note"));
  }
  syncNoticePanelVisibility("backups-warnings");
  appliquerVerrouObs();
}

async function afficherCopies(feedback: CopiesFeedback | null = null) {
  hideError();
  try {
    const copies = await invoke<CopieSecurite[]>("lister_copies_securite");
    lastCopies = copies;
    lastCopiesFeedback = feedback;
    updateCopiesBadge(copies.length);
    renderCopiesScreen();
    show("backups");
  } catch (e) {
    showBackendError(String(e));
  }
}

async function revenirACopie(c: CopieSecurite) {
  hideError();
  if (await obsBloqueLOperation()) return;
  const t = tr();
  const date = dateCopie(c);
  const confirme = await ask(t.confirmRevertBody(date), {
    title: t.confirmRevertTitle,
    kind: "warning",
    okLabel: t.confirmRevertOk,
    cancelLabel: t.btnCancel,
  });
  if (!confirme) return;
  try {
    const ancienne = await invoke<string | null>("revenir_a_copie", {
      chemin: c.chemin,
    });
    await afficherCopies({ kind: "reverted", copie: c, prev: ancienne });
  } catch (e) {
    showBackendError(String(e));
  }
}

async function jeterCopie(c: CopieSecurite) {
  hideError();
  const t = tr();
  const date = dateCopie(c);
  const confirme = await ask(
    t.confirmTrashBody(date, formatBytes(c.taille, currentLang)),
    {
      title: t.confirmTrashTitle,
      kind: "warning",
      okLabel: t.confirmTrashOk,
      cancelLabel: t.btnCancel,
    },
  );
  if (!confirme) return;
  try {
    await invoke("jeter_copie", { chemin: c.chemin });
    await afficherCopies({ kind: "trashed", copie: c });
  } catch (e) {
    showBackendError(String(e));
  }
}

/* ---------- Glisser-déposer ---------- */

function deposerFichier(chemin: string | undefined) {
  if (!chemin || operationEnCours()) return;
  if (!chemin.toLowerCase().endsWith(".obsbackup")) {
    showErrorState({ kind: "drop-invalid" });
    return;
  }
  void ouvrirSauvegarde(chemin);
}

function ecouterGlisserDeposer() {
  const voile = $("drop-overlay");
  void getCurrentWebview().onDragDropEvent((event) => {
    const p = event.payload;
    if (p.type === "enter" || p.type === "over") {
      voile.classList.toggle("hidden", operationEnCours());
    } else {
      voile.classList.add("hidden");
      if (p.type === "drop") deposerFichier(p.paths[0]);
    }
  });
}

/* ---------- Mises à jour ---------- */

function renderUpdateBanner() {
  if (!pendingUpdate || !updateBannerVisible) {
    $("banniere-maj").classList.add("hidden");
    return;
  }
  const t = tr();
  $("maj-titre").textContent = t.updateTitle(pendingUpdate.version);
  $("maj-notes").textContent = (pendingUpdate.notes ?? "")
    .replace(/\*\*/g, "")
    .trim();
  $("btn-maj-installer").classList.toggle("hidden", updateFallbackManual);
  $("btn-maj-release").classList.toggle("hidden", !updateFallbackManual);
  $("banniere-maj").classList.remove("hidden");
}

function renderSettingsUpdates() {
  const t = tr();
  $<HTMLInputElement>("setting-auto-update").checked =
    reglageMaj.verifier_au_demarrage;

  const statusEl = $("settings-update-status");
  statusEl.classList.toggle("is-ok", settingsUpdateState === "up-to-date");
  if (settingsUpdateState === "checking") {
    statusEl.textContent = t.settingsChecking;
  } else if (settingsUpdateState === "up-to-date") {
    statusEl.textContent = t.settingsUpToDate;
  } else {
    statusEl.textContent = "";
  }
  renderHomeMeta();
}

async function rechercherMaj(manuel: boolean) {
  const btn = $<HTMLButtonElement>("btn-settings-check-update");
  btn.disabled = true;
  if (manuel) {
    settingsUpdateState = "checking";
    renderSettingsUpdates();
  }
  try {
    const infos = await invoke<InfosMaj | null>("verifier_mise_a_jour", {
      manuel,
    });
    if (infos) {
      pendingUpdate = infos;
      updateFallbackManual = false;
      updateBannerVisible = true;
      renderUpdateBanner();
      settingsUpdateState = "idle";
      renderSettingsUpdates();
    } else {
      settingsUpdateState = manuel ? "up-to-date" : "idle";
      renderSettingsUpdates();
    }
  } catch (e) {
    settingsUpdateState = "idle";
    renderSettingsUpdates();
    if (manuel) showBackendError(String(e));
  } finally {
    btn.disabled = false;
  }
}

async function setAutoUpdate(enabled: boolean) {
  const prev = reglageMaj.verifier_au_demarrage;
  const reglage: ReglageMaj = { verifier_au_demarrage: enabled };
  try {
    await invoke("ecrire_reglage_maj", { reglage });
    reglageMaj = reglage;
    renderSettingsUpdates();
  } catch (e) {
    $<HTMLInputElement>("setting-auto-update").checked = prev;
    showBackendError(String(e));
  }
}

async function installerMaj() {
  if (operationEnCours()) return;
  hideError();
  resetProgress("update");
  updateBannerVisible = false;
  renderUpdateBanner();
  show("progress");
  try {
    await invoke("appliquer_mise_a_jour");
  } catch (e) {
    show("home");
    showBackendError(String(e));
    updateFallbackManual = true;
    updateBannerVisible = true;
    renderUpdateBanner();
  }
}

async function initialiserMaj() {
  try {
    reglageMaj = await invoke<ReglageMaj>("lire_reglage_maj");
  } catch {
    // Réglage illisible : activé par défaut.
  }
  renderSettingsUpdates();
  if (reglageMaj.verifier_au_demarrage) void rechercherMaj(false);
}

/* ---------- Réglages & Langue ---------- */

function renderSettingsAbout() {
  const t = tr();
  $("settings-version-val").textContent = infosApp ? infosApp.version : "-";
  $("settings-mode-val").textContent = infosApp
    ? infosApp.mode === "installe"
      ? t.settingsModeInstalled
      : t.settingsModePortable
    : "-";
  const obsPathEl = $("settings-obs-path-val");
  if (lastObsInfo?.config_dir) {
    obsPathEl.textContent = lastObsInfo.config_dir;
    obsPathEl.classList.add("tech");
  } else {
    obsPathEl.textContent = obsChecked ? t.homeConfigMissing : t.obsChecking;
    obsPathEl.classList.remove("tech");
  }
}

function renderLanguageControls() {
  const t = tr();
  $("settings-lang-desc").textContent = t.settingsLangDesc(etatLangue.systeme);
  $("btn-lang-auto").textContent = t.settingsLangAuto;
  $("btn-lang-fr").textContent = t.settingsLangFr;
  $("btn-lang-en").textContent = t.settingsLangEn;

  const activeChoice = etatLangue.choix ?? "auto";
  document
    .querySelectorAll<HTMLButtonElement>("#lang-segmented [data-lang]")
    .forEach((btn) => {
      const checked = btn.dataset.lang === activeChoice;
      btn.setAttribute("aria-checked", String(checked));
      btn.tabIndex = checked ? 0 : -1;
    });
}

function applyTranslations() {
  const t = tr();
  document.documentElement.lang = currentLang;
  document.title = t.appTitle;

  // Barre supérieure
  $("main-nav").setAttribute("aria-label", t.navAriaLabel);
  $("nav-home").textContent = t.navHome;
  $("nav-backups-label").textContent = t.navBackups;
  $("nav-settings").textContent = t.navSettings;

  // Bandeaux
  $("btn-maj-plus-tard").textContent = t.updateLater;
  $("btn-maj-release").textContent = t.updateDownloadPage;
  $("btn-maj-installer").textContent = t.updateInstall;
  $("error-close").textContent = t.close;

  // Accueil
  $("home-heading").textContent = t.homeHeading;
  $("home-lead-before").textContent = t.homeLead;
  $("home-lead-after").textContent =
    t.homeLeadAfter.startsWith(",") || t.homeLeadAfter.startsWith(".")
      ? t.homeLeadAfter
      : ` ${t.homeLeadAfter}`;
  $("home-obs-lock-text").textContent = t.homeObsLock;
  $("btn-home-backup-label").textContent = t.homeBtnBackup;
  $("btn-home-restore-label").textContent = t.homeBtnRestore;
  $("home-drop-prefix").textContent = t.homeDropHintPrefix;
  $("home-drop-suffix").textContent = t.homeDropHintSuffix;

  // Aperçu sauvegarde
  $("backup-preview-title").textContent = t.backupPreviewTitle;
  $("backup-preview-lead").textContent = t.backupPreviewLead;
  $("backup-excluded-note").textContent = t.archiveFooterExcluded;

  // Aperçu restauration
  $("restore-preview-title").textContent = t.restorePreviewTitle;
  $("restore-preview-lead").textContent = t.restorePreviewLead;

  // Remappage
  $("remap-intro").textContent = t.remapIntro;

  // Copies de sécurité
  $("backups-title").textContent = t.backupsTitle;
  $("backups-intro").textContent = t.backupsIntro;

  // Réglages
  $("settings-title").textContent = t.settingsTitle;
  $("settings-lead").textContent = t.settingsLead;
  $("settings-lang-title").textContent = t.settingsLangLabel;
  $("settings-updates-title").textContent = t.settingsUpdatesLabel;
  $("settings-updates-toggle-label").textContent = t.settingsUpdatesToggle;
  $("settings-updates-desc").textContent = t.settingsUpdatesDesc;
  $("btn-settings-check-update").textContent = t.settingsCheckNow;
  $("settings-about-title").textContent = t.settingsAboutLabel;
  $("settings-version-label").textContent = t.settingsVersionLabel;
  $("settings-mode-label").textContent = t.settingsModeLabel;
  $("settings-obs-path-label").textContent = t.settingsObsPathLabel;

  // Pied assistant
  $("btn-backup-cancel").textContent = t.btnCancel;
  $("btn-start-backup").textContent = t.btnChooseAndBackup;
  $("btn-restore-cancel").textContent = t.btnCancel;
  $("btn-start-restore").textContent = t.btnRestoreNow;
  $("btn-remap-back").textContent = t.btnBack;
  $("btn-continue-restore").textContent = t.btnContinueRestore;
  $("btn-cancel-operation").textContent = t.btnCancel;
  $("btn-done-home").textContent = t.btnBackHome;

  // Voile glisser-déposer
  $("drop-overlay-prefix").textContent = t.dropOverlayPrefix;
  $("drop-overlay-suffix").textContent = t.dropOverlaySuffix;

  // Régions dynamiques
  renderObsStatus();
  renderUpdateBanner();
  renderErrorBanner();
  renderStepper();
  renderLanguageControls();
  renderSettingsUpdates();
  renderSettingsAbout();

  if (lastBackupPreview) renderBackupPreview(lastBackupPreview);
  if (lastRestorePreview) {
    renderRestorePreview(lastRestorePreview.path, lastRestorePreview.preview);
  }
  if (currentRemapReport) renderRemapScreen(currentRemapReport, true);
  if (ecranCourant === "progress") renderProgressText();
  if (lastDoneState) renderDoneScreen(lastDoneState);
  if (ecranCourant === "backups") renderCopiesScreen();
  appliquerVerrouObs();
}

async function selectLanguage(choice: LangChoice) {
  hideError();
  try {
    const next = await invoke<EtatLangue>("ecrire_reglage_langue", {
      langue: choice,
    });
    etatLangue = next;
    currentLang = next.active;
    applyTranslations();
  } catch (e) {
    showBackendError(String(e));
  }
}

async function initLanguage() {
  try {
    etatLangue = await invoke<EtatLangue>("lire_etat_langue");
    currentLang = etatLangue.active;
  } catch {
    const fallbackLocale = navigator.language || "en-US";
    etatLangue = {
      active: resolveLocaleTag(fallbackLocale),
      choix: null,
      systeme: fallbackLocale,
    };
    currentLang = etatLangue.active;
  }
  applyTranslations();
}

/* ---------- Câblage ---------- */

window.addEventListener("DOMContentLoaded", () => {
  // Application synchrone immédiate avant résolution IPC pour éviter tout flash.
  applyTranslations();

  // Topbar & navigation
  $("btn-brand-home").addEventListener("click", () => {
    if (operationEnCours()) return;
    hideError();
    show("home");
    void refreshObsStatus();
  });
  $("nav-home").addEventListener("click", () => {
    if (operationEnCours()) return;
    hideError();
    show("home");
    void refreshObsStatus();
  });
  $("nav-backups").addEventListener("click", () => {
    if (operationEnCours()) return;
    void afficherCopies();
  });
  $("nav-settings").addEventListener("click", () => {
    if (operationEnCours()) return;
    hideError();
    renderLanguageControls();
    renderSettingsUpdates();
    renderSettingsAbout();
    show("settings");
  });
  $("btn-home-settings").addEventListener("click", () => {
    hideError();
    renderLanguageControls();
    renderSettingsUpdates();
    renderSettingsAbout();
    show("settings");
  });

  // Parcours principaux
  $("btn-home-backup").addEventListener("click", () => void startBackupFlow());
  $("btn-home-restore").addEventListener("click", () => void startRestoreFlow());
  $("btn-start-backup").addEventListener("click", () => void runBackup());
  $("btn-start-restore").addEventListener("click", () => void prepareRestore());
  $("btn-continue-restore").addEventListener("click", () => {
    remapChoices = collectRemapChoices();
    void runRestore();
  });
  $("btn-cancel-operation").addEventListener("click", demanderAnnulation);
  $("btn-reveal").addEventListener("click", () => {
    if (!revealTarget) return;
    const { path, kind } = revealTarget;
    const ouverture = kind === "dir" ? openPath(path) : revealItemInDir(path);
    ouverture.catch((e) => showBackendError(String(e)));
  });

  // Bandeaux
  $("error-close").addEventListener("click", () => {
    hideError();
    focusScreen(ecranCourant);
  });
  $("btn-maj-installer").addEventListener("click", () => void installerMaj());
  $("btn-maj-plus-tard").addEventListener("click", () => {
    updateBannerVisible = false;
    renderUpdateBanner();
  });
  $("btn-maj-release").addEventListener("click", () => {
    invoke("ouvrir_page_release").catch((e) => showBackendError(String(e)));
  });

  // Réglages : langue
  const langButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>("#lang-segmented [data-lang]"),
  );
  langButtons.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      const val = btn.dataset.lang;
      const choice: LangChoice = val === "fr" || val === "en" ? val : null;
      void selectLanguage(choice);
    });
    btn.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const nextIdx =
        e.key === "ArrowRight"
          ? (idx + 1) % langButtons.length
          : (idx - 1 + langButtons.length) % langButtons.length;
      const target = langButtons[nextIdx];
      target.focus();
      const val = target.dataset.lang;
      const choice: LangChoice = val === "fr" || val === "en" ? val : null;
      void selectLanguage(choice);
    });
  });

  // Réglages : mises à jour
  $<HTMLInputElement>("setting-auto-update").addEventListener("change", (e) => {
    const checked = (e.currentTarget as HTMLInputElement).checked;
    void setAutoUpdate(checked);
  });
  $("btn-settings-check-update").addEventListener(
    "click",
    () => void rechercherMaj(true),
  );

  // Boutons data-goto
  document.querySelectorAll<HTMLElement>("[data-goto]").forEach((el) => {
    el.addEventListener("click", () => {
      hideError();
      show(el.dataset.goto as Screen);
      void refreshObsStatus();
    });
  });

  // Initialisation asynchrone : langue d'abord, puis état app/OBS/mises à jour/copies.
  void initLanguage().then(() => {
    void invoke<InfosApp>("infos_application")
      .then((infos) => {
        infosApp = infos;
        renderSettingsAbout();
      })
      .catch(() => {
        // Non bloquant.
      });
    void refreshObsStatus();
    void initialiserMaj();
    void refreshCopiesBadge();
    ecouterGlisserDeposer();

    void invoke<string | null>("fichier_au_lancement").then((chemin) => {
      if (chemin) void ouvrirSauvegarde(chemin);
    });
    void listen<string>("streampod://ouvrir", (event) => {
      if (!operationEnCours()) void ouvrirSauvegarde(event.payload);
    });
  });

  setInterval(() => {
    if (operationEnCours()) return;
    void refreshObsStatus();
  }, 5000);
});
