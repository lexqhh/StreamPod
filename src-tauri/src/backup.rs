//! Pipeline de sauvegarde : dossier de config OBS → fichier .obsbackup (ZIP).

use crate::sanitize;
use crate::scenes;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
use std::fs::File;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use walkdir::WalkDir;
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipWriter};

/// Version du format de fichier .obsbackup.
pub const FORMAT_VERSION: u32 = 1;

/// Message renvoyé quand l'utilisateur annule une opération en cours.
/// L'UI compare ce texte pour distinguer une annulation d'une vraie erreur.
pub const MSG_ANNULATION: &str = "Opération annulée.";

/// DLL livrées avec OBS Studio (ou runtime CEF) : tout autre .dll dans
/// obs-plugins\64bit est considéré comme un plugin tiers.
const OFFICIAL_PLUGIN_STEMS: &[&str] = &[
    "aja",
    "aja-output-ui",
    "coreaudio-encoder",
    "decklink",
    "decklink-captions",
    "decklink-output-ui",
    "frontend-tools",
    "image-source",
    "obs-browser",
    "obs-browser-page",
    "obs-ffmpeg",
    "obs-filters",
    "obs-nvenc",
    "nv-filters",
    "obs-outputs",
    "obs-qsv11",
    "obs-text",
    "obs-transitions",
    "obs-vst",
    "obs-websocket",
    "obs-webrtc",
    "obs-x264",
    "rtmp-services",
    "text-freetype2",
    "vlc-video",
    "win-capture",
    "win-dshow",
    "win-wasapi",
    // Runtime CEF / dépendances embarquées avec OBS.
    "libcef",
    "chrome_elf",
    "libegl",
    "libglesv2",
    "vk_swiftshader",
    "vulkan-1",
    "d3dcompiler_47",
];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PluginInfo {
    pub name: String,
    pub dll: String,
    pub size: u64,
    pub has_data_dir: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AssetEntry {
    /// Chemin absolu d'origine sur la machine sauvegardée.
    pub original_path: String,
    /// Chemin dans l'archive (assets/<n>/<nom de fichier>).
    pub archive_path: String,
    pub file_name: String,
    pub size: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Manifest {
    pub format_version: u32,
    pub app_version: String,
    pub created_at: String,
    pub obs_version: Option<String>,
    pub scene_collections: Vec<String>,
    pub profiles: Vec<String>,
    pub plugins: Vec<PluginInfo>,
    pub assets: Vec<AssetEntry>,
    /// Dossiers de diaporama ou de playlist VLC : leurs fichiers sont des
    /// `assets` ordinaires sous `archive_dir` (une ancienne version de
    /// StreamPod les restaure sans réécrire le chemin du dossier).
    #[serde(default)]
    pub asset_dirs: Vec<AssetDir>,
    /// Polices des sources texte, comparées à celles du PC cible. Les
    /// fichiers de police ne sont jamais embarqués (licences).
    #[serde(default)]
    pub fonts: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AssetDir {
    /// Chemin du dossier tel qu'écrit dans les scènes.
    pub original_path: String,
    /// Dossier dans l'archive (`assets/d<n>`).
    pub archive_dir: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct AssetApercu {
    pub chemin: String,
    pub taille: u64,
}

/// Résumé présenté à l'utilisateur avant de lancer la sauvegarde.
#[derive(Debug, Clone, Serialize)]
pub struct BackupPreview {
    pub config_dir: String,
    pub obs_version: Option<String>,
    pub scene_collections: Vec<String>,
    pub profiles: Vec<String>,
    pub plugins: Vec<PluginInfo>,
    pub asset_count: usize,
    pub asset_total_size: u64,
    /// Dossiers de diaporama ou de playlist (leurs fichiers sont comptés
    /// dans `asset_count`).
    pub asset_dirs: usize,
    pub assets: Vec<AssetApercu>,
    pub fonts: Vec<String>,
    pub missing_assets: Vec<String>,
    /// Fichiers référencés mais exclus par sécurité (exécutables, fichiers
    /// de configuration ou de secrets, dossier de config OBS).
    pub excluded_assets: Vec<String>,
    pub browser_sources: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct BackupSummary {
    pub output_path: String,
    pub file_size: u64,
    pub scene_collections: usize,
    pub profiles: usize,
    pub plugins: usize,
    pub assets: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct Progress {
    pub step: String,
    pub message: String,
    pub current: u64,
    pub total: u64,
}

fn err(context: &str, e: impl std::fmt::Display) -> String {
    format!("{context} : {e}")
}

/// Liste les fichiers de collections de scènes (basic/scenes/*.json).
fn scene_files(config_dir: &Path) -> Vec<PathBuf> {
    let dir = config_dir.join("basic").join("scenes");
    let mut files: Vec<PathBuf> = std::fs::read_dir(&dir)
        .into_iter()
        .flatten()
        .flatten()
        .map(|e| e.path())
        .filter(|p| {
            p.extension()
                .is_some_and(|e| e.eq_ignore_ascii_case("json"))
                && !p
                    .file_name()
                    .is_some_and(|n| n.to_string_lossy().ends_with(".json.bak"))
        })
        .collect();
    files.sort();
    files
}

/// Liste les profils (sous-dossiers de basic/profiles).
fn profile_dirs(config_dir: &Path) -> Vec<PathBuf> {
    let dir = config_dir.join("basic").join("profiles");
    let mut dirs: Vec<PathBuf> = std::fs::read_dir(&dir)
        .into_iter()
        .flatten()
        .flatten()
        .map(|e| e.path())
        .filter(|p| p.is_dir())
        .collect();
    dirs.sort();
    dirs
}

/// Extensions de fichiers de configuration ou de secrets : jamais embarquées
/// comme assets, même référencées par une scène (`service.json.bak`, `.env`
/// d'un bot…).
const EXTENSIONS_SENSIBLES: &[&str] = &[
    "bak", "json", "ini", "env", "sqlite", "sqlite3", "db", "key", "pem", "pfx", "p12", "kdbx",
    "yaml", "yml", "toml", "cfg", "conf", "log",
];

/// Résultat d'une passe unique sur les collections de scènes.
#[derive(Default)]
struct Analyse {
    fichiers: BTreeSet<PathBuf>,
    manquants: Vec<String>,
    /// Fichiers référencés mais exclus par sécurité (exécutables, secrets,
    /// fichiers du dossier de config OBS).
    exclus: Vec<String>,
    /// Dossiers de diaporama ou de playlist et leurs fichiers médias.
    dossiers: Vec<(String, Vec<PathBuf>)>,
    polices: Vec<String>,
    sources_navigateur: usize,
}

impl Analyse {
    /// Fichiers à archiver, ceux des dossiers compris.
    fn tous_les_fichiers(&self) -> impl Iterator<Item = &PathBuf> {
        self.fichiers
            .iter()
            .chain(self.dossiers.iter().flat_map(|(_, f)| f))
    }
}

/// Extensions médias retenues dans un dossier de diaporama ou de playlist
/// (contenu non récursif, comme OBS).
const EXTENSIONS_MEDIAS: &[&str] = &[
    "png", "jpg", "jpeg", "jpe", "gif", "bmp", "tga", "webp", "psd", "jxr", "mp4", "m4v", "mkv",
    "mov", "avi", "webm", "flv", "ts", "mts", "m2ts", "wmv", "mpg", "mpeg", "mp3", "wav", "flac",
    "ogg", "opus", "m4a", "aac", "wma",
];

/// Fichiers médias directement dans `dossier`, triés, hors exclusions.
fn medias_du_dossier(dossier: &Path, racines_config: &[String]) -> Vec<PathBuf> {
    let mut fichiers: Vec<PathBuf> = std::fs::read_dir(dossier)
        .into_iter()
        .flatten()
        .flatten()
        .map(|e| e.path())
        .filter(|p| {
            p.is_file()
                && EXTENSIONS_MEDIAS.contains(&scenes::extension_de(&p.to_string_lossy()).as_str())
                && !asset_exclu(p, racines_config)
        })
        .collect();
    fichiers.sort();
    fichiers
}

/// Formes normalisées d'un chemin (brute et canonique, sans préfixe `\\?\`).
fn formes_normalisees(p: &Path) -> Vec<String> {
    let mut formes = vec![scenes::normalize_path(&p.to_string_lossy())];
    if let Ok(c) = p.canonicalize() {
        let c = scenes::normalize_path(&c.to_string_lossy());
        formes.push(c.strip_prefix("//?/").map(str::to_string).unwrap_or(c));
    }
    formes
}

/// Un asset doit-il être exclu de l'archive par sécurité ?
fn asset_exclu(p: &Path, racines_config: &[String]) -> bool {
    let texte = p.to_string_lossy();
    scenes::est_executable(&texte)
        || EXTENSIONS_SENSIBLES.contains(&scenes::extension_de(&texte).as_str())
        || formes_normalisees(p).iter().any(|f| {
            racines_config
                .iter()
                .any(|r| f.starts_with(&format!("{}/", r.trim_end_matches('/'))))
        })
}

/// Lit chaque collection de scènes une seule fois et classe les chemins
/// référencés : fichiers à archiver, introuvables ou exclus.
fn analyser_scenes(config_dir: &Path) -> Analyse {
    let mut refs = scenes::References::default();
    for scene_file in scene_files(config_dir) {
        let Ok(text) = std::fs::read_to_string(&scene_file) else {
            continue;
        };
        let Ok(value) = serde_json::from_str::<serde_json::Value>(&text) else {
            continue;
        };
        scenes::analyser_collection(&value, &mut refs);
    }
    let racines_config = formes_normalisees(config_dir);
    let mut analyse = Analyse {
        sources_navigateur: refs.sources_navigateur,
        ..Analyse::default()
    };
    for r in refs.chemins {
        let p = PathBuf::from(&r);
        if p.is_file() {
            if asset_exclu(&p, &racines_config) {
                analyse.exclus.push(r);
            } else {
                analyse.fichiers.insert(p);
            }
        } else if !p.is_dir() {
            analyse.manquants.push(r);
        }
    }
    analyse.dossiers = refs
        .listes_media
        .into_iter()
        .filter(|d| Path::new(d).is_dir())
        .map(|d| {
            let fichiers = medias_du_dossier(Path::new(&d), &racines_config);
            (d, fichiers)
        })
        .collect();
    analyse.polices = refs.polices.into_iter().collect();
    analyse
}

/// Collection de scènes (`basic/scenes/*.json`) réécrite si les réglages de
/// ses scripts contenaient des champs sensibles ; `None` sinon (copie brute,
/// raccourcis clavier et format d'origine préservés).
fn scene_assainie(path: &Path, rel_lower: &str) -> Option<String> {
    let nom = rel_lower.strip_prefix("basic/scenes/")?;
    if nom.contains('/') || !nom.ends_with(".json") {
        return None;
    }
    let mut value: serde_json::Value =
        serde_json::from_str(&std::fs::read_to_string(path).ok()?).ok()?;
    (sanitize::sanitize_scripts_collection(&mut value) > 0)
        .then(|| serde_json::to_string_pretty(&value).unwrap())
}

/// DLL présentes directement dans `dir`.
fn dlls_du_dossier(dir: &Path) -> impl Iterator<Item = PathBuf> {
    std::fs::read_dir(dir)
        .into_iter()
        .flatten()
        .flatten()
        .map(|e| e.path())
        .filter(|p| p.is_file() && p.extension().is_some_and(|e| e.eq_ignore_ascii_case("dll")))
}

/// Détecte les plugins tiers aux emplacements chargés par OBS :
/// `<install>\obs-plugins\64bit` (filtré par liste blanche des DLL officielles)
/// et `%ProgramData%\obs-studio\plugins\<nom>` (entièrement tiers, OBS n'y
/// dépose rien), au format OBS 33 (`<nom>\<nom>.dll`) comme à l'ancien
/// (`<nom>\bin\64bit\*.dll`). Dédoublonnés par nom sans tenir compte de la casse.
fn third_party_plugins(install_dir: Option<&Path>, plugins_dir: Option<&Path>) -> Vec<PluginInfo> {
    let mut plugins: Vec<PluginInfo> = Vec::new();
    if let Some(install_dir) = install_dir {
        let plugin_dir = install_dir.join("obs-plugins").join("64bit");
        plugins.extend(dlls_du_dossier(&plugin_dir).filter_map(|p| {
            let stem = p.file_stem()?.to_string_lossy().to_lowercase();
            if OFFICIAL_PLUGIN_STEMS.contains(&stem.as_str()) {
                return None;
            }
            let size = p.metadata().map(|m| m.len()).unwrap_or(0);
            let data_dir = install_dir.join("data").join("obs-plugins").join(&stem);
            Some(PluginInfo {
                name: p.file_stem().unwrap().to_string_lossy().into_owned(),
                dll: p.file_name().unwrap().to_string_lossy().into_owned(),
                size,
                has_data_dir: data_dir.is_dir(),
            })
        }));
    }
    if let Some(plugins_dir) = plugins_dir {
        for racine in std::fs::read_dir(plugins_dir)
            .into_iter()
            .flatten()
            .flatten()
            .map(|e| e.path())
        {
            let has_data_dir = racine.join("data").is_dir();
            // Format OBS 33 : seul le module nommé comme son dossier est un
            // plugin, les autres DLL à côté sont ses dépendances.
            let module = racine.file_name().map(|nom| {
                let mut dll = nom.to_os_string();
                dll.push(".dll");
                racine.join(dll)
            });
            let module = module.filter(|p| p.is_file());
            let legacy = dlls_du_dossier(&racine.join("bin").join("64bit"));
            plugins.extend(module.into_iter().chain(legacy).map(|p| PluginInfo {
                name: p.file_stem().unwrap().to_string_lossy().into_owned(),
                dll: p.file_name().unwrap().to_string_lossy().into_owned(),
                size: p.metadata().map(|m| m.len()).unwrap_or(0),
                has_data_dir,
            }));
        }
    }
    let mut vus = BTreeSet::new();
    plugins.retain(|p| vus.insert(p.name.to_lowercase()));
    plugins.sort_by(|a, b| a.name.cmp(&b.name));
    plugins
}

/// Prépare le résumé avant sauvegarde.
pub fn preview(
    config_dir: &Path,
    install_dir: Option<&Path>,
    plugins_dir: Option<&Path>,
    obs_version: Option<String>,
) -> Result<BackupPreview, String> {
    if !config_dir.is_dir() {
        return Err("Dossier de configuration OBS introuvable.".to_string());
    }
    let scene_names = scene_files(config_dir)
        .iter()
        .filter_map(|p| p.file_stem().map(|s| s.to_string_lossy().into_owned()))
        .collect();
    let profile_names = profile_dirs(config_dir)
        .iter()
        .filter_map(|p| p.file_name().map(|s| s.to_string_lossy().into_owned()))
        .collect();
    let analyse = analyser_scenes(config_dir);
    let assets: Vec<AssetApercu> = analyse
        .tous_les_fichiers()
        .map(|p| AssetApercu {
            chemin: p.to_string_lossy().into_owned(),
            taille: p.metadata().map(|m| m.len()).unwrap_or(0),
        })
        .collect();
    let asset_total_size = assets.iter().map(|a| a.taille).sum();
    let plugins = third_party_plugins(install_dir, plugins_dir);
    Ok(BackupPreview {
        config_dir: config_dir.to_string_lossy().into_owned(),
        obs_version,
        scene_collections: scene_names,
        profiles: profile_names,
        plugins,
        asset_count: assets.len(),
        asset_total_size,
        asset_dirs: analyse.dossiers.len(),
        assets,
        missing_assets: analyse.manquants,
        excluded_assets: analyse.exclus,
        fonts: analyse.polices,
        browser_sources: analyse.sources_navigateur,
    })
}

/// Copie un fichier du disque vers l'archive ZIP. `est_annule` est consulté
/// entre chaque bloc de 512 Ko pour réagir vite même sur un gros média.
/// Retourne le nombre d'octets réellement copiés.
fn zip_file_from_disk(
    zip: &mut ZipWriter<File>,
    src: &Path,
    archive_path: &str,
    options: SimpleFileOptions,
    est_annule: &dyn Fn() -> bool,
) -> Result<u64, String> {
    zip.start_file(archive_path, options)
        .map_err(|e| err("Écriture de l'archive", e))?;
    let mut f = File::open(src).map_err(|e| err(&format!("Lecture de {}", src.display()), e))?;
    let mut buf = [0u8; 1024 * 512];
    let mut copies = 0u64;
    loop {
        if est_annule() {
            return Err(MSG_ANNULATION.to_string());
        }
        let n = f
            .read(&mut buf)
            .map_err(|e| err(&format!("Lecture de {}", src.display()), e))?;
        if n == 0 {
            break;
        }
        zip.write_all(&buf[..n])
            .map_err(|e| err("Écriture de l'archive", e))?;
        copies += n as u64;
    }
    Ok(copies)
}

/// Le dossier de destination de l'archive est-il le dossier de config OBS
/// ou l'un de ses sous-dossiers ?
fn destination_dans_config(config_dir: &Path, output_path: &Path) -> bool {
    let parent = match output_path.parent() {
        Some(p) if !p.as_os_str().is_empty() => p,
        _ => Path::new("."),
    };
    // Si le dossier de destination n'existe pas encore, File::create échouera
    // de toute façon avec un message clair : pas de refus ici.
    let (Ok(config), Ok(parent)) = (config_dir.canonicalize(), parent.canonicalize()) else {
        return false;
    };
    let config = scenes::normalize_path(&config.to_string_lossy());
    let parent = scenes::normalize_path(&parent.to_string_lossy());
    parent == config || parent.starts_with(&format!("{config}/"))
}

/// Supprime le fichier temporaire si la sauvegarde échoue avant la bascule.
struct NettoyageTmp<'a> {
    path: &'a Path,
    actif: bool,
}

impl Drop for NettoyageTmp<'_> {
    fn drop(&mut self) {
        if self.actif {
            let _ = std::fs::remove_file(self.path);
        }
    }
}

/// Crée le fichier .obsbackup, sans revérifier OBS : voir `create_avec_garde`.
pub fn create(
    config_dir: &Path,
    install_dir: Option<&Path>,
    plugins_dir: Option<&Path>,
    obs_version: Option<String>,
    output_path: &Path,
    progress: impl Fn(Progress),
    est_annule: impl Fn() -> bool,
) -> Result<BackupSummary, String> {
    create_avec_garde(
        config_dir,
        install_dir,
        plugins_dir,
        obs_version,
        output_path,
        progress,
        est_annule,
        || false,
    )
}

/// Comme `create`, mais `obs_ouvert` (injectable en test) est revérifié
/// avant la mise en place de l'archive : OBS lancé pendant la copie a pu
/// écrire dans sa config, l'archive serait incohérente.
#[allow(clippy::too_many_arguments)]
pub fn create_avec_garde(
    config_dir: &Path,
    install_dir: Option<&Path>,
    plugins_dir: Option<&Path>,
    obs_version: Option<String>,
    output_path: &Path,
    progress: impl Fn(Progress),
    est_annule: impl Fn() -> bool,
    obs_ouvert: impl Fn() -> bool,
) -> Result<BackupSummary, String> {
    if !config_dir.is_dir() {
        return Err("Dossier de configuration OBS introuvable.".to_string());
    }

    let report = |step: &str, message: String, current: u64, total: u64| {
        progress(Progress {
            step: step.to_string(),
            message,
            current,
            total,
        });
    };

    report("scan", "Analyse de la configuration…".into(), 0, 1);

    // 1. Assets référencés par les scènes.
    let analyse = analyser_scenes(config_dir);
    let mut assets: Vec<AssetEntry> = Vec::new();
    for (i, p) in analyse.fichiers.iter().enumerate() {
        let file_name = scenes::file_name_of(p);
        assets.push(AssetEntry {
            original_path: p.to_string_lossy().into_owned(),
            archive_path: format!("assets/{i}/{file_name}"),
            file_name,
            size: p.metadata().map(|m| m.len()).unwrap_or(0),
        });
    }
    // Dossiers de diaporama ou de playlist : leurs fichiers sous assets/d<n>/.
    let mut asset_dirs: Vec<AssetDir> = Vec::new();
    for (j, (dossier, fichiers)) in analyse.dossiers.iter().enumerate() {
        let archive_dir = format!("assets/d{j}");
        for p in fichiers {
            let file_name = scenes::file_name_of(p);
            assets.push(AssetEntry {
                original_path: p.to_string_lossy().into_owned(),
                archive_path: format!("{archive_dir}/{file_name}"),
                file_name,
                size: p.metadata().map(|m| m.len()).unwrap_or(0),
            });
        }
        asset_dirs.push(AssetDir {
            original_path: dossier.clone(),
            archive_dir,
        });
    }

    // 2. Plugins tiers.
    let plugins = third_party_plugins(install_dir, plugins_dir);

    let scene_names: Vec<String> = scene_files(config_dir)
        .iter()
        .filter_map(|p| p.file_stem().map(|s| s.to_string_lossy().into_owned()))
        .collect();
    let profile_names: Vec<String> = profile_dirs(config_dir)
        .iter()
        .filter_map(|p| p.file_name().map(|s| s.to_string_lossy().into_owned()))
        .collect();

    // 3. Création de l'archive.
    // Refus d'une destination à l'intérieur du dossier de config : l'archive
    // serait ramassée par le parcours ci-dessous et zip_file_from_disk la
    // lirait pendant qu'elle grossit - chaque lecture provoque une écriture
    // plus loin dans le même fichier, le EOF n'arrive jamais et le disque
    // se remplit. L'exclusion des .bak ne couvre pas ce cas.
    if destination_dans_config(config_dir, output_path) {
        return Err(
            "La sauvegarde ne peut pas être enregistrée dans le dossier de configuration OBS. Choisissez un autre emplacement.".to_string(),
        );
    }
    // Écriture dans un fichier temporaire puis bascule : la destination ne
    // contient jamais d'archive incomplète, même en cas d'échec en cours
    // de route.
    let tmp_path = output_path.with_extension("obsbackup.tmp");
    let file = File::create(&tmp_path)
        .map_err(|e| err(&format!("Création de {}", tmp_path.display()), e))?;
    let mut nettoyage = NettoyageTmp {
        path: &tmp_path,
        actif: true,
    };
    let mut zip = ZipWriter::new(file);
    let deflate = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);
    // Les médias sont déjà compressés : on les stocke tels quels (rapide),
    // en autorisant les fichiers > 4 Go.
    let stored = SimpleFileOptions::default()
        .compression_method(CompressionMethod::Stored)
        .large_file(true);

    // 3a. Configuration (nettoyée des secrets).
    let config_files: Vec<PathBuf> = WalkDir::new(config_dir)
        .into_iter()
        .filter_map(|e| e.ok())
        .filter(|e| e.file_type().is_file())
        .map(|e| e.into_path())
        .collect();
    let total_cfg = config_files.len() as u64;
    for (i, path) in config_files.iter().enumerate() {
        if est_annule() {
            return Err(MSG_ANNULATION.to_string());
        }
        let rel = path
            .strip_prefix(config_dir)
            .map_err(|e| err("Chemin de configuration inattendu", e))?;
        let rel_str = rel.to_string_lossy().replace('\\', "/");
        let rel_lower = rel_str.to_lowercase();
        if sanitize::is_excluded_config_path(&rel_lower) {
            continue;
        }
        // Copies de sécurité internes d'OBS (service.json.bak…) : elles
        // contiennent les mêmes secrets que les originaux, on les exclut.
        if rel_lower.ends_with(".bak") {
            continue;
        }
        report(
            "config",
            format!("Configuration : {rel_str}"),
            i as u64,
            total_cfg,
        );
        let archive_path = format!("config/{rel_str}");
        let is_service_json = rel_str.to_lowercase().ends_with("/service.json");
        let is_ini = rel_str.to_lowercase().ends_with(".ini");
        // Autres JSON de plugins (obs-websocket/config.json…) : peuvent
        // contenir des secrets (mot de passe serveur…) et doivent être
        // nettoyés comme service.json. On exclut volontairement les scènes
        // (basic/scenes/**), qui contiennent des champs `key` légitimes
        // (raccourcis clavier) - celles-ci ne passent jamais par ici car
        // elles ne sont pas sous plugin_config/.
        let is_plugin_json =
            rel_lower.starts_with("plugin_config/") && rel_lower.ends_with(".json");
        if is_service_json {
            let text = std::fs::read_to_string(path)
                .map_err(|e| err(&format!("Lecture de {rel_str}"), e))?;
            let mut value: serde_json::Value = serde_json::from_str(&text)
                .map_err(|e| err(&format!("JSON invalide dans {rel_str}"), e))?;
            sanitize::sanitize_json(&mut value);
            zip.start_file(&archive_path, deflate)
                .map_err(|e| err("Écriture de l'archive", e))?;
            zip.write_all(serde_json::to_string_pretty(&value).unwrap().as_bytes())
                .map_err(|e| err("Écriture de l'archive", e))?;
        } else if is_ini {
            let text = std::fs::read_to_string(path).unwrap_or_default();
            let clean = sanitize::sanitize_ini(&text);
            zip.start_file(&archive_path, deflate)
                .map_err(|e| err("Écriture de l'archive", e))?;
            zip.write_all(clean.as_bytes())
                .map_err(|e| err("Écriture de l'archive", e))?;
        } else if is_plugin_json {
            // Un JSON de plugin illisible ou invalide n'est PAS copié tel
            // quel (fuite potentielle) : on l'exclut de l'archive et on le
            // signale, sans faire échouer toute la sauvegarde.
            let parsed = std::fs::read_to_string(path)
                .ok()
                .and_then(|text| serde_json::from_str::<serde_json::Value>(&text).ok());
            match parsed {
                Some(mut value) => {
                    let removed = sanitize::sanitize_json(&mut value);
                    if sanitize::est_config_obs_websocket(&rel_lower) {
                        sanitize::neutraliser_obs_websocket(&mut value);
                    }
                    if removed > 0 {
                        report(
                            "warning",
                            format!(
                                "{removed} champ(s) sensible(s) retiré(s) de la configuration de plugin : {rel_str}"
                            ),
                            i as u64,
                            total_cfg,
                        );
                    }
                    zip.start_file(&archive_path, deflate)
                        .map_err(|e| err("Écriture de l'archive", e))?;
                    zip.write_all(serde_json::to_string_pretty(&value).unwrap().as_bytes())
                        .map_err(|e| err("Écriture de l'archive", e))?;
                }
                None => {
                    report(
                        "warning",
                        format!(
                            "Configuration de plugin illisible ou invalide, exclue de la sauvegarde par précaution : {rel_str}"
                        ),
                        i as u64,
                        total_cfg,
                    );
                }
            }
        } else if rel_lower.starts_with("plugin_config/") {
            // Liste blanche sous plugin_config/ : seuls les .json et .ini
            // assainis (branches ci-dessus) sont archivés. Tout autre format
            // (tokens.sqlite, credentials.yaml…) est une donnée opaque d'un
            // plugin tiers pouvant contenir des secrets : jamais copié brut.
            report(
                "warning",
                format!(
                    "Fichier de configuration de plugin dans un format non pris en charge, exclu de la sauvegarde par précaution : {rel_str}"
                ),
                i as u64,
                total_cfg,
            );
        } else if let Some(collection) = scene_assainie(path, &rel_lower) {
            // Collection dont des réglages de scripts contenaient un secret.
            zip.start_file(&archive_path, deflate)
                .map_err(|e| err("Écriture de l'archive", e))?;
            zip.write_all(collection.as_bytes())
                .map_err(|e| err("Écriture de l'archive", e))?;
        } else {
            zip_file_from_disk(&mut zip, path, &archive_path, deflate, &est_annule)?;
        }
    }

    // 3b. Assets.
    let total_assets = assets.len() as u64;
    for (i, asset) in assets.iter_mut().enumerate() {
        if est_annule() {
            return Err(MSG_ANNULATION.to_string());
        }
        report(
            "assets",
            format!("Assets : {}", asset.file_name),
            i as u64,
            total_assets,
        );
        // Taille réelle : c'est le plafond d'extraction à la restauration,
        // le fichier a pu changer depuis l'analyse.
        asset.size = zip_file_from_disk(
            &mut zip,
            Path::new(&asset.original_path),
            &asset.archive_path,
            stored,
            &est_annule,
        )?;
    }

    // 3c. Plugins tiers : jamais archivés. Les DLL ne sont de toute façon
    // jamais restaurées (une archive est une donnée non fiable) - seule la
    // liste du manifest sert, pour la réinstallation manuelle. Les archiver
    // n'apportait que du poids mort de binaires opaques.

    // 3d. Manifest.
    report("finalize", "Finalisation…".into(), 0, 1);
    let manifest = Manifest {
        format_version: FORMAT_VERSION,
        app_version: env!("CARGO_PKG_VERSION").to_string(),
        created_at: chrono::Local::now().to_rfc3339(),
        obs_version,
        scene_collections: scene_names.clone(),
        profiles: profile_names.clone(),
        plugins: plugins.clone(),
        assets: assets.clone(),
        asset_dirs,
        fonts: analyse.polices.clone(),
    };
    zip.start_file("manifest.json", deflate)
        .map_err(|e| err("Écriture de l'archive", e))?;
    zip.write_all(serde_json::to_string_pretty(&manifest).unwrap().as_bytes())
        .map_err(|e| err("Écriture de l'archive", e))?;
    zip.finish()
        .map_err(|e| err("Finalisation de l'archive", e))?;
    report("verify", "Vérification de l'archive…".into(), 0, 1);
    verifier_archive(&tmp_path, &est_annule)?;
    if obs_ouvert() {
        return Err(crate::obs::OBS_RUNNING_MSG.to_string());
    }
    std::fs::rename(&tmp_path, output_path)
        .map_err(|e| err(&format!("Mise en place de {}", output_path.display()), e))?;
    nettoyage.actif = false;

    let file_size = output_path.metadata().map(|m| m.len()).unwrap_or(0);
    Ok(BackupSummary {
        output_path: output_path.to_string_lossy().into_owned(),
        file_size,
        scene_collections: scene_names.len(),
        profiles: profile_names.len(),
        plugins: plugins.len(),
        assets: assets.len(),
    })
}

fn archive_illisible(e: impl std::fmt::Display) -> String {
    err(
        "L'archive écrite ne se relit pas correctement (disque ou clé USB défaillant ?)",
        e,
    )
}

/// Relit chaque entrée d'une archive jusqu'au bout - la crate `zip` contrôle
/// alors le CRC32 - puis valide le manifest : la garantie qu'une sauvegarde
/// copiée sur clé USB se relira.
pub fn verifier_archive(path: &Path, est_annule: &dyn Fn() -> bool) -> Result<(), String> {
    let mut archive = zip::ZipArchive::new(File::open(path).map_err(archive_illisible)?)
        .map_err(archive_illisible)?;
    let mut buf = vec![0u8; 512 * 1024];
    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(archive_illisible)?;
        loop {
            if est_annule() {
                return Err(MSG_ANNULATION.to_string());
            }
            if entry.read(&mut buf).map_err(archive_illisible)? == 0 {
                break;
            }
        }
    }
    let mut texte = String::new();
    archive
        .by_name("manifest.json")
        .map_err(archive_illisible)?
        .read_to_string(&mut texte)
        .map_err(archive_illisible)?;
    let manifest: Manifest = serde_json::from_str(&texte).map_err(archive_illisible)?;
    if manifest.format_version != FORMAT_VERSION {
        return Err(archive_illisible("version de format inattendue"));
    }
    Ok(())
}

/// Table de correspondance chemin d'origine (normalisé) → chemin d'archive,
/// reconstruite depuis le manifest à la restauration.
pub fn asset_mapping_from_manifest(manifest: &Manifest) -> BTreeMap<String, String> {
    manifest
        .assets
        .iter()
        .map(|a| {
            (
                scenes::normalize_path(&a.original_path),
                a.archive_path.clone(),
            )
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::third_party_plugins;

    #[test]
    fn dossier_plugins_absent_ou_incomplet_aucun_plugin_sans_erreur() {
        let dir = tempfile::tempdir().expect("tempdir");
        assert!(third_party_plugins(None, None).is_empty());
        assert!(third_party_plugins(None, Some(&dir.path().join("inexistant"))).is_empty());
        let sans_module = dir.path().join("plugins").join("obs-shaderfilter");
        std::fs::create_dir_all(sans_module.join("data")).unwrap();
        std::fs::write(sans_module.join("dependance.dll"), "PAS-LE-MODULE").unwrap();
        assert!(third_party_plugins(None, Some(&dir.path().join("plugins"))).is_empty());
    }

    #[test]
    fn plugins_au_format_obs33_et_a_l_ancien_format_detectes() {
        let dir = tempfile::tempdir().expect("tempdir");
        let plugins = dir.path().join("plugins");
        // Format OBS 33 : module nommé comme son dossier, dépendance à côté.
        let nouveau = plugins.join("obs-shaderfilter");
        std::fs::create_dir_all(nouveau.join("data")).unwrap();
        std::fs::write(nouveau.join("obs-shaderfilter.dll"), "MODULE").unwrap();
        std::fs::write(nouveau.join("onnxruntime.dll"), "DEPENDANCE").unwrap();
        // Ancien format : bin\64bit, sans dossier data.
        let ancien = plugins.join("move-transition").join("bin").join("64bit");
        std::fs::create_dir_all(&ancien).unwrap();
        std::fs::write(ancien.join("move-transition.dll"), "ANCIEN").unwrap();
        // Même plugin aux deux formats : listé une seule fois.
        let double = plugins.join("source-clone");
        std::fs::create_dir_all(double.join("bin").join("64bit")).unwrap();
        std::fs::write(double.join("source-clone.dll"), "NOUVEAU").unwrap();
        std::fs::write(
            double.join("bin").join("64bit").join("source-clone.dll"),
            "ANCIEN",
        )
        .unwrap();

        let trouves = third_party_plugins(None, Some(&plugins));
        let noms: Vec<(&str, bool)> = trouves
            .iter()
            .map(|p| (p.name.as_str(), p.has_data_dir))
            .collect();
        assert_eq!(
            noms,
            [
                ("move-transition", false),
                ("obs-shaderfilter", true),
                ("source-clone", false)
            ]
        );
    }
}
