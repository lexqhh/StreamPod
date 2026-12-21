//! Tests d'intégration de compatibilité bidirectionnelle avec la v0.3.1 :
//! - une archive `.obsbackup` produite par v0.3.1 se prévisualise et se
//!   restaure intégralement ;
//! - une archive produite par la version courante respecte exactement le
//!   schéma `manifest.json` et la structure ZIP de la v0.3.1.

use serde::Deserialize;
use std::fs;
use std::io::{Read, Write};
use std::path::Path;
use streampod_lib::{backup, restore};
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipArchive, ZipWriter};

const FAKE_STREAM_KEY: &str = "live_031_ULTRASECRETSTREAMKEY";

/// Les variables `STREAMPOD_*` sont globales au processus : un verrou sérialise
/// les tests qui les modifient.
static ENV: std::sync::Mutex<()> = std::sync::Mutex::new(());

struct GardeEnv {
    _verrou: std::sync::MutexGuard<'static, ()>,
    precedents: Vec<(&'static str, Option<std::ffi::OsString>)>,
}

impl GardeEnv {
    fn poser(vars: &[(&'static str, String)]) -> Self {
        let verrou = ENV.lock().unwrap_or_else(|e| e.into_inner());
        let mut precedents = Vec::with_capacity(vars.len());
        for (cle, valeur) in vars {
            precedents.push((*cle, std::env::var_os(cle)));
            std::env::set_var(cle, valeur);
        }
        Self {
            _verrou: verrou,
            precedents,
        }
    }
}

impl Drop for GardeEnv {
    fn drop(&mut self) {
        for (cle, ancien) in self.precedents.drain(..) {
            match ancien {
                Some(v) => std::env::set_var(cle, v),
                None => std::env::remove_var(cle),
            }
        }
    }
}

/// Schéma strict du `manifest.json` tel que défini dans StreamPod v0.3.1.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct Manifest031 {
    format_version: u32,
    app_version: String,
    created_at: String,
    obs_version: Option<String>,
    scene_collections: Vec<String>,
    profiles: Vec<String>,
    plugins: Vec<PluginInfo031>,
    assets: Vec<AssetEntry031>,
    #[serde(default)]
    asset_dirs: Vec<AssetDir031>,
    #[serde(default)]
    fonts: Vec<String>,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct PluginInfo031 {
    name: String,
    dll: String,
    size: u64,
    has_data_dir: bool,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct AssetEntry031 {
    original_path: String,
    archive_path: String,
    file_name: String,
    size: u64,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
#[allow(dead_code)]
struct AssetDir031 {
    original_path: String,
    archive_dir: String,
}

#[test]
fn archive_0_3_1_restauree_par_nouvelle_version() {
    let tmp = tempfile::tempdir().unwrap();
    let root = tmp.path();

    let archive_path = root.join("sauvegarde-0.3.1.obsbackup");
    let overlay_bytes = b"\x89PNG\r\n\x1a\nFAUX-OVERLAY-031";
    let original_overlay = "C:/Users/Streamer/Overlays/overlay.png";

    // Construction d'une archive identique au format produit par v0.3.1.
    let manifest_json = serde_json::json!({
        "format_version": 1,
        "app_version": "0.3.1",
        "created_at": "2026-08-01T14:30:00+02:00",
        "obs_version": "32.2.2",
        "scene_collections": ["Stream"],
        "profiles": ["Main"],
        "plugins": [
            {
                "name": "move-transition",
                "dll": "move-transition.dll",
                "size": 123456,
                "has_data_dir": true
            }
        ],
        "assets": [
            {
                "original_path": original_overlay,
                "archive_path": "assets/0/overlay.png",
                "file_name": "overlay.png",
                "size": overlay_bytes.len()
            }
        ],
        "asset_dirs": [],
        "fonts": ["Arial"]
    });
    let scene_json = format!(
        r#"{{
  "name": "Stream",
  "sources": [
    {{
      "id": "image_source",
      "name": "Overlay",
      "settings": {{ "file": "{original_overlay}" }}
    }},
    {{
      "id": "text_gdiplus_v3",
      "name": "Titre",
      "settings": {{ "font": {{ "face": "Arial" }} }}
    }}
  ]
}}"#
    );
    let basic_ini = "[General]\nName=Main\n[Video]\nBaseCX=1920\nBaseCY=1080\n";
    let service_json =
        r#"{ "type": "rtmp_common", "settings": { "service": "Twitch", "server": "auto" } }"#;
    let global_ini = "[General]\nFirstRun=false\n";

    {
        let file = fs::File::create(&archive_path).unwrap();
        let mut zip = ZipWriter::new(file);
        let deflate = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);
        let stored = SimpleFileOptions::default().compression_method(CompressionMethod::Stored);

        zip.start_file("config/global.ini", deflate).unwrap();
        zip.write_all(global_ini.as_bytes()).unwrap();

        zip.start_file("config/basic/scenes/Stream.json", deflate)
            .unwrap();
        zip.write_all(scene_json.as_bytes()).unwrap();

        zip.start_file("config/basic/profiles/Main/basic.ini", deflate)
            .unwrap();
        zip.write_all(basic_ini.as_bytes()).unwrap();

        zip.start_file("config/basic/profiles/Main/service.json", deflate)
            .unwrap();
        zip.write_all(service_json.as_bytes()).unwrap();

        zip.start_file("assets/0/overlay.png", stored).unwrap();
        zip.write_all(overlay_bytes).unwrap();

        zip.start_file("manifest.json", deflate).unwrap();
        zip.write_all(
            serde_json::to_string_pretty(&manifest_json)
                .unwrap()
                .as_bytes(),
        )
        .unwrap();

        zip.finish().unwrap();
    }

    let config_dst = root.join("cible").join("obs-studio");
    let assets_dst = root.join("cible").join("OBS-Backup-Assets");
    let install_dst = root.join("cible").join("obs-install");
    fs::create_dir_all(&install_dst).unwrap();

    let _env = GardeEnv::poser(&[
        (
            "STREAMPOD_CONFIG_DIR",
            config_dst.to_string_lossy().into_owned(),
        ),
        (
            "STREAMPOD_ASSETS_DIR",
            assets_dst.to_string_lossy().into_owned(),
        ),
        (
            "STREAMPOD_INSTALL_DIR",
            install_dst.to_string_lossy().into_owned(),
        ),
        ("STREAMPOD_OBS_VERSION", "32.2.2".to_string()),
        ("STREAMPOD_POLICES", "Arial".to_string()),
    ]);

    let apercu = restore::preview(&archive_path).unwrap();
    assert_eq!(apercu.manifest.format_version, 1);
    assert_eq!(apercu.manifest.app_version, "0.3.1");
    assert_eq!(apercu.manifest.obs_version.as_deref(), Some("32.2.2"));
    assert_eq!(apercu.manifest.scene_collections, ["Stream"]);
    assert_eq!(apercu.manifest.profiles, ["Main"]);
    assert_eq!(apercu.manifest.plugins.len(), 1);
    assert_eq!(apercu.manifest.plugins[0].name, "move-transition");
    assert_eq!(apercu.manifest.assets.len(), 1);
    assert!(apercu.obs_installed);
    assert!(!apercu.config_exists);
    assert!(apercu.missing_fonts.is_empty());

    let resume = restore::restore(&archive_path, &[], |_| {}, || false).unwrap();
    assert_eq!(resume.scene_collections, 1);
    assert_eq!(resume.profiles, 1);
    assert_eq!(resume.assets_restored, 1);
    assert_eq!(resume.plugins_status, "manual");
    assert_eq!(resume.plugins, ["move-transition"]);
    assert!(resume.previous_config_backup.is_none());

    let assets_restaures = Path::new(resume.assets_dir.as_deref().unwrap());
    let overlay_restaure = assets_restaures.join("0").join("overlay.png");
    assert_eq!(fs::read(&overlay_restaure).unwrap(), overlay_bytes);

    let basic_restaure = fs::read_to_string(
        config_dst
            .join("basic")
            .join("profiles")
            .join("Main")
            .join("basic.ini"),
    )
    .unwrap();
    assert_eq!(basic_restaure, basic_ini);

    let scene_restauree =
        fs::read_to_string(config_dst.join("basic").join("scenes").join("Stream.json")).unwrap();
    let chemin_attendu = overlay_restaure.to_string_lossy().replace('\\', "/");
    assert!(
        scene_restauree.contains(&chemin_attendu),
        "le chemin de l'overlay devait être réécrit vers {chemin_attendu} : {scene_restauree}"
    );
    assert!(
        !scene_restauree.contains(original_overlay),
        "l'ancien chemin d'origine ne doit plus apparaître : {scene_restauree}"
    );
}

#[test]
fn nouvelle_archive_lisible_par_schema_0_3_1() {
    let tmp = tempfile::tempdir().unwrap();
    let root = tmp.path();

    // Fausse machine source.
    let asset_src = root.join("medias").join("overlay.png");
    fs::create_dir_all(asset_src.parent().unwrap()).unwrap();
    let overlay_bytes = b"\x89PNG\r\n\x1a\nNOUVEL-OVERLAY";
    fs::write(&asset_src, overlay_bytes).unwrap();

    let config_src = root.join("src").join("obs-studio");
    let scenes_dir = config_src.join("basic").join("scenes");
    let profile_dir = config_src.join("basic").join("profiles").join("Main");
    fs::create_dir_all(&scenes_dir).unwrap();
    fs::create_dir_all(&profile_dir).unwrap();

    let asset_json = asset_src.to_string_lossy().replace('\\', "/");
    fs::write(
        scenes_dir.join("Stream.json"),
        format!(
            r#"{{
  "name": "Stream",
  "sources": [
    {{ "id": "image_source", "settings": {{ "file": "{asset_json}" }} }}
  ]
}}"#
        ),
    )
    .unwrap();
    fs::write(profile_dir.join("basic.ini"), "[General]\nName=Main\n").unwrap();
    fs::write(
        profile_dir.join("service.json"),
        format!(
            r#"{{ "type": "rtmp_common", "settings": {{ "service": "Twitch", "server": "auto", "key": "{FAKE_STREAM_KEY}" }} }}"#
        ),
    )
    .unwrap();
    fs::write(config_src.join("global.ini"), "[General]\nFirstRun=false\n").unwrap();

    let install_src = root.join("src").join("obs-install");
    let plugins_64 = install_src.join("obs-plugins").join("64bit");
    fs::create_dir_all(&plugins_64).unwrap();
    fs::write(plugins_64.join("move-transition.dll"), b"FAKE-DLL").unwrap();

    // Création de l'archive via backup::create.
    let archive_path = root.join("nouvelle.obsbackup");
    let summary = backup::create(
        &config_src,
        Some(&install_src),
        None,
        Some("32.2.2".to_string()),
        &archive_path,
        |_| {},
        || false,
    )
    .unwrap();
    assert_eq!(summary.scene_collections, 1);
    assert_eq!(summary.profiles, 1);
    assert_eq!(summary.plugins, 1);
    assert_eq!(summary.assets, 1);

    // Vérification stricte de la structure ZIP et du schéma manifest v0.3.1.
    let mut zip = ZipArchive::new(fs::File::open(&archive_path).unwrap()).unwrap();
    let names: Vec<String> = (0..zip.len())
        .map(|i| zip.by_index(i).unwrap().name().to_string())
        .collect();
    assert!(names.contains(&"manifest.json".to_string()));
    assert!(names.contains(&"config/global.ini".to_string()));
    assert!(names.contains(&"config/basic/scenes/Stream.json".to_string()));
    assert!(names.contains(&"config/basic/profiles/Main/basic.ini".to_string()));
    assert!(names.contains(&"config/basic/profiles/Main/service.json".to_string()));
    assert!(names.contains(&"assets/0/overlay.png".to_string()));
    assert!(
        !names.iter().any(|n| n.starts_with("plugins/")),
        "aucune entrée plugins/ attendue : {names:?}"
    );
    assert!(
        !names
            .iter()
            .any(|n| n.to_ascii_lowercase().ends_with(".dll")),
        "aucune DLL attendue : {names:?}"
    );

    // Aucun secret dans l'archive.
    for i in 0..zip.len() {
        let mut entry = zip.by_index(i).unwrap();
        let mut contenu = Vec::new();
        entry.read_to_end(&mut contenu).unwrap();
        assert!(
            !String::from_utf8_lossy(&contenu).contains(FAKE_STREAM_KEY),
            "secret trouvé dans {}",
            entry.name()
        );
    }

    let mut manifest_text = String::new();
    zip.by_name("manifest.json")
        .unwrap()
        .read_to_string(&mut manifest_text)
        .unwrap();
    let manifest: Manifest031 = serde_json::from_str(&manifest_text)
        .expect("le manifest doit rester strictement compatible avec le schéma v0.3.1");
    assert_eq!(manifest.format_version, 1);
    assert!(!manifest.app_version.is_empty());
    assert!(!manifest.created_at.is_empty());
    assert_eq!(manifest.obs_version.as_deref(), Some("32.2.2"));
    assert_eq!(manifest.scene_collections, ["Stream"]);
    assert_eq!(manifest.profiles, ["Main"]);
    assert_eq!(manifest.plugins.len(), 1);
    assert_eq!(manifest.plugins[0].name, "move-transition");
    assert_eq!(manifest.plugins[0].dll, "move-transition.dll");
    assert_eq!(manifest.plugins[0].size, 8);
    assert!(!manifest.plugins[0].has_data_dir);
    assert_eq!(manifest.assets.len(), 1);
    assert_eq!(manifest.assets[0].archive_path, "assets/0/overlay.png");
    assert_eq!(manifest.assets[0].file_name, "overlay.png");
    assert_eq!(manifest.assets[0].size, overlay_bytes.len() as u64);
    assert!(!manifest.assets[0].original_path.is_empty());
    assert!(manifest.asset_dirs.is_empty());
    assert!(manifest.fonts.is_empty());
    drop(zip);

    // Restauration propre dans un environnement cible isolé.
    let config_dst = root.join("dst").join("obs-studio");
    let assets_dst = root.join("dst").join("OBS-Backup-Assets");
    let install_dst = root.join("dst").join("obs-install");
    fs::create_dir_all(&install_dst).unwrap();

    let _env = GardeEnv::poser(&[
        (
            "STREAMPOD_CONFIG_DIR",
            config_dst.to_string_lossy().into_owned(),
        ),
        (
            "STREAMPOD_ASSETS_DIR",
            assets_dst.to_string_lossy().into_owned(),
        ),
        (
            "STREAMPOD_INSTALL_DIR",
            install_dst.to_string_lossy().into_owned(),
        ),
        ("STREAMPOD_OBS_VERSION", "32.2.2".to_string()),
        ("STREAMPOD_POLICES", "".to_string()),
    ]);

    let resume = restore::restore(&archive_path, &[], |_| {}, || false).unwrap();
    assert_eq!(resume.scene_collections, 1);
    assert_eq!(resume.profiles, 1);
    assert_eq!(resume.assets_restored, 1);
    assert_eq!(resume.plugins, ["move-transition"]);

    let assets_restaures = Path::new(resume.assets_dir.as_deref().unwrap());
    let overlay_restaure = assets_restaures.join("0").join("overlay.png");
    assert_eq!(fs::read(&overlay_restaure).unwrap(), overlay_bytes);
    assert!(config_dst
        .join("basic")
        .join("profiles")
        .join("Main")
        .join("basic.ini")
        .is_file());
    let service_restaure = fs::read_to_string(
        config_dst
            .join("basic")
            .join("profiles")
            .join("Main")
            .join("service.json"),
    )
    .unwrap();
    assert!(!service_restaure.contains(FAKE_STREAM_KEY));
}
